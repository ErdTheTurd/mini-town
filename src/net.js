import { createClient } from '@supabase/supabase-js';
import { game, state } from './game.js';
import {
  BODY_OPTIONS, EXTRA_OPTIONS, FACE_OPTIONS, HAIR_OPTIONS, HAT_OPTIONS, TOP_OPTIONS, DEFAULT_LOOK,
} from './looks.js';
import { HAIR_ORDER, PANTS_COLORS, SKIN_ORDER, TOP_COLORS } from './palette.js';
import { jobActive } from './jobs.js';
import { buildingById, doorOf, MAP_H, MAP_W } from './town.js';

/** Publishable key only. Never put a secret or service_role key here. */
const SUPABASE_URL = 'https://vlubgmlvelzqghlotiex.supabase.co';
const SUPABASE_KEY = 'sb_publishable_nRs2SxPif7sDkQE3kk0tcA_OW2QTHQG';
const TOPIC_PREFIX = 'mini-town:';
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const DIRS = new Set(['south', 'north', 'east', 'west']);
const PLACES = new Set(['fort', 'bank', 'shop', 'school', 'diner', 'clinic', 'station', 'factory', 'home', 'hale', 'briar']);
const JOBS = new Set(['diner', 'bank', 'factory', 'clinic', 'drill', 'school', 'station', 'creek']);
const SEND_MS = 100;

const PLACE_LINE = {
  fort: 'Fort', bank: 'Bank', shop: 'Goods', school: 'School', diner: 'Diner',
  clinic: 'Clinic', station: 'Station', factory: 'Works', home: 'Home', hale: 'Hale', briar: 'Briar',
};
const JOB_LINE = {
  diner: 'Shift', bank: 'Drawer', factory: 'Line', clinic: 'Bins',
  drill: 'Drill', school: 'Slates', station: 'Bell', creek: 'Creek',
};

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  realtime: { params: { eventsPerSecond: 10 } },
});

const peers = new Map();
let channel = null;
let joined = false;
let joining = false;
let code = '';
let selfId = '';
let lastSent = 0;
let lastSig = '';
let dirty = true;
let say = '';
let sayId = 0;
let sayUntil = 0;
let notice = '';
let noticeUntil = 0;

function peerId() {
  const key = 'pebble-end-peer';
  try {
    let id = sessionStorage.getItem(key);
    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem(key, id);
    }
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

export function normalizeCode(raw) {
  const s = String(raw || '').trim().toUpperCase();
  if (s.length !== 5) return '';
  for (const ch of s) if (!ABC.includes(ch)) return '';
  return s;
}

export function makeCode() {
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  let out = '';
  for (const b of bytes) out += ABC[b % ABC.length];
  return out;
}

function topicFor(room) {
  const safe = normalizeCode(room);
  if (!safe) return '';
  const topic = TOPIC_PREFIX + safe;
  if (topic !== `${TOPIC_PREFIX}${safe}`) return '';
  return topic;
}

function pick(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback;
}

function cleanLook(raw) {
  const look = raw && typeof raw === 'object' ? raw : {};
  return {
    body: pick(look.body, BODY_OPTIONS.map((o) => o.id), DEFAULT_LOOK.body),
    skin: pick(look.skin, SKIN_ORDER, DEFAULT_LOOK.skin),
    hair: pick(look.hair, HAIR_OPTIONS.map((o) => o.id), DEFAULT_LOOK.hair),
    hairColor: pick(look.hairColor, HAIR_ORDER, DEFAULT_LOOK.hairColor),
    face: pick(look.face, FACE_OPTIONS.map((o) => o.id), DEFAULT_LOOK.face),
    top: pick(look.top, TOP_OPTIONS.map((o) => o.id), DEFAULT_LOOK.top),
    topColor: pick(look.topColor, TOP_COLORS, DEFAULT_LOOK.topColor),
    pantsColor: pick(look.pantsColor, PANTS_COLORS, DEFAULT_LOOK.pantsColor),
    hat: pick(look.hat, HAT_OPTIONS.map((o) => o.id), DEFAULT_LOOK.hat),
    extra: pick(look.extra, EXTRA_OPTIONS.map((o) => o.id), DEFAULT_LOOK.extra),
  };
}

function labelName(raw) {
  const name = String(raw || '').replace(/[^A-Za-z '\-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12);
  return name || 'Someone';
}

function cleanSay(raw) {
  return String(raw || '').replace(/[^A-Za-z0-9 '\-.,!?]/g, '').replace(/\s+/g, ' ').trim().slice(0, 32);
}

function setNotice(text, ms = 8000) {
  notice = text;
  noticeUntil = performance.now() + ms;
}

export function noticeNow() {
  if (!notice) return '';
  if (performance.now() > noticeUntil) {
    notice = '';
    return '';
  }
  return notice;
}

export function inRoom() {
  return joined;
}

export function roomCode() {
  return joined ? code : '';
}

export function isJoining() {
  return joining;
}

function fail(text) {
  setNotice(text || 'The wire is down. You are still on your own.');
  joined = false;
  joining = false;
  const ch = channel;
  channel = null;
  code = '';
  peers.clear();
  if (ch) supabase.removeChannel(ch);
}

function presenceIds() {
  if (!channel) return new Set();
  return new Set(Object.keys(channel.presenceState()));
}

function dropAbsent() {
  const alive = presenceIds();
  for (const id of peers.keys()) {
    if (!alive.has(id)) peers.delete(id);
  }
}

function syncPresence() {
  if (!channel) return;
  const stateMap = channel.presenceState();
  for (const [id, metas] of Object.entries(stateMap)) {
    if (id === selfId) continue;
    const meta = Array.isArray(metas) ? metas[0] : null;
    const name = labelName(meta && meta.name);
    const peer = peers.get(id);
    if (peer) peer.name = name;
    else peers.set(id, blankPeer(id, name));
  }
  dropAbsent();
  dirty = true;
  lastSig = '';
  lastSent = 0;
}

function blankPeer(id, name) {
  return {
    id,
    name,
    x: 0,
    y: 0,
    goalX: 0,
    goalY: 0,
    dir: 'south',
    moving: false,
    dist: 0,
    look: { ...DEFAULT_LOOK },
    place: '',
    job: '',
    line: '',
    say: '',
    sayShown: '',
    sayUntil: 0,
    heardSay: 0,
    placed: false,
  };
}

function applyPacket(payload) {
  if (!payload || typeof payload !== 'object') return;
  if (payload.id === selfId) return;
  if (typeof payload.id !== 'string' || payload.id.length < 8 || payload.id.length > 80) return;
  const x = Number(payload.x);
  const y = Number(payload.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  let peer = peers.get(payload.id);
  if (!peer) {
    peer = blankPeer(payload.id, labelName(payload.name));
    peers.set(payload.id, peer);
  }
  peer.name = labelName(payload.name);
  peer.look = cleanLook(payload.look);
  peer.goalX = Math.max(0, Math.min(MAP_W - 0.1, x));
  peer.goalY = Math.max(0, Math.min(MAP_H - 0.1, y));
  peer.dir = DIRS.has(payload.dir) ? payload.dir : 'south';
  peer.place = PLACES.has(payload.place) ? payload.place : '';
  peer.job = JOBS.has(payload.job) ? payload.job : '';
  peer.line = peer.job ? (JOB_LINE[peer.job] || '') : (PLACE_LINE[peer.place] || '');
  const nextSay = Number(payload.sayId) || 0;
  if (nextSay !== peer.heardSay) {
    peer.heardSay = nextSay;
    peer.say = cleanSay(payload.say);
    peer.sayShown = peer.say;
    peer.sayUntil = peer.say ? performance.now() + 4000 : 0;
  }
  if (!peer.placed || Math.hypot(peer.goalX - peer.x, peer.goalY - peer.y) > 6) {
    peer.x = peer.goalX;
    peer.y = peer.goalY;
  }
  peer.placed = true;
}

function stepPeer(peer, dt) {
  if (peer.sayShown && performance.now() > peer.sayUntil) peer.sayShown = '';
  if (!peer.placed) return;
  const dx = peer.goalX - peer.x;
  const dy = peer.goalY - peer.y;
  const dist = Math.hypot(dx, dy);
  peer.moving = dist > 0.04;
  if (!peer.moving) return;
  const k = 1 - Math.exp(-14 * dt);
  peer.x += dx * k;
  peer.y += dy * k;
  peer.dist += Math.min(dist, 3.5 * dt);
}

function snapshot() {
  let x = state?.x || 0;
  let y = state?.y || 0;
  let place = '';
  let job = '';
  if (game.mode === 'interior' || game.mode === 'job') {
    place = PLACES.has(game.place) ? game.place : '';
    const live = game.mode === 'job' ? jobActive() : null;
    if (live && JOBS.has(live.id)) job = live.id;
    const building = place && buildingById(place);
    if (building) {
      const door = doorOf(building);
      x = door.x + 0.5;
      y = door.y + 0.5;
    }
  }
  if (say && performance.now() > sayUntil) say = '';
  const look = cleanLook(state?.look || DEFAULT_LOOK);
  return {
    id: selfId,
    name: labelName(state?.name),
    look,
    x: Math.round(x * 100) / 100,
    y: Math.round(y * 100) / 100,
    dir: DIRS.has(state?.dir) ? state.dir : 'south',
    place,
    job,
    say,
    sayId,
  };
}

function signature(snap) {
  const look = snap.look;
  return [
    snap.name, snap.x, snap.y, snap.dir, snap.place, snap.job, snap.sayId, snap.say,
    look.body, look.skin, look.hair, look.hairColor, look.face,
    look.top, look.topColor, look.pantsColor, look.hat, look.extra,
  ].join('|');
}

async function publish(snap) {
  if (!channel || !joined) return;
  const result = await channel.send({ type: 'broadcast', event: 'state', payload: snap });
  if (result === 'error' || result === 'timed out') fail('The wire is down. You are still on your own.');
}

export function tickNet(dt) {
  for (const peer of peers.values()) stepPeer(peer, dt);
  if (!joined || !channel || !state) return;
  const snap = snapshot();
  const sig = signature(snap);
  if (sig !== lastSig) dirty = true;
  if (!dirty) return;
  if (performance.now() - lastSent < SEND_MS) return;
  lastSent = performance.now();
  lastSig = sig;
  dirty = false;
  publish(snap);
}

export function speak(text) {
  const line = cleanSay(text);
  if (!line || !joined) return;
  say = line;
  sayId += 1;
  sayUntil = performance.now() + 4000;
  dirty = true;
  lastSent = 0;
}

export async function leaveRoom() {
  joined = false;
  joining = false;
  code = '';
  peers.clear();
  lastSig = '';
  dirty = true;
  const ch = channel;
  channel = null;
  if (!ch) return;
  try {
    await ch.untrack();
  } catch {
    /* already gone */
  }
  await supabase.removeChannel(ch);
}

export function joinRoom(raw) {
  const next = normalizeCode(raw);
  if (!next) {
    setNotice('Use five letters, no I, L, or O.', 5000);
    return Promise.resolve(false);
  }
  if (!state) {
    setNotice('Step into town before you join a room.', 5000);
    return Promise.resolve(false);
  }
  const topic = topicFor(next);
  if (!topic.startsWith(TOPIC_PREFIX)) return Promise.resolve(false);
  joining = true;
  return leaveRoom().then(() => new Promise((resolve) => {
    joining = true;
    selfId = peerId();
    joining = true;
    code = next;
    const ch = supabase.channel(topic, {
      config: {
        broadcast: { self: false, ack: false },
        presence: { key: selfId },
        private: false,
      },
    });
    channel = ch;
    let settled = false;
    const done = (ok) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };
    ch.on('broadcast', { event: 'state' }, ({ payload }) => applyPacket(payload));
    ch.on('presence', { event: 'sync' }, syncPresence);
    ch.on('presence', { event: 'leave' }, dropAbsent);
    ch.subscribe((status) => {
      if (channel !== ch) return;
      if (status === 'SUBSCRIBED') {
        joined = true;
        joining = false;
        ch.track({ name: labelName(state?.name) }).catch(() => fail('The wire is down. You are still on your own.'));
        dirty = true;
        lastSent = 0;
        lastSig = '';
        done(true);
        return;
      }
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        if (!joined) {
          fail('The wire is down. You are still on your own.');
          done(false);
        } else if (status !== 'CLOSED') {
          fail('The wire is down. You are still on your own.');
        }
      }
    });
    setTimeout(() => {
      if (!settled && channel === ch && !joined) {
        fail('The wire is down. You are still on your own.');
        done(false);
      }
    }, 8000);
  }));
}

export function roster() {
  const list = [];
  if (state) list.push({ id: selfId || 'you', name: labelName(state.name), self: true });
  for (const peer of peers.values()) {
    if (peer.id === selfId) continue;
    list.push({ id: peer.id, name: peer.name, self: false });
  }
  return list;
}

export function remoteActors() {
  const list = [];
  for (const peer of peers.values()) {
    if (!peer.placed || peer.id === selfId) continue;
    list.push({
      id: `peer-${peer.id}`,
      look: peer.look,
      x: peer.x,
      y: peer.y,
      dir: peer.dir,
      moving: peer.moving,
      dist: peer.dist,
    });
  }
  return list;
}

export function remoteTags() {
  const list = [];
  const now = performance.now();
  for (const peer of peers.values()) {
    if (!peer.placed || peer.id === selfId) continue;
    list.push({
      x: peer.x,
      y: peer.y,
      name: peer.name,
      line: peer.line,
      say: now < peer.sayUntil ? peer.sayShown : '',
    });
  }
  return list;
}

export function readWantedRoom() {
  try {
    return normalizeCode(new URLSearchParams(location.search).get('room') || '');
  } catch {
    return '';
  }
}

import { VIEW_H, VIEW_W } from './const.js';
import { blip, footstep, isMuted, setMuted } from './audio.js';
import { game, state } from './game.js';
import { input, wasPressed } from './input.js';
import { findPath } from './path.js';
import { HEX } from './palette.js';
import { cameraOn, facing, project, unproject } from './project.js';
import { renderWorld } from './render.js';
import { writeSave } from './state.js';
import {
  formatHour, isOpen, parchWhere, rankName, sleep, takeToll, townActors,
} from './sim.js';
import {
  BOARD, BUILDINGS, CREEK, GROVE, blockedTile, buildingAt, doorOf,
} from './town.js';
import { FOOT_Y } from './const.js';
import { measureText } from './font.js';
import { button, label } from './ui.js';
import { fillRect } from './draw.js';
import { plot } from './draw.js';
import { remoteActors, remoteTags } from './net.js';
import { clickRoom, renderRoomHud } from './room.js';

let moving = false;

function solid(x, y) {
  const r = 0.2;
  const pts = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]];
  return pts.some(([dx, dy]) => blockedTile(Math.floor(x + dx), Math.floor(y + dy), state.pollution));
}

function tryMove(dx, dy) {
  if (!solid(state.x + dx, state.y)) state.x += dx;
  if (!solid(state.x, state.y + dy)) state.y += dy;
}

export function nearby(actors) {
  let best = null;
  let bestD = 1.15;
  const consider = (dist, item) => {
    if (dist < bestD) {
      bestD = dist;
      best = item;
    }
  };
  for (const b of BUILDINGS) {
    const d = doorOf(b);
    consider(Math.hypot(state.x - (d.x + 0.5), state.y - (d.y + 0.5)), {
      kind: 'door', id: b.id, name: b.name,
    });
  }
  consider(Math.hypot(state.x - (BOARD.x + 0.5), state.y - (BOARD.y + 0.5)), { kind: 'board', name: 'Town board' });
  consider(Math.hypot(state.x - (CREEK.x + 0.5), state.y - (CREEK.y + 0.5)), { kind: 'creek', name: 'East Creek' });
  consider(Math.hypot(state.x - (GROVE.x + 0.5), state.y - (GROVE.y + 0.5)), { kind: 'grove', name: 'Wick Grove' });
  for (const a of actors) {
    if (a.id === 'you') continue;
    consider(Math.hypot(state.x - a.x, state.y - a.y), { kind: 'npc', id: a.talk, name: a.name });
  }
  return best;
}

function activate(hit) {
  if (!hit) return;
  blip(420, 0.04, 0.02);
  if (hit.kind === 'npc') {
    game.modal = { kind: 'talk', who: hit.id };
    return;
  }
  if (hit.kind === 'board') {
    game.modal = { kind: 'board' };
    return;
  }
  if (hit.kind === 'creek') {
    game.modal = { kind: 'creek' };
    return;
  }
  if (hit.kind === 'grove') {
    game.modal = { kind: 'grove' };
    return;
  }
  if (hit.kind === 'door') {
    if (hit.id === 'hale' || hit.id === 'briar') {
      game.modal = { kind: 'door', id: hit.id, name: hit.name };
      return;
    }
    const toll = takeToll(state, hit.id);
    game.place = hit.id;
    game.mode = 'interior';
    game.note = '';
    if (!isOpen(hit.id, state.hour) && hit.id !== 'home') {
      game.note = 'Closed.';
    } else if (toll > 0) {
      game.note = `A brass plaque. Toll $${toll}.`;
    } else if (state.parchHold.includes(hit.id)) {
      game.note = "Parch's plaque. You have nothing left to give.";
    }
    if (hit.id === 'bank' && parchWhere(state.hour) === 'away') game.note = 'The bank is shut. A card says the hours.';
  }
}

export function updateWorld(dt) {
  if (state.hint && !game.modal) game.modal = { kind: 'hint' };
  if (game.modal) return;

  state.hour += dt * 0.05;
  if (state.hour >= 24) {
    const logs = sleep(state);
    logs.unshift('You fell asleep where you stood.');
    game.modal = { kind: 'morning', lines: logs };
    game.path = null;
    moving = false;
    return;
  }

  const up = input.down.has('w') || input.down.has('up');
  const down = input.down.has('s') || input.down.has('down');
  const left = input.down.has('a') || input.down.has('left');
  const right = input.down.has('d') || input.down.has('right');
  let vx = 0;
  let vy = 0;
  if (up) { vx -= 1; vy -= 1; }
  if (down) { vx += 1; vy += 1; }
  if (left) { vx -= 1; vy += 1; }
  if (right) { vx += 1; vy -= 1; }
  const mag = Math.hypot(vx, vy);
  if (mag > 0) {
    game.path = null;
    const speed = 3.5 * dt;
    vx = (vx / mag) * speed;
    vy = (vy / mag) * speed;
    tryMove(vx, vy);
    const face = facing(vx, vy);
    if (face) state.dir = face;
    state.dist += speed;
    moving = true;
    stampStep(dt);
  } else if (game.path && game.path.length) {
    const wp = game.path[0];
    const dx = wp.x - state.x;
    const dy = wp.y - state.y;
    const len = Math.hypot(dx, dy);
    const speed = 3.5 * dt;
    if (len < 0.08) game.path.shift();
    else {
      tryMove((dx / len) * Math.min(speed, len), (dy / len) * Math.min(speed, len));
      const face = facing(dx, dy);
      if (face) state.dir = face;
      state.dist += Math.min(speed, len);
      moving = true;
      stampStep(dt);
    }
  } else moving = false;

  game.dust = (game.dust || []).filter((d) => {
    d.life -= dt;
    d.rise += dt * 8;
    return d.life > 0;
  });
  if (game.shake > 0) game.shake -= dt * 16;

  if (wasPressed('e')) activate(nearby(townActors(state, game.anim)));

  game.saveTimer += dt;
  if (game.saveTimer > 4) {
    game.saveTimer = 0;
    writeSave(state);
  }
}

export function clickWorld(x, y, uiHit) {
  if (uiHit?.id === 'mute') {
    setMuted(!isMuted());
    blip(300, 0.03, 0.02);
    return;
  }
  if (uiHit?.id && uiHit.id.startsWith('room-')) {
    clickRoom(uiHit.id);
    return;
  }
  if (uiHit?.id === 'act') {
    activate(nearby(townActors(state, game.anim)));
    return;
  }
  const world = unproject(x, y, game.cam.x, game.cam.y);
  let tx = world.x;
  let ty = world.y;
  const inside = buildingAt(Math.floor(tx), Math.floor(ty));
  if (inside) {
    const door = doorOf(inside);
    tx = door.x + 0.5;
    ty = door.y + 0.5;
  }
  const blocked = (cx, cy) => blockedTile(cx, cy, state.pollution);
  game.path = findPath(state.x, state.y, tx, ty, blocked);
}

export function renderTown(surf) {
  const locals = townActors(state, game.anim);
  locals.push({
    id: 'you',
    look: state.look,
    x: state.x,
    y: state.y,
    dir: state.dir || 'south',
    moving,
    dist: state.dist || 0,
  });
  const actors = locals.concat(remoteActors());
  renderWorld(surf, { state, cam: game.cam, anim: game.anim, actors });
  for (const tag of remoteTags()) drawPlayerTag(surf, tag);
  for (const d of game.dust || []) {
    const [sx, sy] = project(d.x, d.y, 0, game.cam.x, game.cam.y);
    plot(surf, sx, sy - Math.floor(d.rise), HEX.pathShade);
    plot(surf, sx + 1, sy - Math.floor(d.rise) - 1, HEX.paper);
  }
  const hit = nearby(locals);

  drawWatch(surf, 8, 6, state);
  drawWallet(surf, 348, 6, state);
  button(surf, 438, 48, 36, 16, isMuted() ? 'MUT' : 'SND', 'mute');
  renderRoomHud(surf);

  if (hit && !game.modal) {
    const verb = hit.kind === 'npc' ? 'Talk' : hit.kind === 'creek' ? 'Clean' : 'Enter';
    const text = `E  ${verb}  ${hit.name}`;
    const tw = Math.max(120, measureText(text, 1) + 16);
    const x = Math.floor((480 - tw) / 2);
    button(surf, x, 242, tw, 20, text, 'act');
  }

  if (state.hour >= 22 && state.hour < 24) {
    label(surf, 'The lamps are out. Home is south.', 150, 228, HEX.lamp, 1);
  }
}

function drawPlayerTag(surf, tag) {
  const [sx, sy] = project(tag.x, tag.y, 0, game.cam.x, game.cam.y);
  const bits = [];
  if (tag.say) bits.push([tag.say, HEX.lamp]);
  bits.push([tag.name, HEX.paper]);
  if (tag.line) bits.push([tag.line, HEX.cream]);
  let y = sy - FOOT_Y - bits.length * 10 - 2;
  for (const [text, fill] of bits) {
    const tw = measureText(text, 1);
    const x = Math.floor(sx - tw / 2);
    fillRect(surf, x - 2, y, tw + 4, 9, fill);
    fillRect(surf, x - 2, y, tw + 4, 1, HEX.ink);
    label(surf, text, x, y + 1, HEX.ink, 1);
    y += 10;
  }
}

function drawWatch(surf, x, y, who) {
  const name = String(who.name || '');
  const pageW = Math.max(124, measureText(name, 1) + 12);
  fillRect(surf, x + 18, y, 1, 4, HEX.ink);
  fillRect(surf, x + 16, y + 3, 5, 3, HEX.goldDark);
  fillRect(surf, x, y + 6, pageW, 12, HEX.wood);
  fillRect(surf, x, y + 6, pageW, 1, HEX.ink);
  fillRect(surf, x, y + 17, pageW, 1, HEX.ink);
  label(surf, name, x + 4, y + 8, HEX.ink, 1);
  fillRect(surf, x, y + 18, pageW, 24, HEX.paper);
  fillRect(surf, x, y + 41, pageW, 1, HEX.ink);
  fillRect(surf, x, y + 18, 1, 24, HEX.ink);
  fillRect(surf, x + pageW - 1, y + 18, 1, 24, HEX.ink);
  label(surf, `Day ${who.day}  ${formatHour(who.hour)}`, x + 4, y + 21, HEX.ink, 1);
  label(surf, `Hold ${who.parchHold.length}  Glit ${who.pollution}`, x + 4, y + 31, HEX.inksoft, 1);
}

function drawWallet(surf, x, y, who) {
  const rank = rankName(who);
  const cash = `$${who.money}`;
  const w = Math.max(86, measureText(rank, 1) + 14, measureText(cash, 1) + 36);
  fillRect(surf, x, y + 8, w, 28, HEX.cream);
  fillRect(surf, x, y + 8, w, 1, HEX.ink);
  fillRect(surf, x, y + 35, w, 1, HEX.ink);
  fillRect(surf, x, y + 8, 1, 28, HEX.ink);
  fillRect(surf, x + w - 1, y + 8, 1, 28, HEX.ink);
  fillRect(surf, x + 4, y + 2, 20, 12, HEX.gold);
  fillRect(surf, x + 4, y + 2, 20, 1, HEX.ink);
  fillRect(surf, x + 8, y + 6, 4, 4, HEX.goldDark);
  label(surf, cash, x + 28, y + 12, HEX.ink, 1);
  label(surf, rank, x + 6, y + 24, HEX.inksoft, 1);
}

function stampStep(dt) {
  game.stepT = (game.stepT || 0) + dt;
  if (game.stepT < 0.32) return;
  game.stepT = 0;
  footstep();
  game.dust.push({ x: state.x, y: state.y, life: 0.35, rise: 0 });
  if (game.dust.length > 24) game.dust.shift();
}

export function syncCamera() {
  const cam = cameraOn(state.x, state.y, VIEW_W, VIEW_H);
  const kick = game.shake > 0 ? ((Math.floor(game.anim * 28) % 2) ? 1 : -1) : 0;
  game.cam.x = cam.x + kick;
  game.cam.y = cam.y + kick;
}

export function isMoving() {
  return moving;
}

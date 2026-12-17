import { blip } from './audio.js';
import { fillRect } from './draw.js';
import { measureText } from './font.js';
import { game, state } from './game.js';
import { input, wasPressed } from './input.js';
import { HEX } from './palette.js';
import { button, label, panel } from './ui.js';
import {
  inRoom, isJoining, joinRoom, leaveRoom, makeCode, normalizeCode, noticeNow, roomCode, roster, speak,
} from './net.js';

const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

function inviteUrl(code) {
  const url = new URL(location.href);
  url.searchParams.set('room', code);
  url.hash = '';
  return url.toString();
}

export function copyInvite() {
  const code = roomCode();
  if (!code) return;
  const link = inviteUrl(code);
  const show = (text) => {
    game.netNote = text;
    game.netNoteUntil = performance.now() + 4000;
  };
  if (!navigator.clipboard || !navigator.clipboard.writeText) {
    show('Copy the code by hand.');
    return;
  }
  navigator.clipboard.writeText(link).then(
    () => show('Invite link copied.'),
    () => show('Copy the code by hand.'),
  );
}

export function updateRoomModal() {
  const m = game.modal;
  if (!m || (m.kind !== 'room' && m.kind !== 'say')) return;
  if (wasPressed('esc')) {
    game.modal = null;
    return;
  }
  if (wasPressed('backspace')) m.buf = (m.buf || '').slice(0, -1);
  if (m.kind === 'room') {
    for (const key of input.pressed) {
      const up = key.toUpperCase();
      if (up.length === 1 && ABC.includes(up) && (m.buf || '').length < 5) m.buf = (m.buf || '') + up;
    }
    if (wasPressed('enter') && (m.buf || '').length === 5) askJoin(m.buf);
    return;
  }
  for (const key of input.pressed) {
    if (key === 'space' && m.buf && m.buf.length < 32 && !m.buf.endsWith(' ')) m.buf += ' ';
    else if (key.length === 1 && /[a-z0-9.'!?,]/i.test(key) && (m.buf || '').length < 32) {
      const ch = (m.buf || '').length === 0 ? key.toUpperCase() : key.toLowerCase();
      m.buf = (m.buf || '') + ch;
    }
  }
  if (wasPressed('enter')) sendSay();
}

function askJoin(raw) {
  if (isJoining()) return;
  const code = normalizeCode(raw);
  if (!code) return;
  blip(520, 0.04, 0.02);
  joinRoom(code).then((ok) => {
    if (ok && game.modal && (game.modal.kind === 'room')) game.modal = null;
  });
}

function askCreate() {
  if (isJoining()) return;
  blip(560, 0.05, 0.03);
  joinRoom(makeCode()).then((ok) => {
    if (ok && game.modal && game.modal.kind === 'room') game.modal = null;
  });
}

function sendSay() {
  const text = game.modal && game.modal.buf;
  speak(text || '');
  game.modal = null;
  blip(640, 0.04, 0.02);
}

export function clickRoom(id) {
  if (id === 'room-back' || id === 'say-stop') {
    game.modal = null;
    blip(300, 0.03, 0.02);
    return;
  }
  if (id === 'room-make') askCreate();
  if (id === 'room-join') askJoin(game.modal && game.modal.buf);
  if (id === 'say-send') sendSay();
  if (id === 'room-copy') copyInvite();
  if (id === 'room-leave') {
    leaveRoom();
    blip(300, 0.04, 0.02);
  }
  if (id === 'room-open') {
    game.modal = { kind: 'room', buf: '' };
    game.uiT = 0;
    blip(440, 0.03, 0.02);
  }
  if (id === 'room-say') {
    if (!inRoom()) return;
    game.modal = { kind: 'say', buf: '' };
    game.uiT = 0;
  }
}

export function renderRoomModal(surf) {
  const m = game.modal;
  if (!m || m.kind !== 'room') return;
  panel(surf, 70, 64, 340, 148, HEX.cream);
  label(surf, 'A ROOM', 86, 76, HEX.ink, 1);
  label(surf, 'Make a code, or type one.', 86, 92, HEX.inksoft, 1);
  button(surf, 86, 110, 140, 24, isJoining() ? 'Wait' : 'Make a room', 'room-make', { off: isJoining() });
  label(surf, 'Code', 86, 142, HEX.inksoft, 1);
  fillRect(surf, 120, 138, 78, 16, HEX.paper);
  fillRect(surf, 120, 138, 78, 1, HEX.ink);
  fillRect(surf, 120, 153, 78, 1, HEX.ink);
  const shown = m.buf || '';
  label(surf, shown, 124, 142, HEX.ink, 1);
  if (Math.floor(game.anim * 2) % 2 === 0) {
    fillRect(surf, 124 + measureText(shown, 1) + 1, 142, 1, 7, HEX.ink);
  }
  button(surf, 206, 136, 64, 20, 'Join', 'room-join', { off: shown.length !== 5 || isJoining() });
  button(surf, 280, 174, 110, 24, 'Back', 'room-back');
}

export function renderSayModal(surf) {
  const m = game.modal;
  if (!m || m.kind !== 'say') return;
  panel(surf, 70, 96, 340, 78, HEX.cream);
  label(surf, 'SAY', 86, 108, HEX.ink, 1);
  fillRect(surf, 86, 124, 220, 16, HEX.paper);
  fillRect(surf, 86, 124, 220, 1, HEX.ink);
  fillRect(surf, 86, 139, 220, 1, HEX.ink);
  const shown = m.buf || '';
  label(surf, shown, 90, 128, HEX.ink, 1);
  if (Math.floor(game.anim * 2) % 2 === 0) fillRect(surf, 90 + measureText(shown, 1) + 1, 128, 2, 7, HEX.ink);
  button(surf, 86, 146, 70, 18, 'Send', 'say-send', { off: !shown.trim() });
  button(surf, 164, 146, 70, 18, 'Stop', 'say-stop');
}

function paperStrip(surf, x, y, w, h) {
  fillRect(surf, x, y, w, h, HEX.paper);
  fillRect(surf, x, y, w, 1, HEX.ink);
  fillRect(surf, x, y + h - 1, w, 1, HEX.ink);
  fillRect(surf, x, y, 1, h, HEX.ink);
  fillRect(surf, x + w - 1, y, 1, h, HEX.ink);
}

export function renderRoomHud(surf) {
  const note = game.netNote && performance.now() < (game.netNoteUntil || 0) ? game.netNote : noticeNow();
  if (!inRoom()) {
    button(surf, 8, 50, 60, 16, 'Room', 'room-open');
  } else {
    const names = roster();
    const code = roomCode();
    let w = 136;
    w = Math.max(w, measureText(code, 1) + 36);
    for (const person of names.slice(0, 5)) w = Math.max(w, measureText(person.name, 1) + 18);
    w = Math.min(180, w);
    const rows = Math.min(names.length, 5);
    const x = 8;
    const y = 50;
    const h = 18 + rows * 10 + 24;
    paperStrip(surf, x, y, w, h);
    label(surf, code, x + 4, y + 5, HEX.ink, 1);
    let cy = y + 18;
    for (let i = 0; i < rows; i++) {
      const person = names[i];
      label(surf, person.name, x + 4, cy, person.self ? HEX.goldDark : HEX.ink, 1);
      cy += 10;
    }
    if (names.length > 5) label(surf, `+${names.length - 5}`, x + 4, cy - 10, HEX.inksoft, 1);
    const bw = Math.floor((w - 16) / 3);
    button(surf, x + 4, y + h - 20, bw, 16, 'Copy', 'room-copy');
    button(surf, x + 8 + bw, y + h - 20, bw, 16, 'Say', 'room-say');
    button(surf, x + 12 + bw * 2, y + h - 20, bw, 16, 'Leave', 'room-leave');
  }
  if (note) drawNote(surf, note);
}

function drawNote(surf, text) {
  const tw = measureText(text, 1);
  const w = tw + 8;
  const x = 480 - w - 8;
  const y = 254;
  paperStrip(surf, x, y, w, 12);
  label(surf, text, x + 4, y + 3, HEX.ink, 1);
}

export function openWantedRoom() {
  if (!state || inRoom() || isJoining() || !game.wantRoom) return;
  const code = game.wantRoom;
  game.wantRoom = '';
  joinRoom(code);
}

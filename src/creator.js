import { blip } from './audio.js';
import { game, setState, state } from './game.js';
import { input, wasPressed } from './input.js';
import {
  BODY_OPTIONS, DEFAULT_LOOK, EXTRA_OPTIONS, FACE_OPTIONS, HAIR_OPTIONS, HAT_OPTIONS, NAME_POOL, TOP_OPTIONS,
} from './looks.js';
import { CLOTH, HAIR_ORDER, HAIRS, HEX, PANTS_COLORS, SKIN_ORDER, SKINS, TOP_COLORS } from './palette.js';
import { cleanName, newLife } from './state.js';
import { FOOT_X, FOOT_Y } from './const.js';
import { getSprite } from './character.js';
import { blit, fillRect } from './draw.js';
import { measureText } from './font.js';
import { button, label } from './ui.js';

const ROWS = ['name', 'body', 'skin', 'hair', 'hairColor', 'face', 'top', 'topColor', 'pants', 'hat', 'extra'];
const VALUE_X = 270;
const ROW_Y0 = 46;
const ROW_H = 16;
const SWATCH = 8;
const SWATCH_GAP = 4;

function optIndex(list, id) {
  const i = list.findIndex((item) => (item.id || item) === id);
  return i < 0 ? 0 : i;
}

function cycle(list, id, delta) {
  const i = optIndex(list, id);
  const next = list[(i + delta + list.length) % list.length];
  return next.id || next;
}

export function enterCreator() {
  game.draft = { ...DEFAULT_LOOK, ...(state?.look || {}) };
  game.row = 0;
  game.nameOn = true;
  game.nameBuf = state?.name && state.name !== 'Pip' ? state.name : '';
}

export function updateCreator() {
  const look = game.draft;
  if (wasPressed('esc')) return 'back';
  if (wasPressed('enter')) return 'start';
  if (game.nameOn && game.row === 0) {
    if (wasPressed('backspace')) game.nameBuf = game.nameBuf.slice(0, -1);
    for (const k of input.pressed) {
      if (k.length === 1 && /[a-z]/i.test(k) && game.nameBuf.length < 12) {
        const ch = game.nameBuf.length === 0 ? k.toUpperCase() : k.toLowerCase();
        game.nameBuf += ch;
      }
      if ((k === 'space' || k === '-') && game.nameBuf.length > 0 && game.nameBuf.length < 12) {
        game.nameBuf += k === 'space' ? ' ' : '-';
      }
    }
  }
  if (wasPressed('up')) {
    game.row = (game.row + ROWS.length - 1) % ROWS.length;
    game.nameOn = game.row === 0;
  }
  if (wasPressed('down')) {
    game.row = (game.row + 1) % ROWS.length;
    game.nameOn = game.row === 0;
  }
  if (wasPressed('left')) nudge(-1);
  if (wasPressed('right')) nudge(1);
  if (input.clicked) return clickCreator(input.clickX, input.clickY);
  return null;
}

function nudge(delta) {
  const look = game.draft;
  const row = ROWS[game.row];
  if (row === 'body') look.body = cycle(BODY_OPTIONS, look.body, delta);
  if (row === 'skin') look.skin = cycle(SKIN_ORDER, look.skin, delta);
  if (row === 'hair') look.hair = cycle(HAIR_OPTIONS, look.hair, delta);
  if (row === 'hairColor') look.hairColor = cycle(HAIR_ORDER, look.hairColor, delta);
  if (row === 'face') look.face = cycle(FACE_OPTIONS, look.face, delta);
  if (row === 'top') look.top = cycle(TOP_OPTIONS, look.top, delta);
  if (row === 'topColor') look.topColor = cycle(TOP_COLORS, look.topColor, delta);
  if (row === 'pants') look.pantsColor = cycle(PANTS_COLORS, look.pantsColor, delta);
  if (row === 'hat') look.hat = cycle(HAT_OPTIONS, look.hat, delta);
  if (row === 'extra') look.extra = cycle(EXTRA_OPTIONS, look.extra, delta);
  blip(480, 0.03, 0.02);
}

function shopItems(look) {
  const items = [];
  items.push({ kind: 'name', x: 178, y: 14, w: 150, h: 16, row: 0 });
  BODY_OPTIONS.forEach((b, i) => {
    items.push({ kind: 'body', id: b.id, x: 178 + i * 36, y: 36, w: 32, h: 34, row: 1 });
  });
  SKIN_ORDER.forEach((id, i) => {
    items.push({ kind: 'skin', id, x: 178 + (i % 6) * 28, y: 76, w: 24, h: 16, row: 2 });
  });
  let x = 178;
  let y = 100;
  HAIR_OPTIONS.forEach((h) => {
    const w = measureText(h.label, 1) + 8;
    if (x + w > 470) {
      x = 178;
      y += 14;
    }
    items.push({ kind: 'hair', id: h.id, label: h.label, x, y, w, h: 12, row: 3 });
    x += w + 3;
  });
  const colorY = y + 16;
  HAIR_ORDER.forEach((id, i) => {
    items.push({ kind: 'hairColor', id, x: 178 + i * 24, y: colorY, w: 20, h: 12, row: 4 });
  });
  let fx = 178;
  FACE_OPTIONS.forEach((f) => {
    const w = measureText(f.label, 1) + 10;
    items.push({ kind: 'face', id: f.id, label: f.label, x: fx, y: colorY + 16, w, h: 12, row: 5 });
    fx += w + 4;
  });
  let tx = 178;
  TOP_OPTIONS.forEach((t) => {
    const w = measureText(t.label, 1) + 10;
    items.push({ kind: 'top', id: t.id, label: t.label, x: tx, y: colorY + 32, w, h: 12, row: 6 });
    tx += w + 4;
  });
  TOP_COLORS.forEach((id, i) => {
    items.push({ kind: 'topColor', id, x: 178 + i * 28, y: colorY + 48, w: 24, h: 12, row: 7 });
  });
  PANTS_COLORS.forEach((id, i) => {
    items.push({ kind: 'pants', id, x: 178 + i * 36, y: colorY + 64, w: 32, h: 12, row: 8 });
  });
  const gearY = colorY + 80;
  let gx = 178;
  HAT_OPTIONS.forEach((h) => {
    const w = measureText(h.label, 1) + 8;
    items.push({ kind: 'hat', id: h.id, label: h.label, x: gx, y: gearY, w, h: 12, row: 9 });
    gx += w + 4;
  });
  gx += 10;
  EXTRA_OPTIONS.forEach((e) => {
    const w = measureText(e.label, 1) + 8;
    items.push({ kind: 'extra', id: e.id, label: e.label, x: gx, y: gearY, w, h: 12, row: 10 });
    gx += w + 4;
  });
  return items;
}

function applyPick(item) {
  const look = game.draft;
  game.row = item.row;
  game.nameOn = item.kind === 'name';
  if (item.kind === 'body') look.body = item.id;
  if (item.kind === 'skin') look.skin = item.id;
  if (item.kind === 'hair') look.hair = item.id;
  if (item.kind === 'hairColor') look.hairColor = item.id;
  if (item.kind === 'face') look.face = item.id;
  if (item.kind === 'top') look.top = item.id;
  if (item.kind === 'topColor') look.topColor = item.id;
  if (item.kind === 'pants') look.pantsColor = item.id;
  if (item.kind === 'hat') look.hat = item.id;
  if (item.kind === 'extra') look.extra = item.id;
  blip(520, 0.03, 0.02);
}

function clickCreator(x, y) {
  if (x >= 184 && y >= 232 && x < 274 && y < 256) {
    randomize();
    return null;
  }
  if (x >= 290 && y >= 232 && x < 460 && y < 256) return 'start';
  for (const item of shopItems(game.draft)) {
    if (x >= item.x && x < item.x + item.w && y >= item.y && y < item.y + item.h) {
      applyPick(item);
      return null;
    }
  }
  return null;
}

function randomize() {
  const look = game.draft;
  const pick = (list) => {
    const item = list[Math.floor(Math.random() * list.length)];
    return item.id || item;
  };
  look.body = pick(BODY_OPTIONS);
  look.skin = pick(SKIN_ORDER);
  look.hair = pick(HAIR_OPTIONS);
  look.hairColor = pick(HAIR_ORDER);
  look.face = pick(FACE_OPTIONS);
  look.top = pick(TOP_OPTIONS);
  look.topColor = pick(TOP_COLORS);
  look.pantsColor = pick(PANTS_COLORS);
  look.hat = pick(HAT_OPTIONS);
  look.extra = pick(EXTRA_OPTIONS);
  game.nameBuf = NAME_POOL[Math.floor(Math.random() * NAME_POOL.length)];
  blip(620, 0.05, 0.03);
}

export function commitCreator() {
  const look = { ...game.draft };
  const life = newLife(look, cleanName(game.nameBuf));
  setState(life);
  return life;
}

export function renderCreator(surf) {
  const look = game.draft;
  tailorShop(surf, look);
  const items = shopItems(look);
  for (const item of items) drawPick(surf, item, look);
  button(surf, 184, 232, 90, 24, 'Random', 'random');
  button(surf, 290, 232, 170, 24, 'Start life', 'start');
}

function tailorShop(surf, look) {
  const chipBottom = shopItems(look).reduce((m, item) => Math.max(m, item.y + item.h), 0);
  const floorY = chipBottom + 6;
  fillRect(surf, 0, 0, 480, 270, HEX.creamShade);
  fillRect(surf, 0, 0, 480, 28, HEX.wood);
  fillRect(surf, 0, floorY, 480, 270 - floorY, HEX.wood);
  for (let x = 0; x < 480; x += 14) fillRect(surf, x, 24, 2, 6, HEX.bark);
  mirrorRoom(surf);
  const shirt = look.topColor && CLOTH[look.topColor] ? CLOTH[look.topColor].base : HEX.grass;
  rack(surf, 8, 168, HEX.roof, floorY);
  rack(surf, 40, 176, HEX.plum, floorY);
  rack(surf, 72, 164, HEX.cream, floorY);
  rack(surf, 104, 172, shirt, floorY);
  const frame = [0, 1, 2, 1][Math.floor(game.anim * 3) % 4];
  const dirs = ['south', 'east', 'north', 'west'];
  const dir = dirs[Math.floor(game.anim / 1.4) % 4];
  const bob = Math.floor(game.anim * 3) % 4 === 3 ? -1 : 0;
  const spr = getSprite(look, dir, frame);
  const scale = 3;
  blit(surf, spr, 84 - FOOT_X * scale, 140 - FOOT_Y * scale + bob, scale);
}

function rack(surf, x, y, color, floorY) {
  fillRect(surf, x + 6, y, 1, floorY - y, HEX.ink);
  fillRect(surf, x, y, 14, 10, color);
  fillRect(surf, x, y, 14, 1, HEX.ink);
  fillRect(surf, x, y + 9, 14, 1, HEX.ink);
}

function mirrorRoom(surf) {
  fillRect(surf, 6, 34, 156, 124, HEX.bark);
  fillRect(surf, 12, 40, 144, 112, HEX.waterDark);
  fillRect(surf, 16, 44, 136, 104, HEX.waterLight);
  fillRect(surf, 22, 50, 3, 12, HEX.paper);
}

function drawPick(surf, item, look) {
  const on = selected(item, look);
  if (item.kind === 'name') {
    fillRect(surf, item.x, item.y, item.w, item.h, HEX.paper);
    fillRect(surf, item.x, item.y, item.w, 1, HEX.ink);
    fillRect(surf, item.x, item.y + item.h - 1, item.w, 1, HEX.ink);
    const name = game.nameBuf || 'Pip';
    label(surf, name, item.x + 4, item.y + 4, HEX.ink, 1);
    if (game.nameOn && Math.floor(game.anim * 2) % 2 === 0) fillCaret(surf, item.x + 4 + measureText(name, 1) + 1, item.y + 4);
    fillRect(surf, item.x + 8, item.y - 3, 1, 3, HEX.ink);
    return;
  }
  if (item.kind === 'body') {
    const mini = getSprite({ ...look, body: item.id }, 'south', 1);
    if (on) fillRect(surf, item.x - 1, item.y - 1, item.w + 2, item.h + 2, HEX.gold);
    blit(surf, mini, item.x + 4, item.y, 1);
    return;
  }
  if (item.kind === 'skin' || item.kind === 'hairColor' || item.kind === 'topColor' || item.kind === 'pants') {
    const hex = swatchColor(item);
    fillSwatch(surf, item.x, item.y, item.w, item.h, hex, on);
    return;
  }
  fillRect(surf, item.x, item.y, item.w, item.h, on ? HEX.lamp : HEX.wood);
  fillRect(surf, item.x, item.y, item.w, 1, on ? HEX.goldDark : HEX.ink);
  fillRect(surf, item.x, item.y + item.h - 1, item.w, 1, HEX.ink);
  label(surf, item.label, item.x + 3, item.y + 2, HEX.ink, 1);
}

function selected(item, look) {
  if (item.kind === 'body') return look.body === item.id;
  if (item.kind === 'skin') return look.skin === item.id;
  if (item.kind === 'hair') return look.hair === item.id;
  if (item.kind === 'hairColor') return look.hairColor === item.id;
  if (item.kind === 'face') return look.face === item.id;
  if (item.kind === 'top') return look.top === item.id;
  if (item.kind === 'topColor') return look.topColor === item.id;
  if (item.kind === 'pants') return look.pantsColor === item.id;
  if (item.kind === 'hat') return look.hat === item.id;
  if (item.kind === 'extra') return look.extra === item.id;
  return false;
}

function swatchColor(item) {
  if (item.kind === 'skin') return SKINS[item.id].base;
  if (item.kind === 'hairColor') return HAIRS[item.id].base;
  return CLOTH[item.id]?.base || HEX.cream;
}

function measureName(name) {
  return measureText(`Name ${name}`, 1) + 1;
}

function fillCaret(surf, x, y) {
  fillRect(surf, x, y, 2, 7, HEX.ink);
}

function fillSwatch(surf, x, y, w, h, hex, on) {
  fillRect(surf, x, y, w, h, hex);
  const edge = on ? HEX.gold : HEX.ink;
  fillRect(surf, x, y, w, 1, edge);
  fillRect(surf, x, y + h - 1, w, 1, edge);
  fillRect(surf, x, y, 1, h, edge);
  fillRect(surf, x + w - 1, y, 1, h, edge);
  if (!on) fillRect(surf, x + w - 2, y + h - 2, 1, 1, HEX.paper);
}

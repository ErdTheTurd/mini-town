import { blip } from './audio.js';
import { game, setState, state } from './game.js';
import { input, wasPressed } from './input.js';
import {
  BODY_OPTIONS, DEFAULT_LOOK, EXTRA_OPTIONS, FACE_OPTIONS, HAIR_OPTIONS, HAT_OPTIONS, NAME_POOL, TOP_OPTIONS,
} from './looks.js';
import { HAIR_ORDER, HEX, PANTS_COLORS, SKIN_ORDER, SKINS, TOP_COLORS } from './palette.js';
import { cleanName, newLife } from './state.js';
import { getSprite } from './character.js';
import { blit, fillDiamond, fillRect, plot } from './draw.js';
import { measureText } from './font.js';
import { button, label, panel } from './ui.js';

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

function skinSwatches(look) {
  const name = String(look.skin);
  const x0 = VALUE_X + measureText(name, 1) + 8;
  const y = ROW_Y0 + ROW_H;
  return SKIN_ORDER.map((id, i) => ({
    id,
    x: x0 + i * (SWATCH + SWATCH_GAP),
    y,
    w: SWATCH,
    h: SWATCH,
  }));
}

function clickCreator(x, y) {
  if (x >= 188 && y >= 228 && x < 280 && y < 254) {
    randomize();
    return null;
  }
  if (x >= 300 && y >= 228 && x < 450 && y < 254) return 'start';

  for (const sw of skinSwatches(game.draft)) {
    if (x >= sw.x && x < sw.x + sw.w && y >= sw.y && y < sw.y + sw.h) {
      game.draft.skin = sw.id;
      game.row = 2;
      game.nameOn = false;
      blip(520, 0.03, 0.02);
      return null;
    }
  }

  if (x >= 176 && x < 430 && y >= 18 && y < 36) {
    game.row = 0;
    game.nameOn = true;
    return null;
  }
  ROWS.forEach((row, i) => {
    const ry = i === 0 ? 26 : ROW_Y0 + (i - 1) * ROW_H;
    if (y >= ry && y < ry + ROW_H && x >= 176 && x < 460) {
      game.row = i;
      game.nameOn = i === 0;
    }
  });
  if (x >= 176 && x < 200 && y >= ROW_Y0 && y < 210) nudge(-1);
  if (x >= 440 && x < 466 && y >= ROW_Y0 && y < 210) nudge(1);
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
  mirrorRoom(surf);
  panel(surf, 170, 8, 302, 254, HEX.paper, 'paper');
  label(surf, 'NEW NEIGHBOR', 184, 14, HEX.ink, 1);
  const name = game.nameBuf || 'Pip';
  label(surf, `Name ${name}`, 184, 28, game.row === 0 ? HEX.goldDark : HEX.ink, 1);
  if (game.nameOn && Math.floor(game.anim * 2) % 2 === 0) {
    const nx = 184 + measureName(name);
    fillCaret(surf, nx, 28);
  }

  const frame = [0, 1, 2, 1][Math.floor(game.anim * 3) % 4];
  const dirs = ['south', 'east', 'north', 'west'];
  const dir = dirs[Math.floor(game.anim / 1.4) % 4];
  const footY = 176;
  fillDiamond(surf, 86, footY - 8, 16, 8, HEX.grass, HEX.grassShadow);
  const spr = getSprite(look, dir, frame);
  const bob = Math.floor(game.anim * 3) % 4 === 3 ? -1 : 0;
  blit(surf, spr, 86 - 36, footY - 28 * 3 + bob, 3);
  label(surf, name, 30, 210, HEX.ink, 1);

  const rows = [
    ['Body', BODY_OPTIONS.find((b) => b.id === look.body)?.label],
    ['Skin', look.skin],
    ['Hair', HAIR_OPTIONS.find((b) => b.id === look.hair)?.label],
    ['Hair color', look.hairColor],
    ['Face', FACE_OPTIONS.find((b) => b.id === look.face)?.label],
    ['Top', TOP_OPTIONS.find((b) => b.id === look.top)?.label],
    ['Cloth', look.topColor],
    ['Pants', look.pantsColor],
    ['Hat', HAT_OPTIONS.find((b) => b.id === look.hat)?.label],
    ['Extra', EXTRA_OPTIONS.find((b) => b.id === look.extra)?.label],
  ];
  rows.forEach((pair, i) => {
    const y = ROW_Y0 + i * ROW_H;
    const on = game.row === i + 1;
    if (on) label(surf, '>', 176, y, HEX.goldDark, 1);
    label(surf, pair[0], 188, y, on ? HEX.goldDark : HEX.inksoft, 1);
    label(surf, String(pair[1]), VALUE_X, y, HEX.ink, 1);
  });
  for (const sw of skinSwatches(look)) {
    fillSwatch(surf, sw.x, sw.y, SKINS[sw.id].base, look.skin === sw.id);
  }
  button(surf, 184, 228, 90, 26, 'Random', 'random');
  button(surf, 300, 228, 150, 26, 'Start life', 'start');
  label(surf, 'Arrows change. Type a name.', 184, 210, HEX.inksoft, 1);
}

function mirrorRoom(surf) {
  fillRect(surf, 8, 8, 156, 254, HEX.wood);
  for (let y = 18; y < 252; y += 9) {
    for (let x = 12; x < 158; x++) if ((x + y) % 7 !== 0) fillRect(surf, x, y, 1, 1, HEX.bark);
  }
  fillRect(surf, 26, 28, 120, 156, HEX.bark);
  fillRect(surf, 34, 36, 104, 140, HEX.waterDark);
  fillRect(surf, 38, 40, 96, 132, HEX.waterLight);
  fillRect(surf, 86, 40, 1, 132, HEX.water);
  fillRect(surf, 18, 48, 5, 18, HEX.ink);
  fillRect(surf, 148, 60, 5, 18, HEX.ink);
  fillRect(surf, 16, 46, 9, 3, HEX.rose);
  plot(surf, 40, 48, HEX.paper);
}

function measureName(name) {
  return measureText(`Name ${name}`, 1) + 1;
}

function fillCaret(surf, x, y) {
  fillRect(surf, x, y, 2, 7, HEX.ink);
}

function fillSwatch(surf, x, y, hex, on) {
  for (let j = 0; j < 8; j++) {
    for (let i = 0; i < 8; i++) {
      const edge = i === 0 || j === 0 || i === 7 || j === 7;
      plot(surf, x + i, y + j, edge ? (on ? HEX.gold : HEX.ink) : hex);
    }
  }
}

import { CHAR_H, CHAR_W } from './const.js';
import { surface, mirrorSurface, plot } from './draw.js';
import { HEX, SKINS, HAIRS, CLOTH, HATS, BOOT } from './palette.js';
import { BODIES, HAIR, HAT, gridToIndex, stampHair, stampHat } from './sprites/people.js';

const cache = new Map();

function cloneIdx(src) {
  return src.idx.slice();
}

function applyBody(idx, body) {
  if (body === 'average') return;
  const widen = body === 'sturdy';
  for (let y = 0; y < CHAR_H; y++) {
    let min = 99;
    let max = -1;
    let cloth = false;
    for (let x = 0; x < CHAR_W; x++) {
      const v = idx[y * CHAR_W + x];
      if (v >= 5 && v <= 9) cloth = true;
      if (v) {
        if (x < min) min = x;
        if (x > max) max = x;
      }
    }
    if (!cloth || max < 0) continue;
    if (widen) {
      if (min > 0 && idx[y * CHAR_W + min] === 1 && idx[y * CHAR_W + (min - 1)] === 0) {
        const inner = idx[y * CHAR_W + (min + 1)];
        idx[y * CHAR_W + (min - 1)] = 1;
        if (inner >= 5 && inner <= 9) idx[y * CHAR_W + min] = inner;
      }
      if (max < CHAR_W - 1 && idx[y * CHAR_W + max] === 1 && idx[y * CHAR_W + (max + 1)] === 0) {
        const inner = idx[y * CHAR_W + (max - 1)];
        idx[y * CHAR_W + (max + 1)] = 1;
        if (inner >= 5 && inner <= 9) idx[y * CHAR_W + max] = inner;
      }
    } else if (max - min > 6) {
      if (idx[y * CHAR_W + min] === 1) {
        const inner = idx[y * CHAR_W + (min + 1)];
        if (inner >= 5 && inner <= 9) {
          idx[y * CHAR_W + min] = 0;
          idx[y * CHAR_W + (min + 1)] = 1;
        }
      }
      if (idx[y * CHAR_W + max] === 1) {
        const inner = idx[y * CHAR_W + (max - 1)];
        if (inner >= 5 && inner <= 9) {
          idx[y * CHAR_W + max] = 0;
          idx[y * CHAR_W + (max - 1)] = 1;
        }
      }
    }
  }
}

function clothRows(idx) {
  const rows = [];
  for (let y = 0; y < CHAR_H; y++) {
    for (let x = 0; x < CHAR_W; x++) {
      const v = idx[y * CHAR_W + x];
      if (v >= 5 && v <= 7) {
        rows.push(y);
        break;
      }
    }
  }
  return rows;
}

function styleOutfit(idx, top) {
  const rows = clothRows(idx);
  if (!rows.length) return;
  if (top === 'jacket' || top === 'uniform') {
    for (const y of rows.slice(0, 2)) {
      for (let x = 0; x < CHAR_W; x++) if (idx[y * CHAR_W + x] === 5) idx[y * CHAR_W + x] = 6;
    }
    const y = rows[Math.min(2, rows.length - 1)];
    let min = 99;
    let max = 0;
    for (let x = 0; x < CHAR_W; x++) {
      const v = idx[y * CHAR_W + x];
      if (v >= 5 && v <= 7) {
        min = Math.min(min, x);
        max = Math.max(max, x);
      }
    }
    const mid = (min + max) >> 1;
    if (idx[y * CHAR_W + mid]) idx[y * CHAR_W + mid] = 1;
    if (y + 1 < CHAR_H) {
      if (idx[(y + 1) * CHAR_W + (mid - 1)] >= 5) idx[(y + 1) * CHAR_W + (mid - 1)] = 1;
      if (idx[(y + 1) * CHAR_W + (mid + 1)] >= 5) idx[(y + 1) * CHAR_W + (mid + 1)] = 1;
    }
    if (top === 'uniform') {
      const y0 = rows[0];
      for (let x = 0; x < CHAR_W; x++) {
        if (idx[y0 * CHAR_W + x] === 6) {
          const left = idx[y0 * CHAR_W + (x - 1)];
          if (left === 1 || left === 0) idx[y0 * CHAR_W + x] = 12;
        }
      }
    }
  }
  if (top === 'overalls') {
    const y0 = rows[0];
    let min = 99;
    let max = 0;
    for (let x = 0; x < CHAR_W; x++) {
      const v = idx[y0 * CHAR_W + x];
      if (v >= 5 && v <= 7) {
        min = Math.min(min, x);
        max = Math.max(max, x);
      }
    }
    const a = min + 2;
    const b = max - 2;
    for (let i = 0; i < Math.min(4, rows.length); i++) {
      const y = rows[i];
      if (idx[y * CHAR_W + a] >= 5) idx[y * CHAR_W + a] = 6;
      if (idx[y * CHAR_W + b] >= 5) idx[y * CHAR_W + b] = 6;
    }
    const pocketY = rows[Math.min(3, rows.length - 1)];
    const mid = (min + max) >> 1;
    if (idx[pocketY * CHAR_W + mid] >= 5) idx[pocketY * CHAR_W + mid] = 7;
  }
  if (top === 'apron') {
    for (const y of rows.slice(1)) {
      let min = 99;
      let max = 0;
      for (let x = 0; x < CHAR_W; x++) {
        const v = idx[y * CHAR_W + x];
        if (v >= 5 && v <= 7) {
          min = Math.min(min, x);
          max = Math.max(max, x);
        }
      }
      const mid = (min + max) >> 1;
      for (let x = mid - 1; x <= mid + 1; x++) {
        if (idx[y * CHAR_W + x] >= 5 && idx[y * CHAR_W + x] <= 7) idx[y * CHAR_W + x] = 7;
      }
    }
  }
  if (top === 'dress') {
    for (let i = 0; i < idx.length; i++) {
      if (idx[i] === 8) idx[i] = 5;
      else if (idx[i] === 9) idx[i] = 6;
    }
    for (let y = 0; y < CHAR_H; y++) {
      const runs = [];
      let x = 0;
      while (x < CHAR_W) {
        const v = idx[y * CHAR_W + x];
        if (v === 5 || v === 6 || v === 10 || v === 11) {
          const start = x;
          while (x < CHAR_W) {
            const u = idx[y * CHAR_W + x];
            if (u === 5 || u === 6 || u === 10 || u === 11 || u === 1) x++;
            else break;
          }
          runs.push([start, x - 1]);
        } else x++;
      }
      if (runs.length >= 2) {
        const a = runs[0][1] + 1;
        const b = runs[1][0] - 1;
        for (let k = a; k <= b; k++) if (idx[y * CHAR_W + k] === 0) idx[y * CHAR_W + k] = 5;
      }
    }
  }
  if ((top === 'tee' || top === 'jacket') && rows.length > 2) {
    const y = rows[Math.min(2, rows.length - 1)];
    let min = 99;
    let max = 0;
    for (let x = 0; x < CHAR_W; x++) {
      const v = idx[y * CHAR_W + x];
      if (v >= 5 && v <= 7) {
        min = Math.min(min, x);
        max = Math.max(max, x);
      }
    }
    const pocket = min + 2;
    if (idx[y * CHAR_W + pocket] >= 5) idx[y * CHAR_W + pocket] = 6;
    if (idx[(y + 1) * CHAR_W + pocket] >= 5) idx[(y + 1) * CHAR_W + pocket] = 1;
  }
}

function paint(idx, look) {
  const skin = SKINS[look.skin] || SKINS.peach;
  const hair = HAIRS[look.hairColor] || HAIRS.cocoa;
  let top = CLOTH[look.topColor] || CLOTH.brick;
  let pants = CLOTH[look.pantsColor] || CLOTH.navy;
  if (look.top === 'uniform') {
    top = CLOTH.uniform;
    pants = CLOTH.uniform;
  }
  const hat = HATS[look.hat] || HATS.cap;
  const s = surface(CHAR_W, CHAR_H);
  const color = (v) => {
    switch (v) {
      case 1: return HEX.ink;
      case 2: return skin.base;
      case 3: return skin.shadow;
      case 4: return skin.light;
      case 5: return top.base;
      case 6: return top.shadow;
      case 7: return top.light;
      case 8: return pants.base;
      case 9: return pants.shadow;
      case 10: return BOOT.base;
      case 11: return BOOT.shadow;
      case 12: return HEX.gold;
      case 20: return hair.base;
      case 21: return hair.shadow;
      case 22: return hair.light;
      case 23: return hat.base;
      default: return null;
    }
  };
  for (let i = 0; i < idx.length; i++) {
    const hex = color(idx[i]);
    if (!hex) continue;
    const x = i % CHAR_W;
    const y = (i / CHAR_W) | 0;
    plot(s, x, y, hex);
  }
  return s;
}

function drawFace(s, eyes, mouth, face, skin) {
  const ink = HEX.ink;
  const white = HEX.paper;
  for (const [ex, ey] of eyes) {
    if (face === 'sleepy') {
      plot(s, ex, ey, ink);
      plot(s, ex + 1, ey, ink);
    } else if (face === 'glad') {
      plot(s, ex, ey, ink);
      plot(s, ex + 1, ey - 1, ink);
      plot(s, ex, ey + 1, white);
    } else if (face === 'stern') {
      plot(s, ex, ey, ink);
      plot(s, ex + 1, ey, ink);
      plot(s, ex, ey - 2, ink);
      plot(s, ex + 1, ey - 2, ink);
    } else {
      plot(s, ex, ey, white);
      plot(s, ex + 1, ey, ink);
      plot(s, ex, ey + 1, skin.shadow);
      plot(s, ex + 1, ey + 1, ink);
    }
  }
  if (eyes.length === 2) {
    const nx = ((eyes[0][0] + eyes[1][0]) >> 1) + 1;
    const ny = eyes[0][1] + 1;
    plot(s, nx, ny, skin.shadow);
  } else if (eyes.length === 1) {
    plot(s, eyes[0][0] + 2, eyes[0][1] + 1, skin.shadow);
  }
  if (!mouth) return;
  const [mx, my] = mouth;
  if (face === 'glad') {
    plot(s, mx - 1, my, ink);
    plot(s, mx + 1, my, ink);
    plot(s, mx, my + 1, HEX.rose);
  } else if (face === 'sleepy') {
    plot(s, mx, my, ink);
  } else if (face === 'stern') {
    plot(s, mx - 1, my, ink);
    plot(s, mx, my, ink);
    plot(s, mx + 1, my, ink);
  } else {
    plot(s, mx - 1, my, ink);
    plot(s, mx, my, HEX.rose);
    plot(s, mx + 1, my, ink);
  }
}

function drawExtras(s, look, eyes) {
  const ink = HEX.ink;
  if (look.extra === 'glasses' || look.extra === 'cane') {
    for (const [ex, ey] of eyes) {
      for (let y = -1; y <= 2; y++) {
        for (let x = -1; x <= 2; x++) {
          if (x === -1 || y === -1 || x === 2 || y === 2) plot(s, ex + x, ey + y, ink);
        }
      }
    }
    if (eyes.length === 2) {
      const y = eyes[0][1];
      const x0 = eyes[0][0] + 2;
      const x1 = eyes[1][0] - 1;
      for (let x = x0; x <= x1; x++) plot(s, x, y, ink);
    }
  }
  if (look.extra === 'scarf') {
    let neckY = -1;
    for (let y = 8; y < 22; y++) {
      let skin = 0;
      let cloth = 0;
      for (let x = 0; x < CHAR_W; x++) {
        const i = (y * CHAR_W + x) * 4;
        if (s.d[i + 3] === 0) continue;
        const hex = (s.d[i] << 16) | (s.d[i + 1] << 8) | s.d[i + 2];
        if (hex === parseInt(HEX.ink.slice(1), 16)) continue;
        cloth++;
      }
      if (cloth > 0 && cloth < 6) neckY = y;
    }
    if (neckY > 0) {
      for (let x = 0; x < CHAR_W; x++) {
        const i = (neckY * CHAR_W + x) * 4;
        if (s.d[i + 3] === 0) continue;
        const left = x > 0 && s.d[(neckY * CHAR_W + x - 1) * 4 + 3] === 0;
        const right = x < CHAR_W - 1 && s.d[(neckY * CHAR_W + x + 1) * 4 + 3] === 0;
        if (left || right || x % 3 === 0) plot(s, x, neckY, left || right ? HEX.roofDark : HEX.rose);
      }
      for (let x = 0; x < CHAR_W; x++) {
        if (s.d[((neckY + 1) * CHAR_W + x) * 4 + 3] !== 0) plot(s, x, neckY + 1, HEX.rose);
      }
    }
  }
  if (look.extra === 'pin') {
    let sx = 0;
    let sy = 0;
    let n = 0;
    for (let y = 14; y < 22; y++) {
      for (let x = 8; x < 16; x++) {
        if (s.d[(y * CHAR_W + x) * 4 + 3]) {
          sx += x;
          sy += y;
          n++;
        }
      }
    }
    if (n) {
      const x = (sx / n) | 0;
      const y = (sy / n) | 0;
      plot(s, x, y, HEX.plum);
      plot(s, x + 1, y, HEX.plum);
      plot(s, x, y + 1, HEX.plumDark);
      plot(s, x + 1, y + 1, HEX.gold);
    }
  }
  if (look.extra === 'cane') {
    let maxX = 0;
    let foot = 0;
    for (let y = 0; y < CHAR_H; y++) {
      for (let x = 0; x < CHAR_W; x++) {
        if (s.d[(y * CHAR_W + x) * 4 + 3]) {
          if (x > maxX) maxX = x;
          if (y > foot) foot = y;
        }
      }
    }
    const x = Math.min(CHAR_W - 1, maxX + 1);
    for (let y = 16; y <= foot; y++) plot(s, x, y, y === foot ? HEX.ink : HEX.wood);
    plot(s, x - 1, 15, HEX.ink);
    plot(s, x - 1, 16, HEX.bark);
    plot(s, x, 15, HEX.bark);
  }
}

function anchorsFrom(grid) {
  const eyes = [];
  let mouth = null;
  for (let y = 0; y < CHAR_H; y++) {
    for (let x = 0; x < CHAR_W; x++) {
      const ch = grid[y][x];
      if (ch === '*') eyes.push([x, y]);
      if (ch === '+') mouth = [x, y];
    }
  }
  eyes.sort((a, b) => a[0] - b[0]);
  return { eyes, mouth };
}

const ANCHORS = {
  south: anchorsFrom(BODIES.south[1]),
  north: anchorsFrom(BODIES.north[1]),
  east: anchorsFrom(BODIES.east[1]),
};

export function composeLook(look, dir, frame) {
  let d = dir;
  let flip = false;
  if (d === 'west') {
    d = 'east';
    flip = true;
  }
  const frames = BODIES[d] || BODIES.south;
  const grid = frames[frame] || frames[1];
  const parsed = gridToIndex(grid);
  const idx = cloneIdx(parsed);
  applyBody(idx, look.body || 'average');
  styleOutfit(idx, look.top || 'tee');
  const hair = look.hair && look.hair !== 'bald' ? HAIR[d]?.[look.hair] : null;
  stampHair(idx, hair);
  if (look.hat && look.hat !== 'none') stampHat(idx, HAT[d]?.[look.hat]);
  const painted = paint(idx, look);
  const anchors = ANCHORS[d];
  if (d !== 'north') drawFace(painted, anchors.eyes, anchors.mouth, look.face || 'open', SKINS[look.skin] || SKINS.peach);
  drawExtras(painted, look, d === 'north' ? [] : anchors.eyes);
  return flip ? mirrorSurface(painted) : painted;
}

export function getSprite(look, dir, frame) {
  const key = [
    look.body, look.skin, look.hair, look.hairColor, look.face,
    look.top, look.topColor, look.pantsColor, look.hat, look.extra,
    dir, frame,
  ].join('|');
  let s = cache.get(key);
  if (!s) {
    s = composeLook(look, dir, frame);
    cache.set(key, s);
  }
  return s;
}

export function clearSpriteCache() {
  cache.clear();
}

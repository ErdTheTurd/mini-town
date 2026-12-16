import { CHAR_H, CHAR_W } from '../const.js';

function emptyGrid() {
  return Array.from({ length: CHAR_H }, () => Array(CHAR_W).fill('.'));
}

function rowsOf(body) {
  return body.replace(/^\n/, '').replace(/\n$/, '').split('\n');
}

function stamp(grid, x, y, body) {
  const rows = rowsOf(body);
  for (let j = 0; j < rows.length; j++) {
    for (let i = 0; i < rows[j].length; i++) {
      const ch = rows[j][i];
      if (ch === '.' || ch === ' ') continue;
      const X = x + i;
      const Y = y + j;
      if (X < 0 || Y < 0 || X >= CHAR_W || Y >= CHAR_H) {
        throw new Error(`stamp out of bounds ${X},${Y} (${ch})`);
      }
      grid[Y][X] = ch;
    }
  }
}

function clone(grid) {
  return grid.map((row) => row.slice());
}

const SOUTH_HEAD = `
...oooooo...
..osllllso..
.osssssssso.
.os*sss*sso.
.osssssssso.
.osss+sssso.
..osssssso..
...oooooo...
....o..o....
`;

const NORTH_HEAD = `
...oooooo...
..osllllso..
.osssssssso.
.osssssssso.
.osssssssso.
.osssssssso.
..osssssso..
...oooooo...
....o..o....
`;

const EAST_HEAD = `
...oooooo...
..osllllso..
..ossssssoo.
..osss*sso..
..osssssso..
...oss+so...
....osso....
.....oo.....
......o.....
`;

const SOUTH_PASS = `
..ooccccccoo..
.ooccccccccco.
.occcLLccccco.
.ooccccccccco.
..ooccccccoo..
...ooppppoo...
...op.pp.po...
...op.PP.Po...
...op.pp.po...
...ob.bb.bo...
...ob.bb.bo...
....o.oo.o....
`;

const SOUTH_A = `
..oo.cccccc.co..
.o..cccccccc..o.
.o..cccccccc...o
..o.occcccco...o
....oocccco.....
....oppo...oppo.
....oppo...oppo.
....obbo...oPPo.
....ooo.....bbo.
..........oo....
`;

const SOUTH_B = `
..oc.cccccc.oo..
.o..cccccccc..o.
o...cccccccc..o.
o...occcccco.o..
.....occccoo....
.oppo...oppo....
.oppo...oppo....
.oPPo...obbo....
.obb.....ooo....
....oo..........
`;

const NORTH_PASS = `
..ooccccccoo..
.ooccccccccco.
.occcccccccco.
.ooccccccccco.
..ooccccccoo..
...ooppppoo...
...op.pp.po...
...op.pp.po...
...op.pp.po...
...ob.bb.bo...
...ob.bb.bo...
....o.oo.o....
`;

const NORTH_A = `
..oo.cccccc.co..
.o..cccccccc..o.
.o..cccccccc...o
..o.occcccco...o
....oocccco.....
....oppo...oppo.
....oppo...oppo.
....obbo...obbo.
....ooo.....bbo.
..........oo....
`;

const NORTH_B = `
..oc.cccccc.oo..
.o..cccccccc..o.
o...cccccccc..o.
o...occcccco.o..
.....occccoo....
.oppo...oppo....
.oppo...oppo....
.obbo...obbo....
.obb.....ooo....
....oo..........
`;

const EAST_PASS = `
....oocco.....
...occccco....
...ocLccco....
...occccco....
....occco.....
....opppo.....
....op.po.....
....op.po.....
....ob.bo.....
....ob.bo.....
.....o.o......
`;

const EAST_A = `
.....oocco....
....occccco...
...ooccccco...
....ocLccco..o
.....occco...o
....oppo..oppo
....oppo..op.o
....obbo..obbo
.....oo....bbo
...........oo.
`;

const EAST_B = `
....oocco.....
...occccco....
o..occccco....
o...ocLccco...
o....occco....
oppo..oppo....
o.po..oppo....
obbo..obbo....
obb....oo.....
.oo...........
`;

function build(head, headX, headY, body, bodyX, bodyY) {
  const grid = emptyGrid();
  stamp(grid, headX, headY, head);
  stamp(grid, bodyX, bodyY, body);
  return grid;
}

export const BODIES = {
  south: [
    build(SOUTH_HEAD, 6, 5, SOUTH_A, 4, 15),
    build(SOUTH_HEAD, 6, 5, SOUTH_PASS, 5, 15),
    build(SOUTH_HEAD, 6, 5, SOUTH_B, 4, 15),
  ],
  north: [
    build(NORTH_HEAD, 6, 5, NORTH_A, 4, 15),
    build(NORTH_HEAD, 6, 5, NORTH_PASS, 5, 15),
    build(NORTH_HEAD, 6, 5, NORTH_B, 4, 15),
  ],
  east: [
    build(EAST_HEAD, 6, 5, EAST_A, 5, 15),
    build(EAST_HEAD, 6, 5, EAST_PASS, 6, 15),
    build(EAST_HEAD, 6, 5, EAST_B, 4, 15),
  ],
};

function hair(body) {
  return rowsOf(body);
}

/** Hair overlays. Transparent dots stay empty. Cut row is where hair stops covering the shirt. */
export const HAIR = {
  south: {
    short: { x: 5, y: 3, cut: 14, rows: hair(`
..oooooooo..
.oYYYYYYYYo.
oYhhhhhhhhYo
oYhhhhhhhhYo
.ohhhhhhhho.
..oooooooo..
`) },
    bob: { x: 4, y: 3, cut: 16, rows: hair(`
...oooooooo...
..oYYYYYYYYYo.
.oYhhhhhhhhhYo
.ohhhhhhhhhhho
ohh........hho
oh..........ho
o............o
`) },
    tail: { x: 5, y: 3, cut: 14, rows: hair(`
..oooooooo..
.oYYYYYYYYo.
oYhhhhhhhhYo
.ohhhhhhhho.
..oooooooo..
...........o
...........H
...........h
...........o
`) },
    curls: { x: 4, y: 3, cut: 14, rows: hair(`
....oooooo....
...oYYYYYYo...
..oYhYhYhhYo..
.oYhhhhhhhhYo.
oYhhhhhhhhhhYo
.oohhhhhhhhho.
..oooooooooo..
`) },
    buzz: { x: 6, y: 4, cut: 12, rows: hair(`
..oooooooo..
.oYhHhHhHYo.
.oooooooooo.
`) },
    long: { x: 4, y: 3, cut: 15, rows: hair(`
...oooooooo...
..oYYYYYYYYYo.
.oYhhhhhhhhhYo
.ohhhhhhhhhhho
oh..........ho
o............o
o............o
o............o
H............H
o............o
`) },
    side: { x: 5, y: 3, cut: 14, rows: hair(`
..oooooooo..
.oYYY.hhhYo.
oYhhh.hhhhYo
oYhhh.hhhhYo
.ohhh.hhhho.
..ooo.oooo..
`) },
  },
  north: {
    short: { x: 5, y: 3, cut: 16, rows: hair(`
..oooooooo..
.oYYYYYYYYo.
oYhhhhhhhhYo
oYhhhhhhhhYo
oHhhhhhhhhHo
.ohhhhhhhho.
..oooooooo..
`) },
    bob: { x: 4, y: 3, cut: 18, rows: hair(`
...oooooooo...
..oYYYYYYYYYo.
.oYhhhhhhhhhYo
oYhhhhhhhhhhhYo
ohhhhhhhhhhhhho
ohhhhhhhhhhhhho
.oooooooooooo.
`) },
    tail: { x: 5, y: 3, cut: 16, rows: hair(`
..oooooooo..
.oYYYYYYYYo.
oYhhhhhhhhYo
oHhhhhhhhhHo
.oooooooooHo
..........oh
..........oh
...........o
`) },
    curls: { x: 3, y: 2, cut: 16, rows: hair(`
.oo..oo..oo..o.
oYYoYYoYYoYYoo.
oYhYhYhYhYhhYo.
oYhhhhhhhhhhYo.
ohhhhhhhhhhhhho
.ooooooooooooo.
`) },
    buzz: { x: 6, y: 4, cut: 13, rows: hair(`
..oooooooo..
.oYhHhHhHYo.
.oHhhhhhhHo.
..oooooooo..
`) },
    long: { x: 3, y: 3, cut: 16, rows: hair(`
..oooooooooo..
.oYYYYYYYYYYo.
oYhhhhhhhhhhhYo
ohhhhhhhhhhhhho
oh..........hho
o............oo
o............o.
H............H.
o............o.
`) },
    side: { x: 5, y: 3, cut: 16, rows: hair(`
..oooooooo..
.oYYYYhhhYo.
oYhhhhhhhYo.
oHhhhhhhhHo.
oHhhhhhhhHo.
.oooooooooo.
`) },
  },
  east: {
    short: { x: 6, y: 3, cut: 14, rows: hair(`
...oooooo...
..oYYYYYYo..
.oYhhhhhhYo.
.oHhhhhhhho.
..oooooooo..
`) },
    bob: { x: 5, y: 3, cut: 16, rows: hair(`
....oooooo....
...oYYYYYYo...
..oYhhhhhhYo..
..oHhhhhhhhho.
..ohhhhhhhho..
...oooooooo...
`) },
    tail: { x: 5, y: 3, cut: 14, rows: hair(`
....oooooo..o.
...oYYYYYYo.H.
..oYhhhhhhYoho
..oHhhhhhhhoo.
...ooooooo....
`) },
    curls: { x: 4, y: 2, cut: 14, rows: hair(`
..oo.oo.ooo...
.oYYoYYhYYo...
oYhYhhhhhhYo..
.oHhhhhhhhhho.
..oooooooooo..
`) },
    buzz: { x: 7, y: 4, cut: 12, rows: hair(`
...oooooo...
..oYhHhHYo..
...oooooo...
`) },
    long: { x: 4, y: 3, cut: 14, rows: hair(`
....oooooo....
...oYYYYYYo...
..oYhhhhhhYo..
..oHhhhhhhhho.
...ohhhhhhho..
....o......o..
....H......o..
....o.........
`) },
    side: { x: 6, y: 3, cut: 14, rows: hair(`
...ooooooo..
..oYYY.hhYo.
.oYhhh.hhhYo
.oHhhh.hhhho
..oooo.oooo.
`) },
  },
};

export const HAT = {
  south: {
    cap: { x: 5, y: 2, rows: hair(`
....oooooo....
...oLLLLLLo...
..oLLLLLLLLo..
..oLLLLoLLLo..
...oooooooo...
......oo......
`) },
    brim: { x: 3, y: 3, rows: hair(`
......oooo......
.....oLLLLo.....
...ooLLLLLLLoo..
..oLLLLLLLLLLLo.
..ooooooooooooo.
`) },
    bow: { x: 15, y: 8, rows: hair(`
.o.o.
oLLLo
.o.o.
`) },
    duty: { x: 5, y: 2, rows: hair(`
....oooooo....
...oLLLLLLo...
..oLLLgLLLLo..
..oLLLLLLLLo..
...oooooooo...
.....oooo.....
`) },
  },
  north: {
    cap: { x: 5, y: 2, rows: hair(`
....oooooo....
...oLLLLLLo...
..oLLLLLLLLo..
...oooooooo...
`) },
    brim: { x: 3, y: 3, rows: hair(`
......oooo......
.....oLLLLo.....
...ooLLLLLLLoo..
..ooooooooooooo.
`) },
    bow: { x: 4, y: 8, rows: hair(`
.o.o.
oLLLo
.o.o.
`) },
    duty: { x: 5, y: 2, rows: hair(`
....oooooo....
...oLLLLLLo...
..oLLLLLLLLo..
...oooooooo...
`) },
  },
  east: {
    cap: { x: 6, y: 2, rows: hair(`
.....oooo.....
....oLLLLo....
...oLLLLLLo...
...oooooooo...
.......oo.....
`) },
    brim: { x: 3, y: 4, rows: hair(`
.......oooo.....
......oLLLLo....
....ooLLLLLLoo..
...oooooooooooo.
`) },
    bow: { x: 6, y: 7, rows: hair(`
o.o
LLL
o.o
`) },
    duty: { x: 6, y: 2, rows: hair(`
.....oooo.....
....oLLLLo....
...oLLgLLLo...
...ooooooo....
......ooo.....
`) },
  },
};

const LETTER = {
  o: 1,
  s: 2,
  S: 3,
  l: 4,
  c: 5,
  C: 6,
  L: 7,
  p: 8,
  P: 9,
  b: 10,
  B: 11,
  g: 12,
  h: 20,
  H: 21,
  Y: 22,
};

export function gridToIndex(grid) {
  const idx = new Uint8Array(CHAR_W * CHAR_H);
  const eyes = [];
  let mouth = null;
  for (let y = 0; y < CHAR_H; y++) {
    for (let x = 0; x < CHAR_W; x++) {
      let ch = grid[y][x];
      if (ch === '*') {
        eyes.push([x, y]);
        ch = 's';
      } else if (ch === '+') {
        mouth = [x, y];
        ch = 's';
      }
      idx[y * CHAR_W + x] = LETTER[ch] || 0;
    }
  }
  eyes.sort((a, b) => a[0] - b[0]);
  return { idx, eyes, mouth };
}

export function stampHair(idx, spec) {
  if (!spec) return;
  const rows = spec.rows;
  for (let j = 0; j < rows.length; j++) {
    for (let i = 0; i < rows[j].length; i++) {
      const ch = rows[j][i];
      if (ch === '.' || ch === ' ') continue;
      const x = spec.x + i;
      const y = spec.y + j;
      if (x < 0 || y < 0 || x >= CHAR_W || y >= CHAR_H) continue;
      const i0 = y * CHAR_W + x;
      const existing = idx[i0];
      const cloth = existing >= 5 && existing <= 11;
      if (cloth) continue;
      if (y >= spec.cut && existing !== 0) continue;
      idx[i0] = LETTER[ch] || 0;
    }
  }
}

const HAT_LETTER = { o: 1, L: 23, g: 12 };

export function stampHat(idx, spec) {
  if (!spec) return;
  const rows = spec.rows;
  for (let j = 0; j < rows.length; j++) {
    for (let i = 0; i < rows[j].length; i++) {
      const ch = rows[j][i];
      if (ch === '.' || ch === ' ') continue;
      const x = spec.x + i;
      const y = spec.y + j;
      if (x < 0 || y < 0 || x >= CHAR_W || y >= CHAR_H) continue;
      idx[y * CHAR_W + x] = HAT_LETTER[ch] || LETTER[ch] || 0;
    }
  }
}

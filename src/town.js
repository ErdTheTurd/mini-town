import { HEX } from './palette.js';

export const MAP_W = 36;
export const MAP_H = 32;

export const T = {
  GRASS: 1,
  PATH: 2,
  WATER: 3,
  WOOD: 4,
  DIRT: 5,
  FENCE: 6,
};

const ground = new Uint8Array(MAP_W * MAP_H);

function set(x, y, t) {
  if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return;
  ground[y * MAP_W + x] = t;
}

export function tileAt(x, y) {
  if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return 0;
  return ground[y * MAP_W + x];
}

function fill(x0, y0, x1, y1, t) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, t);
}

for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) set(x, y, T.GRASS);

fill(2, 9, 32, 10, T.PATH);
fill(16, 6, 17, 28, T.PATH);
fill(2, 16, 32, 17, T.PATH);
fill(2, 24, 32, 25, T.PATH);
fill(16, 23, 32, 23, T.PATH);
fill(18, 11, 24, 15, T.PATH);

for (let y = 8; y <= 28; y++) {
  set(33, y, T.WATER);
  set(34, y, T.WATER);
}
for (const y of [9, 10, 16, 17, 23, 24, 25]) {
  set(33, y, T.WOOD);
  set(34, y, T.WOOD);
}

for (let y = 2; y <= 6; y++) {
  set(12, y, T.FENCE);
  set(19, y, T.FENCE);
}
for (let x = 13; x <= 18; x++) set(x, 1, T.FENCE);
set(13, 6, T.FENCE);
set(14, 6, T.FENCE);
set(17, 6, T.FENCE);
set(18, 6, T.FENCE);

const CREAM = { wallL: HEX.cream, wallR: HEX.creamShade, roof: HEX.roof, roofHi: HEX.roofLight, wallEdge: HEX.creamShade };
const WOOD = { wallL: HEX.wood, wallR: HEX.bark, roof: HEX.roof, roofHi: HEX.roofLight };
const STONE = { wallL: HEX.stone, wallR: HEX.stoneDark, roof: HEX.stoneDark, roofHi: HEX.stone };

export const BUILDINGS = [
  {
    id: 'fort', name: 'Fort Bramble', x: 13, y: 2, w: 6, d: 4, door: 3,
    wallH: 34, rise: 0, roof: 'flat', style: 'stone', battlement: true,
    colors: { wallL: HEX.uniform, wallR: HEX.uniformDark, roof: HEX.stoneDark, roofHi: HEX.stone },
    sign: 'FORT', flag: { x: 5.2, y: 0.5 },
    job: 'drill', npc: 'moss',
  },
  {
    id: 'bank', name: "Parch & Co.", x: 2, y: 6, w: 4, d: 3, door: 1,
    wallH: 32, rise: 0, roof: 'flat', style: 'stone',
    colors: { wallL: HEX.cream, wallR: HEX.creamShade, roof: HEX.stone, roofHi: HEX.stone },
    sign: 'BANK', job: 'bank', npc: 'willa',
  },
  {
    id: 'shop', name: "Kip's Goods", x: 7, y: 6, w: 3, d: 3, door: 1,
    wallH: 28, rise: 10, roof: 'gable', style: 'wood',
    colors: WOOD, awning: [HEX.gold, HEX.roof], sign: 'GOODS', job: 'shop', npc: 'kip',
  },
  {
    id: 'school', name: 'Oddment School', x: 11, y: 6, w: 4, d: 3, door: 1,
    wallH: 30, rise: 12, roof: 'tower', style: 'plaster',
    colors: CREAM, sign: 'SCHOOL', job: 'school', npc: 'teacher',
  },
  {
    id: 'diner', name: "Nell's Counter", x: 20, y: 6, w: 4, d: 3, door: 1,
    wallH: 26, rise: 8, roof: 'gable', style: 'plaster',
    colors: { wallL: HEX.cream, wallR: HEX.rose, roof: HEX.roof, roofHi: HEX.roofLight },
    awning: [HEX.rose, HEX.paper], sign: 'DINER', job: 'diner', npc: 'nell',
  },
  {
    id: 'clinic', name: 'Ives Clinic', x: 26, y: 6, w: 4, d: 3, door: 1,
    wallH: 30, rise: 0, roof: 'flat', style: 'plaster',
    colors: { wallL: HEX.paper, wallR: HEX.cream, roof: HEX.water, roofHi: HEX.waterLight },
    sign: 'CLINIC', cross: true, job: 'clinic', npc: 'doc',
  },
  {
    id: 'station', name: 'Station House', x: 26, y: 13, w: 4, d: 3, door: 1,
    wallH: 30, rise: 8, roof: 'gable', style: 'brick',
    colors: { wallL: HEX.roof, wallR: HEX.roofDark, roof: HEX.inksoft, roofHi: HEX.stoneDark },
    sign: 'STATION', job: 'station', npc: 'chief',
  },
  {
    id: 'factory', name: 'Flick Works', x: 22, y: 19, w: 6, d: 4, door: 2,
    wallH: 36, rise: 10, roof: 'saw', style: 'brick',
    colors: { wallL: HEX.stone, wallR: HEX.stoneDark, roof: HEX.plumDark, roofHi: HEX.plum },
    sign: 'FLICK', stacks: [{ x: 1.1, y: 0.6 }, { x: 3.6, y: 1.4 }],
    job: 'factory', npc: 'hob',
  },
  {
    id: 'home', name: 'Lamp Lane', x: 3, y: 21, w: 3, d: 3, door: 1,
    wallH: 24, rise: 10, roof: 'gable', style: 'wood', colors: WOOD,
    sign: 'HOME', job: 'home',
  },
  {
    id: 'hale', name: 'Hale Cottage', x: 8, y: 21, w: 3, d: 3, door: 1,
    wallH: 26, rise: 11, roof: 'gable', style: 'plaster', colors: CREAM,
    chimney: true, sign: 'HALE',
  },
  {
    id: 'briar', name: 'Briar House', x: 12, y: 21, w: 3, d: 3, door: 1,
    wallH: 28, rise: 12, roof: 'gable', style: 'wood', colors: WOOD,
    chimney: true, sign: 'BRIAR',
  },
];

export const DEEDS = ['hale', 'shop', 'school', 'diner', 'station'];

export const WELL = { x: 18, y: 12 };
export const BOARD = { x: 22, y: 13, name: 'Town board' };
export const CREEK = { x: 31, y: 21, name: 'East Creek' };
export const GROVE = { x: 30, y: 26, name: 'Wick Grove' };

export function buildingById(id) {
  return BUILDINGS.find((b) => b.id === id) || null;
}

export function buildingAt(tx, ty) {
  for (const b of BUILDINGS) {
    if (tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.d) return b;
  }
  return null;
}

export function doorOf(b) {
  return { x: b.x + b.door, y: b.y + b.d, id: b.id, name: b.name, job: b.job || null };
}

for (let y = 18; y <= 23; y++) {
  for (let x = 21; x <= 29; x++) {
    if (tileAt(x, y) === T.GRASS && !buildingAt(x, y)) set(x, y, T.DIRT);
  }
}

export const TREES = [];

function tryTree(x, y, tough) {
  if (tileAt(x, y) !== T.GRASS && tileAt(x, y) !== T.DIRT) return;
  if (buildingAt(x, y)) return;
  if (x === WELL.x && y === WELL.y) return;
  if (x === BOARD.x && y === BOARD.y) return;
  if (x === CREEK.x && y === CREEK.y) return;
  if (x === GROVE.x && y === GROVE.y) return;
  TREES.push({ x, y, tough });
}

for (let y = 0; y < MAP_H; y++) {
  for (let x = 0; x < MAP_W; x++) {
    if (x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1) tryTree(x, y, 0);
  }
}
const PARK = [[4, 12], [5, 14], [4, 18], [9, 18], [15, 20], [6, 27], [10, 28], [21, 27], [30, 4], [31, 5], [8, 4], [22, 4]];
for (const [x, y] of PARK) tryTree(x, y, 0);
for (let y = 18; y <= 27; y++) {
  for (let x = 29; x <= 32; x++) tryTree(x, y, y < 23 ? 35 : 70);
}

export const LAMPS = [];
const LAMP_SPOTS = [
  [5, 11], [10, 11], [15, 11], [27, 11], [31, 11],
  [4, 18], [9, 18], [15, 15], [30, 18], [8, 15],
  [5, 26], [10, 26], [15, 26], [20, 26], [28, 26],
  [14, 8], [20, 18], [25, 11],
];
for (const [x, y] of LAMP_SPOTS) {
  const t = tileAt(x, y);
  if ((t === T.GRASS || t === T.PATH || t === T.DIRT) && !buildingAt(x, y)) LAMPS.push({ x, y });
}

export const STANDS = [
  { id: 'willa', name: 'Willa Greer', look: 'willa', x: 6.5, y: 9.5, place: 'bank' },
  { id: 'kip', name: 'Kip Adeyemi', look: 'kip', x: 10.5, y: 9.5, place: 'shop' },
  { id: 'teacher', name: 'Nia Pell', look: 'teacher', x: 15.2, y: 9.5, place: 'school' },
  { id: 'nell', name: 'Nell Voss', look: 'nell', x: 19.2, y: 9.5, place: 'diner' },
  { id: 'doc', name: 'Doc Ives', look: 'doc', x: 25.2, y: 9.5, place: 'clinic' },
  { id: 'chief', name: 'Chief Ade', look: 'chief', x: 25.2, y: 16.5, place: 'station' },
  { id: 'moss', name: 'Sgt. Moss', look: 'moss', x: 15.4, y: 7.5, place: 'fort' },
  { id: 'hob', name: 'Hob Kettle', look: 'hob', x: 27.4, y: 23.5, place: 'factory' },
];

export function isStump(tree, pollution) {
  return tree.tough > 0 && pollution >= tree.tough;
}

export function blockedTile(tx, ty, pollution = 0) {
  if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return true;
  const t = tileAt(tx, ty);
  if (t === 0 || t === T.WATER || t === T.FENCE) return true;
  if (buildingAt(tx, ty)) return true;
  if (tx === WELL.x && ty === WELL.y) return true;
  for (const tree of TREES) {
    if (tree.x === tx && tree.y === ty && !isStump(tree, pollution)) return true;
  }
  return false;
}

export function validateTown() {
  const problems = [];
  for (let i = 0; i < BUILDINGS.length; i++) {
    const a = BUILDINGS[i];
    if (a.x < 1 || a.y < 1 || a.x + a.w >= MAP_W - 1 || a.y + a.d >= MAP_H - 1) {
      problems.push(a.id + ' out of bounds');
    }
    for (let j = i + 1; j < BUILDINGS.length; j++) {
      const b = BUILDINGS[j];
      const sep = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.d <= b.y || b.y + b.d <= a.y;
      if (!sep) problems.push(a.id + ' overlaps ' + b.id);
    }
    const door = doorOf(a);
    if (blockedTile(door.x, door.y, 0)) problems.push(a.id + ' door blocked at ' + door.x + ',' + door.y);
    if (tileAt(door.x, door.y) === T.FENCE || tileAt(door.x, door.y) === T.WATER) {
      problems.push(a.id + ' door not walkable');
    }
  }
  for (const s of STANDS) {
    const tx = Math.floor(s.x);
    const ty = Math.floor(s.y);
    if (blockedTile(tx, ty, 0)) problems.push(s.id + ' stands in a wall at ' + tx + ',' + ty);
  }
  for (const spot of [WELL, BOARD, CREEK, GROVE]) {
    if (spot !== WELL && blockedTile(spot.x, spot.y, 100)) problems.push(spot.name + ' blocked');
  }
  if (problems.length) throw new Error(problems.join('\n'));
}

export function placeName(id) {
  return buildingById(id)?.name || id;
}

export function homeVisual(def, state) {
  const level = state?.house || 0;
  const lien = !!state?.lien;
  if (level <= 0) {
    return { ...def, wallH: 24, rise: 10, chimney: false, style: 'wood', colors: WOOD, sign: 'HOME', lien };
  }
  if (level === 1) {
    return {
      ...def, wallH: 30, rise: 12, chimney: true, style: 'plaster',
      colors: { wallL: HEX.cream, wallR: HEX.creamShade, roof: HEX.roof, roofHi: HEX.roofLight },
      sign: 'HOME', lien,
    };
  }
  return {
    ...def, wallH: 44, rise: 14, chimney: true, style: 'plaster',
    colors: { wallL: HEX.paper, wallR: HEX.cream, roof: HEX.roofDark, roofHi: HEX.roof },
    sign: 'HOME', lien,
  };
}

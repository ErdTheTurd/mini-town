import { composeLook } from '../src/character.js';
import { getBuildingSprite } from '../src/buildings.js';
import { surface } from '../src/draw.js';
import { drawText } from '../src/font.js';
import { DEFAULT_LOOK, LOOKS } from '../src/looks.js';
import { HEX } from '../src/palette.js';
import { BUILDINGS, homeVisual, validateTown } from '../src/town.js';
import { writePNG } from './png.mjs';

validateTown();
const dirs = ['south', 'north', 'east', 'west'];
for (const dir of dirs) {
  for (const frame of [0, 1, 2]) {
    composeLook(DEFAULT_LOOK, dir, frame);
    for (const look of Object.values(LOOKS)) composeLook(look, dir, frame);
  }
}
for (const b of BUILDINGS) {
  getBuildingSprite(b, false);
  getBuildingSprite(b, true);
}
const home = BUILDINGS.find((b) => b.id === 'home');
getBuildingSprite(homeVisual(home, { house: 0, lien: false }), false);
getBuildingSprite(homeVisual(home, { house: 2, lien: true }), true);
const s = surface(220, 24);
drawText(s, 'Mini Town $12 Snibbit', 1, 2, HEX.ink, 1);
writePNG('public/favicon.png', 16, 16, favicon().d);
console.log('selfcheck ok', BUILDINGS.length, 'buildings');

function favicon() {
  const icon = surface(16, 16);
  const px = (x, y, hex) => {
    const n = parseInt(hex.slice(1), 16);
    const i = (y * 16 + x) * 4;
    icon.d[i] = (n >> 16) & 255;
    icon.d[i + 1] = (n >> 8) & 255;
    icon.d[i + 2] = n & 255;
    icon.d[i + 3] = 255;
  };
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, HEX.skyNight);
  for (let x = 2; x < 14; x++) px(x, 6, HEX.roof);
  for (let y = 7; y < 14; y++) for (let x = 4; x < 12; x++) px(x, y, HEX.cream);
  for (let y = 9; y < 14; y++) px(7, y, HEX.bark);
  px(8, yDoor(11), HEX.gold);
  px(5, 8, HEX.inksoft);
  px(10, 8, HEX.lamp);
  return icon;
}

function yDoor(y) { return y; }

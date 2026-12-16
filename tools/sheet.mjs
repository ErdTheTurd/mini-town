import { blit, surface } from '../src/draw.js';
import { drawText } from '../src/font.js';
import { HEX } from '../src/palette.js';
import { getSprite } from '../src/character.js';
import { DEFAULT_LOOK, LOOKS } from '../src/looks.js';
import { getBuildingSprite } from '../src/buildings.js';
import { BUILDINGS } from '../src/town.js';
import { game, setState } from '../src/game.js';
import { enterCreator, renderCreator } from '../src/creator.js';
import { renderTitle } from '../src/title.js';
import { renderTown, syncCamera } from '../src/world.js';
import { renderJob, startJob } from '../src/jobs.js';
import { newLife } from '../src/state.js';
import { scaleNearest, writePNG } from './png.mjs';

function sheetChars() {
  const looks = [
    { ...DEFAULT_LOOK, name: 'default' },
    ...Object.entries(LOOKS).map(([name, look]) => ({ ...look, name })),
  ];
  const dirs = ['south', 'east', 'north', 'west'];
  const s = surface(dirs.length * 4 * 28 + 80, looks.length * 48 + 30);
  for (let i = 0; i < s.d.length; i += 4) {
    s.d[i] = 0xf3; s.d[i + 1] = 0xea; s.d[i + 2] = 0xd7; s.d[i + 3] = 255;
  }
  drawText(s, 'Pebble font: Mini Town, Edwin Parch, Juno Flick, Snibbit $12', 4, 2, HEX.ink, 1);
  looks.forEach((look, row) => {
    drawText(s, look.name || 'you', 2, 18 + row * 48, HEX.ink, 1);
    dirs.forEach((dir, di) => {
      for (let f = 0; f < 3; f++) {
        const spr = getSprite(look, dir, f);
        blit(s, spr, 70 + (di * 3 + f) * 28, 14 + row * 48, 1);
      }
    });
  });
  const scaled = scaleNearest(s.d, s.w, s.h, 3);
  writePNG('/tmp/minitown-chars.png', scaled.w, scaled.h, scaled.d);
}

function sheetBuildings() {
  const sprites = BUILDINGS.map((b) => ({ b, s: getBuildingSprite(b, false) }));
  const w = sprites.reduce((m, it) => Math.max(m, it.s.w), 0);
  const h = sprites.reduce((sum, it) => sum + it.s.h + 12, 20);
  const s = surface(w + 80, h);
  for (let i = 0; i < s.d.length; i += 4) {
    s.d[i] = 0xc5; s.d[i + 1] = 0xe0; s.d[i + 2] = 0xe6; s.d[i + 3] = 255;
  }
  let y = 8;
  for (const it of sprites) {
    drawText(s, it.b.name, 4, y, HEX.ink, 1);
    blit(s, it.s, 90, y, 1);
    y += it.s.h + 8;
  }
  const scaled = scaleNearest(s.d, s.w, s.h, 2);
  writePNG('/tmp/minitown-buildings.png', scaled.w, scaled.h, scaled.d);
}

function screen(name, draw) {
  const s = surface(480, 270);
  draw(s);
  const scaled = scaleNearest(s.d, s.w, s.h, 2);
  writePNG(`/tmp/minitown-${name}.png`, scaled.w, scaled.h, scaled.d);
}

sheetChars();
sheetBuildings();
game.anim = 2.2;
screen('title', (s) => renderTitle(s, true, 'Ada'));
setState(null);
enterCreator();
game.draft = { ...DEFAULT_LOOK, hair: 'curls', hairColor: 'honey', top: 'jacket', topColor: 'plum', face: 'glad' };
game.nameBuf = 'Wren';
game.anim = 1.2;
screen('creator', (s) => renderCreator(s));
const life = newLife({ ...DEFAULT_LOOK, hair: 'bob', hairColor: 'auburn', top: 'jacket', hat: 'cap' }, 'Wren');
life.x = 16.5;
life.y = 12.5;
life.money = 48;
life.hour = 10.5;
setState(life);
syncCamera();
screen('town', (s) => renderTown(s));
startJob('diner', life);
screen('job', (s) => renderJob(s));
console.log('sheets written');

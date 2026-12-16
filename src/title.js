import { VIEW_H, VIEW_W } from './const.js';
import { blip } from './audio.js';
import { game } from './game.js';
import { input, wasPressed } from './input.js';
import { HEX } from './palette.js';
import { cameraOn } from './project.js';
import { renderWorld } from './render.js';
import { townActors } from './sim.js';
import { measureText } from './font.js';
import { button, label, panel, wrapped } from './ui.js';

const DEMO = {
  hour: 14,
  pollution: 12,
  house: 1,
  lien: false,
  parchHold: [],
  filter: false,
  loan: null,
  blockBuy: false,
  peace: false,
  name: 'Pebble',
  rank: 0,
  day: 1,
  money: 0,
};

export function updateTitle(hasSave) {
  const buttons = hasSave ? ['new', 'continue'] : ['new'];
  if (wasPressed('up', 'w')) game.titlePick = (game.titlePick + buttons.length - 1) % buttons.length;
  if (wasPressed('down', 's')) game.titlePick = (game.titlePick + 1) % buttons.length;
  if (wasPressed('enter', 'space')) return buttons[game.titlePick] || 'new';
  if (input.clicked) {
    if (input.mouseY >= 168 && input.mouseY < 200 && input.mouseX >= 150 && input.mouseX < 330) return 'new';
    if (hasSave && input.mouseY >= 206 && input.mouseY < 238 && input.mouseX >= 150 && input.mouseX < 330) return 'continue';
  }
  return null;
}

export function renderTitle(surf, hasSave, saveName) {
  const cam = cameraOn(20.5, 12.5, VIEW_W, VIEW_H);
  const actors = townActors(DEMO, game.anim);
  renderWorld(surf, { state: DEMO, cam, anim: game.anim, actors });
  panel(surf, 90, 18, 300, 78, HEX.cream);
  const title = 'MINI TOWN';
  label(surf, title, 90 + Math.floor((300 - measureText(title, 3)) / 2), 28, HEX.ink, 3);
  const sub = 'PEBBLE END';
  label(surf, sub, 90 + Math.floor((300 - measureText(sub, 1)) / 2), 62, HEX.goldDark, 1);
  wrapped(surf, 'A small town, a loud factory, a quieter bank.', 110, 78, 270, HEX.inksoft, 1);
  button(surf, 150, 168, 180, 32, 'New life', 'new');
  if (hasSave) button(surf, 150, 206, 180, 32, `Continue  ${saveName}`, 'continue');
  panel(surf, 108, 244, 264, 18, HEX.cream);
  label(surf, 'WASD move    E use    mouse too', 120, 248, HEX.ink, 1);
}

import { FOOT_X, FOOT_Y } from './const.js';
import { getSprite } from './character.js';
import { blit, fillRect } from './draw.js';
import { LOOKS } from './looks.js';
import { HEX } from './palette.js';
import {
  EXTRA_LABEL, HAT_LABEL, HOUSE_LEVELS, SHOP, TOP_LABEL,
  buyShopItem, contestDeed, dye, fileStay, fundFilter, buySnibbit,
  cycleOwned, interiorNpc, isOpen, repayLoan, takeLoan, upgradeHouse,
} from './sim.js';
import { buildingById } from './town.js';
import { measureText } from './font.js';
import { button, label, panel, wrapped } from './ui.js';
import { game, state } from './game.js';
import { blip } from './audio.js';

const ROOM = {
  bank: HEX.stone,
  shop: HEX.wood,
  school: HEX.creamShade,
  diner: HEX.rose,
  clinic: HEX.paper,
  station: HEX.roof,
  factory: HEX.plum,
  fort: HEX.uniform,
  home: HEX.wood,
};

const MINI = new Set(['diner', 'bank', 'clinic', 'school', 'station', 'factory', 'drill']);

export function renderInterior(surf) {
  const place = buildingById(game.place);
  if (!place) return;
  const wall = ROOM[place.id] || HEX.cream;
  fillRect(surf, 0, 0, 480, 270, wall);
  fillRect(surf, 0, 168, 480, 102, HEX.path);
  for (let y = 176; y < 268; y += 8) fillRect(surf, 0, y, 480, 1, HEX.pathShade);
  fillRect(surf, 0, 168, 480, 2, HEX.ink);
  fillRect(surf, 190, 148, 90, 20, HEX.roofDark);
  fillRect(surf, 196, 152, 78, 8, HEX.bark);
  fillRect(surf, 210, 36, 40, 30, HEX.cream);
  fillRect(surf, 210, 36, 40, 1, HEX.ink);
  fillRect(surf, 210, 65, 40, 1, HEX.ink);
  fillRect(surf, 210, 36, 1, 30, HEX.ink);
  fillRect(surf, 249, 36, 1, 30, HEX.ink);
  fillRect(surf, 214, 42, 14, 10, HEX.grass);
  fillRect(surf, 230, 42, 14, 10, HEX.water);
  fillRect(surf, 36, 28, 70, 48, isNightish() ? HEX.lamp : HEX.waterLight);
  fillRect(surf, 36, 28, 70, 1, HEX.ink);
  fillRect(surf, 36, 75, 70, 1, HEX.ink);
  fillRect(surf, 36, 28, 1, 48, HEX.ink);
  fillRect(surf, 105, 28, 1, 48, HEX.ink);
  fillRect(surf, 70, 28, 1, 48, HEX.ink);
  fillRect(surf, 36, 50, 70, 1, HEX.ink);
  fillRect(surf, 150, 150, 70, 18, HEX.roofDark);
  if (!game.modal) {
    panel(surf, 130, 10, 230, 22, HEX.cream);
    label(surf, place.name, 142, 16, HEX.ink, 1);
  }

  const open = isOpen(place.id, state.hour);
  const npcId = open ? interiorNpc(place.id, state.hour) : null;
  if (npcId && LOOKS[npcId]) {
    const spr = getSprite(LOOKS[npcId], 'west', 1);
    blitSprite(surf, spr, 360, 168);
  }
  const me = getSprite(state.look, 'east', 1);
  blitSprite(surf, me, 70, 168);

  if (game.note && !game.modal) wrapped(surf, game.note, 16, 188, 300, HEX.ink, 1);

  if (!open && place.id !== 'home') {
    wrapped(surf, 'The door is shut. A card in the window names the hours.', 140, 50, 300, HEX.ink, 1);
    button(surf, 360, 230, 100, 28, 'Leave', 'leave');
    return;
  }

  let x = 16;
  const y = 230;
  const add = (text, id, off = false) => {
    if (game.modal) return;
    const w = measureText(text, 1) + 14;
    if (x + w > 468) return;
    button(surf, x, y, w, 28, text, id, { off });
    x += w + 6;
  };

  if (npcId) add('Talk', 'talk');
  if (place.id === 'home') {
    add('Sleep', 'sleep');
    add('Wardrobe', 'wardrobe');
    const next = HOUSE_LEVELS[state.house + 1];
    add(next ? `Build $${next.cost}` : 'Built', 'upgrade', !next || state.lien || (next && state.money < next.cost));
  } else if (place.id === 'shop') {
    add('Buy', 'shop');
  } else if (MINI.has(place.job)) {
    add('Work a shift', 'work');
  }
  if (place.id === 'bank' && npcId === 'parch') {
    if (!state.loan) add('Loan $100', 'loan');
    else add(`Repay $${state.loan.owe}`, 'repay', state.money < state.loan.owe);
  }
  if (place.id === 'factory') {
    add(state.hasSnibbit ? 'Snibbit' : 'Snibbit $15', 'snibbit', state.hasSnibbit || state.money < 15);
    add(state.filter ? 'Filter in' : 'Filter $200', 'filter', state.filter || state.money < 200);
  }
  if (place.id === 'station') add(state.blockBuy ? 'Stay filed' : 'Stay $40', 'stay', state.blockBuy || state.money < 40);
  if (state.parchHold.includes(place.id)) {
    const cost = state.rank >= 3 ? 30 : 60;
    add(`Contest $${cost}`, 'contest', state.money < cost);
  }
  add('Leave', 'leave');

  if (place.id === 'home' && state.lien) {
    label(surf, 'A brass plaque: PARCH', 140, 48, HEX.goldDark, 1);
  }
  if (state.parchHold.includes(place.id)) {
    label(surf, 'PARCH holds this deed', 140, 48, HEX.goldDark, 1);
  }
}

function isNightish() {
  return state.hour >= 19 || state.hour < 6;
}

function blitSprite(surf, spr, footX, footY) {
  blit(surf, spr, footX - FOOT_X * 2, footY - FOOT_Y * 2, 2);
}

export function clickInterior(id) {
  if (id === 'leave') {
    game.mode = 'world';
    game.place = null;
    game.note = '';
    blip(300, 0.04, 0.02);
    return;
  }
  if (id === 'talk') {
    const npc = interiorNpc(game.place, state.hour);
    game.modal = { kind: 'talk', who: npc };
    blip(440, 0.04, 0.02);
    return;
  }
  if (id === 'work') {
    game.mode = 'job';
    game.jobId = buildingById(game.place).job;
    game.jobReturn = 'interior';
    return 'start-job';
  }
  if (id === 'sleep') {
    return 'sleep';
  }
  if (id === 'wardrobe') {
    game.modal = { kind: 'wardrobe' };
    return;
  }
  if (id === 'shop') {
    game.modal = { kind: 'shop' };
    return;
  }
  if (id === 'upgrade') {
    const res = upgradeHouse(state);
    game.note = res.text;
    blip(res.ok ? 520 : 180, 0.06, 0.03);
    return;
  }
  if (id === 'loan') {
    const res = takeLoan(state);
    game.note = res.text;
    blip(res.ok ? 520 : 180, 0.05, 0.03);
    return;
  }
  if (id === 'repay') {
    const res = repayLoan(state);
    game.note = res.text;
    blip(res.ok ? 620 : 180, 0.05, 0.03);
    return;
  }
  if (id === 'snibbit') {
    const res = buySnibbit(state);
    game.note = res.text;
    blip(res.ok ? 700 : 180, 0.05, 0.03);
    return;
  }
  if (id === 'filter') {
    const res = fundFilter(state);
    game.note = res.text;
    blip(res.ok ? 400 : 180, 0.06, 0.03);
    return;
  }
  if (id === 'stay') {
    const res = fileStay(state);
    game.note = res.text;
    blip(res.ok ? 500 : 180, 0.05, 0.03);
    return;
  }
  if (id === 'contest') {
    const res = contestDeed(state, game.place);
    game.note = res.text;
    blip(res.ok ? 540 : 180, 0.05, 0.03);
  }
}

export function renderWardrobe(surf) {
  panel(surf, 70, 36, 340, 190, HEX.cream);
  label(surf, 'WARDROBE', 84, 48, HEX.ink, 1);
  const look = state.look;
  label(surf, `Top  ${TOP_LABEL[look.top] || look.top}`, 84, 74, HEX.ink, 1);
  label(surf, `Hat  ${HAT_LABEL[look.hat] || look.hat}`, 84, 96, HEX.ink, 1);
  label(surf, `Extra  ${EXTRA_LABEL[look.extra] || look.extra}`, 84, 118, HEX.ink, 1);
  button(surf, 250, 68, 28, 20, '<', 'top-');
  button(surf, 284, 68, 28, 20, '>', 'top+');
  button(surf, 250, 90, 28, 20, '<', 'hat-');
  button(surf, 284, 90, 28, 20, '>', 'hat+');
  button(surf, 300, 112, 28, 20, '<', 'ex-');
  button(surf, 334, 112, 28, 20, '>', 'ex+');
  button(surf, 84, 146, 140, 26, 'Dye shirt $10', 'dye-top', { off: state.money < 10 });
  button(surf, 232, 146, 150, 26, 'Dye pants $10', 'dye-pants', { off: state.money < 10 });
  button(surf, 84, 182, 100, 28, 'Close', 'close-wardrobe');
  const spr = getSprite(state.look, 'south', 1);
  blitSprite(surf, spr, 444, 168);
}

export function clickWardrobe(id) {
  if (id === 'close-wardrobe') {
    game.modal = null;
    return;
  }
  if (id === 'top-') cycleOwned(state, 'top', -1);
  if (id === 'top+') cycleOwned(state, 'top', 1);
  if (id === 'hat-') cycleOwned(state, 'hat', -1);
  if (id === 'hat+') cycleOwned(state, 'hat', 1);
  if (id === 'ex-') cycleOwned(state, 'extra', -1);
  if (id === 'ex+') cycleOwned(state, 'extra', 1);
  if (id === 'dye-top' && dye(state, 'top')) blip(500, 0.04, 0.03);
  if (id === 'dye-pants' && dye(state, 'pants')) blip(500, 0.04, 0.03);
}

export function renderShop(surf) {
  panel(surf, 40, 24, 400, 222, HEX.cream);
  label(surf, "KIP'S GOODS", 54, 34, HEX.ink, 1);
  label(surf, `You have $${state.money}`, 250, 34, HEX.goldDark, 1);
  SHOP.forEach((item, i) => {
    const col = i < 4 ? 0 : 1;
    const row = i % 4;
    const x = 54 + col * 190;
    const y = 58 + row * 36;
    const owned = (item.kind === 'hat' ? state.ownedHats : item.kind === 'top' ? state.ownedTops : state.ownedExtras).includes(item.value);
    const text = owned ? `${item.name}  owned` : `${item.name}  $${item.cost}`;
    button(surf, x, y, 176, 30, text, 'buy-' + item.id, { off: owned || state.money < item.cost });
  });
  button(surf, 54, 204, 90, 28, 'Close', 'close-shop');
}

export function clickShop(id) {
  if (id === 'close-shop') {
    game.modal = null;
    return;
  }
  if (id.startsWith('buy-')) {
    const item = SHOP.find((it) => it.id === id.slice(4));
    if (!item) return;
    const res = buyShopItem(state, item);
    game.note = res.text;
    blip(res.ok ? 560 : 180, 0.05, 0.03);
  }
}


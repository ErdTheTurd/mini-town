import { FOOT_X, FOOT_Y } from './const.js';
import { blit } from './draw.js';
import { scriptFor } from './dialogue.js';
import { game, state } from './game.js';
import { getSprite } from './character.js';
import { HEX } from './palette.js';
import { contestDeed, rankName, repayLoan, takeLoan } from './sim.js';
import { DEEDS, placeName } from './town.js';
import { measureText } from './font.js';
import { renderRoomModal, renderSayModal } from './room.js';
import { button, label, panel, wrapped } from './ui.js';
import { blip } from './audio.js';

function slide() {
  return Math.round((1 - Math.min(1, game.uiT ?? 1)) * 8);
}

export function ensureModal() {
  const m = game.modal;
  if (!m) return;
  if (m.kind === 'talk' && !m.script) m.script = scriptFor(m.who, state);
}

export function renderModal(surf) {
  const m = game.modal;
  if (!m) return;
  ensureModal();
  if (m.kind === 'room') renderRoomModal(surf);
  else if (m.kind === 'say') renderSayModal(surf);
  else if (m.kind === 'talk') renderTalk(surf, m);
  else if (m.kind === 'morning') renderLines(surf, 'MORNING', m.lines, 'To the day');
  else if (m.kind === 'hint') renderHint(surf);
  else if (m.kind === 'result') renderResult(surf, m);
  else if (m.kind === 'board') renderBoard(surf);
  else if (m.kind === 'grove') renderLines(surf, 'WICK GROVE', [
    'A sign, repainted twice:',
    'Juno Flick calls the stumps an edit.',
    'The stumps disagree.',
  ], 'Step back');
  else if (m.kind === 'creek') renderCreek(surf);
  else if (m.kind === 'door') renderDoor(surf, m);
  else if (m.kind === 'confirm') renderLines(surf, 'NEW LIFE', [
    `This erases ${m.name || 'the current life'}.`,
    'Pebble End will not remember them.',
  ], null, true);
}

function renderTalk(surf, m) {
  const s = m.script;
  panel(surf, 16, 168 + slide(), 448, 90, HEX.paper);
  const spr = getSprite(s.look, 'south', 1);
  blit(surf, spr, 28, 176, 2);
  label(surf, s.speaker, 78, 176, HEX.goldDark, 1);
  const text = m.response || s.lines.join(' ');
  wrapped(surf, text, 78, 190, 370, HEX.ink, 1);
  if (m.response) {
    button(surf, 300, 224, 140, 24, 'All right', 'talk-close');
    return;
  }
  let x = 78;
  for (const c of s.choices) {
    const w = measureText(c.label, 1) + 16;
    button(surf, x, 224, w, 24, c.label, 'choice-' + c.id);
    x += w + 6;
  }
}

export function clickTalk(id) {
  const m = game.modal;
  if (!m || m.kind !== 'talk') return;
  if (id === 'talk-close' || id === 'choice-bye') {
    game.modal = null;
    blip(300, 0.03, 0.02);
    return;
  }
  if (id === 'choice-loan') {
    const res = takeLoan(state);
    m.response = res.text;
    m.script = scriptFor('parch', state);
    blip(res.ok ? 520 : 180, 0.05, 0.03);
  }
  if (id === 'choice-repay') {
    const res = repayLoan(state);
    m.response = res.text;
    m.script = scriptFor('parch', state);
    blip(res.ok ? 620 : 180, 0.05, 0.03);
  }
}

function renderLines(surf, title, lines, closeLabel, confirm = false) {
  panel(surf, 50, 60, 380, 150, HEX.cream);
  label(surf, title, 64, 72, HEX.ink, 1);
  let y = 92;
  for (const line of lines) {
    const n = wrapped(surf, line, 64, y, 350, HEX.ink, 1);
    y += n * 9 + 4;
  }
  if (confirm) {
    button(surf, 64, 170, 100, 26, 'Erase it', 'confirm-yes');
    button(surf, 180, 170, 100, 26, 'Keep them', 'confirm-no');
  } else if (closeLabel) {
    button(surf, 64, 170, 140, 26, closeLabel, 'modal-close');
  }
}

function renderHint(surf) {
  panel(surf, 40, 70, 400, 130, HEX.cream);
  label(surf, `Welcome to Pebble End, ${state.name}.`, 54, 82, HEX.ink, 1);
  wrapped(surf, 'WASD or arrows walk. Click the ground to go there. E uses a door. Jobs pay. Edwin Parch buys buildings. Juno Flick sells a Snibbit and edits the trees.', 54, 100, 370, HEX.ink, 1);
  button(surf, 54, 164, 120, 26, 'Got it', 'modal-close');
}

function renderResult(surf, m) {
  const r = m.result;
  panel(surf, 60 + (game.shake > 2 ? 1 : 0), 50 + slide(), 360, 160, HEX.paper);
  label(surf, r.title, 74, 62, HEX.ink, 1);
  label(surf, `+ $${r.pay}`, 74, 84, HEX.goldDark, 2);
  wrapped(surf, r.text, 74, 112, 330, HEX.ink, 1);
  button(surf, 74, 170, 120, 26, 'Pocket it', 'modal-close');
}

function renderBoard(surf) {
  panel(surf, 48, 28, 384, 214, HEX.cream);
  label(surf, 'TOWN BOARD', 62, 40, HEX.ink, 1);
  const lines = [
    `Day ${state.day}, ${state.name}, ${rankName(state)}.`,
    state.parchHold.length ? `Parch holds: ${state.parchHold.map(placeName).join(', ')}.` : 'Parch holds no new deeds.',
    `Creek glitter: ${state.pollution}${state.filter ? ' (a filter is in)' : ''}.`,
    state.loan ? `You owe Parch $${state.loan.owe}.` : 'You owe the bank nothing.',
    state.blockBuy ? 'A stay is on file at the station.' : 'No stay is filed.',
    state.peace ? 'A newer line: Pebble End holds.' : 'The town is still arguing.',
  ];
  let y = 60;
  for (const line of lines) {
    const n = wrapped(surf, line, 62, y, 350, HEX.ink, 1);
    y += n * 9 + 3;
  }
  label(surf, `${DEEDS.length - state.parchHold.length} deeds still loose.`, 62, 196, HEX.inksoft, 1);
  button(surf, 62, 208, 90, 24, 'Close', 'modal-close');
}

function renderCreek(surf) {
  panel(surf, 50, 70, 380, 140, HEX.cream);
  label(surf, 'EAST CREEK', 64, 82, HEX.ink, 1);
  wrapped(surf, 'Glitter drifts out of Flick Works. You can pick it up. Juno will notice, and so will the water.', 64, 100, 350, HEX.ink, 1);
  button(surf, 64, 168, 140, 28, 'Pick glitter', 'creek-work');
  button(surf, 214, 168, 90, 28, 'Leave', 'modal-close');
}

function renderDoor(surf, m) {
  panel(surf, 50, 70, 380, 140, HEX.cream);
  label(surf, m.name, 64, 82, HEX.ink, 1);
  const held = state.parchHold.includes(m.id);
  const line = held
    ? 'A brass plaque has been screwed over the knocker. Parch owns the afternoon here.'
    : 'Curtains move. Nobody answers. The house is minding its own business.';
  wrapped(surf, line, 64, 100, 350, HEX.ink, 1);
  if (held) {
    const cost = state.rank >= 3 ? 30 : 60;
    button(surf, 64, 168, 150, 28, `Contest $${cost}`, 'door-contest', { off: state.money < cost });
    button(surf, 224, 168, 90, 28, 'Leave', 'modal-close');
  } else {
    button(surf, 64, 168, 90, 28, 'Leave', 'modal-close');
  }
}

export function clickModal(id) {
  if (!game.modal) return null;
  if (id === 'modal-close' || id === 'confirm-no') {
    const kind = game.modal.kind;
    game.modal = null;
    if (kind === 'hint') state.hint = false;
    blip(320, 0.03, 0.02);
    return;
  }
  if (id === 'confirm-yes') {
    game.modal = null;
    return 'new-life';
  }
  if (id && id.startsWith('choice-')) {
    clickTalk(id);
    return;
  }
  if (id === 'talk-close') {
    clickTalk(id);
    return;
  }
  if (id === 'creek-work') {
    game.modal = null;
    return 'creek-job';
  }
  if (id === 'door-contest') {
    const res = contestDeed(state, game.modal.id);
    game.modal = { kind: 'morning', lines: [res.text] };
    blip(res.ok ? 540 : 180, 0.05, 0.03);
  }
  return null;
}

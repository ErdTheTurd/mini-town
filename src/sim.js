import { LOOKS } from './looks.js';
import { facing } from './project.js';
import { DEEDS, STANDS, buildingById, placeName } from './town.js';

export const RANKS = [
  { name: 'Recruit', xp: 0, pay: 18 },
  { name: 'Private', xp: 40, pay: 28 },
  { name: 'Corporal', xp: 100, pay: 44 },
  { name: 'Sergeant', xp: 180, pay: 62 },
];

export const HOUSE_LEVELS = [
  { name: 'Lamp Lane room', cost: 0 },
  { name: 'Painted cottage', cost: 80 },
  { name: 'Upper floor', cost: 220 },
];

export const SHOP = [
  { id: 'cap', kind: 'hat', value: 'cap', name: 'Wool cap', cost: 30 },
  { id: 'brim', kind: 'hat', value: 'brim', name: 'Sun brim', cost: 45 },
  { id: 'bow', kind: 'hat', value: 'bow', name: 'Hair bow', cost: 25 },
  { id: 'glasses', kind: 'extra', value: 'glasses', name: 'Glasses', cost: 40 },
  { id: 'scarf', kind: 'extra', value: 'scarf', name: 'Rose scarf', cost: 35 },
  { id: 'jacket', kind: 'top', value: 'jacket', name: 'Work jacket', cost: 70 },
  { id: 'overalls', kind: 'top', value: 'overalls', name: 'Overalls', cost: 55 },
  { id: 'dress', kind: 'top', value: 'dress', name: 'Sunday dress', cost: 90 },
];

export const TOP_LABEL = {
  tee: 'Tee', jacket: 'Jacket', overalls: 'Overalls', dress: 'Dress', uniform: 'Uniform', apron: 'Apron',
};
export const HAT_LABEL = { none: 'None', cap: 'Cap', brim: 'Brim', bow: 'Bow', duty: 'Duty cap' };
export const EXTRA_LABEL = { none: 'None', glasses: 'Glasses', scarf: 'Scarf', pin: 'Snibbit pin' };

const TOP_COLORS = ['brick', 'moss', 'creek', 'plum', 'cream', 'gold', 'rose', 'navy'];
const PANTS_COLORS = ['navy', 'bark', 'khaki', 'plum', 'uniform', 'brick'];

export function isOpen(id, hour) {
  switch (id) {
    case 'diner': return hour >= 7 && hour < 21;
    case 'bank': return hour >= 8 && hour < 19;
    case 'shop': return hour >= 8 && hour < 18;
    case 'clinic': return hour >= 8 && hour < 20;
    case 'school': return hour >= 8 && hour < 15;
    case 'fort': return hour >= 6 && hour < 20;
    case 'factory': return hour >= 8 && hour < 20;
    case 'station': return true;
    case 'home': return true;
    default: return true;
  }
}

export function parchWhere(hour) {
  if (hour >= 8 && hour < 12) return 'bank';
  if (hour >= 12 && hour < 16) return 'plaza';
  if (hour >= 16 && hour < 19) return 'bank';
  return 'away';
}

export function junoWhere(hour) {
  if (hour >= 8 && hour < 13) return 'factory';
  if (hour >= 13 && hour < 16) return 'plaza';
  if (hour >= 16 && hour < 20) return 'factory';
  return 'away';
}

export function rankName(state) {
  return RANKS[state.rank]?.name || 'Recruit';
}

export function grantXp(state, xp) {
  state.xp += xp;
  let up = false;
  while (state.rank < RANKS.length - 1 && state.xp >= RANKS[state.rank + 1].xp) {
    state.rank += 1;
    state.money += 25;
    up = true;
    if (!state.ownedHats.includes('duty')) state.ownedHats.push('duty');
    if (!state.ownedTops.includes('uniform')) state.ownedTops.push('uniform');
  }
  return up;
}

export function formatHour(hour) {
  let h = Math.floor(hour) % 24;
  const m = Math.floor((hour - Math.floor(hour)) * 60);
  const ap = h >= 12 ? 'PM' : 'AM';
  let hr = h % 12;
  if (hr === 0) hr = 12;
  return `${hr}:${String(m).padStart(2, '0')} ${ap}`;
}

function loopPos(points, speed, t) {
  let total = 0;
  const seg = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 0.001;
    seg.push(len);
    total += len;
  }
  let dist = (t * speed) % total;
  for (let i = 0; i < points.length; i++) {
    if (dist <= seg[i]) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      const u = dist / seg[i];
      return {
        x: a.x + (b.x - a.x) * u,
        y: a.y + (b.y - a.y) * u,
        dx: b.x - a.x,
        dy: b.y - a.y,
      };
    }
    dist -= seg[i];
  }
  return { x: points[0].x, y: points[0].y, dx: 0, dy: 1 };
}

export function townActors(state, anim) {
  const list = [];
  for (const stand of STANDS) {
    if (!isOpen(stand.place, state.hour)) continue;
    if (stand.place === 'bank' && parchWhere(state.hour) === 'plaza') continue;
    if (stand.place === 'factory' && junoWhere(state.hour) === 'plaza') continue;
    list.push({
      id: stand.id,
      name: stand.name,
      look: LOOKS[stand.look],
      x: stand.x,
      y: stand.y,
      dir: 'south',
      moving: false,
      dist: 0,
      talk: stand.id,
    });
  }
  if (parchWhere(state.hour) === 'plaza') {
    const p = loopPos(
      [{ x: 19.5, y: 11.5 }, { x: 21.5, y: 11.5 }, { x: 21.5, y: 14.5 }, { x: 19.5, y: 14.5 }],
      0.7, anim,
    );
    list.push({
      id: 'parch', name: 'Edwin Parch', look: LOOKS.parch,
      x: p.x, y: p.y, dir: facing(p.dx, p.dy) || 'south', moving: true, dist: anim, talk: 'parch',
    });
  }
  if (junoWhere(state.hour) === 'plaza') {
    const p = loopPos(
      [{ x: 22.5, y: 12.5 }, { x: 23.5, y: 14.5 }, { x: 21.5, y: 14.8 }],
      0.85, anim + 3,
    );
    list.push({
      id: 'juno', name: 'Juno Flick', look: LOOKS.juno,
      x: p.x, y: p.y, dir: facing(p.dx, p.dy) || 'south', moving: true, dist: anim, talk: 'juno',
    });
  }
  return list;
}

export function interiorNpc(placeId, hour) {
  if (placeId === 'bank') return parchWhere(hour) === 'bank' ? 'parch' : 'willa';
  if (placeId === 'factory') return junoWhere(hour) === 'factory' ? 'juno' : 'hob';
  return buildingById(placeId)?.npc || null;
}

export function takeToll(state, id) {
  if (!state.parchHold.includes(id)) return 0;
  const toll = Math.min(4, state.money);
  state.money -= toll;
  return toll;
}

export function contestDeed(state, id) {
  if (!state.parchHold.includes(id)) return { ok: false, text: 'Parch does not hold this deed.' };
  const cost = state.rank >= 3 ? 30 : 60;
  if (state.money < cost) return { ok: false, text: `A contest costs $${cost}. You are short.` };
  state.money -= cost;
  state.parchHold = state.parchHold.filter((x) => x !== id);
  return { ok: true, text: `${placeName(id)} is back with the town. Parch will call this sentimental.` };
}

export function fileStay(state) {
  if (state.blockBuy) return { ok: false, text: 'A stay is already on the clerk\'s spike.' };
  if (state.money < 40) return { ok: false, text: 'The filing fee is $40.' };
  state.money -= 40;
  state.blockBuy = true;
  return { ok: true, text: 'Filed. The next morning Parch reaches for a deed, the stay is in the way.' };
}

export function fundFilter(state) {
  if (state.filter) return { ok: false, text: 'The filter is already bolted to the stack.' };
  if (state.money < 200) return { ok: false, text: 'Juno names $200, then smiles as if that were friendly.' };
  state.money -= 200;
  state.filter = true;
  return { ok: true, text: 'Juno says, "A filter. You want the glitter to have rules." The stack coughs less.' };
}

export function buySnibbit(state) {
  if (state.hasSnibbit) return { ok: false, text: 'You already own a Snibbit. It has clicked. You remain yourself.' };
  if (state.money < 15) return { ok: false, text: 'A Snibbit is $15. Even a fad has a price.' };
  state.money -= 15;
  state.hasSnibbit = true;
  state.look.extra = 'pin';
  if (!state.ownedExtras.includes('pin')) state.ownedExtras.push('pin');
  return { ok: true, text: 'You bought a Snibbit. It clicks. You feel no different, and slightly sure.' };
}

export function buyShopItem(state, item) {
  const owned = item.kind === 'hat' ? state.ownedHats : item.kind === 'top' ? state.ownedTops : state.ownedExtras;
  if (owned.includes(item.value)) return { ok: false, text: 'You already own that.' };
  if (state.money < item.cost) return { ok: false, text: 'Kip taps the price. You are short.' };
  state.money -= item.cost;
  owned.push(item.value);
  if (item.kind === 'hat') state.look.hat = item.value;
  if (item.kind === 'top') state.look.top = item.value;
  if (item.kind === 'extra') state.look.extra = item.value;
  return { ok: true, text: `Kip wraps the ${item.name.toLowerCase()}. "Wear it before Parch taxes the mirror."` };
}

export function cycleOwned(state, slot, delta) {
  const list = slot === 'hat' ? state.ownedHats : slot === 'top' ? state.ownedTops : state.ownedExtras;
  if (!list.length) return;
  const cur = slot === 'hat' ? state.look.hat : slot === 'top' ? state.look.top : state.look.extra;
  let i = list.indexOf(cur);
  if (i < 0) i = 0;
  i = (i + delta + list.length) % list.length;
  if (slot === 'hat') state.look.hat = list[i];
  if (slot === 'top') state.look.top = list[i];
  if (slot === 'extra') state.look.extra = list[i];
}

export function dye(state, which) {
  if (state.money < 10) return false;
  state.money -= 10;
  const list = which === 'top' ? TOP_COLORS : PANTS_COLORS;
  const key = which === 'top' ? 'topColor' : 'pantsColor';
  const i = list.indexOf(state.look[key]);
  state.look[key] = list[(i + 1 + list.length) % list.length];
  return true;
}

export function upgradeHouse(state) {
  if (state.lien) return { ok: false, text: 'The lien has to come off before the house can grow.' };
  if (state.house >= HOUSE_LEVELS.length - 1) return { ok: false, text: 'Lamp Lane is as tall as it means to get.' };
  const next = HOUSE_LEVELS[state.house + 1];
  if (state.money < next.cost) return { ok: false, text: `${next.name} costs $${next.cost}.` };
  state.money -= next.cost;
  state.house += 1;
  return { ok: true, text: `You paid for the ${next.name.toLowerCase()}. The street looks different on the way out.` };
}

export function repayLoan(state) {
  if (!state.loan) return { ok: false, text: 'You owe Parch nothing. He finds this rude.' };
  if (state.money < state.loan.owe) return { ok: false, text: `You need $${state.loan.owe} even.` };
  state.money -= state.loan.owe;
  state.loan = null;
  state.lien = false;
  return { ok: true, text: 'Parch blots the line. "You have a tedious habit of keeping what you earn."' };
}

export function takeLoan(state) {
  if (state.loan) return { ok: false, text: 'One loan at a time. He was very clear, in small print.' };
  state.money += 100;
  state.loan = { owe: 160, days: 4, misses: 0 };
  return { ok: true, text: 'You take $100. You owe $160. Parch sands the nib of his pen.' };
}

export function sleep(state) {
  const logs = [];
  state.day += 1;
  state.hour = 7.25;
  state.x = 4.5;
  state.y = 24.5;
  state.dir = 'north';
  if (state.loan) {
    state.loan.days -= 1;
    if (state.loan.days <= 0) {
      const fee = Math.min(state.money, 12);
      state.money -= fee;
      state.loan.misses += 1;
      state.loan.days = 1;
      logs.push(`Parch's clerk took $${fee}. The $${state.loan.owe} debt did not shrink.`);
      if (state.loan.misses >= 3 && !state.lien) {
        state.lien = true;
        logs.push('A brass plaque appeared on Lamp Lane. Parch holds a lien.');
      }
    } else {
      logs.push(`The loan has ${state.loan.days} morning${state.loan.days === 1 ? '' : 's'} before it bites.`);
    }
  }
  if (state.parchHold.length < DEEDS.length) {
    if (state.blockBuy) {
      state.blockBuy = false;
      logs.push('Your stay held. Parch bought nothing today.');
    } else if (state.day % 2 === 0) {
      const next = DEEDS.find((id) => !state.parchHold.includes(id));
      if (next) {
        state.parchHold.push(next);
        logs.push(`Edwin Parch bought ${placeName(next)}.`);
      }
    }
  }
  if (state.filter) {
    state.pollution = Math.max(0, state.pollution - 8);
    if (state.pollution < 14) logs.push('The filter hums. The creek is remembering blue.');
  } else {
    state.pollution = Math.min(100, state.pollution + 5);
    if (state.pollution >= 60) logs.push('Wick Grove lost more trees to the Snibbit line.');
  }
  if (state.parchHold.length === 0 && state.filter && state.pollution < 18 && !state.peace) {
    state.peace = true;
    logs.push('The board has a new line, in a steady hand: Pebble End holds.');
  }
  if (!logs.length) logs.push('A quiet morning in Pebble End. Suspicious, but welcome.');
  return logs;
}

export function applyJob(state, result) {
  state.money += result.pay || 0;
  state.jobs += 1;
  state.hour = Math.min(23.6, state.hour + 0.8);
  if (result.pollution) state.pollution = Math.max(0, Math.min(100, state.pollution + result.pollution));
  const up = result.xp ? grantXp(state, result.xp) : false;
  return up;
}

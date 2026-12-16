import { fillRect, plot } from './draw.js';
import { HEX } from './palette.js';
import { RANKS } from './sim.js';
import { button, label, meter, panel, wrapped } from './ui.js';
import { input, wasPressed } from './input.js';
import { blip } from './audio.js';
import { game } from './game.js';

let job = null;

const WORDS = ['PEBBLE', 'LAMP', 'CREEK', 'DRILL', 'MOSS', 'LEDGER', 'GROVE', 'WICK', 'FILTER', 'BRAMBLE'];

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export function startJob(id, state) {
  if (id === 'diner') {
    const orders = [];
    for (let i = 0; i < 8; i++) orders.push(pick(['BURGER', 'SOUP', 'PIE', 'MUG']));
    job = { id, orders, index: 0, timer: 2.7, max: 2.7, score: 0, flash: 0, bad: false };
  } else if (id === 'bank') {
    job = { id, left: 5, owed: 8 + Math.floor(Math.random() * 28), paid: 0, score: 0, flash: 0 };
  } else if (id === 'factory') {
    job = { id, t: 0, made: 0, tries: 0, max: 12, pop: 0, zone: 0.42 };
  } else if (id === 'clinic') {
    job = { id, left: 12, item: pick(['BANDAGE', 'BOTTLE', 'FOLDER']), timer: 2.3, score: 0, flash: 0 };
  } else if (id === 'drill') {
    job = { id, round: 0, rounds: [3, 4, 5], seq: [], show: 0, phase: 'show', input: [], score: 0, rank: state.rank };
  } else if (id === 'school') {
    job = { id, left: 5, phase: 'show', timer: 1.15, word: pick(WORDS), options: [], score: 0 };
    armSchool(job);
  } else if (id === 'station') {
    job = { id, left: 6, kind: pick(['FIRE', 'PARADE', 'CAT']), timer: 2.5, score: 0, flash: 0 };
  } else if (id === 'creek') {
    job = { id, time: 20, score: 0, motes: [] };
  }
  return job;
}

function armSchool(j) {
  const wrong = new Set([j.word]);
  while (wrong.size < 3) wrong.add(pick(WORDS));
  j.options = [...wrong].sort(() => Math.random() - 0.5);
}

export function jobActive() {
  return job;
}

export function updateJob(dt) {
  if (!job) return null;
  if (wasPressed('esc')) return finish(true);
  job.flash = Math.max(0, (job.flash || 0) - dt);
  if (job.id === 'diner') return upDiner(dt);
  if (job.id === 'bank') return upBank();
  if (job.id === 'factory') return upFactory(dt);
  if (job.id === 'clinic') return upClinic(dt);
  if (job.id === 'drill') return upDrill(dt);
  if (job.id === 'school') return upSchool(dt);
  if (job.id === 'station') return upStation(dt);
  if (job.id === 'creek') return upCreek(dt);
  return null;
}

function finish(early) {
  const j = job;
  job = null;
  if (!j) return null;
  if (j.id === 'diner') {
    return { title: "Nell's Counter", pay: j.score * 4, text: j.score >= 7 ? 'Nell slides you the good bills. "You did not drop the pie."' : `You plated ${j.score} of 8. The rest became gossip.`, pollution: 0, xp: 0 };
  }
  if (j.id === 'bank') {
    return { title: 'Parch & Co.', pay: j.score * 8, text: j.score === 5 ? 'Exact, every time. Parch will dislike how clean it was.' : `The drawer agrees with you ${j.score} times out of 5.`, pollution: 0, xp: 0 };
  }
  if (j.id === 'factory') {
    return { title: 'Flick Works', pay: j.made * 5, pollution: j.made, xp: 0, text: j.made ? `You clicked ${j.made} Snibbits into being. The stack took notes.` : 'The line moved on without you.' };
  }
  if (j.id === 'clinic') {
    return { title: 'Ives Clinic', pay: j.score * 3, text: `Doc Ives counts ${j.score} sorted. "Wash. Then wash again."`, pollution: 0, xp: 0 };
  }
  if (j.id === 'drill') {
    const payBase = RANKS[j.rank]?.pay || 18;
    const acc = j.score / 3;
    const pay = Math.max(4, Math.round(payBase * (0.35 + 0.65 * acc)));
    const xp = j.score * 16;
    return { title: 'Fort Bramble', pay, xp, pollution: 0, text: j.score === 3 ? 'Moss almost nods. "Again tomorrow, if you insist on improving."' : `You held ${j.score} of 3 drills. Moss says nothing, which is a comment.` };
  }
  if (j.id === 'school') {
    return { title: 'Oddment School', pay: j.score * 6, text: `Nia Pell marks ${j.score} of 5. The grove keeps its name another day.`, pollution: 0, xp: 0 };
  }
  if (j.id === 'station') {
    return { title: 'Station House', pay: j.score * 7, text: j.score >= 5 ? 'Chief Ade: "The cat is down. The parade is intact."' : `You answered ${j.score} bells. The others answered themselves.`, pollution: 0, xp: 0 };
  }
  if (j.id === 'creek') {
    return { title: 'East Creek', pay: j.score * 3, pollution: -j.score * 2, xp: 0, text: early && j.score === 0 ? 'You looked at the glitter and let it pass.' : `You pulled ${j.score} bits of glitter out. Juno would call them limited.` };
  }
  return { title: 'Shift', pay: 0, text: 'The day moves on.', pollution: 0, xp: 0 };
}

function upDiner(dt) {
  const j = job;
  j.timer -= dt;
  if (j.timer <= 0) {
    j.index += 1;
    j.bad = true;
    j.flash = 0.25;
    blip(180, 0.08, 0.03);
    if (j.index >= j.orders.length) return finish(false);
    j.timer = Math.max(1.25, j.max - j.index * 0.15);
  }
  return null;
}

export function dinerPick(which) {
  if (!job || job.id !== 'diner') return;
  const want = job.orders[job.index];
  if (which === want) {
    job.score += 1;
    job.bad = false;
    blip(620, 0.05, 0.03);
  } else {
    job.bad = true;
    game.flash = 5; blip(160, 0.08, 0.03);
  }
  job.flash = 0.2;
  job.index += 1;
  if (job.index >= job.orders.length) return;
  job.timer = Math.max(1.25, job.max - job.index * 0.15);
}

function upBank() {
  return null;
}

function upFactory(dt) {
  const j = job;
  j.t += dt;
  j.pop = Math.max(0, j.pop - dt);
  if (j.tries >= j.max) return finish(false);
  return null;
}

function factoryHit() {
  const j = job;
  if (!j || j.id !== 'factory' || j.tries >= j.max) return;
  const phase = (Math.sin(j.t * 3.1) + 1) / 2;
  const hit = Math.abs(phase - 0.5) < 0.09;
  j.tries += 1;
  if (hit) {
    j.made += 1;
    j.pop = 0.35;
    blip(520, 0.04, 0.03);
  } else game.flash = 5; blip(140, 0.06, 0.03);
}

function upClinic(dt) {
  const j = job;
  j.timer -= dt;
  if (j.timer <= 0) {
    j.left -= 1;
    j.flash = 0.2;
    if (j.left <= 0) return finish(false);
    j.item = pick(['BANDAGE', 'BOTTLE', 'FOLDER']);
    j.timer = 2.3;
  }
  return null;
}

function clinicSort(bin) {
  if (!job || job.id !== 'clinic') return;
  if (bin === job.item) {
    job.score += 1;
    blip(600, 0.04, 0.03);
  } else game.flash = 5; blip(150, 0.06, 0.03);
  job.left -= 1;
  job.flash = 0.15;
  if (job.left <= 0) return;
  job.item = pick(['BANDAGE', 'BOTTLE', 'FOLDER']);
  job.timer = 2.3;
}

function upDrill(dt) {
  const j = job;
  if (j.phase === 'show') {
    j.show += dt;
    const need = j.seq.length ? j.seq.length : 0;
    if (!j.seq.length) {
      j.seq = [];
      for (let i = 0; i < j.rounds[j.round]; i++) j.seq.push(pick(['up', 'down', 'left', 'right']));
      j.show = 0;
    }
    if (j.show > j.seq.length * 0.55 + 0.4) {
      j.phase = 'input';
      j.input = [];
    }
    void need;
  }
  return null;
}

function drillPress(dir) {
  const j = job;
  if (!j || j.id !== 'drill' || j.phase !== 'input') return;
  j.input.push(dir);
  const i = j.input.length - 1;
  if (j.input[i] !== j.seq[i]) {
    game.flash = 5; blip(140, 0.08, 0.03);
    j.score += 0;
    nextRound();
    return;
  }
  blip(480, 0.04, 0.03);
  if (j.input.length === j.seq.length) {
    j.score += 1;
    nextRound();
  }
}

function nextRound() {
  const j = job;
  j.round += 1;
  if (j.round >= 3) return;
  j.seq = [];
  j.phase = 'show';
  j.show = 0;
  j.input = [];
}

function upSchool(dt) {
  const j = job;
  if (j.phase === 'show') {
    j.timer -= dt;
    if (j.timer <= 0) j.phase = 'pick';
  }
  return null;
}

function schoolPick(word) {
  if (!job || job.id !== 'school' || job.phase !== 'pick') return;
  if (word === job.word) {
    job.score += 1;
    blip(600, 0.04, 0.03);
  } else game.flash = 5; blip(150, 0.06, 0.03);
  job.left -= 1;
  if (job.left <= 0) return;
  job.word = pick(WORDS);
  armSchool(job);
  job.phase = 'show';
  job.timer = 1.15;
}

function upStation(dt) {
  const j = job;
  j.timer -= dt;
  if (j.timer <= 0) {
    j.left -= 1;
    if (j.left <= 0) return finish(false);
    j.kind = pick(['FIRE', 'PARADE', 'CAT']);
    j.timer = 2.5;
  }
  return null;
}

function stationPick(kind) {
  if (!job || job.id !== 'station') return;
  const map = { HOSE: 'FIRE', SALUTE: 'PARADE', LADDER: 'CAT' };
  if (map[kind] === job.kind) {
    job.score += 1;
    blip(560, 0.04, 0.03);
  } else game.flash = 5; blip(150, 0.06, 0.03);
  job.left -= 1;
  job.flash = 0.15;
  if (job.left <= 0) return;
  job.kind = pick(['FIRE', 'PARADE', 'CAT']);
  job.timer = 2.5;
}

function upCreek(dt) {
  const j = job;
  j.time -= dt;
  if (Math.random() < dt * 1.3 && j.motes.length < 5) {
    j.motes.push({
      x: 70 + Math.random() * 340,
      y: 70 + Math.random() * 110,
      life: 2.6,
    });
  }
  for (const m of j.motes) m.life -= dt;
  j.motes = j.motes.filter((m) => m.life > 0);
  if (j.time <= 0) return finish(false);
  return null;
}

export function clickJob(x, y) {
  if (!job) return null;
  if (job.id === 'diner') {
    const names = ['BURGER', 'SOUP', 'PIE', 'MUG'];
    names.forEach((name, i) => {
      const bx = 36 + i * 112;
      if (x >= bx && x < bx + 100 && y >= 120 && y < 200) dinerPick(name);
    });
    if (job && job.index >= job.orders.length) return finish(false);
  } else if (job.id === 'bank') {
    const adds = [[40, 1], [120, 5], [200, 10], [280, 20]];
    for (const [bx, n] of adds) {
      if (x >= bx && x < bx + 70 && y >= 150 && y < 184) job.paid += n;
    }
    if (x >= 360 && x < 450 && y >= 150 && y < 184) job.paid = 0;
    if (x >= 160 && x < 320 && y >= 196 && y < 230) {
      if (job.paid === job.owed) {
        job.score += 1;
        blip(640, 0.05, 0.03);
      } else game.flash = 5; blip(150, 0.07, 0.03);
      job.left -= 1;
      job.paid = 0;
      job.owed = 8 + Math.floor(Math.random() * 28);
      if (job.left <= 0) return finish(false);
    }
  } else if (job.id === 'factory') {
    if (y >= 120 && y < 170) factoryHit();
    if (job && job.tries >= job.max) return finish(false);
  } else if (job.id === 'clinic') {
    const bins = ['BANDAGE', 'BOTTLE', 'FOLDER'];
    bins.forEach((name, i) => {
      const bx = 40 + i * 146;
      if (x >= bx && x < bx + 130 && y >= 150 && y < 210) clinicSort(name);
    });
    if (job && job.left <= 0) return finish(false);
  } else if (job.id === 'drill') {
    const dirs = ['left', 'up', 'down', 'right'];
    const pos = [[70, 140], [180, 90], [180, 180], [290, 140]];
    dirs.forEach((d, i) => {
      const [bx, by] = pos[i];
      if (x >= bx && x < bx + 70 && y >= by && y < by + 50) drillPress(d);
    });
    if (job && job.round >= 3) return finish(false);
  } else if (job.id === 'school' && job.phase === 'pick') {
    job.options.forEach((word, i) => {
      const by = 120 + i * 36;
      if (x >= 140 && x < 340 && y >= by && y < by + 30) schoolPick(word);
    });
    if (job && job.left <= 0) return finish(false);
  } else if (job.id === 'station') {
    const kinds = ['HOSE', 'SALUTE', 'LADDER'];
    kinds.forEach((name, i) => {
      const bx = 40 + i * 146;
      if (x >= bx && x < bx + 130 && y >= 150 && y < 210) stationPick(name);
    });
    if (job && job.left <= 0) return finish(false);
  } else if (job.id === 'creek') {
    for (let i = job.motes.length - 1; i >= 0; i--) {
      const m = job.motes[i];
      if (Math.abs(x - m.x) < 14 && Math.abs(y - m.y) < 14) {
        job.motes.splice(i, 1);
        job.score += 1;
        blip(700, 0.03, 0.03);
        break;
      }
    }
  }
  return null;
}

export function keyJob(k) {
  if (!job) return null;
  if (job.id === 'diner') {
    const map = { '1': 'BURGER', '2': 'SOUP', '3': 'PIE', '4': 'MUG' };
    if (map[k]) dinerPick(map[k]);
    if (job && job.index >= job.orders.length) return finish(false);
  } else if (job.id === 'bank') {
    if (k === '1') job.paid += 1;
    if (k === '2') job.paid += 5;
    if (k === '3') job.paid += 10;
    if (k === '4') job.paid += 20;
    if (k === 'c') job.paid = 0;
    if (k === 'enter' || k === 'space') {
      if (job.paid === job.owed) job.score += 1;
      job.left -= 1;
      job.paid = 0;
      job.owed = 8 + Math.floor(Math.random() * 28);
      if (job.left <= 0) return finish(false);
    }
  } else if (job.id === 'drill') {
    if (['up', 'down', 'left', 'right'].includes(k)) drillPress(k);
    if (job && job.round >= 3) return finish(false);
  } else if (job.id === 'clinic') {
    const map = { '1': 'BANDAGE', '2': 'BOTTLE', '3': 'FOLDER' };
    if (map[k]) clinicSort(map[k]);
    if (job && job.left <= 0) return finish(false);
  } else if (job.id === 'station') {
    const map = { '1': 'HOSE', '2': 'SALUTE', '3': 'LADDER' };
    if (map[k]) stationPick(map[k]);
    if (job && job.left <= 0) return finish(false);
  } else if (job.id === 'school' && job.phase === 'pick') {
    const idx = '123'.indexOf(k);
    if (idx >= 0 && job.options[idx]) schoolPick(job.options[idx]);
    if (job && job.left <= 0) return finish(false);
  } else if (job.id === 'factory' && k === 'space') {
    factoryHit();
    if (job && job.tries >= job.max) return finish(false);
  }
  return null;
}

export function renderJob(surf) {
  if (!job) return;
  const bg = {
    diner: HEX.cream, bank: HEX.stone, factory: HEX.plumDark, clinic: HEX.paper,
    drill: HEX.uniformDark, school: HEX.creamShade, station: HEX.roofDark, creek: HEX.waterDark,
  }[job.id] || HEX.cream;
  fillRect(surf, 0, 0, 480, 270, bg);
  panel(surf, 16, 12, 448, 246, HEX.cream);
  label(surf, 'Esc leaves with what you have earned', 24, 228, HEX.inksoft, 1);
  if (job.id === 'diner') renderDiner(surf);
  else if (job.id === 'bank') renderBank(surf);
  else if (job.id === 'factory') renderFactory(surf);
  else if (job.id === 'clinic') renderClinic(surf);
  else if (job.id === 'drill') renderDrill(surf);
  else if (job.id === 'school') renderSchool(surf);
  else if (job.id === 'station') renderStation(surf);
  else if (job.id === 'creek') renderCreek(surf);
}

function renderDiner(surf) {
  const j = job;
  label(surf, "NELL'S COUNTER", 28, 24, HEX.ink, 1);
  label(surf, `Plated ${j.score}`, 330, 24, HEX.goldDark, 1);
  if (j.index < j.orders.length) {
    label(surf, 'TICKET', 28, 48, HEX.inksoft, 1);
    label(surf, j.orders[j.index], 28, 64, j.bad ? HEX.rose : HEX.ink, 2);
    meter(surf, 28, 96, 420, 10, Math.max(0, j.timer / j.max), HEX.gold);
  }
  const names = ['BURGER', 'SOUP', 'PIE', 'MUG'];
  names.forEach((name, i) => {
    const x = 36 + i * 112;
    button(surf, x, 120, 100, 80, '', 'food-' + name);
    food(surf, x + 34, 132, name);
    label(surf, `${i + 1} ${name}`, x + 18, 176, HEX.ink, 1);
  });
}

function food(surf, x, y, name) {
  if (name === 'BURGER') {
    fillRect(surf, x, y + 8, 28, 6, HEX.gold);
    fillRect(surf, x + 2, y + 14, 24, 5, HEX.bark);
    fillRect(surf, x + 2, y + 19, 24, 3, HEX.grass);
    fillRect(surf, x, y + 22, 28, 6, HEX.goldDark);
    fillRect(surf, x, y + 8, 28, 1, HEX.ink);
    fillRect(surf, x, y + 27, 28, 1, HEX.ink);
  } else if (name === 'SOUP') {
    fillRect(surf, x + 2, y + 14, 26, 4, HEX.stone);
    fillRect(surf, x + 4, y + 16, 22, 10, HEX.cream);
    fillRect(surf, x + 6, y + 18, 18, 5, HEX.roofLight);
    fillRect(surf, x + 4, y + 16, 22, 1, HEX.ink);
    fillRect(surf, x + 4, y + 25, 22, 1, HEX.ink);
    plot(surf, x + 10, y + 10, HEX.paper);
    plot(surf, x + 14, y + 8, HEX.paper);
    plot(surf, x + 18, y + 11, HEX.paper);
  } else if (name === 'PIE') {
    fillRect(surf, x + 2, y + 18, 26, 10, HEX.goldDark);
    fillRect(surf, x + 6, y + 12, 18, 8, HEX.roofLight);
    fillRect(surf, x + 10, y + 8, 10, 6, HEX.gold);
    fillRect(surf, x + 14, y + 8, 2, 20, HEX.cream);
    fillRect(surf, x + 2, y + 18, 26, 1, HEX.ink);
    fillRect(surf, x + 2, y + 27, 26, 1, HEX.ink);
  } else {
    fillRect(surf, x + 6, y + 12, 16, 14, HEX.water);
    fillRect(surf, x + 20, y + 16, 8, 6, HEX.waterDark);
    fillRect(surf, x + 8, y + 14, 12, 6, HEX.cream);
    fillRect(surf, x + 6, y + 12, 16, 1, HEX.ink);
    fillRect(surf, x + 6, y + 25, 16, 1, HEX.ink);
    plot(surf, x + 12, y + 8, HEX.paper);
    plot(surf, x + 16, y + 6, HEX.paper);
  }
}

function renderBank(surf) {
  const j = job;
  label(surf, 'PARCH & CO.  DRAWER', 28, 24, HEX.ink, 1);
  label(surf, `Correct ${j.score}   Left ${j.left}`, 280, 24, HEX.inksoft, 1);
  label(surf, 'THEY ARE OWED', 28, 52, HEX.inksoft, 1);
  label(surf, `$${j.owed}`, 28, 68, HEX.ink, 2);
  label(surf, `YOUR TRAY $${j.paid}`, 220, 78, j.paid === j.owed ? HEX.uniform : HEX.ink, 1);
  button(surf, 40, 150, 70, 34, '+ $1', 'b1');
  button(surf, 120, 150, 70, 34, '+ $5', 'b5');
  button(surf, 200, 150, 70, 34, '+ $10', 'b10');
  button(surf, 280, 150, 70, 34, '+ $20', 'b20');
  button(surf, 360, 150, 90, 34, 'CLEAR', 'bclear');
  button(surf, 160, 196, 160, 28, 'HAND IT OVER', 'bpay');
  label(surf, 'Keys 1 2 3 4, C clear, Enter pay', 28, 128, HEX.inksoft, 1);
}

function renderFactory(surf) {
  const j = job;
  label(surf, 'FLICK WORKS  SNAP THE SNIBBIT', 28, 24, HEX.ink, 1);
  label(surf, `Made ${j.made} / ${j.max}`, 330, 24, HEX.gold, 1);
  wrapped(surf, 'Space or click when the mark sits in the gold notch.', 28, 48, 420, HEX.ink, 1);
  const phase = (Math.sin(j.t * 3.1) + 1) / 2;
  fillRect(surf, 40, 130, 400, 28, HEX.inksoft);
  fillRect(surf, 40 + 200 - 36, 130, 72, 28, HEX.gold);
  fillRect(surf, 40 + Math.floor(phase * 392), 124, 6, 40, HEX.paper);
  fillRect(surf, 40, 130, 400, 1, HEX.ink);
  fillRect(surf, 40, 157, 400, 1, HEX.ink);
  snibbit(surf, 220, 180, j.pop > 0);
  label(surf, j.pop > 0 ? 'CLICK.' : 'wait for the notch', 180, 210, HEX.inksoft, 1);
}

function snibbit(surf, x, y, hot) {
  fillRect(surf, x, y, 18, 10, hot ? HEX.gold : HEX.plum);
  fillRect(surf, x + 4, y - 6, 14, 8, HEX.plum);
  fillRect(surf, x + 8, y - 4, 4, 4, HEX.gold);
  fillRect(surf, x, y, 18, 1, HEX.ink);
  fillRect(surf, x, y + 9, 18, 1, HEX.ink);
}

function renderClinic(surf) {
  const j = job;
  label(surf, 'IVES CLINIC  SORT THE BIN', 28, 24, HEX.ink, 1);
  label(surf, `Sorted ${j.score}   Left ${j.left}`, 300, 24, HEX.inksoft, 1);
  label(surf, j.item, 28, 70, HEX.ink, 2);
  meter(surf, 28, 100, 420, 8, Math.max(0, j.timer / 2.3), HEX.water);
  ['BANDAGE', 'BOTTLE', 'FOLDER'].forEach((name, i) => {
    button(surf, 40 + i * 146, 150, 130, 56, `${i + 1}  ${name}`, 'bin-' + name);
  });
}

function renderDrill(surf) {
  const j = job;
  label(surf, 'FORT BRAMBLE  DRILL', 28, 24, HEX.ink, 1);
  label(surf, `Round ${Math.min(3, j.round + 1)} / 3`, 330, 24, HEX.gold, 1);
  const showing = j.phase === 'show' && j.seq.length ? j.seq[Math.min(j.seq.length - 1, Math.floor(j.show / 0.55))] : null;
  label(surf, j.phase === 'show' ? 'WATCH' : 'YOUR TURN', 28, 48, HEX.goldDark, 1);
  if (j.phase === 'input') {
    label(surf, j.input.map(shortDir).join(' '), 140, 48, HEX.ink, 1);
  }
  drawArrow(surf, 70, 140, 'left', showing === 'left');
  drawArrow(surf, 180, 90, 'up', showing === 'up');
  drawArrow(surf, 180, 180, 'down', showing === 'down');
  drawArrow(surf, 290, 140, 'right', showing === 'right');
  label(surf, 'Arrows or click', 28, 210, HEX.creamShade, 1);
}

function shortDir(d) {
  return { up: 'N', down: 'S', left: 'W', right: 'E' }[d] || '';
}

function drawArrow(surf, x, y, dir, lit) {
  button(surf, x, y, 70, 50, '', 'arr-' + dir);
  const c = lit ? HEX.gold : HEX.ink;
  const cx = x + 35;
  const cy = y + 25;
  if (dir === 'up') {
    for (let i = 0; i < 10; i++) plot(surf, cx, cy - 12 + i, c);
    plot(surf, cx - 1, cy - 10, c); plot(surf, cx + 1, cy - 10, c);
    plot(surf, cx - 2, cy - 8, c); plot(surf, cx + 2, cy - 8, c);
  } else if (dir === 'down') {
    for (let i = 0; i < 10; i++) plot(surf, cx, cy - 4 + i, c);
    plot(surf, cx - 1, cy + 4, c); plot(surf, cx + 1, cy + 4, c);
    plot(surf, cx - 2, cy + 2, c); plot(surf, cx + 2, cy + 2, c);
  } else if (dir === 'left') {
    for (let i = 0; i < 12; i++) plot(surf, cx - 12 + i, cy, c);
    plot(surf, cx - 10, cy - 1, c); plot(surf, cx - 10, cy + 1, c);
    plot(surf, cx - 8, cy - 2, c); plot(surf, cx - 8, cy + 2, c);
  } else {
    for (let i = 0; i < 12; i++) plot(surf, cx - 4 + i, cy, c);
    plot(surf, cx + 6, cy - 1, c); plot(surf, cx + 6, cy + 1, c);
    plot(surf, cx + 4, cy - 2, c); plot(surf, cx + 4, cy + 2, c);
  }
}

function renderSchool(surf) {
  const j = job;
  label(surf, 'ODDMENT SCHOOL', 28, 24, HEX.ink, 1);
  label(surf, `Right ${j.score}   Left ${j.left}`, 300, 24, HEX.inksoft, 1);
  if (j.phase === 'show') {
    label(surf, 'READ IT', 28, 56, HEX.inksoft, 1);
    label(surf, j.word, 28, 78, HEX.ink, 2);
  } else {
    label(surf, 'WHICH WORD?', 28, 52, HEX.inksoft, 1);
    j.options.forEach((word, i) => {
      button(surf, 140, 120 + i * 36, 200, 30, `${i + 1}  ${word}`, 'w-' + word);
    });
  }
}

function renderStation(surf) {
  const j = job;
  label(surf, 'STATION HOUSE', 28, 24, HEX.ink, 1);
  label(surf, `Answered ${j.score}`, 320, 24, HEX.lamp, 1);
  const hint = { FIRE: 'FIRE on the lane', PARADE: 'PARADE in the road', CAT: 'CAT in the oak' }[j.kind];
  label(surf, hint, 28, 70, HEX.ink, 2);
  meter(surf, 28, 100, 420, 8, Math.max(0, j.timer / 2.5), HEX.gold);
  button(surf, 40, 150, 130, 56, '1  HOSE', 'hose');
  button(surf, 186, 150, 130, 56, '2  SALUTE', 'salute');
  button(surf, 332, 150, 120, 56, '3  LADDER', 'ladder');
}

function renderCreek(surf) {
  const j = job;
  label(surf, 'EAST CREEK', 28, 24, HEX.ink, 1);
  label(surf, `Glitter ${j.score}    ${Math.ceil(j.time)}s`, 280, 24, HEX.lamp, 1);
  wrapped(surf, 'Click the glitter before it sinks. Juno calls this theft. The creek calls it Tuesday.', 28, 44, 420, HEX.ink, 1);
  fillRect(surf, 40, 78, 400, 130, HEX.water);
  fillRect(surf, 40, 78, 400, 1, HEX.ink);
  fillRect(surf, 40, 207, 400, 1, HEX.ink);
  for (const m of j.motes) {
    plot(surf, m.x, m.y, HEX.gold);
    plot(surf, m.x + 1, m.y, HEX.lamp);
    plot(surf, m.x, m.y + 1, HEX.plum);
    plot(surf, m.x - 1, m.y, HEX.paper);
    plot(surf, m.x + 1, m.y - 1, HEX.gold);
  }
}

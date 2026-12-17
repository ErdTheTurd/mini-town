import { VIEW_H, VIEW_W } from './const.js';
import { unlockAudio, blip, coin } from './audio.js';
import { loadMute } from './audio.js';
import { fillRect, surface } from './draw.js';
import { HEX } from './palette.js';
import { game, setState, state } from './game.js';
import { updateCreator, renderCreator, enterCreator, commitCreator } from './creator.js';
import { input, attachInput, endFrame, wasPressed } from './input.js';
import { clickInterior } from './interior.js';
import { renderInterior, renderShop, renderWardrobe, clickShop, clickWardrobe } from './interior.js';
import { clickJob, jobActive, keyJob, renderJob, startJob, updateJob } from './jobs.js';
import { clickModal, renderModal } from './modal.js';
import { applyJob, rankName, sleep } from './sim.js';
import { loadSave, writeSave } from './state.js';
import { renderTitle, updateTitle } from './title.js';
import { beginUI, hitTest, ui } from './ui.js';
import { inRoom, leaveRoom, noticeNow, readWantedRoom, remoteActors, roomCode, roster, tickNet } from './net.js';
import { clickRoom, openWantedRoom, updateRoomModal } from './room.js';
import { clickWorld, renderTown, syncCamera, updateWorld } from './world.js';

const canvas = document.createElement('canvas');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
document.querySelector('#app').appendChild(canvas);
const ctx = canvas.getContext('2d', { alpha: false });
ctx.imageSmoothingEnabled = false;
const frame = surface(VIEW_W, VIEW_H);

function fit() {
  const scale = Math.max(1, Math.floor(Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H)));
  canvas.style.width = `${VIEW_W * scale}px`;
  canvas.style.height = `${VIEW_H * scale}px`;
}
fit();
window.addEventListener('resize', fit);

function toView(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) * VIEW_W) / rect.width,
    y: ((e.clientY - rect.top) * VIEW_H) / rect.height,
  };
}
attachInput(canvas, toView);
loadMute();

function persist() {
  if (state) writeSave(state);
}

window.addEventListener('pagehide', () => {
  leaveRoom();
  persist();
});

let last = performance.now();
let saveTick = 0;

function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.anim += dt;
  try {
    update(dt);
    beginUI();
    render();
    if (game.flash > 0) {
      for (let i = 0; i < 14; i++) {
        fillRect(frame, 6 + i * 34, 3, 8, 2, HEX.gold);
        fillRect(frame, 6 + i * 34, 265, 8, 2, HEX.gold);
      }
    }
    for (const c of game.coins || []) {
      fillRect(frame, c.x, c.y, 3, 3, HEX.gold);
      fillRect(frame, c.x, c.y, 3, 1, HEX.goldDark);
    }
    const image = new ImageData(frame.d, frame.w, frame.h);
    ctx.putImageData(image, 0, 0);
  } catch (err) {
    console.error(err);
    ctx.fillStyle = '#1c1614';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#f3ead7';
    ctx.font = '12px monospace';
    ctx.fillText(String(err && err.message ? err.message : err), 8, 20);
    return;
  }
  endFrame();
  requestAnimationFrame(loop);
}

let heardInput = false;

function update(dt) {
  if (game.modal) {
    if (game._modal !== game.modal) {
      game._modal = game.modal;
      game.uiT = 0;
    }
    game.uiT = Math.min(1, (game.uiT || 0) + dt * 8);
  } else {
    game._modal = null;
  }
  if (game.flash > 0) game.flash -= dt * 12;
  if (game.coins) {
    game.coins = game.coins.filter((c) => {
      c.y += c.vy * dt;
      c.life -= dt;
      return c.life > 0;
    });
  }
  if (!heardInput && (input.clicked || input.pressed.size > 0)) {
    unlockAudio();
    heardInput = true;
  }
  if (state && (game.mode === 'world' || game.mode === 'interior' || game.mode === 'job')) {
    openWantedRoom();
    tickNet(dt);
  }
  if (game.mode === 'world' && !game.modal && inRoom() && wasPressed('enter')) {
    game.modal = { kind: 'say', buf: '' };
    game.uiT = 0;
  } else if (game.modal?.kind === 'room' || game.modal?.kind === 'say') {
    updateRoomModal();
  }
  if (game.mode === 'title') {
    if (game.modal) {
      modalInput();
      return;
    }
    const disk = loadSave();
    const choice = updateTitle(!!disk);
    if (choice === 'continue' && disk) {
      setState(disk);
      game.mode = 'world';
      game.modal = null;
      game.path = null;
      blip(520, 0.05, 0.03);
    } else if (choice === 'new') {
      if (disk) game.modal = { kind: 'confirm', name: disk.name };
      else {
        setState(null);
        enterCreator();
        game.mode = 'creator';
      }
    }
    return;
  }

  if (game.mode === 'creator') {
    const act = updateCreator();
    if (act === 'back') game.mode = 'title';
    if (act === 'start') {
      commitCreator();
      persist();
      game.mode = 'world';
      game.modal = null;
      game.path = null;
      game.note = '';
      blip(640, 0.06, 0.03);
    }
    return;
  }

  if (game.mode === 'job') {
    let result = updateJob(dt);
    if (!result) {
      for (const key of input.pressed) {
        const hit = keyJob(key);
        if (hit) {
          result = hit;
          break;
        }
      }
    }
    if (!result && input.clicked) result = clickJob(input.clickX, input.clickY);
    if (result) finishJob(result);
    return;
  }

  if (game.modal) {
    modalInput();
    return;
  }

  if (game.mode === 'world') {
    syncCamera();
    updateWorld(dt);
    if (!game.modal && input.clicked) {
      const hit = hitTest(input.clickX, input.clickY);
      clickWorld(input.clickX, input.clickY, hit);
    }
  } else if (game.mode === 'interior') {
    if (input.clicked) {
      const hit = hitTest(input.clickX, input.clickY);
      if (hit) interiorClick(hit.id);
    }
    if (wasPressed('esc')) interiorClick('leave');
  }

  saveTick += dt;
  if (saveTick > 3) {
    saveTick = 0;
    persist();
  }
}

function modalInput() {
  if (game.modal?.kind === 'room' || game.modal?.kind === 'say') {
    if (!input.clicked) return;
    const hit = hitTest(input.clickX, input.clickY);
    if (hit) clickRoom(hit.id);
    return;
  }
  if (wasPressed('esc')) {
    if (!game.modal || game.modal.kind === 'confirm') return;
    const kind = game.modal.kind;
    game.modal = null;
    if (kind === 'hint' && state) state.hint = false;
    return;
  }
  if (wasPressed('enter', 'space') && game.modal && game.modal.kind !== 'confirm' && game.modal.kind !== 'talk' && game.modal.kind !== 'creek' && game.modal.kind !== 'door') {
    const kind = game.modal.kind;
    game.modal = null;
    if (kind === 'hint' && state) state.hint = false;
    return;
  }
  if (!input.clicked) return;
  const hit = hitTest(input.clickX, input.clickY);
  if (game.modal?.kind === 'wardrobe') {
    if (hit) clickWardrobe(hit.id);
    return;
  }
  if (game.modal?.kind === 'shop') {
    if (hit) clickShop(hit.id);
    return;
  }
  const res = clickModal(hit ? hit.id : null);
  if (res === 'new-life') {
    enterCreator();
    game.mode = 'creator';
    game.modal = null;
  }
  if (res === 'creek-job') {
    game.mode = 'job';
    game.jobReturn = 'world';
    startJob('creek', state);
  }
}

function interiorClick(id) {
  const action = clickInterior(id);
  if (action === 'start-job') {
    game.mode = 'job';
    startJob(game.jobId, state);
    blip(500, 0.04, 0.03);
  }
  if (action === 'sleep') {
    const logs = sleep(state);
    game.mode = 'world';
    game.place = null;
    game.modal = { kind: 'morning', lines: logs };
    game.path = null;
    persist();
    blip(360, 0.08, 0.03);
  }
}

function finishJob(result) {
  const up = applyJob(state, result);
  if (up) result.text += ` Rank: ${rankName(state)}. A $25 drum bonus.`;
  game.mode = game.jobReturn || 'world';
  game.modal = { kind: 'result', result };
  game.shake = 6;
  game.flash = 8;
  game.uiT = 0;
  game.coins = Array.from({ length: 7 }, (_, i) => ({
    x: 168 + i * 18,
    y: 96,
    vy: -28 - (i % 3) * 8,
    life: 0.7,
  }));
  persist();
  coin();
}

function render() {
  if (game.mode === 'title') {
    const disk = loadSave();
    renderTitle(frame, !!disk, disk ? disk.name : '');
    renderModal(frame);
    return;
  }
  if (game.mode === 'creator') {
    renderCreator(frame);
    return;
  }
  if (game.mode === 'job') {
    renderJob(frame);
    return;
  }
  if (game.mode === 'world') {
    syncCamera();
    renderTown(frame);
  } else if (game.mode === 'interior') {
    renderInterior(frame);
    if (game.modal?.kind === 'wardrobe') renderWardrobe(frame);
    if (game.modal?.kind === 'shop') renderShop(frame);
  }
  if (game.modal && game.modal.kind !== 'wardrobe' && game.modal.kind !== 'shop') renderModal(frame);
}

game.wantRoom = readWantedRoom();

if (import.meta.env.DEV) {
  globalThis.__MINITOWN = {
    get state() { return state; },
    game,
    job: jobActive,
    ui,
    get roomCode() { return roomCode(); },
    get inRoom() { return inRoom(); },
    get roster() { return roster(); },
    get peers() { return remoteActors(); },
    get notice() { return noticeNow(); },
  };
}

requestAnimationFrame(loop);

import { DEFAULT_LOOK } from './looks.js';

export const SAVE_KEY = 'pebble-end-v1';

export function cleanName(raw) {
  const name = String(raw || '').replace(/[^A-Za-z '\-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12);
  return name || 'Pip';
}

function unique(list) {
  return [...new Set(list.filter(Boolean))];
}

export function newLife(look, name) {
  const chosen = { ...DEFAULT_LOOK, ...look };
  if (chosen.top === 'uniform') chosen.top = 'tee';
  if (chosen.extra === 'cane' || chosen.extra === 'pin') chosen.extra = 'none';
  return {
    version: 1,
    name: cleanName(name),
    look: chosen,
    money: 12,
    day: 1,
    hour: 8,
    x: 4.5,
    y: 24.5,
    dir: 'north',
    dist: 0,
    rank: 0,
    xp: 0,
    house: 0,
    ownedHats: unique(['none', chosen.hat]),
    ownedTops: unique(['tee', chosen.top]),
    ownedExtras: unique(['none', chosen.extra]),
    loan: null,
    parchHold: [],
    pollution: 8,
    filter: false,
    blockBuy: false,
    hasSnibbit: false,
    lien: false,
    peace: false,
    jobs: 0,
    hint: true,
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || data.version !== 1 || !data.look || !data.name) return null;
    return data;
  } catch {
    return null;
  }
}

export function writeSave(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

import { HH, HW } from './const.js';

export function project(x, y, z, camX, camY) {
  return [
    Math.round((x - y) * HW + camX),
    Math.round((x + y) * HH - z + camY),
  ];
}

export function unproject(sx, sy, camX, camY) {
  const lx = sx - camX;
  const ly = sy - camY;
  const x = (lx / HW + ly / HH) / 2;
  const y = (ly / HH - lx / HW) / 2;
  return { x, y };
}

export function cameraOn(px, py, viewW, viewH) {
  const sx = (px - py) * HW;
  const sy = (px + py) * HH;
  return { x: viewW / 2 - sx, y: viewH / 2 - sy + 10 };
}

export function facing(dx, dy) {
  if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return null;
  const screenRight = dx - dy;
  const screenDown = dx + dy;
  if (Math.abs(screenRight) > Math.abs(screenDown)) return screenRight > 0 ? 'east' : 'west';
  return screenDown > 0 ? 'south' : 'north';
}

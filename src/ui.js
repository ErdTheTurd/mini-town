import { fillRect } from './draw.js';
import { drawText, measureText, textHeight, wrapText } from './font.js';
import { input } from './input.js';
import { HEX } from './palette.js';

export const ui = { rects: [] };

export function beginUI() {
  ui.rects = [];
}

export function hitTest(x, y) {
  for (let i = ui.rects.length - 1; i >= 0; i--) {
    const r = ui.rects[i];
    if (r.off) continue;
    if (x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h) return r;
  }
  return null;
}

export function panel(surf, x, y, w, h, fill = HEX.cream) {
  fillRect(surf, x, y, w, h, fill);
  fillRect(surf, x, y, w, 1, HEX.ink);
  fillRect(surf, x, y + h - 1, w, 1, HEX.ink);
  fillRect(surf, x, y, 1, h, HEX.ink);
  fillRect(surf, x + w - 1, y, 1, h, HEX.ink);
  fillRect(surf, x + 1, y + 1, w - 2, 1, HEX.paper);
  fillRect(surf, x + 1, y + 1, 1, h - 2, HEX.paper);
  fillRect(surf, x + 1, y + h - 2, w - 2, 1, HEX.creamShade);
  fillRect(surf, x + w - 2, y + 1, 1, h - 2, HEX.creamShade);
}

export function button(surf, x, y, w, h, label, id, opts = {}) {
  const hot = !opts.off && input.mouseX >= x && input.mouseY >= y && input.mouseX < x + w && input.mouseY < y + h;
  const fill = opts.off ? HEX.stone : hot ? HEX.lamp : HEX.cream;
  const ink = opts.off ? HEX.stoneDark : HEX.ink;
  panel(surf, x, y, w, h, fill);
  if (hot) {
    fillRect(surf, x + 1, y + 1, w - 2, 1, HEX.gold);
    fillRect(surf, x + 1, y + 1, 1, h - 2, HEX.gold);
  }
  const tw = measureText(label, 1);
  const tx = x + Math.max(4, Math.floor((w - tw) / 2));
  const ty = y + Math.max(3, Math.floor((h - 7) / 2));
  drawText(surf, label, tx, ty, ink, 1);
  ui.rects.push({ x, y, w, h, id, off: !!opts.off });
  return hot;
}

export function label(surf, text, x, y, color = HEX.ink, scale = 1) {
  drawText(surf, text, x, y, color, scale);
}

export function wrapped(surf, text, x, y, width, color = HEX.ink, scale = 1) {
  const lines = wrapText(text, width, scale);
  let cy = y;
  for (const line of lines) {
    drawText(surf, line, x, cy, color, scale);
    cy += textHeight(scale);
  }
  return lines.length;
}

export function meter(surf, x, y, w, h, t, fill) {
  fillRect(surf, x, y, w, h, HEX.inksoft);
  const fw = Math.max(0, Math.min(w - 2, Math.floor((w - 2) * t)));
  if (fw > 0) fillRect(surf, x + 1, y + 1, fw, h - 2, fill);
  fillRect(surf, x, y, w, 1, HEX.ink);
  fillRect(surf, x, y + h - 1, w, 1, HEX.ink);
  fillRect(surf, x, y, 1, h, HEX.ink);
  fillRect(surf, x + w - 1, y, 1, h, HEX.ink);
}

export function coinIcon(surf, x, y) {
  const pix = ['..##..', '.####.', '##GG##', '#G##G#', '.####.', '..##..'];
  for (let j = 0; j < pix.length; j++) {
    for (let i = 0; i < pix[j].length; i++) {
      const c = pix[j][i];
      if (c === '#') plotHex(surf, x + i, y + j, HEX.goldDark);
      if (c === 'G') plotHex(surf, x + i, y + j, HEX.gold);
    }
  }
}

function plotHex(surf, x, y, hex) {
  fillRect(surf, x, y, 1, 1, hex);
}

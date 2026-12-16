import { fillRect } from './draw.js';
import { blip } from './audio.js';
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

function nick(surf, x, y, fill) {
  fillRect(surf, x, y, 1, 1, fill);
}

/** Paper ledger or a wooden plank. Corners are nicked on purpose. */
export function panel(surf, x, y, w, h, fill = HEX.paper, kind = 'paper') {
  const wood = kind === 'wood';
  const face = wood ? (fill === HEX.paper ? HEX.wood : fill) : fill;
  fillRect(surf, x, y, w, h, face);
  fillRect(surf, x, y, w, 1, HEX.ink);
  fillRect(surf, x, y + h - 1, w, 1, HEX.ink);
  fillRect(surf, x, y, 1, h, HEX.ink);
  fillRect(surf, x + w - 1, y, 1, h, HEX.ink);
  nick(surf, x, y, face);
  nick(surf, x + w - 1, y + h - 1, face);
  nick(surf, x + w - 2, y + h - 1, face);
  if (wood) {
    for (const yy of [y + 3, y + h - 4]) {
      if (yy <= y || yy >= y + h - 1) continue;
      for (let xx = x + 2; xx < x + w - 2; xx++) {
        if ((xx + yy) % 4 === 0) fillRect(surf, xx, yy, 1, 1, HEX.bark);
      }
    }
  } else if (h > 28) {
    for (let yy = y + 22; yy < y + h - 4; yy += 8) {
      for (let xx = x + 4; xx < x + w - 4; xx += 2) fillRect(surf, xx, yy, 1, 1, HEX.creamShade);
    }
  }
}

export function button(surf, x, y, w, h, label, id, opts = {}) {
  const hot = !opts.off && input.mouseX >= x && input.mouseY >= y && input.mouseX < x + w && input.mouseY < y + h;
  const fill = opts.off ? HEX.pathDark : hot ? HEX.lamp : HEX.wood;
  const ink = opts.off ? HEX.inksoft : HEX.ink;
  panel(surf, x, y, w, h, fill, 'wood');
  if (hot) fillRect(surf, x + 2, y + 2, w - 4, 1, HEX.gold);
  if (hot && input.clicked) blip(480, 0.02, 0.02);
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

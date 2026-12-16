import { rgb } from './palette.js';

export function surface(w, h) {
  return { w, h, d: new Uint8ClampedArray(w * h * 4) };
}

export function clear(s, hex) {
  const [r, g, b] = rgb(hex);
  const d = s.d;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = r;
    d[i + 1] = g;
    d[i + 2] = b;
    d[i + 3] = 255;
  }
}

export function plot(s, x, y, hex) {
  x |= 0;
  y |= 0;
  if (x < 0 || y < 0 || x >= s.w || y >= s.h) return;
  const [r, g, b] = rgb(hex);
  const i = (y * s.w + x) * 4;
  s.d[i] = r;
  s.d[i + 1] = g;
  s.d[i + 2] = b;
  s.d[i + 3] = 255;
}

export function fillRect(s, x, y, w, h, hex) {
  const x0 = Math.max(0, x | 0);
  const y0 = Math.max(0, y | 0);
  const x1 = Math.min(s.w, (x | 0) + (w | 0));
  const y1 = Math.min(s.h, (y | 0) + (h | 0));
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) plot(s, xx, yy, hex);
  }
}

export function blit(dst, src, dx, dy, scale = 1) {
  scale |= 0;
  if (scale < 1) scale = 1;
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      const i = (y * src.w + x) * 4;
      if (src.d[i + 3] === 0) continue;
      const hex = (src.d[i] << 16) | (src.d[i + 1] << 8) | src.d[i + 2];
      const color = '#' + hex.toString(16).padStart(6, '0');
      const px0 = (dx | 0) + x * scale;
      const py0 = (dy | 0) + y * scale;
      for (let sy = 0; sy < scale; sy++) {
        for (let sx = 0; sx < scale; sx++) plot(dst, px0 + sx, py0 + sy, color);
      }
    }
  }
}

export function mirrorSurface(src) {
  const out = surface(src.w, src.h);
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      const si = (y * src.w + x) * 4;
      const di = (y * src.w + (src.w - 1 - x)) * 4;
      out.d[di] = src.d[si];
      out.d[di + 1] = src.d[si + 1];
      out.d[di + 2] = src.d[si + 2];
      out.d[di + 3] = src.d[si + 3];
    }
  }
  return out;
}

export function fillTri(s, ax, ay, bx, by, cx, cy, hex) {
  let minX = Math.floor(Math.min(ax, bx, cx));
  let maxX = Math.ceil(Math.max(ax, bx, cx));
  let minY = Math.floor(Math.min(ay, by, cy));
  let maxY = Math.ceil(Math.max(ay, by, cy));
  minX = Math.max(0, minX);
  maxX = Math.min(s.w - 1, maxX);
  minY = Math.max(0, minY);
  maxY = Math.min(s.h - 1, maxY);
  const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  if (area === 0) return;
  const sign = area > 0 ? 1 : -1;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      const w0 = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
      const w1 = (cx - bx) * (py - by) - (cy - by) * (px - bx);
      const w2 = (ax - cx) * (py - cy) - (ay - cy) * (px - cx);
      if (w0 * sign >= -0.6 && w1 * sign >= -0.6 && w2 * sign >= -0.6) plot(s, x, y, hex);
    }
  }
}

export function fillQuad(s, a, b, c, d, hex) {
  fillTri(s, a[0], a[1], b[0], b[1], c[0], c[1], hex);
  fillTri(s, a[0], a[1], c[0], c[1], d[0], d[1], hex);
}

export function line(s, x0, y0, x1, y1, hex) {
  x0 |= 0;
  y0 |= 0;
  x1 |= 0;
  y1 |= 0;
  let dx = Math.abs(x1 - x0);
  const sx = x0 < x1 ? 1 : -1;
  let dy = -Math.abs(y1 - y0);
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    plot(s, x0, y0, hex);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y0 += sy;
    }
  }
}

/** Top point of a 2:1 diamond. Southern third uses edge color. */
export function fillDiamond(s, topX, topY, hw, hh, color, edge) {
  const cx = topX;
  const cy = topY + hh;
  const y0 = Math.floor(topY);
  const y1 = Math.ceil(topY + hh * 2);
  const x0 = Math.floor(topX - hw - 1);
  const x1 = Math.ceil(topX + hw + 1);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = Math.abs(x + 0.5 - cx) / hw;
      const dy = Math.abs(y + 0.5 - cy) / hh;
      if (dx + dy <= 1) {
        const south = y + 0.5 > cy + hh * 0.25;
        plot(s, x, y, south ? edge : color);
      }
    }
  }
}

export function closeGaps(s) {
  for (let pass = 0; pass < 2; pass++) {
    const copy = s.d.slice();
    const w = s.w;
    const h = s.h;
    const at = (x, y) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return null;
      const i = (y * w + x) * 4;
      if (copy[i + 3] === 0) return null;
      return [copy[i], copy[i + 1], copy[i + 2]];
    };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (at(x, y)) continue;
        const ns = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].filter(Boolean);
        if (ns.length >= 3) {
          const i = (y * w + x) * 4;
          s.d[i] = ns[0][0];
          s.d[i + 1] = ns[0][1];
          s.d[i + 2] = ns[0][2];
          s.d[i + 3] = 255;
        }
      }
    }
  }
}

export function silhouette(s, hex) {
  const [r, g, b] = rgb(hex);
  const copy = s.d.slice();
  const w = s.w;
  const h = s.h;
  const on = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    return copy[(y * w + x) * 4 + 3] !== 0;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!on(x, y)) continue;
      if (!on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1)) {
        const i = (y * w + x) * 4;
        s.d[i] = r;
        s.d[i + 1] = g;
        s.d[i + 2] = b;
        s.d[i + 3] = 255;
      }
    }
  }
}

export function toImageData(s) {
  return new ImageData(s.d, s.w, s.h);
}

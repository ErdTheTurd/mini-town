import { HH, HW } from './const.js';
import { closeGaps, fillQuad, fillTri, plot, silhouette, surface } from './draw.js';
import { drawText, measureText } from './font.js';
import { HEX } from './palette.js';

const cache = new Map();

function proj(x, y, z) {
  return [(x - y) * HW, (x + y) * HH - z];
}

function opaque(s, x, y) {
  x = Math.round(x);
  y = Math.round(y);
  if (x < 0 || y < 0 || x >= s.w || y >= s.h) return false;
  return s.d[(y * s.w + x) * 4 + 3] !== 0;
}

function fillWall(s, O, face, w, d, H, color, style) {
  const along = face === 'south' ? w : d;
  for (let v = 0; v <= H; v += 0.5) {
    for (let u = 0; u <= along; u += 1 / HW) {
      const p = face === 'south' ? O(u, d, v) : O(w, u, v);
      const x = Math.round(p[0]);
      const y = Math.round(p[1]);
      let hex = color;
      if (style === 'brick' && Math.floor(v) % 5 === 0) hex = HEX.creamShade;
      else if (style === 'brick' && Math.floor(u * 4 + (Math.floor(v / 5) % 2)) % 4 === 0 && Math.floor(v) % 5 === 2) {
        hex = face === 'south' ? HEX.roofDark : HEX.bark;
      } else if (style === 'wood' && Math.floor(u * 5) % 5 === 0) hex = HEX.bark;
      else if (style === 'stone' && (Math.floor(u * 6) + Math.floor(v)) % 7 === 0) hex = HEX.stoneDark;
      else if (style === 'plaster' && v < 3) hex = face === 'south' ? HEX.creamShade : HEX.pathShade;
      plot(s, x, y, hex);
    }
  }
}

function fillAlong(s, O, face, d, w, u0, u1, v0, v1, hex) {
  const yFixed = face === 'south' ? d : w;
  for (let v = v0; v <= v1; v += 0.5) {
    for (let u = u0; u <= u1; u += 1 / HW) {
      const p = face === 'south' ? O(u, yFixed, v) : O(yFixed, u, v);
      plot(s, Math.round(p[0]), Math.round(p[1]), hex);
    }
  }
}

function edgeAlong(s, O, face, d, w, u0, u1, v0, v1) {
  fillAlong(s, O, face, d, w, u0, u1, v0, v0 + 0.8, HEX.ink);
  fillAlong(s, O, face, d, w, u0, u1, v1 - 0.8, v1, HEX.ink);
  fillAlong(s, O, face, d, w, u0, u0 + 0.06, v0, v1, HEX.ink);
  fillAlong(s, O, face, d, w, u1 - 0.06, u1, v0, v1, HEX.ink);
}

function box(s, O, x, y, w, d, z0, z1, left, right, top) {
  fillQuad(s, O(x + w, y, z0), O(x + w, y + d, z0), O(x + w, y + d, z1), O(x + w, y, z1), right);
  fillQuad(s, O(x, y + d, z0), O(x + w, y + d, z0), O(x + w, y + d, z1), O(x, y + d, z1), left);
  fillQuad(s, O(x, y, z1), O(x + w, y, z1), O(x + w, y + d, z1), O(x, y + d, z1), top);
}

export function bakeBuilding(def, night) {
  const w = def.w;
  const d = def.d;
  const H = def.wallH;
  const rise = def.rise || 0;
  const pts = [];
  const consider = (x, y, z) => pts.push(proj(x, y, z));
  consider(0, 0, 0);
  consider(w, 0, 0);
  consider(0, d, 0);
  consider(w, d, 0);
  consider(0, 0, H + rise + 28);
  consider(w, d / 2, H + rise + 28);
  consider(w + 0.8, d + 0.8, 0);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    minX = Math.min(minX, p[0]);
    minY = Math.min(minY, p[1]);
    maxX = Math.max(maxX, p[0]);
    maxY = Math.max(maxY, p[1]);
  }
  const pad = 10;
  const s = surface(Math.ceil(maxX - minX) + pad * 2, Math.ceil(maxY - minY) + pad * 2);
  const O = (x, y, z) => {
    const p = proj(x, y, z);
    return [p[0] - minX + pad, p[1] - minY + pad];
  };
  const c = def.colors;
  fillWall(s, O, 'east', w, d, H, c.wallR, def.style || 'plaster');
  fillWall(s, O, 'south', w, d, H, c.wallL, def.style || 'plaster');

  const roof = def.roof || 'gable';
  if (roof === 'gable' || roof === 'tower') {
    fillQuad(s, O(0, 0, H), O(w, 0, H), O(w, d / 2, H + rise), O(0, d / 2, H + rise), c.roofHi);
    fillQuad(s, O(0, d, H), O(w, d, H), O(w, d / 2, H + rise), O(0, d / 2, H + rise), c.roof);
    fillTri(s, ...O(w, 0, H), ...spread(O(w, d, H)), ...spread(O(w, d / 2, H + rise)), c.wallR);
  } else if (roof === 'saw') {
    const n = 3;
    for (let i = 0; i < n; i++) {
      const y0 = (d / n) * i;
      const y1 = (d / n) * (i + 1);
      const ym = (y0 + y1) / 2;
      fillQuad(s, O(0, y0, H), O(w, y0, H), O(w, ym, H + rise), O(0, ym, H + rise), c.roofHi);
      fillQuad(s, O(0, y1, H), O(w, y1, H), O(w, ym, H + rise), O(0, ym, H + rise), c.roof);
    }
  } else {
    fillQuad(s, O(0, 0, H), O(w, 0, H), O(w, d, H), O(0, d, H), c.roof);
  }

  if (roof === 'tower') {
    const tw = 0.8;
    const tx = w * 0.55;
    const ty = 0.25;
    box(s, O, tx, ty, tw, tw, H + rise * 0.4, H + rise + 18, c.wallL, c.wallR, c.roofHi);
    fillTri(s, ...spread(O(tx, ty + tw / 2, H + rise + 26)), ...spread(O(tx + tw, ty, H + rise + 18)), ...spread(O(tx + tw, ty + tw, H + rise + 18)), c.roof);
  }

  if (def.stacks) {
    for (const st of def.stacks) {
      box(s, O, st.x, st.y, 0.55, 0.55, H, H + 16, HEX.stone, HEX.stoneDark, HEX.inksoft);
    }
  }

  if (def.battlement) {
    for (let u = 0.2; u < w; u += 0.9) {
      box(s, O, u, d - 0.35, 0.4, 0.35, H, H + 6, c.wallL, c.wallR, c.roof);
    }
  }

  if (def.chimney) {
    box(s, O, 0.4, 0.35, 0.5, 0.5, H + rise * 0.5, H + rise + 10, HEX.roof, HEX.roofDark, HEX.inksoft);
  }

  if (def.awning) {
    const z1 = H * 0.62;
    const z0 = H * 0.48;
    const y0 = d;
    const y1 = d + 0.55;
    for (let u = 0; u <= w; u += 1 / HW) {
      const stripe = Math.floor(u * 2) % 2 === 0 ? def.awning[0] : def.awning[1];
      for (let t = 0; t <= 1; t += 0.08) {
        const y = y0 + (y1 - y0) * t;
        const z = z1 + (z0 - z1) * t;
        const p = O(u, y, z);
        plot(s, Math.round(p[0]), Math.round(p[1]), stripe);
      }
    }
  }

  closeGaps(s);

  const wins = def.windows || autoWindows(def);
  const glass = night ? HEX.lamp : HEX.inksoft;
  const glassHi = night ? HEX.gold : HEX.stone;
  for (const win of wins) {
    fillAlong(s, O, win.face, d, w, win.u, win.u + win.w, win.v, win.v + win.h, glass);
    fillAlong(s, O, win.face, d, w, win.u + win.w * 0.15, win.u + win.w * 0.35, win.v + win.h * 0.55, win.v + win.h * 0.8, glassHi);
    if (Math.floor(win.u * 10) % 2 === 0) {
      fillAlong(s, O, win.face, d, w, win.u + 0.04, win.u + win.w * 0.28, win.v + 1, win.v + win.h - 1, HEX.cream);
    }
    edgeAlong(s, O, win.face, d, w, win.u, win.u + win.w, win.v, win.v + win.h);
  }

  const doorU = def.door + 0.05;
  const doorW = Math.min(0.85, w * 0.4);
  fillAlong(s, O, 'south', d, w, doorU, doorU + doorW, 0, 15, HEX.bark);
  fillAlong(s, O, 'south', d, w, doorU + doorW * 0.7, doorU + doorW * 0.82, 6, 8, HEX.gold);
  edgeAlong(s, O, 'south', d, w, doorU, doorU + doorW, 0, 15);

  if (def.cross) {
    const cu = w * 0.72;
    const cv = H * 0.58;
    fillAlong(s, O, 'south', d, w, cu, cu + 0.18, cv, cv + 10, HEX.rose);
    fillAlong(s, O, 'south', d, w, cu - 0.28, cu + 0.46, cv + 3.5, cv + 6.2, HEX.rose);
  }

  if (def.flag) {
    const p0 = O(def.flag.x, def.flag.y, H + 2);
    const p1 = O(def.flag.x, def.flag.y, H + 20);
    for (let t = 0; t <= 1; t += 0.04) {
      plot(s, Math.round(p0[0] + (p1[0] - p0[0]) * t), Math.round(p0[1] + (p1[1] - p0[1]) * t), HEX.ink);
    }
  }

  silhouette(s, HEX.ink);

  for (const win of wins) edgeAlong(s, O, win.face, d, w, win.u, win.u + win.w, win.v, win.v + win.h);
  edgeAlong(s, O, 'south', d, w, doorU, doorU + doorW, 0, 15);

  if (def.battlement) {
    for (let u = 0.2; u < w - 0.3; u += 0.85) {
      fillAlong(s, O, 'south', d, w, u, u + 0.45, 1, 6, HEX.path);
      fillAlong(s, O, 'south', d, w, u, u + 0.45, 1, 2, HEX.pathDark);
    }
  }

  wear(s);

  if (def.sign) hangSign(s, O, doorU + doorW / 2, d, def.sign);

  const south = O(w, d, 0);
  const smokes = (def.stacks || []).map((st) => {
    const p = O(st.x + 0.25, st.y + 0.25, H + 16);
    return { x: Math.round(p[0]), y: Math.round(p[1]) };
  });
  let flag = null;
  if (def.flag) {
    const p = O(def.flag.x, def.flag.y, H + 20);
    flag = { x: Math.round(p[0]), y: Math.round(p[1]) };
  }
  s.anchorX = Math.round(south[0]);
  s.anchorY = Math.round(south[1]);
  s.smokes = smokes;
  s.flag = flag;
  return s;
}

function spread(p) {
  return p;
}

function wear(s) {
  const pairs = [
    [HEX.roof, HEX.roofDark],
    [HEX.roofLight, HEX.roof],
    [HEX.cream, HEX.creamShade],
    [HEX.paper, HEX.cream],
    [HEX.wood, HEX.bark],
    [HEX.uniform, HEX.uniformDark],
    [HEX.stone, HEX.stoneDark],
  ];
  for (let y = 0; y < s.h; y++) {
    for (let x = 0; x < s.w; x++) {
      if (((x * 5 + y * 3) % 11) !== 0) continue;
      const i = (y * s.w + x) * 4;
      if (s.d[i + 3] === 0) continue;
      const hex = '#' + [s.d[i], s.d[i + 1], s.d[i + 2]].map((n) => n.toString(16).padStart(2, '0')).join('');
      const hit = pairs.find((p) => p[0] === hex);
      if (hit) plot(s, x, y, hit[1]);
    }
  }
}

function hangSign(s, O, u, d, text) {
  const anchor = O(u, d, 20);
  const tw = measureText(text, 1);
  const skew = (text.charCodeAt(0) % 5) - 2;
  const painted = text.length % 2 === 0;
  const board = painted ? HEX.cream : HEX.wood;
  const sx = Math.round(anchor[0] - tw / 2 + skew);
  const sy = Math.round(anchor[1] - 6);
  const bw = tw + 6;
  const bh = 12;
  for (let y = 0; y < bh; y++) {
    const jog = y === bh - 1 ? 1 : 0;
    for (let x = jog; x < bw - (y === 2 ? 1 : 0); x++) plot(s, sx - 3 + x, sy - 2 + y, board);
  }
  for (let x = 0; x < bw; x++) {
    if (x !== 1) plot(s, sx - 3 + x, sy - 2, HEX.ink);
    if (x < bw - 2) plot(s, sx - 2 + x, sy - 2 + bh - 1, HEX.ink);
  }
  for (let y = 0; y < bh; y++) {
    plot(s, sx - 3, sy - 2 + y, HEX.ink);
    if (y !== 3) plot(s, sx - 3 + bw - 1, sy - 2 + y, HEX.bark);
  }
  const nail = sx + Math.floor(tw / 2);
  plot(s, nail, sy - 5, HEX.ink);
  plot(s, nail, sy - 4, HEX.inksoft);
  plot(s, nail - 1, sy - 6, HEX.gold);
  drawText(s, text, sx, sy, HEX.ink, 1);
}

function autoWindows(def) {
  const wins = [];
  const doorU = def.door + 0.05;
  const doorW = 0.9;
  for (let i = 0; i < def.w; i++) {
    const u = i + 0.28;
    if (u < doorU + doorW && u + 0.42 > doorU) continue;
    if (def.w > 2 && i === def.w - 1) continue;
    wins.push({ face: 'south', u, v: Math.max(8, def.wallH * 0.42), w: 0.42, h: 7 });
  }
  if (def.d >= 2) {
    wins.push({ face: 'east', u: def.d * 0.35, v: Math.max(8, def.wallH * 0.48), w: Math.min(0.5, def.d * 0.3), h: 7 });
  }
  return wins.slice(0, 4);
}

export function getBuildingSprite(def, night) {
  const key = JSON.stringify({
    id: def.id,
    w: def.w,
    d: def.d,
    wallH: def.wallH,
    rise: def.rise,
    roof: def.roof,
    style: def.style,
    door: def.door,
    sign: def.sign,
    colors: def.colors,
    awning: def.awning,
    chimney: def.chimney,
    stacks: def.stacks,
    battlement: def.battlement,
    cross: def.cross,
    flag: def.flag,
    tower: def.roof === 'tower',
    night: !!night,
    lien: !!def.lien,
  });
  let s = cache.get(key);
  if (!s) {
    s = bakeBuilding(def, night);
    if (def.lien) {
      drawText(s, 'PARCH', s.anchorX - 16, s.anchorY - 6, HEX.gold, 1);
    }
    cache.set(key, s);
  }
  return s;
}

export function clearBuildingCache() {
  cache.clear();
}

import { FOOT_X, FOOT_Y, VIEW_H, VIEW_W } from './const.js';
import { getSprite } from './character.js';
import { blit, plot } from './draw.js';
import { getBuildingSprite } from './buildings.js';
import { HEX, groundTones, isNight, skyFor } from './palette.js';
import { BENCH, BIKE, BUSH, CLOUD, CRATE, FENCE, FLOWERS, LAMP, LAMP_OFF, LAUNDRY, MAILBOX, PUDDLE, STUMP, TRASH, TREE, TREE_ROUND, TREE_TALL, WELL, shadowBlob } from './props.js';
import { project } from './project.js';
import {
  BUILDINGS, CREEK, GROVE, LAMPS, MAP_H, MAP_W, T, TREES, WELL as WELL_AT,
  doorOf, homeVisual, isStump, tileAt,
} from './town.js';

const DOOR_LIST = BUILDINGS.map((b) => doorOf(b));

const STAR = [
  [12, 8], [40, 18], [70, 6], [110, 22], [150, 10], [190, 4], [230, 16],
  [270, 8], [310, 20], [350, 6], [400, 14], [440, 9], [20, 28], [180, 26], [420, 24],
];

function drawCloud(s, sprite, x, y) {
  blit(s, sprite, x, y, 1);
}

function smoke(s, x, y, frame, heavy) {
  const c = heavy ? HEX.plum : HEX.stone;
  const d = heavy ? HEX.inksoft : HEX.paper;
  const f = ((Math.floor(Number(frame)) % 4) + 4) % 4;
  const puffs = [
    [[0, 0], [1, 0], [2, -1], [-1, -1], [0, -2], [1, -3], [3, -2]],
    [[0, -1], [2, -1], [-1, -2], [1, -2], [0, -4], [2, -4], [-2, -3]],
    [[1, -2], [0, -3], [2, -3], [-1, -4], [1, -5], [3, -5], [0, -6]],
    [[0, -3], [1, -4], [-2, -4], [2, -5], [0, -6], [1, -7], [-1, -6]],
  ];
  const p = puffs[Number.isFinite(f) ? f : 0];
  for (const [dx, dy] of p) plot(s, x + dx, y + dy, (dx + dy + f) % 3 === 0 ? d : c);
}

function flag(s, x, y, frame) {
  const wave = frame % 3;
  plot(s, x, y, HEX.ink);
  for (let i = 0; i < 6; i++) {
    const yy = y + ((i + wave) % 2 === 0 ? 0 : 1);
    plot(s, x + 1 + i, yy, i < 3 ? HEX.uniform : HEX.gold);
    plot(s, x + 1 + i, yy + 1, HEX.uniformDark);
  }
}

export function renderWorld(surf, opts) {
  const { state, cam, anim, actors } = opts;
  const hour = state.hour;
  const pollution = state.pollution || 0;
  const night = isNight(hour);
  const tones = groundTones(hour);
  for (let i = 0; i < surf.d.length; i += 4) surf.d[i + 3] = 0;
  const sky = skyFor(hour);
  const [sr, sg, sb] = skyRgb(sky);
  for (let i = 0; i < surf.d.length; i += 4) {
    surf.d[i] = sr;
    surf.d[i + 1] = sg;
    surf.d[i + 2] = sb;
    surf.d[i + 3] = 255;
  }

  if (night) {
    for (const [x, y] of STAR) plot(surf, x, y, HEX.lamp);
  } else {
    const drift = Math.floor(anim * 8) % (VIEW_W + 40);
    drawCloud(surf, CLOUD[0], ((drift) % (VIEW_W + 30)) - 20, 12);
    drawCloud(surf, CLOUD[1], ((drift * 0.6 + 180) % (VIEW_W + 30)) - 20, 28);
  }

  for (let sum = 0; sum < MAP_W + MAP_H; sum++) {
    for (let tx = 0; tx < MAP_W; tx++) {
      const ty = sum - tx;
      if (ty < 0 || ty >= MAP_H) continue;
      const [sx, sy] = project(tx, ty, 0, cam.x, cam.y);
      if (sx < -40 || sy < -40 || sx > VIEW_W + 40 || sy > VIEW_H + 40) continue;
      const t = tileAt(tx, ty);
      let fill = tones.grass;
      if (t === T.PATH) fill = tones.path;
      else if (t === T.WOOD) fill = HEX.wood;
      else if (t === T.WATER) fill = pollution >= 60 ? HEX.plum : pollution >= 30 ? HEX.plumDark : tones.water;
      else if (t === T.DIRT) fill = HEX.pathDark;
      else if (t === T.FENCE) fill = tones.grass;
      fillDiamondFast(surf, sx, sy, fill);
      dressGround(surf, sx, sy, tx, ty, t, anim, pollution);
      for (const door of DOOR_LIST) {
        if (door.x === tx && door.y === ty) {
          plot(surf, sx - 2, sy + 10, HEX.gold);
          plot(surf, sx - 1, sy + 11, HEX.goldDark);
          plot(surf, sx, sy + 10, HEX.gold);
          plot(surf, sx + 1, sy + 11, HEX.goldDark);
          plot(surf, sx + 2, sy + 10, HEX.gold);
        }
      }
    }
  }

  const bag = [];
  for (const def of BUILDINGS) {
    const visual = def.id === 'home' ? homeVisual(def, state) : def;
    const sprite = getBuildingSprite(visual, night);
    const [sx, sy] = project(def.x + def.w, def.y + def.d, 0, cam.x, cam.y);
    bag.push({
      key: def.x + def.w / 2 + def.y + def.d - 0.25,
      draw: () => {
        blit(surf, sprite, sx - sprite.anchorX, sy - sprite.anchorY, 1);
        const heavy = pollution > 40;
        for (const sm of sprite.smokes || []) {
          smoke(surf, sx - sprite.anchorX + sm.x, sy - sprite.anchorY + sm.y, Math.floor(anim * 3), heavy);
        }
        if (sprite.flag) {
          flag(surf, sx - sprite.anchorX + sprite.flag.x, sy - sprite.anchorY + sprite.flag.y, Math.floor(anim * 4));
        }
      },
    });
  }

  for (const tree of TREES) {
    const dead = isStump(tree, pollution);
    const shapes = [TREE, TREE_TALL, TREE_ROUND];
    const spr = dead ? STUMP : shapes[(tree.x * 3 + tree.y) % shapes.length];
    const [sx, sy] = project(tree.x + 0.5, tree.y + 0.5, 0, cam.x, cam.y);
    bag.push({
      key: tree.x + tree.y + 0.8,
      draw: () => blit(surf, spr, sx - spr.anchorX, sy - spr.anchorY, 1),
    });
  }

  for (const lamp of LAMPS) {
    const spr = night || hour >= 17 || hour < 6 ? LAMP : LAMP_OFF;
    const [sx, sy] = project(lamp.x + 0.5, lamp.y + 0.5, 0, cam.x, cam.y);
    bag.push({
      key: lamp.x + lamp.y + 0.35,
      draw: () => blit(surf, spr, sx - spr.anchorX, sy - spr.anchorY, 1),
    });
  }

  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      if (tileAt(x, y) !== T.FENCE) continue;
      const [sx, sy] = project(x + 0.5, y + 0.5, 0, cam.x, cam.y);
      bag.push({
        key: x + y + 0.4,
        draw: () => blit(surf, FENCE, sx - FENCE.anchorX, sy - FENCE.anchorY, 1),
      });
    }
  }

  {
    const [sx, sy] = project(WELL_AT.x + 0.5, WELL_AT.y + 0.5, 0, cam.x, cam.y);
    bag.push({
      key: WELL_AT.x + WELL_AT.y + 0.7,
      draw: () => blit(surf, WELL, sx - WELL.anchorX, sy - WELL.anchorY, 1),
    });
  }

  const clutter = [
    { spr: MAILBOX, x: 6.2, y: 24.6 },
    { spr: MAILBOX, x: 11.1, y: 24.7 },
    { spr: MAILBOX, x: 14.8, y: 24.6 },
    { spr: CRATE, x: 10.5, y: 9.8 },
    { spr: CRATE, x: 23.4, y: 9.8 },
    { spr: CRATE, x: 25.2, y: 23.5 },
    { spr: CRATE, x: 29.4, y: 18.6 },
    { spr: LAUNDRY, x: 5.2, y: 22.4 },
    { spr: LAUNDRY, x: 9.4, y: 20.2 },
    { spr: LAUNDRY, x: 14.4, y: 20.4 },
    { spr: PUDDLE, x: 17.4, y: 11.2 },
    { spr: PUDDLE, x: 22.2, y: 15.2 },
    { spr: PUDDLE, x: 8.6, y: 17.4 },
    { spr: PUDDLE, x: 27.5, y: 17.6 },
    { spr: BENCH, x: 19.2, y: 10.4 },
    { spr: BENCH, x: 23.6, y: 15.8 },
    { spr: BENCH, x: 15.2, y: 17.2 },
    { spr: BIKE, x: 19.6, y: 9.6 },
    { spr: BIKE, x: 24.4, y: 16.4 },
    { spr: BIKE, x: 7.4, y: 24.8 },
    { spr: TRASH, x: 21.6, y: 9.7 },
    { spr: TRASH, x: 28.4, y: 16.4 },
    { spr: TRASH, x: 16.8, y: 23.4 },
    { spr: FLOWERS, x: 4.4, y: 20.4 },
    { spr: FLOWERS, x: 7.6, y: 20.2 },
    { spr: FLOWERS, x: 12.4, y: 20.5 },
    { spr: FLOWERS, x: 25.4, y: 12.4 },
    { spr: FLOWERS, x: 30.2, y: 11.4 },
    { spr: BUSH, x: 4.2, y: 16.4 },
    { spr: BUSH, x: 9.2, y: 12.4 },
    { spr: BUSH, x: 15.4, y: 19.4 },
    { spr: BUSH, x: 20.4, y: 18.4 },
    { spr: BUSH, x: 29.2, y: 14.4 },
    { spr: BUSH, x: 31.4, y: 20.4 },
    { spr: LAMP, x: 18.4, y: 16.4 },
    { spr: FENCE, x: 3.4, y: 20.8 },
    { spr: FENCE, x: 13.6, y: 19.6 },
  ];
  for (const item of clutter) {
    const [sx, sy] = project(item.x, item.y, 0, cam.x, cam.y);
    bag.push({
      key: item.x + item.y + 0.2,
      draw: () => blit(surf, item.spr, sx - item.spr.anchorX, sy - item.spr.anchorY, 1),
    });
  }

  for (const sign of [CREEK, GROVE]) {
    const [sx, sy] = project(sign.x + 0.5, sign.y + 0.5, 0, cam.x, cam.y);
    bag.push({
      key: sign.x + sign.y + 0.45,
      draw: () => {
        blit(surf, FENCE, sx - 2, sy - 8, 1);
        plot(surf, sx, sy - 10, HEX.gold);
      },
    });
  }

  for (const actor of actors) {
    const frame = actor.moving ? ([0, 1, 2, 1][Math.floor(actor.dist * 2.4) % 4]) : 1;
    const idle = actor.moving ? 0 : (Math.floor(anim * 2 + (actor.x || 0)) % 2 === 0 ? 0 : -1);
    const bob = (actor.moving && Math.floor(actor.dist * 2.4) % 4 === 3 ? -1 : 0) + idle;
    const spr = getSprite(actor.look, actor.dir || 'south', frame);
    const [sx, sy] = project(actor.x, actor.y, 0, cam.x, cam.y);
    const t = tileAt(Math.floor(actor.x), Math.floor(actor.y));
    const shade = t === T.PATH || t === T.WOOD ? HEX.pathDark : HEX.grassShadow;
    bag.push({
      key: actor.x + actor.y + 0.05,
      draw: () => {
        shadowBlob(surf, sx, sy, shade);
        blit(surf, spr, sx - FOOT_X, sy - FOOT_Y + bob, 1);
      },
    });
  }

  bag.sort((a, b) => a.key - b.key);
  for (const item of bag) item.draw();
}

function skyRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function tileHash(x, y) {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return (n ^ (n >>> 16)) >>> 0;
}

function dressGround(surf, sx, sy, tx, ty, t, anim, pollution) {
  const h = tileHash(tx, ty);
  if (t === T.GRASS || t === T.FENCE) {
    const tufts = 1 + (h % 3);
    for (let i = 0; i < tufts; i++) {
      const px = sx - 10 + ((h >> (i * 3)) % 18);
      const py = sy + 3 + ((h >> (i * 2 + 4)) % 9);
      const col = (h >> i) & 1 ? HEX.grassLight : HEX.grassShadow;
      plot(surf, px, py, col);
      if ((h >> (i + 2)) & 1) plot(surf, px + 1, py, col);
    }
    if (h % 19 === 0) plot(surf, sx + 2, sy + 7, HEX.rose);
  } else if (t === T.PATH || t === T.DIRT) {
    const pebbles = t === T.DIRT ? 3 : 2;
    for (let i = 0; i < pebbles; i++) {
      const px = sx - 8 + ((h >> (i * 4)) % 16);
      const py = sy + 4 + ((h >> (i * 2)) % 8);
      plot(surf, px, py, i === 0 ? HEX.pathDark : HEX.pathShade);
    }
    if (h % 17 === 3) {
      plot(surf, sx - 2, sy + 9, HEX.roofDark);
      plot(surf, sx + 4, sy + 7, HEX.goldDark);
    }
    if (t === T.PATH && h % 4 !== 0) {
      plot(surf, sx - 12 + (h % 5), sy + 4, HEX.grass);
      plot(surf, sx + 8 - (h % 4), sy + 12, HEX.grassShadow);
    }
    if (t === T.PATH && h % 5 === 1) {
      const c = HEX.pathDark;
      plot(surf, sx - 2, sy + 8, c);
      plot(surf, sx - 1, sy + 9, c);
      plot(surf, sx, sy + 9, c);
      plot(surf, sx + 1, sy + 10, c);
    }
  } else if (t === T.WATER) {
    const phase = Math.floor(anim * 3 + tx) % 4;
    const ripples = [[-6, 7], [2, 6], [7, 9], [-1, 11], [4, 8]];
    const dirty = pollution >= 30;
    for (let i = 0; i < ripples.length; i++) {
      if ((i + phase + ty) % 2 !== 0) continue;
      const [dx, dy] = ripples[i];
      const shift = phase - 1;
      plot(surf, sx + dx + shift, sy + dy, dirty ? HEX.plum : HEX.waterLight);
      plot(surf, sx + dx + shift + 1, sy + dy, dirty ? HEX.rose : HEX.water);
    }
  } else if (t === T.WOOD) {
    if ((tx + Math.floor(anim)) % 2 === 0) plot(surf, sx - 3, sy + 8, HEX.bark);
    plot(surf, sx + 2, sy + 6, HEX.pathDark);
  }
}

function fillDiamondFast(s, topX, topY, color) {
  const hw = 16;
  const hh = 8;
  const cx = topX;
  const cy = topY + hh;
  const cr = parseInt(color.slice(1), 16);
  const r = (cr >> 16) & 255;
  const g = (cr >> 8) & 255;
  const b = cr & 255;
  for (let y = topY; y <= topY + hh * 2; y++) {
    if (y < 0 || y >= s.h) continue;
    const dy = Math.abs(y + 0.5 - cy) / hh;
    if (dy > 1) continue;
    const half = (1 - dy) * hw;
    const x0 = Math.max(0, Math.ceil(cx - half));
    const x1 = Math.min(s.w - 1, Math.floor(cx + half - 0.001));
    const row = y * s.w;
    for (let x = x0; x <= x1; x++) {
      const i = (row + x) * 4;
      s.d[i] = r;
      s.d[i + 1] = g;
      s.d[i + 2] = b;
      s.d[i + 3] = 255;
    }
  }
}

export { VIEW_W, VIEW_H };

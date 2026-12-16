import { FOOT_X, FOOT_Y, VIEW_H, VIEW_W } from './const.js';
import { getSprite } from './character.js';
import { blit, plot } from './draw.js';
import { getBuildingSprite } from './buildings.js';
import { HEX, groundTones, isNight, skyFor } from './palette.js';
import { CLOUD, FENCE, LAMP, LAMP_OFF, STUMP, TREE, WELL, shadowBlob } from './props.js';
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
  const d = heavy ? HEX.plumDark : HEX.inksoft;
  const f = ((Math.floor(Number(frame)) % 3) + 3) % 3;
  const puffs = [
    [[0, 0], [1, 0], [0, -1], [-1, -2], [1, -2], [2, -3]],
    [[0, -1], [1, -1], [-1, -2], [0, -3], [1, -3], [2, -4]],
    [[0, -2], [1, -2], [-1, -3], [0, -4], [2, -4], [1, -5]],
  ];
  const p = puffs[Number.isFinite(f) ? f : 0];
  for (const [dx, dy] of p) plot(s, x + dx, y + dy, (dx + dy) % 2 === 0 ? c : d);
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
      let edge = tones.grassEdge;
      if (t === T.PATH) {
        fill = tones.path;
        edge = tones.pathEdge;
      } else if (t === T.WOOD) {
        fill = HEX.wood;
        edge = HEX.bark;
      } else if (t === T.WATER) {
        const dirty = pollution >= 60 ? HEX.plum : pollution >= 30 ? HEX.plumDark : tones.water;
        const dirtyEdge = pollution >= 30 ? HEX.plumDark : tones.waterEdge;
        fill = dirty;
        edge = dirtyEdge;
      } else if (t === T.DIRT) {
        fill = HEX.pathDark;
        edge = HEX.bark;
      } else if (t === T.FENCE) {
        fill = tones.grass;
        edge = tones.grassEdge;
      }
      fillDiamondFast(surf, sx, sy, fill, edge);
      if (t === T.PATH && ((tx * 3 + ty * 5) % 7 === 0)) plot(surf, sx + 2, sy + 8, tones.pathEdge);
      if (t === T.GRASS && ((tx * 5 + ty * 3) % 11 === 0)) plot(surf, sx + 4, sy + 7, HEX.rose);
      if (t === T.WATER) {
        const wob = Math.floor(anim * 2 + tx) % 2;
        plot(surf, sx - 4 + wob, sy + 8, pollution >= 30 ? HEX.plum : tones.waterLite);
      }
      if (t === T.WOOD && (ty % 2 === 0)) plot(surf, sx, sy + 8, HEX.bark);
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
    const spr = dead ? STUMP : TREE;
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
    const bob = actor.moving && Math.floor(actor.dist * 2.4) % 4 === 3 ? -1 : 0;
    const spr = getSprite(actor.look, actor.dir || 'south', frame);
    const [sx, sy] = project(actor.x, actor.y, 0, cam.x, cam.y);
    const t = tileAt(Math.floor(actor.x), Math.floor(actor.y));
    const shade = t === T.PATH || t === T.WOOD ? HEX.pathDark : HEX.grassShadow;
    bag.push({
      key: actor.x + actor.y,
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

function fillDiamondFast(s, topX, topY, color, edge) {
  const hw = 16;
  const hh = 8;
  const cx = topX;
  const cy = topY + hh;
  const cr = parseInt(color.slice(1), 16);
  const er = parseInt(edge.slice(1), 16);
  const crR = (cr >> 16) & 255;
  const crG = (cr >> 8) & 255;
  const crB = cr & 255;
  const eR = (er >> 16) & 255;
  const eG = (er >> 8) & 255;
  const eB = er & 255;
  for (let y = topY; y <= topY + hh * 2; y++) {
    if (y < 0 || y >= s.h) continue;
    const dy = Math.abs(y + 0.5 - cy) / hh;
    if (dy > 1) continue;
    const half = (1 - dy) * hw;
    const x0 = Math.max(0, Math.ceil(cx - half));
    const x1 = Math.min(s.w - 1, Math.floor(cx + half - 0.001));
    const south = y + 0.5 > cy + hh * 0.25;
    const r = south ? eR : crR;
    const g = south ? eG : crG;
    const b = south ? eB : crB;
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

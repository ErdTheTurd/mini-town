/** Bramble Ink — the only colors Mini Town is allowed to use. */

export const HEX = {
  ink: '#1c1614',
  inksoft: '#3a2e28',
  paper: '#f7f3ea',
  cream: '#f3ead7',
  creamShade: '#dccbb0',
  grassShadow: '#3f5233',
  grass: '#5e7a45',
  grassLight: '#97b56a',
  path: '#cbb892',
  pathShade: '#a48968',
  pathDark: '#6b4e36',
  bark: '#4a2c22',
  wood: '#a56b3c',
  roofDark: '#8a3a32',
  roof: '#c45c3e',
  roofLight: '#e08968',
  stoneDark: '#6e6a64',
  stone: '#b7b2a8',
  waterDark: '#2f5e6e',
  water: '#6ea3b4',
  waterLight: '#c5e0e6',
  skyDawn: '#f0c9a0',
  skyDusk: '#e08a5a',
  skyNight: '#241c28',
  gold: '#e6b143',
  goldDark: '#a87428',
  lamp: '#f6e2a8',
  plum: '#7a4e86',
  plumDark: '#4e3058',
  rose: '#d45d72',
  uniform: '#2f6a4a',
  uniformDark: '#1e4634',
};

export const SKINS = {
  porcelain: { light: '#f7e3d6', base: '#f0c8b4', shadow: '#d7a88e' },
  peach: { light: '#f3d3b8', base: '#e8b48e', shadow: '#c98a62' },
  tan: { light: '#e6bb92', base: '#d09260', shadow: '#b07248' },
  amber: { light: '#d09260', base: '#b07248', shadow: '#8a5434' },
  brown: { light: '#b07248', base: '#8a5434', shadow: '#5c3828' },
  deep: { light: '#8a5434', base: '#5c3828', shadow: '#3a241c' },
};

export const SKIN_ORDER = ['porcelain', 'peach', 'tan', 'amber', 'brown', 'deep'];

/** Hair reuses the town palette so heads belong to the same paint box. */
export const HAIRS = {
  jet: { light: HEX.inksoft, base: HEX.ink, shadow: HEX.ink },
  cocoa: { light: HEX.wood, base: HEX.bark, shadow: HEX.inksoft },
  auburn: { light: HEX.roof, base: HEX.roofDark, shadow: HEX.bark },
  honey: { light: HEX.gold, base: HEX.goldDark, shadow: HEX.pathDark },
  ash: { light: HEX.paper, base: HEX.stone, shadow: HEX.stoneDark },
  raven: { light: HEX.waterDark, base: HEX.skyNight, shadow: HEX.ink },
};

export const HAIR_ORDER = ['jet', 'cocoa', 'auburn', 'honey', 'ash', 'raven'];

export const CLOTH = {
  brick: { light: HEX.roofLight, base: HEX.roof, shadow: HEX.roofDark },
  moss: { light: HEX.grassLight, base: HEX.grass, shadow: HEX.grassShadow },
  creek: { light: HEX.waterLight, base: HEX.water, shadow: HEX.waterDark },
  plum: { light: HEX.rose, base: HEX.plum, shadow: HEX.plumDark },
  cream: { light: HEX.paper, base: HEX.cream, shadow: HEX.creamShade },
  gold: { light: HEX.lamp, base: HEX.gold, shadow: HEX.goldDark },
  rose: { light: HEX.cream, base: HEX.rose, shadow: HEX.roofDark },
  navy: { light: HEX.stoneDark, base: HEX.skyNight, shadow: HEX.ink },
  uniform: { light: HEX.grass, base: HEX.uniform, shadow: HEX.uniformDark },
  khaki: { light: HEX.path, base: HEX.pathShade, shadow: HEX.pathDark },
  bark: { light: HEX.wood, base: HEX.bark, shadow: HEX.inksoft },
};

export const TOP_COLORS = ['brick', 'moss', 'creek', 'plum', 'cream', 'gold', 'rose', 'navy'];
export const PANTS_COLORS = ['navy', 'bark', 'khaki', 'plum', 'uniform', 'brick'];

export const BOOT = { light: HEX.wood, base: HEX.bark, shadow: HEX.ink };

export const HATS = {
  cap: { light: HEX.roofLight, base: HEX.roof, shadow: HEX.roofDark },
  brim: { light: HEX.path, base: HEX.pathShade, shadow: HEX.pathDark },
  bow: { light: HEX.cream, base: HEX.rose, shadow: HEX.roofDark },
  duty: { light: HEX.grassLight, base: HEX.uniform, shadow: HEX.uniformDark },
};

export function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function skyFor(hour) {
  if (hour >= 5 && hour < 8) return HEX.skyDawn;
  if (hour >= 8 && hour < 17) return HEX.waterLight;
  if (hour >= 17 && hour < 20) return HEX.skyDusk;
  return HEX.skyNight;
}

export function isNight(hour) {
  return hour >= 19 || hour < 6;
}

export function isDusk(hour) {
  return hour >= 17 && hour < 19;
}

export function groundTones(hour) {
  if (isNight(hour)) {
    return {
      grass: HEX.grassShadow,
      grassEdge: HEX.inksoft,
      grassLite: HEX.grass,
      path: HEX.pathDark,
      pathEdge: HEX.bark,
      pathLite: HEX.pathShade,
      water: HEX.waterDark,
      waterEdge: HEX.skyNight,
      waterLite: HEX.plumDark,
    };
  }
  if (isDusk(hour)) {
    return {
      grass: HEX.grass,
      grassEdge: HEX.grassShadow,
      grassLite: HEX.pathDark,
      path: HEX.pathShade,
      pathEdge: HEX.pathDark,
      pathLite: HEX.path,
      water: HEX.water,
      waterEdge: HEX.waterDark,
      waterLite: HEX.skyDusk,
    };
  }
  return {
    grass: HEX.grass,
    grassEdge: HEX.grassShadow,
    grassLite: HEX.grassLight,
    path: HEX.path,
    pathEdge: HEX.pathShade,
    pathLite: HEX.creamShade,
    water: HEX.water,
    waterEdge: HEX.waterDark,
    waterLite: HEX.waterLight,
  };
}

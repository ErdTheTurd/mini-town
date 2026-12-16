/** Bramble Ink — the only colors Mini Town is allowed to use. */

/** Cozy town box: ink, paper, grass, earth, brick, creek, gold, one berry. */
export const HEX = {
  ink: '#2c241c',
  inksoft: '#4a3b2e',
  paper: '#f6edd8',
  cream: '#e7d4b0',
  creamShade: '#cbb892',
  grassShadow: '#3e5630',
  grass: '#6a8a48',
  grassLight: '#8eaf62',
  path: '#d2b48a',
  pathShade: '#a68458',
  pathDark: '#6e4e34',
  bark: '#4a3024',
  wood: '#a56b3c',
  roofDark: '#7a342c',
  roof: '#c45c3e',
  roofLight: '#e08968',
  stoneDark: '#8a6244',
  stone: '#d2b48a',
  waterDark: '#2c5560',
  water: '#4e8490',
  waterLight: '#b7d4ce',
  skyDawn: '#f0d0a8',
  skyDusk: '#e08a5a',
  skyNight: '#241c16',
  gold: '#e6b143',
  goldDark: '#a87428',
  lamp: '#f6e2a8',
  plum: '#7a3e58',
  plumDark: '#4e2a38',
  rose: '#c45d6a',
  uniform: '#4a6a38',
  uniformDark: '#2f4528',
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

export type Mode = '1d' | 'life' | 'elements';

export const ElementKind = {
  Empty: 0,
  Stone: 1,
  Sand: 2,
  Wood: 3,
  Fire: 4,
  LightSmoke: 5,
  DarkSmoke: 6,
  Water: 7,
  Balloon: 8,
} as const;

export type ElementKindValue = (typeof ElementKind)[keyof typeof ElementKind];

export type Rgb = readonly [number, number, number];

export const COLOR_DEAD: Rgb = [255, 255, 255];
export const COLOR_ALIVE: Rgb = [17, 24, 39];

export const ELEMENT_COLORS: Record<ElementKindValue, Rgb> = {
  [ElementKind.Empty]: [248, 250, 252],
  [ElementKind.Stone]: [55, 65, 81],
  [ElementKind.Sand]: [234, 179, 8],
  [ElementKind.Wood]: [120, 53, 15],
  [ElementKind.Fire]: [239, 68, 68],
  [ElementKind.LightSmoke]: [203, 213, 225],
  [ElementKind.DarkSmoke]: [71, 85, 105],
  [ElementKind.Water]: [37, 99, 235],
  [ElementKind.Balloon]: [236, 72, 153],
};

const WATER_SHADES: ReadonlyArray<readonly [number, Rgb]> = [
  [10, [191, 219, 254]],
  [20, [147, 197, 253]],
  [40, [96, 165, 250]],
  [60, [59, 130, 246]],
  [80, [37, 99, 235]],
  [Infinity, [29, 78, 216]],
];

export function waterColor(amount: number): Rgb {
  for (const [threshold, color] of WATER_SHADES) {
    if (amount <= threshold) return color;
  }
  return WATER_SHADES[WATER_SHADES.length - 1][1];
}

export const ELEMENT_LABELS: Record<ElementKindValue, string> = {
  [ElementKind.Empty]: 'Brisalec',
  [ElementKind.Stone]: 'Stena',
  [ElementKind.Sand]: 'Pesek',
  [ElementKind.Wood]: 'Les',
  [ElementKind.Fire]: 'Ogenj',
  [ElementKind.LightSmoke]: 'Svetel dim',
  [ElementKind.DarkSmoke]: 'Temen dim',
  [ElementKind.Water]: 'Voda',
  [ElementKind.Balloon]: 'Balon',
};

export const SMOKE_LIFETIME = 12;
export const WATER_FULL = 100;
export const WATER_MIN_DRAW = 0.5;

/**
 * Fixed Studio palette (docs/studio/contracts.md §4, §7).
 *
 * `colorIndex 0` is reserved for "unfilled" and never names a real
 * color. Indices 1..N are the fixed workspace palette locked by PR #3;
 * a custom/eyedropper color outside this table travels as a palette
 * override in the share codec (contracts §4) under an index > N.
 * Pure module: no DOM — unit-testable in Node.
 */

export const COLOR_INDEX_UNFILLED = 0;

export interface PaletteEntry {
  readonly index: number;
  readonly name: string;
  /** 0xRRGGBB */
  readonly rgb: number;
}

export const FIXED_PALETTE: readonly PaletteEntry[] = [
  { index: 1, name: 'Ink', rgb: 0x18181b },
  { index: 2, name: 'Slate', rgb: 0x64748b },
  { index: 3, name: 'Ash', rgb: 0x9ca3af },
  { index: 4, name: 'Sky', rgb: 0x38bdf8 },
  { index: 5, name: 'Ocean', rgb: 0x2563eb },
  { index: 6, name: 'Navy', rgb: 0x1e3a8a },
  { index: 7, name: 'Teal', rgb: 0x0d9488 },
  { index: 8, name: 'Seafoam', rgb: 0x5eead4 },
  { index: 9, name: 'Leaf', rgb: 0x22c55e },
  { index: 10, name: 'Moss', rgb: 0x4d7c0f },
  { index: 11, name: 'Lime', rgb: 0xa3e635 },
  { index: 12, name: 'Butter', rgb: 0xfde68a },
  { index: 13, name: 'Sunny', rgb: 0xfacc15 },
  { index: 14, name: 'Amber', rgb: 0xf59e0b },
  { index: 15, name: 'Tangerine', rgb: 0xfb923c },
  { index: 16, name: 'Ember', rgb: 0xea580c },
  { index: 17, name: 'Poppy', rgb: 0xdc2626 },
  { index: 18, name: 'Berry', rgb: 0xbe123c },
  { index: 19, name: 'Rose', rgb: 0xf43f5e },
  { index: 20, name: 'Blossom', rgb: 0xf9a8d4 },
  { index: 21, name: 'Petal', rgb: 0xfbcfe8 },
  { index: 22, name: 'Lilac', rgb: 0xc4b5fd },
  { index: 23, name: 'Grape', rgb: 0x7c3aed },
  { index: 24, name: 'Plum', rgb: 0x86198f },
  { index: 25, name: 'Cocoa', rgb: 0x92400e },
  { index: 26, name: 'Bark', rgb: 0x78350f },
  { index: 27, name: 'Sand', rgb: 0xd6b48c },
  { index: 28, name: 'Cream', rgb: 0xf5ebd7 },
];

export const PALETTE_SIZE = FIXED_PALETTE.length;

const PALETTE_BY_INDEX: ReadonlyMap<number, PaletteEntry> = new Map(
  FIXED_PALETTE.map((entry) => [entry.index, entry]),
);

export function paletteEntry(index: number): PaletteEntry | undefined {
  return PALETTE_BY_INDEX.get(index);
}

export function isFixedPaletteIndex(index: number): boolean {
  return PALETTE_BY_INDEX.has(index);
}

export function rgbToCssHex(rgb: number): string {
  return `#${(rgb & 0xffffff).toString(16).padStart(6, '0')}`;
}

export function cssHexToRgb(hex: string): number | null {
  const match = /^#([0-9a-f]{6})$/iu.exec(hex.trim());
  if (!match) return null;
  return Number.parseInt(match[1], 16);
}

/**
 * Resolve a colorIndex to a CSS hex string: fixed palette first, then
 * explicit overrides (overrides win on conflict, contracts §4).
 */
export function resolveColorCss(
  colorIndex: number,
  overrides: ReadonlyMap<number, number>,
): string | null {
  const override = overrides.get(colorIndex);
  if (override !== undefined) return rgbToCssHex(override);
  const entry = PALETTE_BY_INDEX.get(colorIndex);
  return entry ? rgbToCssHex(entry.rgb) : null;
}

/**
 * Allocate (or reuse) an override index for a custom RGB color.
 * Indices start above the fixed palette so they never collide with it.
 */
export function ensureOverrideIndex(
  overrides: Map<number, number>,
  rgb: number,
): number {
  for (const [index, value] of overrides.entries()) {
    if (value === rgb && index > PALETTE_SIZE) return index;
  }
  let next = PALETTE_SIZE + 1;
  while (overrides.has(next)) next += 1;
  overrides.set(next, rgb);
  return next;
}

// ------------------------------------------------------- recent swatches

/** Recent-swatch keys: `p<colorIndex>` for palette, `c<rgb>` for custom. */
export const RECENT_SWATCH_LIMIT = 8;

export function recentKeyForColorIndex(colorIndex: number): string {
  return `p${colorIndex}`;
}

export function recentKeyForRgb(rgb: number): string {
  return `c${rgb}`;
}

/** Move-to-front, de-duplicated, capped. Returns a new array. */
export function pushRecentSwatch(
  recents: readonly string[],
  key: string,
  limit = RECENT_SWATCH_LIMIT,
): string[] {
  return [...new Set([key, ...recents])].slice(0, limit);
}

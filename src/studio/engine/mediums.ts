/**
 * Studio medium presets (palette switcher + client-side finish).
 *
 * All three presets share the locked 28-slot colorIndex space
 * (docs/studio/contracts.md §4) so saved drafts and #c=/#s= share links
 * remain compatible across mediums. Every name is a generic, descriptive,
 * or traditional unbranded pigment name — no trademarked crayon, marker,
 * or paint brand names.
 *
 * Pure module: no DOM, no external origins, unit-testable in Node.
 */
import {
  FIXED_PALETTE,
  PALETTE_SIZE,
  rgbToCssHex,
  type PaletteEntry,
} from './palette';

export type StudioMediumId = 'classic' | 'wax-crayon' | 'colored-pencil';

export interface StudioMedium {
  readonly id: StudioMediumId;
  readonly label: string;
  readonly finish: 'flat' | 'wax' | 'pencil';
  readonly colors: readonly PaletteEntry[];
}

export const MEDIUM_STORAGE_KEY = 'nc-studio:medium:v1';
export const DEFAULT_MEDIUM_ID: StudioMediumId = 'classic';

function buildMedium(
  id: StudioMediumId,
  label: string,
  finish: StudioMedium['finish'],
  namesAndRgb: readonly (readonly [string, number])[],
): StudioMedium {
  const colors: PaletteEntry[] = namesAndRgb.map(([name, rgb], i) => ({
    index: i + 1,
    name,
    rgb,
  }));
  if (colors.length !== PALETTE_SIZE) {
    throw new Error(`Medium ${id} must define exactly ${PALETTE_SIZE} colors`);
  }
  return { id, label, finish, colors };
}

export const STUDIO_MEDIUMS: readonly StudioMedium[] = [
  {
    id: 'classic',
    label: 'Classic',
    finish: 'flat',
    colors: FIXED_PALETTE,
  },
  buildMedium('wax-crayon', 'Wax Crayon', 'wax', [
    ['Charcoal', 0x2b2927],
    ['Slate Grey', 0x6b7280],
    ['Warm Ash', 0xa8a29e],
    ['Sky Blue', 0x5aa9d6],
    ['Cobalt Blue', 0x2f63b8],
    ['Ultramarine', 0x283c86],
    ['Verdigris', 0x2a8f83],
    ['Seafoam', 0x8fd3c1],
    ['Meadow Green', 0x4fa457],
    ['Moss Green', 0x5d7a34],
    ['Chartreuse', 0xb4cf5b],
    ['Buttercream', 0xf5dd8e],
    ['Marigold', 0xf2b632],
    ['Ochre', 0xcf8a1d],
    ['Tangerine', 0xef8745],
    ['Burnt Sienna', 0xc75b2a],
    ['Brick Red', 0xb2382f],
    ['Crimson', 0x9e2a3a],
    ['Rose Madder', 0xd95b6a],
    ['Dusty Rose', 0xe7a3ac],
    ['Peach', 0xf5c7a3],
    ['Lavender', 0xb5a1d6],
    ['Violet', 0x76539e],
    ['Plum', 0x6d355c],
    ['Raw Umber', 0x8d5c3a],
    ['Burnt Umber', 0x6b4028],
    ['Sand', 0xd9b98d],
    ['Cream', 0xf4ead5],
  ]),
  buildMedium('colored-pencil', 'Colored Pencil', 'pencil', [
    ['Graphite', 0x3b3a38],
    ['Pewter', 0x7c7a76],
    ['Silver Mist', 0xb8b5ae],
    ['Powder Blue', 0x7fb2d4],
    ['Cerulean', 0x4b86bd],
    ['Prussian Blue', 0x2d4a70],
    ['Pine Teal', 0x4f948e],
    ['Mint', 0xa5d3c4],
    ['Sage', 0x7da168],
    ['Olive', 0x7a8347],
    ['Celery', 0xc3d18a],
    ['Vanilla', 0xf2e2ae],
    ['Honey', 0xe5b859],
    ['Yellow Ochre', 0xc99a4b],
    ['Apricot', 0xe6a177],
    ['Terracotta', 0xc07254],
    ['Brick Red', 0xb45d4f],
    ['Madder Red', 0xa84e59],
    ['Dusty Rose', 0xd68a93],
    ['Pale Blush', 0xedc0c4],
    ['Shell Pink', 0xf2d6cb],
    ['Lilac', 0xbfaed2],
    ['Wisteria', 0x8c76ad],
    ['Mulberry', 0x7b4d6b],
    ['Sienna', 0xa4714e],
    ['Cocoa', 0x78523b],
    ['Oatmeal', 0xd6c3a5],
    ['Ivory', 0xf3ecdc],
  ]),
];

const MEDIUM_BY_ID: ReadonlyMap<StudioMediumId, StudioMedium> = new Map(
  STUDIO_MEDIUMS.map((medium) => [medium.id, medium]),
);

export function isStudioMediumId(value: unknown): value is StudioMediumId {
  return typeof value === 'string' && MEDIUM_BY_ID.has(value as StudioMediumId);
}

export function getStudioMedium(id: StudioMediumId): StudioMedium {
  return MEDIUM_BY_ID.get(id) ?? STUDIO_MEDIUMS[0];
}

/** Reads the persisted medium from localStorage, degrading to Classic. */
export function readStoredMediumId(storage?: Storage | null): StudioMediumId {
  try {
    const target = storage ?? (typeof window === 'undefined' ? null : window.localStorage);
    const raw = target?.getItem(MEDIUM_STORAGE_KEY);
    return isStudioMediumId(raw) ? raw : DEFAULT_MEDIUM_ID;
  } catch {
    return DEFAULT_MEDIUM_ID;
  }
}

export function writeStoredMediumId(
  id: StudioMediumId,
  storage?: Storage | null,
): void {
  try {
    const target = storage ?? (typeof window === 'undefined' ? null : window.localStorage);
    target?.setItem(MEDIUM_STORAGE_KEY, id);
  } catch {
    // Persistence is a convenience; failure is invisible.
  }
}

export function mediumPaletteEntry(
  mediumId: StudioMediumId,
  index: number,
): PaletteEntry | undefined {
  return getStudioMedium(mediumId).colors[index - 1];
}

/** Resolve a colorIndex using the active medium's palette, then overrides. */
export function resolveMediumColorCss(
  mediumId: StudioMediumId,
  colorIndex: number,
  overrides: ReadonlyMap<number, number>,
): string | null {
  const override = overrides.get(colorIndex);
  if (override !== undefined) return rgbToCssHex(override);
  const entry = mediumPaletteEntry(mediumId, colorIndex);
  return entry ? rgbToCssHex(entry.rgb) : null;
}

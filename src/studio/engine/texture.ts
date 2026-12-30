/**
 * Client-side medium finish tiles for the Studio fill layer.
 *
 * The tiles are deterministic, seamless 64×64 RGBA patterns applied only
 * inside filled regions through the RGB hit-map mask. No SVG filters, no
 * external assets, and no texture in print/PDF output (the workspace hides
 * the texture canvas under @media print and exports a blank outline PDF).
 *
 * Pure module: returns raw RGBA bytes, testable in Node without a DOM.
 */
import type { StudioMedium } from './mediums';

export const MEDIUM_TILE_SIZE = 64;

export type MediumFinish = StudioMedium['finish'];

function hash(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Returns a 64×64 seamless RGBA tile (64*64*4 bytes). */
export function buildMediumTile(finish: MediumFinish): Uint8ClampedArray {
  const size = MEDIUM_TILE_SIZE;
  const rgba = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const offset = (y * size + x) * 4;
      const fine = hash(x, y, 11) / 4294967295;
      const coarse = hash(x >> 2, y >> 2, 29) / 4294967295;
      let light = false;
      let alpha = 0;

      if (finish === 'wax') {
        // Grainy wax-paper tooth: mottled coarse grain plus sparse dark specks.
        const grain = (fine + coarse) / 2;
        if (grain > 0.62) {
          alpha = Math.round((grain - 0.62) * 72); // up to ~27/255 dark
        } else if (grain < 0.28) {
          light = true;
          alpha = Math.round((0.28 - grain) * 50); // up to ~14/255 light
        }
        // Occasional heavier wax crumb, still subtle.
        if (hash(x, y, 47) % 97 === 0) alpha = Math.max(alpha, 34);
      } else if (finish === 'pencil') {
        // Faint 45° hatched lines (step 8 divides tile size 64 → seamless),
        // lightly broken by paper tooth so it reads as pencil, not a grid.
        const hatch = (x + y) % 8 === 0;
        const tooth = hash(x, y, 17) / 4294967295;
        if (hatch && tooth > 0.12) {
          alpha = 16 + Math.round(tooth * 18); // ~16..34/255 dark
        } else if (tooth > 0.82) {
          alpha = Math.round((tooth - 0.82) * 55); // ~0..10/255 dark
        } else if (tooth < 0.14) {
          light = true;
          alpha = Math.round((0.14 - tooth) * 65); // ~0..9/255 light
        }
      }
      // Classic ('flat') leaves alpha at 0 everywhere.
      rgba[offset] = light ? 255 : 0;
      rgba[offset + 1] = light ? 255 : 0;
      rgba[offset + 2] = light ? 255 : 0;
      rgba[offset + 3] = finish === 'flat' ? 0 : alpha;
    }
  }
  return rgba;
}

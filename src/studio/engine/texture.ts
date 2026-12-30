/**
 * Client-side medium finish tiles for the Studio fill layer.
 *
 * The tiles are deterministic, seamless 128×128 RGBA patterns applied only
 * inside filled regions through the RGB hit-map mask. No SVG filters, no
 * external assets, and no texture in print/PDF output (the workspace hides
 * the texture canvas under @media print and exports a blank outline PDF).
 *
 * Wax Crayon reads as mottled wax on paper tooth: layered coarse noise
 * drives uneven dark pigment density, with visible white paper-tooth
 * speckles showing through where the wax is thin. Colored Pencil reads as
 * directional shading: parallel strokes at ~37° (the lines of constant
 * 3x+4y) with per-pixel tooth breakup, a faint cross-hatch layer, and
 * sparse paper grain — strong enough to stay legible at phone zoom.
 *
 * Pure module: returns raw RGBA bytes, testable in Node without a DOM.
 */
import type { StudioMedium } from './mediums';

export const MEDIUM_TILE_SIZE = 128;

export type MediumFinish = StudioMedium['finish'];

function hash(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Noise sampled on a cell grid that wraps at the tile edge (seamless). */
function cellNoise(x: number, y: number, cell: number, seed: number): number {
  const cells = MEDIUM_TILE_SIZE / cell;
  const cx = ((Math.floor(x / cell) % cells) + cells) % cells;
  const cy = ((Math.floor(y / cell) % cells) + cells) % cells;
  return hash(cx, cy, seed) / 4294967295;
}

/** Returns a 128×128 seamless RGBA tile (128*128*4 bytes). */
export function buildMediumTile(finish: MediumFinish): Uint8ClampedArray {
  const size = MEDIUM_TILE_SIZE;
  const rgba = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const offset = (y * size + x) * 4;
      let light = false;
      let alpha = 0;

      if (finish === 'wax') {
        // Mottled wax density: fine grain over two coarse blotch layers, so
        // coverage varies in uneven patches instead of uniform noise.
        const fine = hash(x, y, 11) / 4294967295;
        const blotch = cellNoise(x, y, 4, 29) * 0.55 + cellNoise(x, y, 8, 43) * 0.45;
        const grain = fine * 0.38 + blotch * 0.62;
        if (grain > 0.55) {
          // Deposit: uneven waxy pigment, denser in the blotch centers.
          alpha = Math.round(16 + ((grain - 0.55) / 0.45) * 66); // ~16..82 dark
        } else if (grain < 0.375) {
          // Paper tooth showing through thin wax: white speckles.
          light = true;
          alpha = Math.round(((0.375 - grain) / 0.375) * 66); // 0..66 white
        }
        // Occasional heavier wax crumb.
        if (hash(x, y, 47) % 113 === 0) {
          light = false;
          alpha = Math.max(alpha, 92);
        }
      } else if (finish === 'pencil') {
        const tooth = hash(x, y, 17) / 4294967295;
        // Primary strokes: lines of constant 3x+4y run at ~37° to the
        // horizontal. Period 8 divides both 384 (3·128) and 512 (4·128),
        // so the stroke field tiles seamlessly.
        const u = (3 * x + 4 * y) % 8;
        if (u < 2) {
          // Stroke body, broken up by paper tooth so it reads as layered
          // pencil passes rather than a printed screen pattern.
          alpha = tooth > 0.08 ? Math.round(46 + tooth * 52) : 18; // ~46..98 dark
        } else if (u < 4) {
          // Soft shoulder beside each stroke: lighter second pass.
          alpha = Math.round(13 + tooth * 17); // ~13..30 dark
        }
        // Faint cross-hatch at the perpendicular angle, gated by coarse
        // cells so it layers unevenly instead of forming a grid.
        const v = (4 * x - 3 * y) % 8;
        if (v === 0 && cellNoise(x, y, 4, 97) > 0.55 && tooth > 0.35) {
          alpha = Math.max(alpha, Math.round(20 + tooth * 20)); // ~27..40 dark
        }
        // Sparse paper grain flecks, only where no stroke landed.
        if (alpha === 0 && hash(x, y, 71) % 23 === 0) {
          light = true;
          alpha = 30;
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

/**
 * RGB label-map hit model (docs/studio/contracts.md §3.1, §3.2).
 *
 * The label map is drawn once to an offscreen canvas; hit-testing is a
 * `getImageData` lookup decoded as `id = (R << 16) | (G << 8) | B`.
 * Loaded via an <img> (no network fetch — the single-runtime contract
 * keeps data loading in artworkManifest.ts; pixels need no CORS fetch
 * because the asset is same-origin Studio art).
 */

import {
  artworkAssetUrl,
  type StudioArtworkManifest,
} from '../data/artworkManifest';

export interface LabelMapModel {
  readonly width: number;
  readonly height: number;
  /** Decoded region ids, row-major; 0 = ink/background. */
  readonly labels: Uint32Array;
  readonly maxRegionId: number;
}

export function outlineUrl(slug: string): string {
  return artworkAssetUrl(slug, 'outline.webp');
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Artwork image failed to load.'));
    image.src = url;
  });
}

export async function loadLabelMap(
  manifest: StudioArtworkManifest,
): Promise<LabelMapModel> {
  const image = await loadImage(artworkAssetUrl(manifest.slug, 'label-map.png'));
  if (image.naturalWidth !== manifest.width || image.naturalHeight !== manifest.height) {
    throw new Error('Label map dimensions do not match the artwork manifest.');
  }
  const canvas = document.createElement('canvas');
  canvas.width = manifest.width;
  canvas.height = manifest.height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Canvas is unavailable for the label map.');
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, manifest.width, manifest.height).data;
  const labels = new Uint32Array(manifest.width * manifest.height);
  let maxRegionId = 0;
  for (let i = 0; i < labels.length; i += 1) {
    const offset = i * 4;
    const id =
      (pixels[offset] << 16) | (pixels[offset + 1] << 8) | pixels[offset + 2];
    labels[i] = id;
    if (id > maxRegionId) maxRegionId = id;
  }
  return { width: manifest.width, height: manifest.height, labels, maxRegionId };
}

/** Region id at a sheet pixel; 0 for ink/background/out-of-bounds. */
export function sampleRegion(
  model: LabelMapModel,
  x: number,
  y: number,
): number {
  if (x < 0 || y < 0 || x >= model.width || y >= model.height) return 0;
  return model.labels[y * model.width + x];
}

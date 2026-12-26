/**
 * Per-artwork manifest loader (docs/studio/contracts.md §2).
 *
 * Slug-scoped by construction: the only network fetch in Studio goes to
 * this artwork's own `regions.json`. The hub index module is the only
 * other Studio data source, and the main site catalogs are never
 * imported here. Validation enforces the §2.2 invariants the pipeline
 * guarantees; a sheet failing validation is rejected here so the
 * workspace can fail soft (read-only line-art view) instead of ever
 * reassigning colors onto wrong geometry.
 */

export interface StudioRegion {
  readonly id: number;
  readonly kind: 'panel' | 'seam';
  readonly areaPx: number;
}

export interface StudioArtworkManifest {
  readonly schema: number;
  readonly slug: string;
  readonly rev: number;
  readonly title: string;
  readonly subject: string;
  readonly style: string;
  readonly width: number;
  readonly height: number;
  readonly regionCount: number;
  readonly hasSeams: boolean;
  readonly webReady: boolean;
  readonly printOnly: boolean;
  readonly printableSlug?: string;
  readonly regions: readonly StudioRegion[];
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

export function isValidStudioSlug(slug: string): boolean {
  return SLUG_PATTERN.test(slug);
}

function studioBaseUrl(): string {
  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  return `${base}studio/art/`;
}

/** Same-origin URL for one of this artwork's published artifacts. */
export function artworkAssetUrl(
  slug: string,
  fileName: 'regions.json' | 'label-map.png' | 'outline.webp',
): string {
  if (!isValidStudioSlug(slug)) throw new Error('Invalid artwork slug.');
  return `${studioBaseUrl()}${slug}/${fileName}`;
}

function isStudioRegion(value: unknown): value is StudioRegion {
  if (!value || typeof value !== 'object') return false;
  const region = value as Partial<StudioRegion>;
  return (
    Number.isInteger(region.id) &&
    (region.id as number) >= 1 &&
    (region.kind === 'panel' || region.kind === 'seam') &&
    Number.isInteger(region.areaPx) &&
    (region.areaPx as number) > 0
  );
}

/**
 * Runtime validation of the contracts.md §2.2 invariants: positive
 * schema/rev, dense region ids 1…regionCount, computed hasSeams,
 * mutually exclusive publication flags, sane dimensions, and the
 * v1 0..1 printableSlug cardinality.
 */
export function validateArtworkManifest(
  value: unknown,
  expectedSlug: string,
): StudioArtworkManifest {
  if (!value || typeof value !== 'object') {
    throw new Error('Artwork manifest is not an object.');
  }
  const manifest = value as StudioArtworkManifest;
  if (manifest.schema !== 1) throw new Error('Unsupported artwork manifest schema.');
  if (manifest.slug !== expectedSlug) throw new Error('Artwork manifest slug mismatch.');
  if (!Number.isInteger(manifest.rev) || manifest.rev < 1) {
    throw new Error('Artwork manifest rev is invalid.');
  }
  if (
    !Number.isInteger(manifest.width) ||
    manifest.width < 1 ||
    !Number.isInteger(manifest.height) ||
    manifest.height < 1
  ) {
    throw new Error('Artwork manifest dimensions are invalid.');
  }
  if (typeof manifest.webReady !== 'boolean' || typeof manifest.printOnly !== 'boolean') {
    throw new Error('Artwork manifest publication flags are invalid.');
  }
  if (manifest.webReady && manifest.printOnly) {
    throw new Error('Artwork manifest flags are mutually exclusive.');
  }
  if (
    manifest.printableSlug !== undefined &&
    (typeof manifest.printableSlug !== 'string' ||
      !SLUG_PATTERN.test(manifest.printableSlug))
  ) {
    throw new Error('Artwork manifest printableSlug is invalid.');
  }
  if (!Array.isArray(manifest.regions) || manifest.regions.length !== manifest.regionCount) {
    throw new Error('Artwork manifest region count mismatch.');
  }
  if (!manifest.regions.every(isStudioRegion)) {
    throw new Error('Artwork manifest regions are malformed.');
  }
  const ids = new Set(manifest.regions.map((region) => region.id));
  if (ids.size !== manifest.regions.length) {
    throw new Error('Artwork manifest region ids are not unique.');
  }
  for (let id = 1; id <= manifest.regionCount; id += 1) {
    if (!ids.has(id)) throw new Error('Artwork manifest region ids are not dense.');
  }
  if (manifest.hasSeams !== manifest.regions.some((region) => region.kind === 'seam')) {
    throw new Error('Artwork manifest hasSeams mismatch.');
  }
  return manifest;
}

export async function loadArtworkManifest(
  slug: string,
): Promise<StudioArtworkManifest> {
  if (!isValidStudioSlug(slug)) throw new Error('Invalid artwork slug.');
  const response = await fetch(artworkAssetUrl(slug, 'regions.json'), {
    credentials: 'same-origin',
  });
  if (!response.ok) throw new Error(`Artwork manifest request failed (${response.status}).`);
  return validateArtworkManifest(await response.json(), slug);
}

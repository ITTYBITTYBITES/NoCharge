/**
 * `#s=` share codec, v1 (docs/studio/contracts.md §4).
 *
 * Token format: `v1.` + base64url(payload), no padding.
 *   payload := version(1 byte = 0x01) rev(varint) flags(varint)
 *              [paletteOverrides] stream
 *   flags   := bit0 = paletteOverrides present
 *              bit1 = stream is RLE-run encoded (clear = plain pairs)
 *   paletteOverrides := count(varint) (colorIndex varint, rgb varint)*
 *   stream  := plain: (regionIdDelta varint, colorIndex varint)*
 *              RLE:   (firstRegionIdDelta varint, colorIndex varint,
 *                      runLength varint)*
 *
 * Locked defaults: the decoder accepts BOTH plain and RLE streams
 * (branching on flags bit1); the encoder emits RLE runs over the fixed
 * palette. `colorIndex 0` means unfilled and is never emitted; a
 * decoder encountering an explicit 0 treats the region as unfilled.
 * Region ids are strictly ascending; deltas are therefore >= 1.
 * Pure module: no DOM, no storage — unit-testable in Node.
 */

export interface ShareState {
  readonly rev: number;
  /** regionId -> colorIndex (only filled regions, colorIndex > 0). */
  readonly fills: ReadonlyMap<number, number>;
  /** colorIndex -> 0xRRGGBB for indices outside the fixed palette. */
  readonly overrides: ReadonlyMap<number, number>;
}

export type DecodeResult =
  | { readonly status: 'ok'; readonly state: ShareState; readonly droppedUnknownIds: number }
  | { readonly status: 'too-new' }
  | { readonly status: 'malformed' };

const VERSION_BYTE = 0x01;
const TOKEN_PREFIX = 'v1.';
const SHARE_KEY = '#s=';
const BASE64URL_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const BASE64URL_LOOKUP: ReadonlyMap<string, number> = new Map(
  [...BASE64URL_ALPHABET].map((char, index) => [char, index]),
);

// ---------------------------------------------------------------- varints

function encodeVarint(value: number, out: number[]): void {
  let remaining = value;
  // Unsigned LEB128.
  do {
    let byte = remaining % 128;
    remaining = Math.floor(remaining / 128);
    if (remaining > 0) byte += 128;
    out.push(byte);
  } while (remaining > 0);
}

class ByteReader {
  private offset = 0;

  private readonly bytes: Uint8Array;

  constructor(bytes: Uint8Array) {
    this.bytes = bytes;
  }

  get done(): boolean {
    return this.offset >= this.bytes.length;
  }

  readByte(): number {
    if (this.offset >= this.bytes.length) throw new Error('Unexpected end of payload.');
    const value = this.bytes[this.offset];
    this.offset += 1;
    return value;
  }

  readVarint(): number {
    let result = 0;
    let shift = 1;
    for (;;) {
      const byte = this.readByte();
      result += (byte % 128) * shift;
      if (byte < 128) return result;
      shift *= 128;
      if (shift > 2 ** 49) throw new Error('Varint is implausibly large.');
    }
  }
}

// ------------------------------------------------------------ base64url

function bytesToBase64Url(bytes: readonly number[]): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += BASE64URL_ALPHABET[a >> 2];
    out += BASE64URL_ALPHABET[((a & 0x03) << 4) | (b >> 4)];
    if (i + 1 < bytes.length) out += BASE64URL_ALPHABET[((b & 0x0f) << 2) | (c >> 6)];
    if (i + 2 < bytes.length) out += BASE64URL_ALPHABET[c & 0x3f];
  }
  return out;
}

function base64UrlToBytes(text: string): Uint8Array {
  const bytes: number[] = [];
  let accumulator = 0;
  let bits = 0;
  for (const char of text) {
    const value = BASE64URL_LOOKUP.get(char);
    if (value === undefined) throw new Error('Invalid base64url character.');
    accumulator = (accumulator << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((accumulator >> bits) & 0xff);
    }
  }
  return new Uint8Array(bytes);
}

// ---------------------------------------------------------------- encode

export function encodeShareToken(state: ShareState): string {
  const bytes: number[] = [VERSION_BYTE];
  encodeVarint(state.rev, bytes);

  const overrideEntries = [...state.overrides.entries()]
    .filter(([index, rgb]) => index > 0 && Number.isInteger(rgb) && rgb >= 0 && rgb <= 0xffffff)
    .sort((a, b) => a[0] - b[0]);
  const hasOverrides = overrideEntries.length > 0;
  // Encoder always emits RLE (flags bit1 = 1).
  encodeVarint(hasOverrides ? 0b11 : 0b10, bytes);

  if (hasOverrides) {
    encodeVarint(overrideEntries.length, bytes);
    for (const [index, rgb] of overrideEntries) {
      encodeVarint(index, bytes);
      encodeVarint(rgb, bytes);
    }
  }

  // RLE runs over strictly ascending region ids with equal colorIndex.
  const filled = [...state.fills.entries()]
    .filter(([id, colorIndex]) => Number.isInteger(id) && id > 0 && colorIndex > 0)
    .sort((a, b) => a[0] - b[0]);
  let previousLastId = 0;
  let i = 0;
  while (i < filled.length) {
    const [firstId, colorIndex] = filled[i];
    let runLength = 1;
    while (
      i + runLength < filled.length &&
      filled[i + runLength][0] === firstId + runLength &&
      filled[i + runLength][1] === colorIndex
    ) {
      runLength += 1;
    }
    encodeVarint(firstId - previousLastId, bytes);
    encodeVarint(colorIndex, bytes);
    encodeVarint(runLength, bytes);
    previousLastId = firstId + runLength - 1;
    i += runLength;
  }

  return TOKEN_PREFIX + bytesToBase64Url(bytes);
}

// ---------------------------------------------------------------- decode

/**
 * Decode a `v1.` token. `knownRegionCount` (optional) lets the caller
 * count ids that do not exist on the opened sheet; per contracts §4.2
 * unknown ids are dropped by the workspace with honest copy, never
 * crashes, and never reassigned. Decode itself stays sheet-agnostic.
 */
export function decodeShareToken(
  token: string,
  knownRegionCount?: number,
): DecodeResult {
  const trimmed = token.trim();
  if (!trimmed.startsWith(TOKEN_PREFIX)) {
    // A token with a different `vN.` prefix was made by a newer codec.
    return /^v\d+\./u.test(trimmed) ? { status: 'too-new' } : { status: 'malformed' };
  }
  let reader: ByteReader;
  try {
    reader = new ByteReader(base64UrlToBytes(trimmed.slice(TOKEN_PREFIX.length)));
    if (reader.readByte() !== VERSION_BYTE) return { status: 'too-new' };
  } catch {
    return { status: 'malformed' };
  }

  try {
    const rev = reader.readVarint();
    if (!Number.isInteger(rev) || rev < 1) return { status: 'malformed' };
    const flags = reader.readVarint();
    const overrides = new Map<number, number>();
    if ((flags & 0b01) !== 0) {
      const count = reader.readVarint();
      for (let k = 0; k < count; k += 1) {
        const index = reader.readVarint();
        const rgb = reader.readVarint();
        if (index <= 0 || rgb > 0xffffff) return { status: 'malformed' };
        overrides.set(index, rgb);
      }
    }

    const fills = new Map<number, number>();
    let droppedUnknownIds = 0;
    const record = (regionId: number, colorIndex: number): void => {
      if (colorIndex === 0) return; // explicit 0 = unfilled (contracts §4)
      if (knownRegionCount !== undefined && regionId > knownRegionCount) {
        droppedUnknownIds += 1;
        return;
      }
      fills.set(regionId, colorIndex);
    };

    if ((flags & 0b10) !== 0) {
      let previousLastId = 0;
      while (!reader.done) {
        const delta = reader.readVarint();
        const colorIndex = reader.readVarint();
        const runLength = reader.readVarint();
        if (delta < 1 || runLength < 1) return { status: 'malformed' };
        const firstId = previousLastId + delta;
        for (let k = 0; k < runLength; k += 1) record(firstId + k, colorIndex);
        previousLastId = firstId + runLength - 1;
      }
    } else {
      let previousId = 0;
      while (!reader.done) {
        const delta = reader.readVarint();
        const colorIndex = reader.readVarint();
        if (delta < 1) return { status: 'malformed' };
        previousId += delta;
        record(previousId, colorIndex);
      }
    }

    return { status: 'ok', state: { rev, fills, overrides }, droppedUnknownIds };
  } catch {
    return { status: 'malformed' };
  }
}

/** Extract the `#s=` token from a URL hash (or raw hash text). */
export function extractShareToken(hash: string): string | null {
  const markerIndex = hash.indexOf(SHARE_KEY);
  if (markerIndex === -1) return null;
  const token = hash.slice(markerIndex + SHARE_KEY.length).split(/[&#\s]/u, 1)[0];
  return token ? token : null;
}

export function buildShareHash(token: string): string {
  return `${SHARE_KEY}${token}`;
}

import { validateProgress, type ArcadeProgress } from './arcadeProgression';
export const QR_PAYLOAD_LIMIT = 1000;
export const MAX_BACKUP_BYTES = 2_000_000;
export const canShowSyncQR = (payload: string) =>
  payload.length <= QR_PAYLOAD_LIMIT;
const b64 = (bytes: Uint8Array): string => {
  let str = '';
  for (const byte of bytes) str += String.fromCharCode(byte);
  return btoa(str)
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
};
const bytes64 = (value: string) => {
  if (!/^[A-Za-z0-9_-]*$/.test(value))
    throw Error('Invalid URL-safe encoding.');
  return Uint8Array.from(
    atob(value.replaceAll('-', '+').replaceAll('_', '/')),
    (c) => c.charCodeAt(0),
  );
};
/** 200 three-bit tiers occupy exactly 75 bytes; numeric IDs are append-only. */
export function packTiers(tiers: readonly number[]): Uint8Array {
  const out = new Uint8Array(Math.ceil((tiers.length * 3) / 8));
  tiers.forEach((tier, i) => {
    if (!Number.isInteger(tier) || tier < 0 || tier > 5)
      throw Error('Invalid tier.');
    for (let bit = 0; bit < 3; bit++)
      if (tier & (1 << bit))
        out[(i * 3 + bit) >> 3] |= 1 << ((i * 3 + bit) % 8);
  });
  return out;
}
export function unpackTiers(bytes: Uint8Array, count: number): number[] {
  if (
    !Number.isInteger(count) ||
    count < 0 ||
    count > 65536 ||
    bytes.length !== Math.ceil((count * 3) / 8)
  )
    throw Error('Invalid tier buffer.');
  return Array.from({ length: count }, (_, i) => {
    let tier = 0;
    for (let bit = 0; bit < 3; bit++)
      if (bytes[(i * 3 + bit) >> 3] & (1 << ((i * 3 + bit) % 8)))
        tier |= 1 << bit;
    if (tier > 5) throw Error('Invalid packed tier.');
    return tier;
  });
}
export function packBadges(ids: readonly number[]): Uint8Array {
  if (!ids.every((id) => Number.isInteger(id) && id >= 0 && id <= 65535))
    throw Error('Invalid badge ID.');
  const bytes = new Uint8Array(ids.length ? (Math.max(...ids) >> 3) + 1 : 0);
  ids.forEach((id) => (bytes[id >> 3] |= 1 << (id % 8)));
  return bytes;
}
export function unpackBadges(bytes: Uint8Array): number[] {
  if (bytes.length > 8192) throw Error('Badge buffer too large.');
  const ids: number[] = [];
  bytes.forEach((value, index) => {
    for (let bit = 0; bit < 8; bit++)
      if (value & (1 << bit)) ids.push(index * 8 + bit);
  });
  return ids;
}
function compact(state: ArcadeProgress): unknown[] {
  const count = Object.keys(state.tiers).length
    ? Math.max(...Object.keys(state.tiers).map(Number)) + 1
    : 0;
  return [
    1,
    state.firstSeen,
    state.lastSeen,
    Object.entries(state.actors).map(([actor, games]) => [
      actor,
      Object.entries(games).map(([id, c]) => [
        Number(id),
        c.starts,
        c.sessions,
        c.wins,
      ]),
    ]),
    count,
    b64(
      packTiers(Array.from({ length: count }, (_, id) => state.tiers[id] ?? 0)),
    ),
    b64(packBadges(state.badges)),
    state.daily,
    Object.entries(state.bests).map(([id, b]) => [
      Number(id),
      b.score ?? null,
      b.milliseconds ?? null,
    ]),
    Object.entries(state.recent).map(([id, at]) => [Number(id), at]),
    state.activityDays,
    state.pinned,
    ...(state.scopedBests ? [state.scopedBests] : []),
  ];
}
function expand(value: unknown): ArcadeProgress {
  if (
    !Array.isArray(value) ||
    ![12, 13].includes(value.length) ||
    value[0] !== 1
  )
    throw Error('Unsupported sync envelope.');
  const [
    version,
    firstSeen,
    lastSeen,
    actors,
    count,
    tiers,
    badges,
    daily,
    bests,
    recent,
    activityDays,
    pinned,
    scopedBests,
  ] = value;
  const result = {
    version,
    firstSeen,
    lastSeen,
    actors: Object.fromEntries(
      actors.map(
        ([actor, games]: [string, [number, unknown, unknown, unknown][]]) => [
          actor,
          Object.fromEntries(
            games.map(([id, starts, sessions, wins]) => [
              id,
              { starts, sessions, wins },
            ]),
          ),
        ],
      ),
    ),
    tiers: Object.fromEntries(
      unpackTiers(bytes64(tiers), count).map((tier, id) => [id, tier]),
    ),
    badges: unpackBadges(bytes64(badges)),
    daily,
    bests: Object.fromEntries(
      bests.map(
        ([id, score, milliseconds]: [number, number | null, number | null]) => [
          id,
          {
            ...(score === null ? {} : { score }),
            ...(milliseconds === null ? {} : { milliseconds }),
          },
        ],
      ),
    ),
    ...(scopedBests ? { scopedBests } : {}),
    recent: Object.fromEntries(recent),
    activityDays,
    pinned,
  };
  return validateProgress(result);
}
async function streamBytes(
  stream: ReadableStream<Uint8Array>,
): Promise<Uint8Array> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MAX_BACKUP_BYTES)
        throw Error('Backup expands beyond the safe size limit.');
      chunks.push(value);
    }
  } catch (error) {
    await reader.cancel();
    throw error;
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out;
}
export async function encodeArcadeProgress(
  state: ArcadeProgress,
  compress = true,
): Promise<string> {
  const bytes = new TextEncoder().encode(
    JSON.stringify(compact(validateProgress(structuredClone(state)))),
  );
  if (bytes.length > MAX_BACKUP_BYTES) throw Error('Backup is too large.');
  if (compress && typeof CompressionStream !== 'undefined') {
    try {
      const stream = new Blob([bytes])
        .stream()
        .pipeThrough(new CompressionStream('deflate-raw' as CompressionFormat));
      return 'd' + b64(await streamBytes(stream));
    } catch {
      /* Browser-native raw deflate unavailable: transparent uncompressed fallback. */
    }
  }
  return 'u' + b64(bytes);
}
export async function decodeArcadeProgress(
  payload: string,
): Promise<ArcadeProgress> {
  if (payload.length > MAX_BACKUP_BYTES * 1.5)
    throw Error('Sync link is too large. Use a supported JSON backup.');
  let bytes: Uint8Array = bytes64(payload.slice(1));
  if (payload[0] === 'd') {
    if (typeof DecompressionStream === 'undefined')
      throw Error(
        'This browser cannot decode compressed links. Use JSON import instead.',
      );
    bytes = await streamBytes(
      new Blob([bytes as BlobPart])
        .stream()
        .pipeThrough(
          new DecompressionStream('deflate-raw' as CompressionFormat),
        ),
    );
  } else if (payload[0] !== 'u') throw Error('Unknown sync encoding.');
  if (bytes.length > MAX_BACKUP_BYTES) throw Error('Backup is too large.');
  return expand(
    JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)),
  );
}

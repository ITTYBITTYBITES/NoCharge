# NoCharge Studio — Runtime Contracts

> **Status:** Bootstrap contract (PR #1 / Phase 1 docs). Normative for the
> pipeline (PR #2), the workspace engine (PR #3), and cutover (PR #5).
> Any deviation requires a same-commit update here + a
> [`drift-log.md`](./drift-log.md) row.
>
> Related: [architecture.md](./architecture.md) ·
> [pipeline.md](./pipeline.md) ·
> [monetization-and-compliance.md](./monetization-and-compliance.md)

## 1. Principles

1. **One runtime path.** RGB hit-map + line-art overlay. No dual SVG/PNG
   engine, no fallback geometry format.
2. **`rev`-pinned artwork.** A sheet's geometry and its fills are only
   meaningful together; every saved/shared state carries the `rev` it was
   made against.
3. **Local-first, honest storage.** Fills live on the user's device.
   Copy must never promise durability the browser hasn't granted.

## 2. `regions.json` schema (`rev`-pinned)

One file per artwork: `public/studio/art/{slug}/regions.json`, fetched only
by that artwork's workspace route (architecture.md §2.4).

### 2.1 Fields

```jsonc
{
  "schema": 1,                 // regions.json schema version (integer)
  "slug": "stained-glass-fox",
  "rev": 3,                    // artwork revision, integer ≥ 1 (see 2.2)
  "title": "Stained Glass Fox",
  "subject": "animals",
  "style": "stained-glass",
  "width": 2000,               // label-map / line-art pixel dimensions
  "height": 2000,
  "regionCount": 148,          // MUST equal regions.length
  "hasSeams": true,            // MUST equal any(kind === "seam")
  "webReady": true,            // see 2.3
  "printOnly": false,          // see 2.3; mutually exclusive with webReady
  "printableSlug": "stained-glass-fox", // optional /printables/ counterpart, 0..1 in v1 (see 2.2)
  "regions": [
    { "id": 1, "kind": "panel", "areaPx": 18420 },
    { "id": 2, "kind": "seam",  "areaPx": 96 }
  ]
}
```

### 2.2 Invariants (pipeline MUST guarantee; workspace MUST validate)

- `schema` is a positive integer. Bumping the schema is a breaking change
  requiring a drift-log entry and a codec review (§4).
- `rev` is a positive integer, bumped **iff** geometry changes (label map,
  region membership, dimensions, or `kind` classification). Metadata-only
  edits (title, subject) do not bump `rev`.
- Region `id`s are dense `1…regionCount`, matching the RGB encoding in §3.
  Id `0` is reserved (background/outside-sheet) and never appears in
  `regions[]`.
- `kind` ∈ `"panel" | "seam"` (pipeline.md §5). Every seam region is a
  fillable region like any panel; seam-ness only drives the
  "Fill all seams" affordance.
- `hasSeams === regions.some(r => r.kind === "seam")` — computed, never
  hand-set inconsistently.
- `width`/`height` equal the label-map and line-art dimensions exactly.
- `printableSlug` cardinality is **0..1 per Studio sheet in v1**: at most
  one `/printables/` counterpart, or none. Multi-sheet bundle support is
  deferred as an optional later contract (see §7) and must not be
  smuggled into v1 by comma-joined or array values.
- A workspace opening a sheet whose `regions.json` fails validation must
  fail soft (read-only line-art view + honest error copy), never crash or
  silently reassign colors.

### 2.3 Publication flags

- `webReady: true` — sheet passed pipeline QA (pipeline.md §7), is
  colorable in the workspace, counts toward hub thresholds
  (architecture.md §2.5), and may be indexed.
- `printOnly: true` — sheet has a printable counterpart but the coloring
  geometry is not trusted (leak, speck chaos, unresolved seams). It is
  **never** colorable, never counts toward hubs, and the workspace route
  must not be generated for it. `webReady` and `printOnly` are mutually
  exclusive; a sheet with neither is unpublished.
- Promotion/demotion (`print-only → webReady` after re-segmentation) is a
  pipeline + QA action (PR #2), never a hand-edit of flags alone: the
  underlying `rev` geometry must come from a clean pipeline run.

## 3. Single runtime path: RGB hit-map + line-art overlay

### 3.1 `label-map.png` encoding

- Losslessly-encoded PNG, same dimensions as `regions.json`.
- Each pixel's RGB value is the region id as a 24-bit unsigned integer:
  `id = (R << 16) | (G << 8) | B`.
- `id = 0` (`#000000`) = background / outside the sheet — never fillable.
- Every other pixel must decode to an `id` present in `regions[]`
  (post-speck-merge, pipeline.md §4). No anti-aliased edge pixels: the
  pipeline emits hard-edged labels only.
- Runtime lookup: draw the label map to an offscreen canvas once per
  artwork; hit-test = `getImageData` at the mapped pixel, decode per the
  formula above. The label map is never displayed to the user.
- **Region-count headroom (locked default):** the 24-bit space (~16.7M
  ids) is theoretical encoding headroom, not a performance promise. The
  pipeline QA sheet carries a **soft performance warning from ~500
  regions** (stronger warning **>800**) because hit-map sampling, fill
  rendering, and undo history on mobile/Chromebook-class hardware degrade
  well before encoding limits. A warned sheet may still ship `webReady`
  after QA review; the warning is a review trigger, never an auto-reject,
  and the workspace must remain usable on warned sheets.

### 3.2 Layer stack (workspace canvas)

Bottom → top:

1. **Fill canvas** — white (`--st-sheet`) ground + user fills, clipped to
   region shapes via the label map.
2. **Line-art overlay** — `outline.webp` (lossless WebP; black lines on transparent),
   `pointer-events: none`, purely visual. Crisp at sheet resolution.
3. **Hit layer** — invisible; pointer coordinates are mapped through the
   label map (after press-preview slop handling, PR #3).

There is no SVG polygon layer, no path data in `regions.json`, and no
second geometry path for any device class. Touch and mouse use the same
lookup.

## 4. Share codec (versioned RLE / base64url): `#c=` compact default, `#s=` v1 legacy

Saved/shared color state travels in the URL hash. Current links use the
compact `#c=` marker (v2); `#s=` v1 links remain decodable forever
(read-only backwards compatibility).

### 4.1 Format

```
#s=v1.<base64url(payload)>
payload := version(1 byte = 0x01) rev(varint) flags(varint)
           [paletteOverrides] stream
flags   := bit0 = paletteOverrides present
           bit1 = stream is RLE-run encoded (clear = plain pairs)
paletteOverrides := count(varint) (colorIndex varint, rgb varint)*
                     where rgb is 0xRRGGBB
stream  := plain: (regionIdDelta varint, colorIndex varint)*
           RLE:   (firstRegionIdDelta varint, colorIndex varint,
                   runLength varint)*
```

- `colorIndex` indexes a **fixed workspace palette** (PR #3 owns the
  palette table's contents); **`0 = unfilled` is reserved** and never
  assigned to a real color. Unfilled regions are omitted from the stream;
  a decoder that encounters an explicit `0` treats it as unfilled.
- **Decoder (locked):** accepts **both** plain ascending pairs and
  RLE-run entries, branching on flags bit 1. Within a run, region ids are
  consecutive (`first, first+1, …, first+runLength-1`); runs and pairs
  interleave only via the flags-selected form for the whole stream.
- **Encoder (locked default, amended by the polish pass):** emits the
  compact **v2 `#c=`** payload above (used-palette table + shortest of
  RLE / dense / sparse slot streams). The v1 RLE encoder is retained
  only as a legacy writer for fixtures/tests; **decoders must keep
  accepting v1 indefinitely**. (Supersedes the original "emits RLE
  runs" wording for new links; the v1 format itself is unchanged.)
  A custom/eyedropper color outside the fixed palette is carried as an
  explicit **palette override** (flags bit 0) — `count` then
  `(colorIndex, 0xRRGGBB)` pairs merged over the fixed palette, overrides
  winning on conflict. Override indices must be `> 0`; indices beyond the
  fixed table are legal only via an override entry.
- Pairs/runs are emitted in strictly ascending region-id order; deltas
  are therefore ≥ 1.
- Encoding is `base64url` without padding. The `v1.` prefix is the codec
  version; unknown versions must degrade to "link too new for this
  version" copy, never garbage fills.

### 4.1.1 Compact `#c=` format (v2, current encoder default)

```
#c=v2.<base64url(payload)>
payload := version(1 byte = 0x02) rev(varint) mode(varint)
           usedCount(varint) usedTable stream
mode    := 0 = RLE runs (delta, slot, runLength)*
           1 = dense (maxId varint, then one slot varint per region id
               1..maxId; slot == usedCount means unfilled)
           2 = sparse pairs (delta, slot)*
usedTable := per used colorIndex, ascending: code(varint) — 0 means a
             custom color whose rgb varint follows; otherwise the code
             is the fixed-palette colorIndex itself
```

- The used-palette table lists **only colors actually used** in the
  fills; streams carry 0-based slots into it. The encoder emits
  whichever of the three stream modes is shortest for the sheet, so
  dense, sparse, and run-heavy colorings all stay short enough for
  text messages.
- Custom colors (table code 0) decode onto fresh override indices
  above the fixed palette (`PALETTE_SIZE + 1 + ordinal`), so resolved
  colors are identical to the source state; `paletteOverrides`
  semantics from §4.1 are unchanged, just table-driven.
- Decoder accepts v2 (all three modes) **and** v1 plain/RLE; an
  out-of-range slot, unknown mode, or truncated payload is
  `malformed`, never garbage fills. `0 = unfilled` remains reserved
  and is never emitted in either format.

### 4.2 Validity rules

- The payload's `rev` must match the opened sheet's `rev`. A rev mismatch
  is **not** silently applied: the workspace offers "this link was made for
  an earlier version of this sheet" behaviour per PR #3 UX, and never
  guesses by region position.
- Every decoded region id must exist in the sheet's `regions[]`; unknown
  ids are dropped with the link treated as partially invalid (honest copy,
  not a crash).
- `#c=`/`#s=` is user data in a URL: it is never sent to a server (hash fragment),
  never logged by analytics, and never written into PDFs except as the
  user's own fills.

## 5. Persistence: IndexedDB + `localStorage` fallback

### 5.1 Primary store — IndexedDB

- Database `nocharge-studio`, version `1`; one `saves` store holds the
  per-(slug, rev) autosave and labeled colorway forks (PR #3 engine
  decision, see drift-log). A save record carries: `slug`, `rev`, fills
  (region id → color index), `updatedAt`, and fork label
  (`Draft A` / `Draft B`; null = autosave).
- Saves are keyed by `(slug, rev)`: a `rev` bump orphans old fills by
  design (geometry changed). Orphaned saves are retained until evicted,
  never auto-migrated onto new geometry.
- **Per-sheet cap (locked default):** at most **5 auto-managed records
  per `(slug, rev)`** — 1 autosave (the primary draft, overwritten in
  place) plus up to **4 user-named forks** (e.g. Draft A/B). Creating a
  fork beyond the cap first evicts the least-recently-updated unpinned
  fork, and the workspace must offer that fork's `#c=` export link before
  eviction completes — `#s=` is the durable backup path, local records
  are a convenience cache. Autosave overwrites never count as growth
  toward the cap.
- **Cross-sheet LRU (locked default):** under storage pressure
  (`navigator.storage.estimate()`, §5.3), evict unpinned records
  least-recently-updated first (orphaned-rev autosaves before current-rev
  forks). User-named (“pinned”) forks are exempt from pressure eviction;
  the per-sheet cap above still applies to pinned forks and requires the
  same `#c=` export offer before removing one. Eviction changes honesty
  copy (§5.3); it never happens silently mid-edit.
- The hub `Continue` strip reads only a save index (slug/rev/updatedAt) —
  it must not load fills to decide visibility (architecture.md §4).

### 5.2 Fallback — `localStorage` backup pointer

- A single pointer record (`nc-studio:backup-pointer:v1`) stores save
  **metadata + the compact `#c=` payload** for the most recent (slug, rev) save —
  enough to restore that one save if IndexedDB is unavailable (private
  mode, quota, old browser).
- The pointer is a fallback, not a second database: it holds one save,
  clearly subordinate to IndexedDB when both exist. IndexedDB wins on
  conflict; the pointer is refreshed on every successful IndexedDB write.
- If neither store is writable, the workspace still works in-memory and
  says so (§5.3). `#c=` export remains the portable backup.

### 5.3 Honesty rules for storage (silent saves)

- **Never** claim a save is permanent, backed up, or synced. There is no
  account and no server copy — ever.
- **Silent saves (polish-pass amendment):** Studio **never requests a
  storage-persistence upgrade** from save/fork/copy actions — no
  permission prompt may interrupt saving. IndexedDB + the
  `localStorage` backup pointer are written directly and quietly.
- Copy tiers, driven by real signals only (read-only probes; state
  reads never prompt):
  - `navigator.storage.persisted() === true` → "Saved on this device."
  - Persist not granted (default) → "Saved on this device. Your browser
    may clear it if storage is low — download a PDF or copy the link to
    keep it safe."
  - `navigator.storage.estimate()` under pressure → proactive warning
    copy before eviction risk, not after data loss.
- Storage failures surface as honest inline copy. Silent catch-and-claim-
  success is a contract violation.

## 6. PDF export (`pdf-lib`) memory hygiene

- Exports run **off the main thread** (Web Worker, PR #3); the workspace
  canvas is never blocked by PDF generation.
- Memory rules:
  - Transfer (not copy) pixel buffers into the worker where possible;
    release main-thread references immediately after transfer.
  - Inside the worker, `pdf-lib` document/page/image/embed references are
    explicitly nulled after serialization; no document graph is retained
    between exports (each export builds a fresh document).
  - The output `Blob` is handed back once; its object URL is revoked as
    soon as the download is triggered/consumed. No cached URLs.
  - Canvas backing stores for the export raster are freed (size reset to
    0 / detached) after capture — exports must not leave a second
    full-resolution copy of the sheet resident.
- PDFs contain **only** the sheet (line art + fills on white). No Studio
  chrome, no watermarks, no ads (monetization-and-compliance.md §3).
- Export naming (polish pass): colored art downloads as **PNG**
  (`{slug}.png`); the blank-outline PDF is labelled **Printable PDF**
  (`{slug}-printable.pdf`). The former colored-PDF export was dropped
  as redundant with PNG. No archive (`.zip`) download exists in any
  Studio export path — guarded by `studio-isolation-test.mjs`.
- Export failure (OOM, worker crash) degrades to honest copy + a
  `print-only` sheet remains printable via its `/printables/` counterpart.

## 7. Locked defaults & remaining deferrals

Locked 2026-12-26 (see [`drift-log.md`](./drift-log.md) bootstrap-resolution
row); changing any locked default is a contract amendment, not an
implementation detail:

1. **§4 codec** — decoder accepts v1 plain + RLE **and** the compact
   v2 `#c=` table/stream modes; encoder defaults to compact v2 (v1
   writing is legacy-only), `0 = unfilled`, optional explicit palette
   overrides for out-of-palette colors.
2. **§3 region counts** — 24-bit RGB is headroom only; soft QA warning
   ~500 regions, stronger >800, for mobile/Chromebook hit-map and undo.
3. **§5 retention** — ≤5 auto-managed records per `(slug, rev)` (1
   autosave + ≤4 forks), LRU eviction for unpinned records under
   pressure, `#c=` export link offered before any cap eviction.
4. **§2 `printableSlug`** — 0..1 per Studio sheet in v1.

Remaining deferrals (not open assumptions — owned, scheduled work):

- Fixed palette *contents* (which indexes exist) — PR #3 owns the table.
- QA warning presentation in the workspace UI for 500/800+ sheets — PR #3.
- Multi-sheet `printableSlug` bundles — optional post-v1 contract (PR #4
  may propose; §2.1 stays 0..1 until amended with a drift-log row).

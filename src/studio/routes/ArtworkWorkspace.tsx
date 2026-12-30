import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { trackStudioInteraction } from '../analytics/studioAnalytics';
import {
  artworkAssetUrl,
  loadArtworkManifest,
  type StudioArtworkManifest,
} from '../data/artworkManifest';
import { getStudioArtwork } from '../data/studioHubIndex';
import {
  buildShareHash,
  decodeShareToken,
  encodeCompactShareToken,
  extractShareToken,
} from '../engine/codec';
import { FillHistory } from '../engine/history';
import {
  loadLabelMap,
  outlineUrl,
  sampleRegion,
  type LabelMapModel,
} from '../engine/labelMap';
import {
  cssHexToRgb,
  FIXED_PALETTE,
  PALETTE_SIZE,
  pushRecentSwatch,
  recentKeyForColorIndex,
  recentKeyForRgb,
  rgbToCssHex,
} from '../engine/palette';
import {
  DEFAULT_MEDIUM_ID,
  getStudioMedium,
  mediumPaletteEntry,
  readStoredMediumId,
  resolveMediumColorCss,
  STUDIO_MEDIUMS,
  writeStoredMediumId,
  type StudioMediumId,
} from '../engine/mediums';
import { buildMediumTile, MEDIUM_TILE_SIZE, type MediumFinish } from '../engine/texture';
import { canvasToPngBuffer, downloadBlob, exportStudioPdf } from '../engine/pdfExport';
import { useStudioTheme } from '../studioTheme';
import {
  deleteStudioSaves,
  getStudioSave,
  listStudioSaves,
  persistCopyMessage,
  planForkEvictions,
  putStudioSave,
  readPersistState,
  readStudioDraft,
  writeStudioDraft,
  saveKey,
  writeBackupPointer,
  type StudioSaveRecord,
} from '../engine/storage';

/**
 * `/studio/color-studio/art/{slug}/` — the coloring desk (PR #3).
 *
 * Single-runtime layer stack (contracts.md §3.2): fill canvas below,
 * the crisp `outline.webp` above it, and hit-testing through the RGB
 * label map. Press-preview (~70ms) is gated by touch slop (~7px) and
 * cancelled by a second finger (pinch/pan). Unknown or print-only
 * slugs never fetch a manifest; a manifest that fails §2.2 validation
 * fails soft to a read-only line-art view.
 */

type Tool = 'fill' | 'erase' | 'pick';
type PaletteChoice =
  | { readonly kind: 'palette'; readonly index: number }
  | { readonly kind: 'custom'; readonly rgb: number };
type LoadState = 'loading' | 'ready' | 'failed' | 'not-ready';

/** Palette-selector data model (mobile drawer + future per-artwork sets). */
export type StudioPaletteSet = {
  id: string;
  name: string;
  colors: typeof FIXED_PALETTE;
};
export const FIXED_PALETTE_SET: StudioPaletteSet = {
  id: 'studio-fixed-28',
  name: 'Studio 28',
  colors: FIXED_PALETTE,
};

interface Gesture {
  mode: 'idle' | 'pending' | 'preview' | 'pan' | 'pinch' | 'cancelled';
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  startRegion: number;
  timer: number | null;
  pinchDist: number;
  pinchScale: number;
  pinchTx: number;
  pinchTy: number;
  pinchCx: number;
  pinchCy: number;
}

const PRESS_PREVIEW_MS = 70;
const TOUCH_SLOP_PX = 7;
const MIN_SCALE = 1;
const MAX_SCALE = 4;
const RECENTS_STORAGE_KEY = 'nc-studio:recents:v1';

function freshGesture(): Gesture {
  return {
    mode: 'idle',
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    startRegion: 0,
    timer: null,
    pinchDist: 0,
    pinchScale: 1,
    pinchTx: 0,
    pinchTy: 0,
    pinchCx: 0,
    pinchCy: 0,
  };
}

function hexToAbgr(cssHex: string, alpha: number): number {
  const rgb = cssHexToRgb(cssHex) ?? 0;
  const r = (rgb >> 16) & 0xff;
  const g = (rgb >> 8) & 0xff;
  const b = rgb & 0xff;
  return ((alpha << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

function clampScale(scale: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}

const mediumTileCache = new Map<MediumFinish, HTMLCanvasElement>();

/** Lazily build a deterministic, seamless texture tile in the browser. */
function mediumTileCanvas(finish: MediumFinish): HTMLCanvasElement {
  const cached = mediumTileCache.get(finish);
  if (cached) return cached;
  const tile = document.createElement('canvas');
  tile.width = MEDIUM_TILE_SIZE;
  tile.height = MEDIUM_TILE_SIZE;
  const context = tile.getContext('2d');
  if (context) {
    const rgba = buildMediumTile(finish);
    context.putImageData(
      new ImageData(new Uint8ClampedArray(rgba), MEDIUM_TILE_SIZE, MEDIUM_TILE_SIZE),
      0,
      0,
    );
  }
  mediumTileCache.set(finish, tile);
  return tile;
}

export function ArtworkWorkspace() {
  const { slug = '' } = useParams();
  const { theme: studioTheme, toggleTheme } = useStudioTheme();
  const hubArtwork = getStudioArtwork(slug);
  const hubReady = Boolean(hubArtwork?.webReady);

  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [manifest, setManifest] = useState<StudioArtworkManifest | null>(null);
  const [model, setModel] = useState<LabelMapModel | null>(null);
  const [outlineReady, setOutlineReady] = useState(false);
  const [fillsVersion, setFillsVersion] = useState(0);
  const [overridesVersion, setOverridesVersion] = useState(0);
  const [historyVersion, setHistoryVersion] = useState(0);
  const [tool, setTool] = useState<Tool>('fill');
  const [mediumId, setMediumId] = useState<StudioMediumId>(DEFAULT_MEDIUM_ID);
  const [choice, setChoice] = useState<PaletteChoice>({ kind: 'palette', index: 9 });
  const [recents, setRecents] = useState<readonly string[]>([]);
  const [previewRegion, setPreviewRegion] = useState<number | null>(null);
  const [view, setView] = useState({ scale: 1, tx: 0, ty: 0 });
  const [status, setStatus] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [forks, setForks] = useState<readonly StudioSaveRecord[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);
  const [busy, setBusy] = useState<'png' | 'pdf' | null>(null);
  const [fitSize, setFitSize] = useState<{ width: number; height: number } | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [overflowOpen, setOverflowOpen] = useState(false);
  const [paletteDrawerOpen, setPaletteDrawerOpen] = useState(false);
  const [immersive, setImmersive] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const activeMedium = getStudioMedium(mediumId);
  const [pendingFork, setPendingFork] = useState<{
    readonly record: StudioSaveRecord;
    readonly evict: readonly StudioSaveRecord[];
    readonly copied: boolean;
  } | null>(null);

  const fillsRef = useRef<Map<number, number>>(new Map());
  const overridesRef = useRef<Map<number, number>>(new Map());
  const historyRef = useRef(new FillHistory());
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);
  const overflowMenuRef = useRef<HTMLDivElement | null>(null);
  const paletteDrawerRef = useRef<HTMLDivElement | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const fillCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const textureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const outlineImgRef = useRef<HTMLImageElement | null>(null);
  const imageDataRef = useRef<{ imageData: ImageData; data32: Uint32Array } | null>(null);
  const maskDataRef = useRef<{ imageData: ImageData; data32: Uint32Array } | null>(null);
  const openTrackedRef = useRef<string | null>(null);
  const firstFillTrackedRef = useRef<string | null>(null);
  const lastSaveEventAtRef = useRef(0);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const gestureRef = useRef<Gesture>(freshGesture());
  const viewRef = useRef(view);
  viewRef.current = view;

  const draftTimerRef = useRef<number | null>(null);
  const manifestRef = useRef<StudioArtworkManifest | null>(null);
  manifestRef.current = manifest;
  // Guards the autosave flush: writes only happen after the load effect
  // has finished restoring, so an eagerly flushed empty fill map can
  // never overwrite a saved draft before it is read back.
  const draftReadyRef = useRef(false);

  /** Persist the working draft to localStorage right now. */
  const flushDraftSave = useCallback(() => {
    const activeManifest = manifestRef.current;
    if (!activeManifest || !draftReadyRef.current) return;
    if (draftTimerRef.current !== null) {
      window.clearTimeout(draftTimerRef.current);
      draftTimerRef.current = null;
    }
    writeStudioDraft({
      slug: activeManifest.slug,
      rev: activeManifest.rev,
      updatedAt: Date.now(),
      fills: [...fillsRef.current.entries()].filter(([, colorIndex]) => colorIndex > 0),
      overrides: [...overridesRef.current.entries()],
    });
  }, []);

  /** Debounced autosave (≤250ms): every edit lands in localStorage promptly. */
  const scheduleDraftSave = useCallback(() => {
    if (!manifestRef.current || !draftReadyRef.current) return;
    if (draftTimerRef.current !== null) window.clearTimeout(draftTimerRef.current);
    draftTimerRef.current = window.setTimeout(() => {
      draftTimerRef.current = null;
      flushDraftSave();
    }, 250);
  }, [flushDraftSave]);

  // Flush the draft when the page is hidden or goes away — mobile
  // browsers kill background tabs without firing `beforeunload`.
  useEffect(() => {
    if (!manifest) return;
    const flush = () => flushDraftSave();
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [manifest, flushDraftSave]);

  const bumpFills = useCallback(() => setFillsVersion((v) => v + 1), []);
  const bumpOverrides = useCallback(() => setOverridesVersion((v) => v + 1), []);
  const bumpHistory = useCallback(() => setHistoryVersion((v) => v + 1), []);

  // ------------------------------------------------------------ loading

  const refreshForks = useCallback(
    async (forSlug: string, forRev: number) => {
      const saves = await listStudioSaves();
      setForks(
        saves
          .filter((record) => record.slug === forSlug && record.rev === forRev && record.label !== null)
          .sort((a, b) => b.updatedAt - a.updatedAt),
      );
    },
    [],
  );

  useEffect(() => {
    // A new slug can reuse this mounted workspace: flush the previous
    // sheet's draft first, then block writes until this sheet restores.
    flushDraftSave();
    draftReadyRef.current = false;
    if (draftTimerRef.current !== null) {
      window.clearTimeout(draftTimerRef.current);
      draftTimerRef.current = null;
    }
    if (!hubReady) {
      setLoadState('not-ready');
      return;
    }
    let cancelled = false;
    setLoadState('loading');
    setBanner(null);
    void (async () => {
      let loadedManifest: StudioArtworkManifest;
      try {
        loadedManifest = await loadArtworkManifest(slug);
      } catch {
        if (!cancelled) setLoadState('failed');
        return;
      }
      if (cancelled) return;
      if (!loadedManifest.webReady) {
        setLoadState('not-ready');
        return;
      }
      let loadedModel: LabelMapModel;
      try {
        loadedModel = await loadLabelMap(loadedManifest);
      } catch {
        if (!cancelled) setLoadState('failed');
        return;
      }
      if (cancelled) return;
      setManifest(loadedManifest);
      setModel(loadedModel);
      setLoadState('ready');

      // Restore the last medium choice (local only) and track sheet opens once.
      const storedMedium = readStoredMediumId();
      setMediumId(storedMedium);
      const openKey = `${loadedManifest.slug}:${loadedManifest.rev}`;
      if (openTrackedRef.current !== openKey) {
        openTrackedRef.current = openKey;
        firstFillTrackedRef.current = null;
        trackStudioInteraction(loadedManifest.slug, 'open', storedMedium);
      }

      // Recents (session convenience; stored locally, never uploaded).
      try {
        const rawRecents = window.localStorage.getItem(RECENTS_STORAGE_KEY);
        if (rawRecents) {
          const parsed = JSON.parse(rawRecents) as unknown;
          if (Array.isArray(parsed)) {
            setRecents(parsed.filter((v): v is string => typeof v === 'string').slice(0, 8));
          }
        }
      } catch {
        // Recents are optional.
      }

      // Restore precedence: explicit #c=/#s= link, else localStorage draft, else autosave.
      let restoredFromLink = false;
      const token = extractShareToken(window.location.hash);
      if (token) {
        const decoded = decodeShareToken(token, loadedManifest.regionCount);
        if (decoded.status === 'too-new') {
          setBanner(
            'This link was made with a newer version of Studio than this page understands, so its colors were not applied.',
          );
        } else if (decoded.status === 'malformed') {
          setBanner('This link does not look valid, so its colors were not applied.');
        } else if (decoded.state.rev !== loadedManifest.rev) {
          setBanner(
            `This link was made for an earlier version of this sheet (rev ${decoded.state.rev}), so its colors were not applied. Your saved draft for rev ${loadedManifest.rev} is shown instead.`,
          );
        } else {
          fillsRef.current = new Map(decoded.state.fills);
          overridesRef.current = new Map(decoded.state.overrides);
          restoredFromLink = true;
          if (decoded.droppedUnknownIds > 0) {
            setBanner(
              `Some colors in this link referred to regions that no longer exist and were skipped (${decoded.droppedUnknownIds}).`,
            );
          }
        }
      }
      if (!restoredFromLink) {
        // The localStorage draft is the freshest copy (autosaved on every
        // edit); fall back to the IndexedDB autosave from manual Save.
        const draft = readStudioDraft(slug, loadedManifest.rev);
        if (!cancelled && draft) {
          fillsRef.current = new Map(
            draft.fills.filter(([id, ci]) => id >= 1 && id <= loadedManifest.regionCount && ci > 0),
          );
          overridesRef.current = new Map(draft.overrides);
        } else if (!cancelled) {
          const autosave = await getStudioSave(slug, loadedManifest.rev, null);
          if (!cancelled && autosave) {
            fillsRef.current = new Map(
              autosave.fills.filter(([id, ci]) => id >= 1 && id <= loadedManifest.regionCount && ci > 0),
            );
            overridesRef.current = new Map(autosave.overrides);
          }
        }
      }
      if (!cancelled) {
        draftReadyRef.current = true;
        historyRef.current.clear();
        bumpFills();
        bumpOverrides();
        bumpHistory();
        void refreshForks(slug, loadedManifest.rev);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug, hubReady, bumpFills, bumpOverrides, bumpHistory, refreshForks, flushDraftSave]);

  // ---------------------------------------------------------- rendering

  const currentFillCss = useCallback((): string | null => {
    if (choice.kind === 'palette') {
      return resolveMediumColorCss(mediumId, choice.index, overridesRef.current);
    }
    return rgbToCssHex(choice.rgb);
  }, [choice, mediumId]);

  const currentColorIndex = useCallback((): number => {
    if (tool === 'erase') return 0;
    if (choice.kind === 'palette') return choice.index;
    // Allocate/reuse a palette-override index for the custom color.
    let existing: number | null = null;
    for (const [index, value] of overridesRef.current.entries()) {
      if (value === choice.rgb && index > PALETTE_SIZE) existing = index;
    }
    if (existing !== null) return existing;
    let next = PALETTE_SIZE + 1;
    while (overridesRef.current.has(next)) next += 1;
    overridesRef.current.set(next, choice.rgb);
    bumpOverrides();
    return next;
  }, [choice, tool, bumpOverrides]);

  const drawFillLayer = useCallback(() => {
    const canvas = fillCanvasRef.current;
    if (!canvas || !model || !manifest) return;
    if (canvas.width !== manifest.width || canvas.height !== manifest.height) {
      canvas.width = manifest.width;
      canvas.height = manifest.height;
    }
    const context = canvas.getContext('2d');
    if (!context) return;
    if (!imageDataRef.current || imageDataRef.current.data32.length !== model.labels.length) {
      const created = context.createImageData(manifest.width, manifest.height);
      imageDataRef.current = {
        imageData: created,
        data32: new Uint32Array(created.data.buffer as ArrayBuffer),
      };
    }
    const { imageData, data32 } = imageDataRef.current;
    const lut = new Uint32Array(manifest.regionCount + 1);
    for (const [regionId, colorIndex] of fillsRef.current.entries()) {
      const css = resolveMediumColorCss(mediumId, colorIndex, overridesRef.current);
      if (css && regionId >= 1 && regionId <= manifest.regionCount) {
        lut[regionId] = hexToAbgr(css, 255);
      }
    }
    if (previewRegion !== null && tool === 'fill') {
      const css = currentFillCss();
      if (css) lut[previewRegion] = hexToAbgr(css, 150);
    }
    const labels = model.labels;
    for (let i = 0; i < labels.length; i += 1) data32[i] = lut[labels[i]];
    context.putImageData(imageData, 0, 0);

    // Medium finish: clip a deterministic procedural tile to filled regions
    // via the exact same label map. Clear / omit it for Classic flat fills.
    const texture = textureCanvasRef.current;
    if (!texture) return;
    if (texture.width !== manifest.width || texture.height !== manifest.height) {
      texture.width = manifest.width;
      texture.height = manifest.height;
    }
    const textureContext = texture.getContext('2d');
    if (!textureContext) return;
    textureContext.clearRect(0, 0, manifest.width, manifest.height);
    const finish = getStudioMedium(mediumId).finish;
    if (finish === 'flat') return;
    const pattern = textureContext.createPattern(mediumTileCanvas(finish), 'repeat');
    if (!pattern) return;
    let mask = maskCanvasRef.current;
    if (!mask) {
      mask = document.createElement('canvas');
      maskCanvasRef.current = mask;
    }
    if (mask.width !== manifest.width || mask.height !== manifest.height) {
      mask.width = manifest.width;
      mask.height = manifest.height;
    }
    const maskContext = mask.getContext('2d');
    if (!maskContext) return;
    if (!maskDataRef.current || maskDataRef.current.data32.length !== labels.length) {
      const created = maskContext.createImageData(manifest.width, manifest.height);
      maskDataRef.current = {
        imageData: created,
        data32: new Uint32Array(created.data.buffer as ArrayBuffer),
      };
    }
    const { imageData: maskImage, data32: mask32 } = maskDataRef.current;
    for (let i = 0; i < labels.length; i += 1) mask32[i] = data32[i] !== 0 ? 0xffffffff : 0;
    maskContext.putImageData(maskImage, 0, 0);
    textureContext.fillStyle = pattern;
    textureContext.fillRect(0, 0, manifest.width, manifest.height);
    textureContext.globalCompositeOperation = 'destination-in';
    textureContext.drawImage(mask, 0, 0);
    textureContext.globalCompositeOperation = 'source-over';
  }, [manifest, model, previewRegion, tool, currentFillCss, mediumId]);

  // Redraw whenever fills, overrides, preview, tool, or choice change.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    drawFillLayer();
  }, [drawFillLayer, manifest, model, fillsVersion, overridesVersion, historyVersion]);

  // ------------------------------------------------------------ helpers

  const sheetPoint = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } | null => {
      const stage = stageRef.current;
      if (!stage || !manifest) return null;
      const rect = stage.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      const x = Math.floor(((clientX - rect.left) / rect.width) * manifest.width);
      const y = Math.floor(((clientY - rect.top) / rect.height) * manifest.height);
      return { x, y };
    },
    [manifest],
  );

  const pushRecent = useCallback((key: string) => {
    setRecents((previous) => {
      const next = pushRecentSwatch(previous, key);
      try {
        window.localStorage.setItem(RECENTS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Recents are a convenience; failure is invisible.
      }
      return next;
    });
  }, []);

  /** Emit the one-per-sheet first_fill interaction (non-PII slug + medium). */
  const trackFirstFill = useCallback(() => {
    if (!manifest) return;
    const key = `${manifest.slug}:${manifest.rev}`;
    if (firstFillTrackedRef.current === key) return;
    firstFillTrackedRef.current = key;
    trackStudioInteraction(manifest.slug, 'first_fill', mediumId);
  }, [manifest, mediumId]);

  /** Switch medium, remember it locally, and report the palette switch. */
  const selectMedium = useCallback(
    (next: StudioMediumId) => {
      if (next === mediumId) return;
      setMediumId(next);
      writeStoredMediumId(next);
      scheduleDraftSave();
      if (manifest) trackStudioInteraction(manifest.slug, 'palette_switch', next);
    },
    [mediumId, manifest, scheduleDraftSave],
  );

  const applyChanges = useCallback(
    (label: string, requested: readonly { regionId: number; after: number }[]): boolean => {
      const next = new Map(fillsRef.current);
      const applied = historyRef.current.apply(next, label, requested);
      if (!applied) return false;
      fillsRef.current = next;
      bumpFills();
      bumpHistory();
      scheduleDraftSave();
      return true;
    },
    [bumpFills, bumpHistory, scheduleDraftSave],
  );

  const commitFill = useCallback(
    (regionId: number) => {
      if (!manifest || regionId < 1 || regionId > manifest.regionCount) return;
      const after = currentColorIndex();
      const label = tool === 'erase' ? 'Erase region' : 'Fill region';
      if (applyChanges(label, [{ regionId, after }]) && after > 0) {
        trackFirstFill();
        if (choice.kind === 'palette') pushRecent(recentKeyForColorIndex(choice.index));
        else pushRecent(recentKeyForRgb(choice.rgb));
      }
    },
    [manifest, currentColorIndex, applyChanges, tool, choice, pushRecent, trackFirstFill],
  );

  const pickRegion = useCallback(
    (regionId: number) => {
      const colorIndex = fillsRef.current.get(regionId) ?? 0;
      if (colorIndex === 0) {
        setStatus('That region is unfilled — the eyedropper picks up a color that is already on the sheet.');
        return;
      }
      const overrideRgb = overridesRef.current.get(colorIndex);
      const fixed = mediumPaletteEntry(mediumId, colorIndex);
      if (fixed && overrideRgb === undefined) {
        setChoice({ kind: 'palette', index: colorIndex });
        pushRecent(recentKeyForColorIndex(colorIndex));
        setStatus(`Picked ${fixed.name}.`);
      } else {
        const rgb = overrideRgb ?? fixed?.rgb ?? 0;
        setChoice({ kind: 'custom', rgb });
        pushRecent(recentKeyForRgb(rgb));
        setStatus('Picked a custom color.');
      }
      setTool('fill');
    },
    [pushRecent, mediumId],
  );

  const handleUndo = useCallback(() => {
    const next = new Map(fillsRef.current);
    const label = historyRef.current.undo(next);
    if (label) {
      fillsRef.current = next;
      bumpFills();
      bumpHistory();
      scheduleDraftSave();
      setStatus(`Undid: ${label}.`);
    }
  }, [bumpFills, bumpHistory, scheduleDraftSave]);

  const handleRedo = useCallback(() => {
    const next = new Map(fillsRef.current);
    const label = historyRef.current.redo(next);
    if (label) {
      fillsRef.current = next;
      bumpFills();
      bumpHistory();
      scheduleDraftSave();
      setStatus(`Redid: ${label}.`);
    }
  }, [bumpFills, bumpHistory, scheduleDraftSave]);

  const clampView = useCallback((candidate: { scale: number; tx: number; ty: number }) => {
    const viewport = viewportRef.current;
    if (!viewport) return candidate;
    const rect = viewport.getBoundingClientRect();
    const slack = 80;
    const maxTx = Math.max(0, (rect.width * (candidate.scale - 1)) / 2) + slack;
    const maxTy = Math.max(0, (rect.height * (candidate.scale - 1)) / 2) + slack;
    return {
      scale: candidate.scale,
      tx: Math.min(maxTx, Math.max(-maxTx, candidate.tx)),
      ty: Math.min(maxTy, Math.max(-maxTy, candidate.ty)),
    };
  }, []);

  const zoomBy = useCallback(
    (factor: number) => {
      setView((previous) =>
        clampView({ scale: clampScale(previous.scale * factor), tx: previous.tx, ty: previous.ty }),
      );
    },
    [clampView],
  );

  const fitSheet = useCallback(() => {
    setView({ scale: 1, tx: 0, ty: 0 });
  }, []);

  // Auto-fit: measure the actual stage container and size the sheet
  // to fit entirely inside it (centered, unclipped). Runs on mount
  // and on every container resize; while the view is at fit scale the
  // sheet simply follows the container size.
  useEffect(() => {
    if (!manifest) return;
    const viewport = viewportRef.current;
    if (!viewport) return;
    const measure = (containerWidth: number, containerHeight: number) => {
      const availableWidth = containerWidth - 8;
      const availableHeight = containerHeight - 8;
      if (availableWidth <= 0 || availableHeight <= 0) return;
      const width = Math.min(
        availableWidth,
        availableHeight * (manifest.width / manifest.height),
      );
      const next = {
        width: Math.floor(width),
        height: Math.floor(width * (manifest.height / manifest.width)),
      };
      setFitSize((previous) =>
        previous && previous.width === next.width && previous.height === next.height
          ? previous
          : next,
      );
    };
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver((entries) => {
        const rect = entries[0]?.contentRect;
        if (rect) measure(rect.width, rect.height);
      });
      observer.observe(viewport);
      return () => observer.disconnect();
    }
    const onResize = () => {
      const rect = viewport.getBoundingClientRect();
      measure(rect.width, rect.height);
    };
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [manifest]);

  // Export / overflow / palette-drawer: close on outside click or
  // Escape while open (drawer refuses to close on Escape — its
  // color picks and Close button dismiss it).
  useEffect(() => {
    if (!exportOpen && !overflowOpen && !paletteDrawerOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        exportOpen &&
        exportMenuRef.current &&
        !exportMenuRef.current.contains(target)
      ) {
        setExportOpen(false);
      }
      if (
        overflowOpen &&
        overflowMenuRef.current &&
        !overflowMenuRef.current.contains(target)
      ) {
        setOverflowOpen(false);
      }
      if (
        paletteDrawerOpen &&
        paletteDrawerRef.current &&
        !paletteDrawerRef.current.contains(target)
      ) {
        setPaletteDrawerOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !paletteDrawerOpen) {
        setOverflowOpen(false);
        setExportOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [exportOpen, overflowOpen, paletteDrawerOpen]);

  // ------------------------------------------------------ pointer input

  const clearGestureTimer = useCallback(() => {
    const gesture = gestureRef.current;
    if (gesture.timer !== null) {
      window.clearTimeout(gesture.timer);
      gesture.timer = null;
    }
  }, []);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!model || !manifest) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Capture is an enhancement; tracking still works without it.
    }
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const gesture = gestureRef.current;
    if (pointersRef.current.size === 2) {
      // Second finger: cancel press-preview/tap, enter pinch/pan.
      clearGestureTimer();
      setPreviewRegion(null);
      const [first, second] = [...pointersRef.current.values()];
      gesture.mode = 'pinch';
      gesture.pinchDist = Math.max(1, Math.hypot(second.x - first.x, second.y - first.y));
      gesture.pinchScale = viewRef.current.scale;
      gesture.pinchTx = viewRef.current.tx;
      gesture.pinchTy = viewRef.current.ty;
      gesture.pinchCx = (first.x + second.x) / 2;
      gesture.pinchCy = (first.y + second.y) / 2;
      return;
    }
    if (pointersRef.current.size > 2) {
      gesture.mode = 'cancelled';
      return;
    }
    const point = sheetPoint(event.clientX, event.clientY);
    gesture.mode = 'pending';
    gesture.startX = event.clientX;
    gesture.startY = event.clientY;
    gesture.lastX = event.clientX;
    gesture.lastY = event.clientY;
    gesture.startRegion = point ? sampleRegion(model, point.x, point.y) : 0;
    clearGestureTimer();
    gesture.timer = window.setTimeout(() => {
      const current = gestureRef.current;
      if (current.mode === 'pending') {
        current.mode = 'preview';
        if (current.startRegion > 0) setPreviewRegion(current.startRegion);
      }
    }, PRESS_PREVIEW_MS);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(event.pointerId)) return;
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const gesture = gestureRef.current;
    if (gesture.mode === 'pinch' && pointersRef.current.size >= 2) {
      const [first, second] = [...pointersRef.current.values()];
      const dist = Math.max(1, Math.hypot(second.x - first.x, second.y - first.y));
      const centerX = (first.x + second.x) / 2;
      const centerY = (first.y + second.y) / 2;
      setView(
        clampView({
          scale: clampScale(gesture.pinchScale * (dist / gesture.pinchDist)),
          tx: gesture.pinchTx + (centerX - gesture.pinchCx),
          ty: gesture.pinchTy + (centerY - gesture.pinchCy),
        }),
      );
      return;
    }
    if (gesture.mode === 'pending' || gesture.mode === 'preview') {
      const moved = Math.hypot(event.clientX - gesture.startX, event.clientY - gesture.startY);
      if (moved > TOUCH_SLOP_PX) {
        clearGestureTimer();
        setPreviewRegion(null);
        gesture.mode = viewRef.current.scale > MIN_SCALE + 0.01 ? 'pan' : 'cancelled';
      }
    } else if (gesture.mode === 'pan') {
      setView((previous) =>
        clampView({
          scale: previous.scale,
          tx: previous.tx + (event.clientX - gesture.lastX),
          ty: previous.ty + (event.clientY - gesture.lastY),
        }),
      );
    }
    gesture.lastX = event.clientX;
    gesture.lastY = event.clientY;
  };

  const endPointer = (event: React.PointerEvent<HTMLDivElement>, commit: boolean) => {
    const gesture = gestureRef.current;
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size > 0) {
      if (gesture.mode === 'pinch') gesture.mode = 'cancelled';
      return;
    }
    clearGestureTimer();
    const shouldCommit =
      commit && (gesture.mode === 'pending' || gesture.mode === 'preview') && Boolean(model);
    setPreviewRegion(null);
    gesture.mode = 'idle';
    if (shouldCommit && model) {
      const point = sheetPoint(event.clientX, event.clientY);
      const regionId = point ? sampleRegion(model, point.x, point.y) : 0;
      const target = regionId > 0 ? regionId : gesture.startRegion;
      if (target > 0) {
        if (tool === 'pick') pickRegion(target);
        else commitFill(target);
      }
    }
  };

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => endPointer(event, true);
  const onPointerCancel = (event: React.PointerEvent<HTMLDivElement>) =>
    endPointer(event, false);

  // Keyboard shortcuts (undo/redo/save) when not typing in a field.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName ?? '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const modifier = event.metaKey || event.ctrlKey;
      if (!modifier) return;
      const key = event.key.toLowerCase();
      if (key === 'z' && !event.shiftKey) {
        event.preventDefault();
        handleUndo();
      } else if ((key === 'z' && event.shiftKey) || key === 'y') {
        event.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  // ------------------------------------------------------------- actions

  const fillAllSeams = useCallback(() => {
    if (!manifest) return;
    const after = currentColorIndex();
    const requested = manifest.regions
      .filter((region) => region.kind === 'seam')
      .map((region) => ({ regionId: region.id, after }));
    if (requested.length === 0) {
      // Zero-seam sheets (e.g. Botanical Leaves): paint nothing, push no
      // undo snapshot, and say so plainly instead of implying success.
      setStatus(
        tool === 'erase'
          ? 'This sheet has no seams to clear — nothing changed.'
          : 'This sheet has no seams to fill — nothing changed.',
      );
      return;
    }
    const label = tool === 'erase' ? 'Clear all seams' : 'Fill all seams';
    if (applyChanges(label, requested)) {
      if (after > 0) trackFirstFill();
      setStatus(
        tool === 'erase'
          ? 'Cleared every seam (one undo step).'
          : 'Filled every seam (one undo step).',
      );
    } else {
      setStatus('Seams already match the current color — nothing to change.');
    }
  }, [manifest, currentColorIndex, applyChanges, tool, trackFirstFill]);

  const resetSheet = useCallback(() => {
    const requested = [...fillsRef.current.keys()].map((regionId) => ({
      regionId,
      after: 0,
    }));
    if (requested.length === 0) {
      setStatus('This sheet is already blank.');
    } else if (applyChanges('Reset sheet', requested)) {
      setStatus('Sheet cleared — undo brings it back.');
    }
    setConfirmReset(false);
  }, [applyChanges]);

  const buildRecord = useCallback(
    (label: string | null, pinned: boolean): StudioSaveRecord | null => {
      if (!manifest) return null;
      return {
        key: saveKey(manifest.slug, manifest.rev, label),
        slug: manifest.slug,
        rev: manifest.rev,
        title: manifest.title,
        updatedAt: Date.now(),
        label,
        pinned,
        fills: [...fillsRef.current.entries()].sort((a, b) => a[0] - b[0]),
        overrides: [...overridesRef.current.entries()].sort((a, b) => a[0] - b[0]),
      };
    },
    [manifest],
  );

  const shareUrlForState = useCallback(
    (fills: ReadonlyMap<number, number>, overrides: ReadonlyMap<number, number>, rev: number) => {
      const token = encodeCompactShareToken({ rev, fills, overrides });
      return `${window.location.origin}${window.location.pathname}${buildShareHash(token)}`;
    },
    [],
  );

  const copyText = useCallback(async (text: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }, []);

  // Silent by design (polish pass): saves/forks write IndexedDB +
  // the localStorage backup pointer only. No storage-persistence
  // upgrade is requested, so no permission prompt can interrupt saving;
  // the copy tiers below read state only.
  const persistRecord = useCallback(
    async (record: StudioSaveRecord): Promise<boolean> => {
      try {
        const stored = await putStudioSave(record);
        const pointed = writeBackupPointer(record);
        const state = await readPersistState();
        const copy = persistCopyMessage({
          available: stored || pointed,
          persisted: state.persisted,
          usage: state.usage,
          quota: state.quota,
        });
        setStatus(copy.message);
        return stored || pointed;
      } catch {
        setStatus(
          "This save couldn't be stored on this device. Copy your share link or download a PDF to keep this sheet.",
        );
        return false;
      }
    },
    [],
  );

  const handleSaveAutosave = useCallback(async () => {
    const record = buildRecord(null, false);
    if (!record) return;
    setSaveState('saving');
    const saved = await persistRecord(record);
    setSaveState(saved ? 'saved' : 'error');
    if (saved && manifest) {
      const now = Date.now();
      if (now - lastSaveEventAtRef.current > 5000) {
        lastSaveEventAtRef.current = now;
        trackStudioInteraction(manifest.slug, 'save', mediumId);
      }
    }
    if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => setSaveState('idle'), 2500);
  }, [buildRecord, persistRecord, manifest, mediumId]);

  const nextForkLabel = useCallback((existing: readonly StudioSaveRecord[]): string => {
    const labels = new Set(existing.map((record) => record.label));
    for (const suffix of ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']) {
      const candidate = `Draft ${suffix}`;
      if (!labels.has(candidate)) return candidate;
    }
    return `Draft ${existing.length + 1}`;
  }, []);

  const handleSaveFork = useCallback(async () => {
    if (!manifest) return;
    const existing = await listStudioSaves();
    const label = nextForkLabel(
      existing.filter((r) => r.slug === manifest.slug && r.rev === manifest.rev),
    );
    const record = buildRecord(label, false);
    if (!record) return;
    const plan = planForkEvictions(existing, manifest.slug, manifest.rev);
    if (plan.evict.length > 0 && plan.requiresExportOffer) {
      setPendingFork({ record, evict: plan.evict, copied: false });
      return;
    }
    if (plan.evict.length > 0) await deleteStudioSaves(plan.evict.map((r) => r.key));
    await persistRecord(record);
    trackStudioInteraction(manifest.slug, 'save', mediumId);
    await refreshForks(manifest.slug, manifest.rev);
  }, [manifest, buildRecord, nextForkLabel, persistRecord, refreshForks, mediumId]);

  const confirmPendingFork = useCallback(async () => {
    if (!pendingFork || !manifest) return;
    await deleteStudioSaves(pendingFork.evict.map((r) => r.key));
    await persistRecord(pendingFork.record);
    setPendingFork(null);
    await refreshForks(manifest.slug, manifest.rev);
  }, [pendingFork, manifest, persistRecord, refreshForks]);

  const copyPendingForkLink = useCallback(async () => {
    if (!pendingFork) return;
    const oldest = pendingFork.evict[0];
    const url = shareUrlForState(
      new Map(oldest.fills),
      new Map(oldest.overrides),
      oldest.rev,
    );
    setShareUrl(url);
    const copied = await copyText(url);
    setPendingFork((previous) =>
      previous ? { ...previous, copied: previous.copied || copied } : previous,
    );
    setStatus(
      copied
        ? `Link for “${oldest.label ?? 'oldest copy'}” copied — save the new copy when ready.`
        : 'Copy the link shown below, then save the new copy.',
    );
  }, [pendingFork, shareUrlForState, copyText]);

  const loadRecord = useCallback(
    (record: StudioSaveRecord) => {
      if (!manifest) return;
      fillsRef.current = new Map(
        record.fills.filter(([id, ci]) => id >= 1 && id <= manifest.regionCount && ci > 0),
      );
      overridesRef.current = new Map(record.overrides);
      historyRef.current.clear();
      bumpFills();
      bumpOverrides();
      bumpHistory();
      scheduleDraftSave();
      setStatus(`Opened “${record.label ?? 'your saved draft'}”.`);
    },
    [manifest, bumpFills, bumpOverrides, bumpHistory, scheduleDraftSave],
  );

  const togglePin = useCallback(
    async (record: StudioSaveRecord) => {
      const updated: StudioSaveRecord = { ...record, pinned: !record.pinned };
      await persistRecord(updated);
      if (manifest) await refreshForks(manifest.slug, manifest.rev);
    },
    [manifest, persistRecord, refreshForks],
  );

  const deleteFork = useCallback(
    async (record: StudioSaveRecord) => {
      await deleteStudioSaves([record.key]);
      if (manifest) await refreshForks(manifest.slug, manifest.rev);
      setStatus(`Deleted “${record.label ?? 'copy'}”.`);
    },
    [manifest, refreshForks],
  );


  const compositeCanvas = useCallback((): HTMLCanvasElement | null => {
    if (!manifest || !fillCanvasRef.current) return null;
    const canvas = document.createElement('canvas');
    canvas.width = manifest.width;
    canvas.height = manifest.height;
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, manifest.width, manifest.height);
    context.drawImage(fillCanvasRef.current, 0, 0);
    // PNG/share carries the subtle medium finish; the printable PDF below
    // uses blankCanvas() instead, so paper output stays clean flat line art.
    const texture = textureCanvasRef.current;
    if (texture && texture.width === manifest.width && texture.height === manifest.height) {
      context.drawImage(texture, 0, 0);
    }
    const outline = outlineImgRef.current;
    if (outline && outlineReady) context.drawImage(outline, 0, 0, manifest.width, manifest.height);
    return canvas;
  }, [manifest, outlineReady]);

  const sharePngFile = useCallback(async (): Promise<File | null> => {
    if (!manifest) return null;
    const canvas = compositeCanvas();
    if (!canvas) return null;
    const bytes = await canvasToPngBuffer(canvas);
    return new File([bytes], `${manifest.slug}.png`, { type: 'image/png' });
  }, [manifest, compositeCanvas]);

  const handleShare = useCallback(async () => {
    if (!manifest || busy) return;
    const url = shareUrlForState(fillsRef.current, overridesRef.current, manifest.rev);
    setShareUrl(url);
    const text = `${manifest.title} — colored in NoCharge Color Studio`;
    // Share the PNG itself where the platform accepts files; otherwise fall back to the link.
    if (typeof navigator.share === 'function' && typeof navigator.canShare === 'function') {
      try {
        const file = await sharePngFile();
        if (file && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], text, url });
          setStatus('Shared.');
          return;
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          setStatus('Share cancelled. The link is shown below.');
          return;
        }
        // Any other failure uses the desktop fallback below.
      }
    }
    const copied = await copyText(url);
    setStatus(
      copied
        ? 'Link copied. Download the PNG to share the image itself.'
        : 'Copy the link shown below, or download the PNG to share the image.',
    );
  }, [manifest, busy, shareUrlForState, copyText, sharePngFile]);

  const blankCanvas = useCallback((): HTMLCanvasElement | null => {
    if (!manifest) return null;
    const canvas = document.createElement('canvas');
    canvas.width = manifest.width;
    canvas.height = manifest.height;
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, manifest.width, manifest.height);
    const outline = outlineImgRef.current;
    if (outline && outlineReady) context.drawImage(outline, 0, 0, manifest.width, manifest.height);
    return canvas;
  }, [manifest, outlineReady]);

  const handleDownloadPng = useCallback(async () => {
    if (!manifest || busy) return;
    const canvas = compositeCanvas();
    if (!canvas) return;
    setExportOpen(false);
    setBusy('png');
    try {
      const bytes = await canvasToPngBuffer(canvas);
      downloadBlob(new Blob([bytes], { type: 'image/png' }), `${manifest.slug}.png`);
      trackStudioInteraction(manifest.slug, 'export', mediumId);
      setStatus('PNG downloaded.');
    } catch {
      setStatus('PNG download failed — your coloring on this device is unchanged.');
    } finally {
      setBusy(null);
    }
  }, [manifest, busy, compositeCanvas, mediumId]);

  const handleDownloadPrintablePdf = useCallback(async () => {
    if (!manifest || busy) return;
    const canvas = blankCanvas();
    if (!canvas) return;
    setExportOpen(false);
    setBusy('pdf');
    try {
      const pagePng = await canvasToPngBuffer(canvas);
      const pdf = await exportStudioPdf({
        widthPx: manifest.width,
        heightPx: manifest.height,
        pagePng,
      });
      downloadBlob(pdf, `${manifest.slug}-printable.pdf`);
      trackStudioInteraction(manifest.slug, 'export', mediumId);
      setStatus('Printable PDF downloaded.');
    } catch {
      setStatus('Printable PDF export failed — your coloring on this device is unchanged. Try the PNG download instead.');
    } finally {
      setBusy(null);
    }
  }, [manifest, busy, blankCanvas, mediumId]);

  const handlePrint = useCallback(() => {
    setOverflowOpen(false);
    setExportOpen(false);
    if (manifest) trackStudioInteraction(manifest.slug, 'print', mediumId);
    setStatus('Opening print preview — only the sheet will print.');
    window.requestAnimationFrame(() => window.print());
  }, [manifest, mediumId]);

  /** Compact medium pill switcher (shared by the tray and the palette drawer). */
  const renderMediumSwitch = () => (
    <div className="studio-medium-switch" role="group" aria-label="Medium">
      <span className="studio-tool-label">Medium</span>
      {STUDIO_MEDIUMS.map((medium) => {
        const selected = mediumId === medium.id;
        return (
          <button
            key={medium.id}
            type="button"
            className={`studio-chip studio-chip--sm${selected ? ' is-active' : ''}`}
            aria-pressed={selected}
            aria-label={`${medium.label} medium`}
            onClick={() => selectMedium(medium.id)}
          >
            {medium.label}
          </button>
        );
      })}
    </div>
  );

  // ------------------------------------------------------------- renders

  if (!hubReady || loadState === 'not-ready') {
    return (
      <div className="studio-workspace">
        <div className="studio-workspace__fallback">
        <p className="studio-eyebrow">Color Studio</p>
        <h1 className="studio-title" id="studio-artwork-title">
          This sheet isn’t ready to color yet
        </h1>
        <p className="studio-lead">
          {hubArtwork
            ? 'This sheet is still being prepared and checked. It will appear here once it is ready.'
            : 'This sheet is not on the Color Studio shelf yet. Ready sheets are listed in the hub.'}
        </p>
        <p>
          <Link className="studio-button" to="/studio/color-studio/">
            Back to Color Studio
          </Link>{' '}
          {hubArtwork?.printableSlug ? (
            <Link
              className="studio-button studio-button--quiet"
              to={`/printables/${hubArtwork.printableSlug}/`}
            >
              Print this sheet
            </Link>
          ) : null}
        </p>
        </div>
      </div>
    );
  }

  if (loadState === 'loading') {
    return (
      <div className="studio-workspace">
        <div className="studio-workspace__fallback">
        <p className="studio-eyebrow">Color Studio</p>
        <h1 className="studio-title" id="studio-artwork-title">
          {hubArtwork?.title ?? 'Coloring sheet'}
        </h1>
        <div className="studio-mat">
          <div className="studio-sheet-canvas" role="status">
            Setting the desk…
          </div>
        </div>
        </div>
      </div>
    );
  }

  if (loadState === 'failed' || !manifest) {
    return (
      <div className="studio-workspace">
        <div className="studio-workspace__fallback">
        <p className="studio-eyebrow">Color Studio</p>
        <h1 className="studio-title" id="studio-artwork-title">
          {hubArtwork?.title ?? 'Coloring sheet'}
        </h1>
        <p className="studio-lead">
          This sheet couldn’t be loaded for coloring, so nothing was guessed or reassigned.
          The printable outline is still available.
        </p>
        <div className="studio-mat">
          <img
            className="studio-sheet-image"
            src={artworkAssetUrl(slug, 'outline.webp')}
            alt={`${hubArtwork?.title ?? 'Sheet'} outline`}
          />
        </div>
        <p>
          <Link className="studio-button" to="/studio/color-studio/">
            Back to Color Studio
          </Link>
        </p>
        </div>
      </div>
    );
  }

  const history = historyRef.current;
  const regionWarning =
    manifest.regionCount > 800
      ? 'This sheet has a lot of tiny regions, so it may feel slower on small devices.'
      : manifest.regionCount >= 500
        ? 'This is a detailed sheet with many regions; fills may take a moment on small devices.'
        : null;

  return (
    <div className={`studio-workspace${immersive ? ' studio-workspace--immersive' : ''}`}>
      <div className="studio-workbar">
        <Link className="studio-chip studio-chip--link studio-chip--sm" to="/studio/color-studio/">
          ← Color Studio
        </Link>
        <span className="studio-workbar__title" id="studio-artwork-title">
          {manifest.title}
        </span>
        <button
          type="button"
          className="studio-chip studio-chip--sm"
          onClick={handleUndo}
          disabled={!history.canUndo}
          aria-label={history.peekUndoLabel() ? `Undo ${history.peekUndoLabel()}` : 'Undo'}
        >
          Undo
        </button>
        <button
          type="button"
          className="studio-chip studio-chip--sm"
          onClick={handleRedo}
          disabled={!history.canRedo}
          aria-label="Redo"
        >
          Redo
        </button>
        <button
          type="button"
          className="studio-chip studio-chip--primary studio-chip--sm"
          onClick={handleSaveAutosave}
          disabled={saveState === 'saving'}
          aria-label="Save on this device"
        >
          {saveState === 'saving'
            ? 'Saving…'
            : saveState === 'saved'
              ? 'Saved ✓'
              : saveState === 'error'
                ? 'Save failed'
                : 'Save'}
        </button>
        <button type="button" className="studio-chip studio-chip--sm studio-chip--overflow-only" onClick={handleSaveFork}>
          Save a copy
        </button>
        <button
          type="button"
          className="studio-chip studio-chip--sm studio-chip--overflow-only"
          onClick={handleShare}
          aria-label="Share image or link"
        >
          Share
        </button>
        <div className="studio-menu studio-menu--overflow-only" ref={exportMenuRef}>
          <button
            type="button"
            className="studio-chip studio-chip--sm"
            onClick={() => setExportOpen((open) => !open)}
            aria-haspopup="menu"
            aria-expanded={exportOpen}
            disabled={busy !== null}
          >
            Export ▾
          </button>
          {exportOpen ? (
            <div className="studio-menu__list" role="menu" aria-label="Export">
              <button
                type="button"
                className="studio-chip studio-chip--sm"
                role="menuitem"
                onClick={handleDownloadPng}
                disabled={busy !== null}
              >
                {busy === 'png' ? 'Preparing PNG…' : 'Download PNG'}
              </button>
              <button
                type="button"
                className="studio-chip studio-chip--sm"
                role="menuitem"
                onClick={handleDownloadPrintablePdf}
                disabled={busy !== null}
              >
                {busy === 'pdf' ? 'Preparing PDF…' : 'Printable PDF'}
              </button>
              <button
                type="button"
                className="studio-chip studio-chip--sm"
                role="menuitem"
                onClick={handlePrint}
              >
                Print sheet…
              </button>
            </div>
          ) : null}
        </div>
        <button
          type="button"
          className="studio-chip studio-chip--sm studio-chip--overflow-only"
          onClick={toggleTheme}
          aria-pressed={studioTheme === 'dark'}
          aria-label={`Switch Studio to ${studioTheme === 'dark' ? 'light' : 'dark'} theme`}
          title={`Studio theme: ${studioTheme}`}
        >
          {studioTheme === 'dark' ? 'Light' : 'Dark'}
        </button>
        <div className="studio-menu studio-menu--overflow-target" ref={overflowMenuRef}>
          <button
            type="button"
            className="studio-chip studio-chip--sm studio-chip--icon-only"
            onClick={() => setOverflowOpen((open) => !open)}
            aria-haspopup="menu"
            aria-expanded={overflowOpen}
            aria-label="More actions"
            title="More actions"
          >
            ⋯
          </button>
          {overflowOpen && (
            <div className="studio-menu__list studio-menu__list--overflow" role="menu" aria-label="More actions">
              <button type="button" className="studio-chip studio-chip--sm" role="menuitem" onClick={() => { handleSaveFork(); setOverflowOpen(false); }}>
                Save a copy
              </button>
              <button type="button" className="studio-chip studio-chip--sm" role="menuitem" onClick={() => { handleShare(); setOverflowOpen(false); }}>
                Share
              </button>
              <button type="button" className="studio-chip studio-chip--sm" role="menuitem" onClick={() => { setExportOpen(true); setOverflowOpen(false); }}>
                Export…
              </button>
              <button type="button" className="studio-chip studio-chip--sm" role="menuitem" onClick={handlePrint}>
                Print sheet…
              </button>
              <button
                type="button"
                className="studio-chip studio-chip--sm"
                role="menuitem"
                onClick={() => { handleDownloadPrintablePdf(); setOverflowOpen(false); }}
                disabled={busy !== null}
              >
                {busy === 'pdf' ? 'Preparing PDF…' : 'Printable PDF'}
              </button>
              <button
                type="button"
                className="studio-chip studio-chip--sm"
                role="menuitem"
                aria-pressed={immersive}
                onClick={() => { setImmersive((value) => !value); setOverflowOpen(false); }}
              >
                {immersive ? 'Exit full-screen coloring' : 'Full-screen coloring'}
              </button>
              <button
                type="button"
                className="studio-chip studio-chip--sm"
                role="menuitem"
                aria-pressed={studioTheme === 'dark'}
                aria-label={`Switch Studio to ${studioTheme === 'dark' ? 'light' : 'dark'} theme`}
                onClick={() => { toggleTheme(); setOverflowOpen(false); }}
              >
                {studioTheme === 'dark' ? 'Light desk' : 'Dark desk'}
              </button>
              <button type="button" className="studio-chip studio-chip--sm" role="menuitem" onClick={() => { setConfirmReset(true); setOverflowOpen(false); }}>
                Reset sheet
              </button>
            </div>
          )}
        </div>
      </div>

      {regionWarning ? (
        <p className="studio-notice studio-worknotice" role="note">
          {regionWarning}
        </p>
      ) : null}
      {banner ? (
        <p className="studio-notice studio-notice--warn studio-worknotice" role="status">
          {banner}
        </p>
      ) : null}
      <p className="studio-workstatus" role="status" aria-live="polite">
        {status ?? 'Colors save on this device only — nothing is uploaded.'}
      </p>

      <div className="studio-workspace__body">
        <div className="studio-controls" aria-label="Coloring tools">
          <div className="studio-tool-row" role="group" aria-label="Tools">
            <button
              type="button"
              className="studio-chip"
              aria-pressed={tool === 'fill'}
              onClick={() => setTool('fill')}
            >
              Fill
            </button>
            <button
              type="button"
              className="studio-chip"
              aria-pressed={tool === 'erase'}
              onClick={() => setTool('erase')}
            >
              Erase
            </button>
            <button
              type="button"
              className="studio-chip"
              aria-pressed={tool === 'pick'}
              onClick={() => setTool('pick')}
            >
              Eyedropper
            </button>
            <button type="button" className="studio-chip" onClick={fillAllSeams}>
              {tool === 'erase' ? 'Clear all seams' : 'Fill all seams'}
            </button>
            {immersive ? (
              <button
                type="button"
                className="studio-chip studio-chip--immersive-exit"
                onClick={() => setImmersive(false)}
              >
                Exit full screen
              </button>
            ) : null}
            <button
              type="button"
              className="studio-chip studio-chip--palette-open"
              onClick={() => setPaletteDrawerOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={paletteDrawerOpen}
            >
              <span
                className="studio-chip__dot"
                style={{
                  backgroundColor:
                    tool === 'fill'
                      ? currentFillCss() ?? 'transparent'
                      : 'transparent',
                }}
                aria-hidden="true"
              />
              Palette
            </button>
          </div>

          {renderMediumSwitch()}
          <div className="studio-palette-grid" role="group" aria-label="Palette">
            {activeMedium.colors.map((entry) => {
              const selected =
                tool === 'fill' && choice.kind === 'palette' && choice.index === entry.index;
              return (
                <button
                  key={entry.index}
                  type="button"
                  className={`studio-swatch${selected ? ' is-selected' : ''}`}
                  style={{ backgroundColor: rgbToCssHex(entry.rgb) }}
                  aria-label={`${entry.name} (color ${entry.index})`}
                  aria-pressed={selected}
                  title={entry.name}
                  onClick={() => {
                    setChoice({ kind: 'palette', index: entry.index });
                    setTool('fill');
                    setPaletteDrawerOpen(false);
                  }}
                />
              );
            })}
            <label
              className="studio-swatch studio-swatch--custom-wrap studio-swatch--custom-wrap--keep"
              title="Custom color"
              style={{
                backgroundColor:
                  choice.kind === 'custom' ? rgbToCssHex(choice.rgb) : 'transparent',
              }}
            >
              <input
                type="color"
                className="studio-swatch--custom"
                value={choice.kind === 'custom' ? rgbToCssHex(choice.rgb) : '#7c5c10'}
                aria-label="Custom color"
                onChange={(event) => {
                  const rgb = cssHexToRgb(event.target.value);
                  if (rgb !== null) {
                    setChoice({ kind: 'custom', rgb });
                    setTool('fill');
                    setPaletteDrawerOpen(false);
                  }
                }}
              />
            </label>
          </div>

          {recents.length > 0 ? (
            <div className="studio-tool-row" role="group" aria-label="Recent colors">
              <span className="studio-tool-label">Recent</span>
              {recents.map((key) => {
                let css: string | null = null;
                let label = 'Recent color';
                if (key.startsWith('p')) {
                  const index = Number.parseInt(key.slice(1), 10);
                  const entry = mediumPaletteEntry(mediumId, index);
                  if (entry) {
                    css = rgbToCssHex(entry.rgb);
                    label = entry.name;
                  }
                } else if (key.startsWith('c')) {
                  const rgb = Number.parseInt(key.slice(1), 10);
                  if (Number.isInteger(rgb)) {
                    css = rgbToCssHex(rgb);
                    label = 'Custom color';
                  }
                }
                if (!css) return null;
                const selected =
                  tool === 'fill' &&
                  ((choice.kind === 'palette' && key === recentKeyForColorIndex(choice.index)) ||
                    (choice.kind === 'custom' && key === recentKeyForRgb(choice.rgb)));
                return (
                  <button
                    key={key}
                    type="button"
                    className={`studio-swatch studio-swatch--recent${selected ? ' is-selected' : ''}`}
                    style={{ backgroundColor: css }}
                    aria-label={`Recent: ${label}`}
                    title={label}
                    onClick={() => {
                      if (key.startsWith('p')) {
                        const index = Number.parseInt(key.slice(1), 10);
                        if (Number.isInteger(index)) {
                          setChoice({ kind: 'palette', index });
                          setTool('fill');
                          setPaletteDrawerOpen(false);
                        }
                      } else {
                        const rgb = Number.parseInt(key.slice(1), 10);
                        if (Number.isInteger(rgb)) {
                          setChoice({ kind: 'custom', rgb });
                          setTool('fill');
                          setPaletteDrawerOpen(false);
                        }
                      }
                    }}
                  />
                );
              })}
            </div>
          ) : null}

          <div className="studio-tool-row" role="group" aria-label="View and sheet actions">
            <button type="button" className="studio-chip studio-chip--mobile-hidden" onClick={() => zoomBy(1.25)} aria-label="Zoom in (desktop dock)">
              Zoom in
            </button>
            <button type="button" className="studio-chip" onClick={() => zoomBy(0.8)} aria-label="Zoom out">
              Zoom out
            </button>
            <button type="button" className="studio-chip studio-chip--mobile-hidden" onClick={fitSheet} aria-label="Fit sheet (desktop dock)">
              Fit sheet
            </button>
            {confirmReset ? (
              <>
                <span className="studio-tool-label">Clear all colors?</span>
                <button type="button" className="studio-chip studio-chip--danger" onClick={resetSheet}>
                  Yes, clear
                </button>
                <button
                  type="button"
                  className="studio-chip"
                  onClick={() => setConfirmReset(false)}
                >
                  Keep colors
                </button>
              </>
            ) : (
              <button
                type="button"
                className="studio-chip studio-chip--mobile-hidden"
                onClick={() => setConfirmReset(true)}
                aria-label="Reset sheet (desktop dock)"
              >
                Reset sheet
              </button>
            )}
          </div>

          <p id="studio-stage-hint" className="studio-stage-hint">
            {tool === 'pick'
              ? 'Eyedropper: tap a filled region to pick up its color.'
              : tool === 'erase'
                ? 'Erase: tap a region to return it to unfilled.'
                : 'Tap a region to fill it with the selected color.'}{' '}
            Press and hold to preview; pinch to zoom, drag to look around when zoomed in.{' '}
            {manifest.regionCount} regions{manifest.hasSeams ? ' · seam shortcut available' : ''}.
          </p>
        </div>

        {paletteDrawerOpen ? (
          <div
            className="studio-palette-drawer"
            ref={paletteDrawerRef}
            role="dialog"
            aria-label="Palette"
          >
            <div className="studio-palette-drawer__head">
              {renderMediumSwitch()}
              <button
                type="button"
                className="studio-chip studio-chip--sm"
                onClick={() => setPaletteDrawerOpen(false)}
              >
                Close
              </button>
            </div>
            <div className="studio-palette-drawer__grid" role="group" aria-label="Palette">
              {activeMedium.colors.map((entry) => {
                const selected =
                  tool === 'fill' && choice.kind === 'palette' && choice.index === entry.index;
                return (
                  <button
                    key={entry.index}
                    type="button"
                    className={`studio-swatch${selected ? ' is-selected' : ''}`}
                    style={{ backgroundColor: rgbToCssHex(entry.rgb) }}
                    aria-label={`${entry.name} (color ${entry.index})`}
                    aria-pressed={selected}
                    title={entry.name}
                    onClick={() => {
                      setChoice({ kind: 'palette', index: entry.index });
                      setTool('fill');
                      setPaletteDrawerOpen(false);
                    }}
                  />
                );
              })}
              <label
                className="studio-swatch studio-swatch--custom-wrap"
                title="Custom color"
                style={{
                  backgroundColor:
                    choice.kind === 'custom' ? rgbToCssHex(choice.rgb) : 'transparent',
                }}
              >
                <input
                  type="color"
                  className="studio-swatch--custom"
                  value={choice.kind === 'custom' ? rgbToCssHex(choice.rgb) : '#7c5c10'}
                  aria-label="Custom color"
                  onChange={(event) => {
                    const rgb = cssHexToRgb(event.target.value);
                    if (rgb !== null) {
                      setChoice({ kind: 'custom', rgb });
                      setTool('fill');
                      setPaletteDrawerOpen(false);
                    }
                  }}
                />
              </label>
            </div>
            {recents.length > 0 ? (
              <div className="studio-tool-row" role="group" aria-label="Recent colors">
                <span className="studio-tool-label">Recent</span>
                {recents.map((key) => {
                  let css: string | null = null;
                  let label = 'Recent color';
                  if (key.startsWith('p')) {
                    const index = Number.parseInt(key.slice(1), 10);
                    const entry = mediumPaletteEntry(mediumId, index);
                    if (entry) {
                      css = rgbToCssHex(entry.rgb);
                      label = entry.name;
                    }
                  } else if (key.startsWith('c')) {
                    const rgb = Number.parseInt(key.slice(1), 10);
                    if (Number.isInteger(rgb)) {
                      css = rgbToCssHex(rgb);
                      label = 'Custom color';
                    }
                  }
                  if (!css) return null;
                  const selected =
                    tool === 'fill' &&
                    ((choice.kind === 'palette' && key === recentKeyForColorIndex(choice.index)) ||
                      (choice.kind === 'custom' && key === recentKeyForRgb(choice.rgb)));
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`studio-swatch studio-swatch--recent${selected ? ' is-selected' : ''}`}
                      style={{ backgroundColor: css }}
                      aria-label={`Recent: ${label}`}
                      title={label}
                      onClick={() => {
                        if (key.startsWith('p')) {
                          const index = Number.parseInt(key.slice(1), 10);
                          if (Number.isInteger(index)) {
                            setChoice({ kind: 'palette', index });
                            setTool('fill');
                            setPaletteDrawerOpen(false);
                          }
                        } else {
                          const rgb = Number.parseInt(key.slice(1), 10);
                          if (Number.isInteger(rgb)) {
                            setChoice({ kind: 'custom', rgb });
                            setTool('fill');
                            setPaletteDrawerOpen(false);
                          }
                        }
                      }}
                    />
                  );
                })}
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="studio-stage-area">
          <div
            ref={viewportRef}
            className="studio-stage-viewport"
            style={{ touchAction: 'none' }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
            onContextMenu={(event) => event.preventDefault()}
          >
            <div
              className="studio-stage-scaler"
              style={{
                aspectRatio: `${manifest.width} / ${manifest.height}`,
                transform: `translate(${view.tx}px, ${view.ty}px) scale(${view.scale})`,
                width: fitSize ? fitSize.width : '100%',
              }}
            >
              <div
                ref={stageRef}
                className="studio-stage"
                style={{ aspectRatio: `${manifest.width} / ${manifest.height}` }}
                role="application"
                aria-label={`${manifest.title} coloring area`}
                aria-describedby="studio-stage-hint"
              >
                <canvas ref={fillCanvasRef} className="studio-stage__fill" />
                <canvas
                  ref={textureCanvasRef}
                  className="studio-stage__texture"
                  aria-hidden="true"
                />
                <img
                  ref={outlineImgRef}
                  className="studio-stage__outline"
                  src={outlineUrl(slug)}
                  alt=""
                  draggable={false}
                  onLoad={() => setOutlineReady(true)}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {pendingFork || shareUrl || forks.length > 0 ? (
        <div className="studio-workpanel">
          {pendingFork ? (
            <section className="studio-fork-offer" aria-labelledby="fork-offer-title">
              <h2 className="studio-card__title" id="fork-offer-title">
                Your copies shelf is full
              </h2>
              <p className="studio-body-copy">
                Saving a new copy means removing “{pendingFork.evict[0]?.label ?? 'the oldest copy'}”
                (this device keeps up to 4 copies per sheet). Copy its share link first so it
                is not lost, then save the new copy.
              </p>
              <p>
                <button type="button" className="studio-button" onClick={copyPendingForkLink}>
                  Copy link for “{pendingFork.evict[0]?.label ?? 'oldest copy'}”
                </button>{' '}
                <button
                  type="button"
                  className="studio-button studio-button--quiet"
                  disabled={!pendingFork.copied}
                  onClick={confirmPendingFork}
                >
                  I’ve copied it — save the new copy
                </button>{' '}
                <button
                  type="button"
                  className="studio-button studio-button--quiet"
                  onClick={() => setPendingFork(null)}
                >
                  Cancel
                </button>
              </p>
            </section>
          ) : null}

          {shareUrl ? (
            <>
              <p className="studio-share-row">
                <label className="studio-tool-label" htmlFor="studio-share-url">
                  Share link
                </label>{' '}
                <input
                  id="studio-share-url"
                  className="studio-share-input"
                  type="text"
                  readOnly
                  value={shareUrl}
                  onFocus={(event) => event.currentTarget.select()}
                />
              </p>
              <p className="studio-share-actions">
                <button
                  type="button"
                  className="studio-button"
                  onClick={handleDownloadPng}
                  disabled={busy !== null}
                >
                  Download PNG
                </button>{' '}
                <button
                  type="button"
                  className="studio-button studio-button--quiet"
                  onClick={async () => {
                    const copied = await copyText(shareUrl);
                    setStatus(copied ? 'Link copied.' : 'Copy the link shown above.');
                  }}
                >
                  Copy link
                </button>
              </p>
              <p className="studio-share-note">
                Note: text and chat previews show this sheet’s base card, not your live canvas
                colors. The link carries your coloring, and opening it shows the filled sheet.
              </p>
            </>
          ) : null}

          {forks.length > 0 ? (
            <section aria-labelledby="studio-forks-title">
              <h2 className="studio-section-title" id="studio-forks-title" style={{ marginTop: 0 }}>
                Your copies of this sheet
              </h2>
              <ul className="studio-fork-list">
                {forks.map((record) => (
                  <li key={record.key} className="studio-fork">
                    <span>
                      <strong>{record.label ?? 'Copy'}</strong>{' '}
                      <span className="studio-continue__meta">
                        {new Date(record.updatedAt).toLocaleDateString()}
                        {record.pinned ? ' · pinned' : ''}
                      </span>
                    </span>
                    <span className="studio-fork__actions">
                      <button type="button" className="studio-chip" onClick={() => loadRecord(record)}>
                        Open
                      </button>
                      <button type="button" className="studio-chip" onClick={() => togglePin(record)}>
                        {record.pinned ? 'Unpin' : 'Pin'}
                      </button>
                      <button type="button" className="studio-chip" onClick={() => deleteFork(record)}>
                        Delete
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

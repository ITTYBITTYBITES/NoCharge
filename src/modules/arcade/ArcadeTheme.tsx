import { useCallback, useEffect, useMemo, useSyncExternalStore, type PropsWithChildren } from 'react';
import { PROGRESS_EVENT, readProgress, type ArcadeProgress } from '../../lib/arcadeProgression';
import { PROGRESS_GAMES } from '../../lib/arcadeProgressRegistry';

/**
 * Earned cosmetic themes (PR 4, docs/arcade-theater-upgrade-plan.md §4).
 *
 * Unlocks are DERIVED from existing progression data — canonical tiers and
 * cumulative daily dates via `readProgress()` — so no new localStorage key is
 * introduced (spec §2). Theme *selection* is session-only by spec: the choice
 * lives in this module store for the page visit and is mirrored onto
 * `<html data-arcade-theme="…">` so arcade-scoped CSS can restyle card backs,
 * board textures, and token accents without any game component knowing about
 * themes. Locked themes can never be selected; unlocks are monotonic because
 * tiers and daily dates only accumulate.
 */
export type ArcadeThemeId = 'classic' | 'bronze' | 'gilded' | 'obsidian';

export const ARCADE_THEME_IDS: readonly ArcadeThemeId[] = ['classic', 'bronze', 'gilded', 'obsidian'];

export type ArcadeThemeUnlocks = Readonly<Record<ArcadeThemeId, boolean>>;

const ALL_LOCKED: ArcadeThemeUnlocks = { classic: true, bronze: false, gilded: false, obsidian: false };

/** Pure derivation from a progress snapshot (canonical records only). */
export function deriveArcadeThemes(state: ArcadeProgress): ArcadeThemeUnlocks {
  let bestTier = 0;
  for (const game of PROGRESS_GAMES) bestTier = Math.max(bestTier, state.tiers[game.id] ?? 0);
  const dailyDays = new Set(state.daily.map((key) => key.slice(-10))).size;
  return {
    classic: true,
    bronze: bestTier >= 1,
    gilded: bestTier >= 3,
    obsidian: bestTier >= 5 || dailyDays >= 7,
  };
}

interface ThemeSnapshot {
  selected: ArcadeThemeId;
  unlocked: ArcadeThemeUnlocks;
}

const SERVER_SNAPSHOT: ThemeSnapshot = { selected: 'classic', unlocked: ALL_LOCKED };

function freshUnlocks(): ArcadeThemeUnlocks {
  try {
    return deriveArcadeThemes(readProgress());
  } catch {
    return ALL_LOCKED;
  }
}

let snapshot: ThemeSnapshot = { selected: 'classic', unlocked: freshUnlocks() };
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

function setSnapshot(next: ThemeSnapshot): void {
  const sameUnlocks = ARCADE_THEME_IDS.every((id) => snapshot.unlocked[id] === next.unlocked[id]);
  if (snapshot.selected === next.selected && sameUnlocks) return;
  snapshot = next;
  notify();
}

function refreshUnlocks(): void {
  const unlocked = freshUnlocks();
  const selected = unlocked[snapshot.selected] ? snapshot.selected : 'classic';
  setSnapshot({ selected, unlocked });
}

/** Select a theme for this session only. Locked themes are rejected. */
export function selectArcadeTheme(id: ArcadeThemeId): void {
  if (!snapshot.unlocked[id]) return;
  setSnapshot({ ...snapshot, selected: id });
}

export interface ArcadeThemeApi extends ThemeSnapshot {
  selectTheme(id: ArcadeThemeId): void;
}

export function useArcadeTheme(): ArcadeThemeApi {
  const value = useSyncExternalStore(
    (onStoreChange) => {
      listeners.add(onStoreChange);
      return () => { listeners.delete(onStoreChange); };
    },
    () => snapshot,
    () => SERVER_SNAPSHOT,
  );
  const selectTheme = useCallback((id: ArcadeThemeId) => selectArcadeTheme(id), []);
  return useMemo(() => ({ ...value, selectTheme }), [value, selectTheme]);
}

/**
 * Mounts the `<html data-arcade-theme>` mirror and live-refreshes unlocks on
 * PROGRESS_EVENT (e.g. a tier earned in the current session unlocks a theme
 * in the drawer without a reload). Renders children unchanged.
 */
export function ArcadeThemeRoot({ children }: PropsWithChildren) {
  const { selected } = useArcadeTheme();
  useEffect(() => {
    document.documentElement.dataset.arcadeTheme = selected;
    return () => { delete document.documentElement.dataset.arcadeTheme; };
  }, [selected]);
  useEffect(() => {
    refreshUnlocks();
    const onProgress = () => refreshUnlocks();
    window.addEventListener(PROGRESS_EVENT, onProgress);
    return () => window.removeEventListener(PROGRESS_EVENT, onProgress);
  }, []);
  return <>{children}</>;
}

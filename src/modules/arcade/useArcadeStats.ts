import { useEffect, useState } from 'react';
import {
  BADGE_RULES,
  PROGRESS_EVENT,
  arcadeRank,
  gameCounts,
  readProgress,
  stats,
  xp,
  type Best,
} from '../../lib/arcadeProgression';
import { progressGame, type ProgressGame } from '../../lib/arcadeProgressRegistry';
import { DAILY_EVENT, DAILY_GAMES, dateKey, readDaily } from '../../lib/arcadeDailyShared';
import { RECENT_PLAY_EVENT, readRecentPlay } from '../../lib/recentPlay';
import { readSliceRecords, type SliceRecords } from './game-storage';

/**
 * Read-only unified stats selector over the 4 existing Arcade stores
 * (PR 1 foundation, docs/arcade-theater-upgrade-plan.md §3.7):
 * progression (`nocharge-arcade-progression-v1`), slice records
 * (`nocharge:arcade-slice-v1`), daily (`nocharge-arcade-daily-v1`), recent play
 * (`nocharge-recent-play-v1`). Zero new storage keys, zero writes, zero schema
 * changes. Every sub-read is independently failure-safe: blocked storage yields
 * empty/zero values, never a throw into gameplay.
 *
 * Attribution notes (existing store semantics, preserved as-is):
 * - `best`/`scopedBests` are per-game progression records.
 * - `slice` is a single global record shared by its writers: `best`/`highest`
 *   are written by Twenty Forty-Eight, `completed` holds Nonogram puzzle ids.
 *   They are exposed raw so PR 2 UI can label them correctly per game.
 * - Daily dates are cumulative distinct dates, never a streak (spec §1.5).
 */
export interface ArcadeScopedBest {
  scope: string;
  best: Best;
}

export interface ArcadeStatsSnapshot {
  slug: string | null;
  game: ProgressGame | null;
  gameId: number | null;
  /** Rank derived from total XP (all games), level 1–100. */
  rank: {
    level: number;
    title: string;
    /** Current level floor XP. */
    floor: number;
    /** Next level floor XP (equals floor at level 100). */
    next: number;
    /** 0–1 progress within the current level. */
    progress: number;
    xp: number;
    /** XP remaining to next level; 0 at level 100. */
    xpToNext: number;
  };
  totals: ReturnType<typeof stats>;
  badges: { unlocked: number; total: number };
  /** Active game's mastery tier (0 = unearned) and label (null when unearned/unknown). */
  tier: number;
  tierLabel: string | null;
  counts: { starts: number; sessions: number; wins: number };
  /** Progression best for this game (score and/or milliseconds). */
  best: Best | undefined;
  scopedBests: ArcadeScopedBest[];
  /** Global slice record (see attribution note above). */
  slice: SliceRecords;
  /** True when this game has any completion signal: tier, a win, or a slice completion entry. */
  completed: boolean;
  daily: {
    /** Distinct completion dates for this game (daily games only; else 0). */
    distinctDays: number;
    dates: string[];
    /** Whether today's daily for this game is complete (game's own clock). */
    todayCompleted: boolean;
    isDailyGame: boolean;
  };
  recent: {
    ids: string[];
    /** Position in the recent list (0 = most recent), or -1 when absent. */
    index: number;
    isRecent: boolean;
    lastPlayedAt: number | null;
  };
}

const EMPTY_COUNTS = { starts: 0, sessions: 0, wins: 0 };
const EMPTY_SLICE: SliceRecords = { best: 0, highest: 0, completed: [] };

function browserStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

function readSliceSafe(storage: Storage | undefined): SliceRecords {
  if (!storage) return EMPTY_SLICE;
  try {
    return readSliceRecords(storage);
  } catch {
    return EMPTY_SLICE;
  }
}

function dailyDatesFor(slug: string | null, gameId: number | null, progressDaily: string[]): string[] {
  const dates = new Set<string>();
  if (gameId !== null) {
    for (const entry of progressDaily) {
      const separator = entry.indexOf(':');
      if (separator > 0 && Number(entry.slice(0, separator)) === gameId) dates.add(entry.slice(separator + 1));
    }
  }
  if (slug) {
    for (const entry of readDaily()) {
      if (entry.startsWith(`${slug}:`)) dates.add(entry.slice(slug.length + 1));
    }
  }
  return [...dates].sort();
}

/** Synchronous one-shot read. Safe during prerender (returns empty-derived stats). */
export function readArcadeStats(slug: string | null | undefined): ArcadeStatsSnapshot {
  const state = readProgress();
  const totals = stats(state);
  const points = xp(state);
  const rank = arcadeRank(points);
  const game = slug ? (progressGame(slug) ?? null) : null;
  const gameId = game?.id ?? null;
  const tier = gameId !== null ? (state.tiers[gameId] ?? 0) : 0;
  const counts = gameId !== null ? gameCounts(state, gameId) : EMPTY_COUNTS;
  const slice = readSliceSafe(browserStorage());
  const dates = dailyDatesFor(game?.slug ?? null, gameId, state.daily);
  const dailyGame = DAILY_GAMES.find((entry) => entry.slug === game?.slug);
  const todayCompleted = dailyGame
    ? dates.includes(dailyGame.clock === 'UTC' ? dateKey(new Date(), true) : dateKey())
    : false;
  const recentIds = readRecentPlay(undefined, 'arcade');
  const recentId = game ? `arcade-${game.slug}` : null;
  const recentIndex = recentId ? recentIds.indexOf(recentId) : -1;

  return {
    slug: game?.slug ?? slug ?? null,
    game,
    gameId,
    rank: {
      level: rank.level,
      title: rank.title,
      floor: rank.floor,
      next: rank.next,
      progress: rank.progress,
      xp: points,
      xpToNext: rank.level >= 100 ? 0 : Math.max(0, rank.next - points),
    },
    totals,
    badges: { unlocked: totals.badges, total: BADGE_RULES.length },
    tier,
    tierLabel: game && tier > 0 ? (game.mastery.labels[tier - 1] ?? null) : null,
    counts,
    best: gameId !== null ? state.bests[gameId] : undefined,
    scopedBests: gameId !== null && state.scopedBests
      ? Object.entries(state.scopedBests)
          .filter(([key]) => key.startsWith(`${gameId}:`))
          .map(([key, best]) => ({ scope: key.slice(String(gameId).length + 1), best }))
      : [],
    slice,
    completed: tier > 0 || counts.wins > 0 || (game ? slice.completed.includes(game.slug) : false),
    daily: {
      distinctDays: dates.length,
      dates,
      todayCompleted,
      isDailyGame: Boolean(dailyGame),
    },
    recent: {
      ids: recentIds,
      index: recentIndex,
      isRecent: recentIndex >= 0,
      lastPlayedAt: gameId !== null ? (state.recent[gameId] ?? null) : null,
    },
  };
}

/**
 * Live hook: returns `null` until the first client read (mirrors the Trophy
 * page's `useProgress` pattern — no hydration mismatch), then refreshes on
 * `PROGRESS_EVENT`, `DAILY_EVENT`, `RECENT_PLAY_EVENT`, and cross-tab `storage`.
 */
export function useArcadeStats(slug: string | null | undefined): ArcadeStatsSnapshot | null {
  const [snapshot, setSnapshot] = useState<ArcadeStatsSnapshot | null>(null);

  useEffect(() => {
    const update = () => setSnapshot(readArcadeStats(slug));
    update();
    window.addEventListener(PROGRESS_EVENT, update);
    window.addEventListener(DAILY_EVENT, update);
    window.addEventListener(RECENT_PLAY_EVENT, update);
    window.addEventListener('storage', update);
    return () => {
      window.removeEventListener(PROGRESS_EVENT, update);
      window.removeEventListener(DAILY_EVENT, update);
      window.removeEventListener(RECENT_PLAY_EVENT, update);
      window.removeEventListener('storage', update);
    };
  }, [slug]);

  return snapshot;
}

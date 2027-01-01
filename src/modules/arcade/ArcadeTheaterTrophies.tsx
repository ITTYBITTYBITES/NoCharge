import { useCallback, useEffect, useId, useRef, useState, type RefObject } from 'react';
import { Link } from 'react-router';
import { useT } from '../../i18n/useT';
import { BADGE_RULES } from '../../lib/arcadeProgression';
import { ARCADE_THEME_IDS, useArcadeTheme, type ArcadeThemeId } from './ArcadeTheme';

const MEDAL_FILLS = ['#b0793f', '#9aa5b1', '#d4a017', '#7fb3b0', '#2b2b33'] as const;

/**
 * Vector tier medal (PR 4 visual kit): ribbon + disc whose fill follows the
 * mastery tier (Bronze–Obsidian) and whose pip count equals the tier, so the
 * medal carries a non-color cue. Decorative (`aria-hidden`) — the adjacent
 * tier label text remains the accessible source of truth.
 */
function TierMedal({ tier }: { tier: number }): React.ReactNode {
  if (tier < 1 || tier > 5) return null;
  const fill = MEDAL_FILLS[tier - 1]!;
  return (
    <svg className="arcade-theater-medal" viewBox="0 0 40 48" aria-hidden="true" focusable="false">
      <path d="M13 2 L19 18 L21 18 L27 2 L32 2 L24 24 L16 24 L8 2 Z" fill={fill} opacity="0.85" />
      <circle cx="20" cy="31" r="13" fill={fill} stroke="#00000055" strokeWidth="1.5" />
      <circle cx="20" cy="31" r="9.5" fill="none" stroke="#ffffffcc" strokeWidth="1.2" />
      {Array.from({ length: tier }, (_, index) => (
        <circle key={index} cx={20 + (index - (tier - 1) / 2) * 4.2} cy="31" r="1.5" fill="#fff" opacity="0.95" />
      ))}
    </svg>
  );
}

const THEME_NAME_KEYS: Record<ArcadeThemeId, string> = {
  classic: 'arcade.theater.themeClassic',
  bronze: 'arcade.theater.themeBronze',
  gilded: 'arcade.theater.themeGilded',
  obsidian: 'arcade.theater.themeObsidian',
};
const THEME_LOCKED_KEYS: Partial<Record<ArcadeThemeId, string>> = {
  bronze: 'arcade.theater.themeLockedBronze',
  gilded: 'arcade.theater.themeLockedGilded',
  obsidian: 'arcade.theater.themeLockedObsidian',
};
import { useArcadeStats } from './useArcadeStats';

/**
 * Theater top-bar Trophies chip + in-stage drawer (PR 2b,
 * docs/arcade-theater-upgrade-plan.md §3.8).
 *
 * Chip: `Level {level} · {badges}/{total} badges` (+ tier suffix when earned;
 * visually dropped under 680px, always present in the aria-label). Subscribes
 * live via `useArcadeStats` (PROGRESS_EVENT + storage + daily/recent events).
 * Before the first client read (incl. prerender) it shows the deterministic
 * Level 1 / 0-of-total fallback so server and first client render agree.
 *
 * Drawer: rendered inside the stage (absolute, z-9003 within the stage's
 * stacking context — it can never cover the sibling banner strip at root
 * z-9001 because the expanded stage's bottom edge stops at the strip).
 * Modal while open: game surface is `inert`, Tab is trapped inside, Escape
 * closes it first (LIFO: handoff → drawer → hub → fullscreen exit; fullscreen's
 * handler respects `defaultPrevented`), and focus returns to the chip.
 */
export function ArcadeTrophiesChip({
  slug,
  title,
  surfaceRef,
}: {
  slug: string | null;
  title: string;
  surfaceRef: RefObject<HTMLDivElement | null>;
}): React.ReactNode {
  const { t } = useT();
  const stats = useArcadeStats(slug);
  const [open, setOpen] = useState(false);
  const chipRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);
  const headingId = useId();

  const level = stats?.rank.level ?? 1;
  const badges = stats?.badges.unlocked ?? 0;
  const total = stats?.badges.total ?? BADGE_RULES.length;
  const tierLabel = stats?.tierLabel ?? null;

  const close = useCallback(() => setOpen(false), []);

  // Focus management: in to the close button on open, back to the chip on close.
  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      closeRef.current?.focus();
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      chipRef.current?.focus();
    }
  }, [open]);

  // Keep the game surface non-interactive/non-focusable while the drawer is up.
  useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) return;
    surface.inert = open;
    return () => { surface.inert = false; };
  }, [open, surfaceRef]);

  // LIFO Escape + Tab trap (capture; preventDefault also stops the fullscreen
  // Escape handler, which checks `defaultPrevented` before exiting).
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        close();
        return;
      }
      if (event.key !== 'Tab') return;
      const drawer = drawerRef.current;
      if (!drawer) return;
      const focusable = [...drawer.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )].filter((element) => element.offsetParent !== null || element === document.activeElement);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [close, open]);

  const ariaLabel = `${t('arcade.theater.rankAria', { title, level, badges, total })}${
    tierLabel ? t('arcade.theater.tierSuffix', { tier: tierLabel }) : ''
  }. ${t('arcade.theater.openTrophiesHint')}`;

  return (
    <>
      <button
        ref={chipRef}
        type="button"
        className="arcade-theater-chip"
        data-arcade-trophies-chip
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="arcade-theater-chip__text" aria-hidden="true">
          {t('arcade.theater.rankChip', { level, badges, total })}
        </span>
        {tierLabel && (
          <span className="arcade-theater-chip__tier" aria-hidden="true">
            {t('arcade.theater.tierSuffix', { tier: tierLabel })}
          </span>
        )}
      </button>
      {open && (
        <section
          ref={drawerRef}
          className="arcade-theater-drawer"
          data-arcade-theater-drawer
          role="dialog"
          aria-modal="true"
          aria-labelledby={headingId}
        >
          <div className="arcade-theater-drawer__header">
            <h2 id={headingId}>{t('arcade.theater.trophiesTitle')}</h2>
            <button
              ref={closeRef}
              type="button"
              className="button button--secondary"
              aria-label={t('arcade.theater.closeTrophies')}
              onClick={close}
            >
              ×
            </button>
          </div>
          {stats ? (
            <>
              <p className="arcade-theater-drawer__rank">
                {t('arcade.theater.rankLine', { level: stats.rank.level, rank: stats.rank.title })}
              </p>
              <progress
                className="arcade-theater-drawer__progress"
                value={stats.rank.progress}
                max={1}
                aria-label={t('arcade.theater.rankProgress')}
              />
              <p>
                {stats.rank.level >= 100
                  ? t('arcade.theater.highestRank')
                  : t('arcade.theater.xpToNext', { xp: stats.rank.xpToNext })}
              </p>
              <p>
                {t('arcade.theater.sessionsLine', {
                  sessions: stats.totals.sessions,
                  wins: stats.totals.wins,
                  played: stats.totals.played,
                })}
                {' · '}
                {t('arcade.theater.dailyDates', { days: stats.totals.dailyDays })}
              </p>
              {stats.game && (
                <p className="arcade-theater-drawer__tierline">
                  {stats.tier > 0 && <TierMedal tier={stats.tier} />}
                  <span>
                    {stats.tierLabel
                      ? t('arcade.theater.activeTier', { title, tier: stats.tierLabel })
                      : t('arcade.theater.noTierYet', { title })}
                  </span>
                </p>
              )}
              <ArcadeThemeSelector />
              <p>
                <Link className="button button--secondary" to="/arcade/trophies/">
                  {t('arcade.theater.openFullTrophies')}
                </Link>
              </p>
            </>
          ) : (
            <p role="status">{t('shell.loading', { title: t('arcade.theater.trophiesTitle') })}</p>
          )}
        </section>
      )}
    </>
  );
}

/**
 * Earned-theme selector (PR 4): unlocks derive from tiers/daily dates in
 * `ArcadeTheme`; selection is session-only (no storage key). Locked themes
 * stay visible with their requirement as a text reason — never color-only.
 */
function ArcadeThemeSelector(): React.ReactNode {
  const { t } = useT();
  const { selected, unlocked, selectTheme } = useArcadeTheme();
  return (
    <div className="arcade-theater-theme" role="group" aria-label={t('arcade.theater.themeLabel')}>
      <span className="arcade-theater-theme__label">{t('arcade.theater.themeLabel')}</span>
      <span className="arcade-theater-theme__options">
        {ARCADE_THEME_IDS.map((id) => {
          const name = t(THEME_NAME_KEYS[id]);
          const lockedReason = unlocked[id] ? null : t(THEME_LOCKED_KEYS[id] ?? 'arcade.theater.themeLockedBronze');
          return (
            <button
              key={id}
              type="button"
              className="button button--secondary arcade-theater-theme__option"
              aria-pressed={selected === id}
              disabled={!unlocked[id]}
              aria-label={lockedReason ? `${name}. ${lockedReason}` : name}
              onClick={() => selectTheme(id)}
            >
              <span aria-hidden="true">{name}{unlocked[id] ? '' : ' 🔒'}</span>
              {lockedReason && <span className="sr-only">{lockedReason}</span>}
            </button>
          );
        })}
      </span>
      <span className="arcade-theater-theme__applied" role="status">
        {t('arcade.theater.themeApplied', { name: t(THEME_NAME_KEYS[selected]) })}
      </span>
    </div>
  );
}

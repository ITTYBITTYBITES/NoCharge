import { PassPlayHandoff } from './PassPlayHandoff';
import { ArcadeAudioProvider } from './ArcadeAudioContext';
import { ArcadeJuiceRoot } from './ArcadeJuice';
import { ArcadeThemeRoot } from './ArcadeTheme';
import { ArcadeTrophiesChip } from './ArcadeTheaterTrophies';
import { useRef, type PropsWithChildren, type ReactNode } from 'react';
import { useT } from '../../i18n/useT';
import { GameFullscreenButton, useArcadeFullscreenContext, useGameFullscreen } from './GameFullscreen';

/**
 * Wraps one playable arcade stage.
 *
 * Full screen is a viewport-expanded stage, not native browser fullscreen.
 * A bottom strip keeps the sibling inline banner outside the play surface.
 */
export function ArcadeGameStage({
  gameId,
  title,
  orientation = 'portrait',
  passAndPlay = false,
  children,
}: PropsWithChildren<{ gameId: string; title: string; orientation?: 'portrait' | 'landscape'; passAndPlay?: boolean }>): ReactNode {
  const stageRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const scope = useArcadeFullscreenContext();
  // Both hooks always run so the hook order stays stable. The local handle is
  // only consulted when the stage is rendered without a surrounding scope.
  const localFullscreen = useGameFullscreen(stageRef);
  const fullscreen = scope ?? localFullscreen;
  const { t } = useT();
  // Slug for the trophies chip's active-game tier (gameId is the entry id).
  const slug = gameId.startsWith('arcade-') && gameId.length > 'arcade-'.length
    ? gameId.slice('arcade-'.length)
    : null;
  const surface = passAndPlay ? <PassPlayHandoff>{children}</PassPlayHandoff> : children;

  return (
    <div
      ref={scope ? scope.stageRef : stageRef}
      className="arcade-game-stage"
      data-game-stage={gameId}
      data-arcade-orientation={orientation}
      data-game-fullscreen={fullscreen.mode === 'idle' ? 'off' : fullscreen.mode}
      aria-label={t('arcade.stageLabel', { title })}
    >
      <div className="arcade-game-stage__chrome">
        <p className="arcade-game-stage__label">
          <span className="arcade-game-stage__dot" aria-hidden="true" />
          {title}
        </p>
        <div className="arcade-game-stage__chrome-actions">
          <ArcadeTrophiesChip slug={slug} title={title} surfaceRef={surfaceRef} />
          <GameFullscreenButton handle={fullscreen} />
        </div>
      </div>
      <div ref={surfaceRef} className="arcade-game-stage__surface" data-game-surface>
        {/* Singleton audio + juice live above the game surface and survive any
            future in-place swap (PR 2c keys the slot/provider per moduleId;
            the AudioContext itself is module-level and never closes). */}
        <ArcadeAudioProvider>
          <ArcadeJuiceRoot>
            <ArcadeThemeRoot>{surface}</ArcadeThemeRoot>
          </ArcadeJuiceRoot>
        </ArcadeAudioProvider>
      </div>
    </div>
  );
}

/**
 * The single below-stage banner wrapper.
 *
 * Games that declare `fullscreenBanner: 'hidden'` drop the wrapper entirely while
 * their stage is expanded, so no creative stays mounted behind a hidden box. Every
 * other game keeps the reserved strip it has today.
 */
export function ArcadeInlineBanner({ hiddenInFullscreen = false, children }: PropsWithChildren<{ hiddenInFullscreen?: boolean }>): ReactNode {
  const scope = useArcadeFullscreenContext();
  if (hiddenInFullscreen && scope?.active) return null;
  return (
    <div className="arcade-inline-banner-strip" data-arcade-inline-banner-strip data-arcade-inline-banner-fullscreen={hiddenInFullscreen ? 'hidden' : 'reserved'}>
      {children}
    </div>
  );
}

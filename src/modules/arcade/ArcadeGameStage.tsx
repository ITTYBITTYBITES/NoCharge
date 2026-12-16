import { PassPlayHandoff } from './PassPlayHandoff';
import { useRef, type PropsWithChildren, type ReactNode } from 'react';
import { useT } from '../../i18n/useT';
import { GameFullscreenButton, useGameFullscreen } from './GameFullscreen';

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
  const fullscreen = useGameFullscreen(stageRef);
  const { t } = useT();

  return (
    <div
      ref={stageRef}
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
          <GameFullscreenButton handle={fullscreen} />
        </div>
      </div>
      <div className="arcade-game-stage__surface" data-game-surface>
        {passAndPlay ? <PassPlayHandoff>{children}</PassPlayHandoff> : children}
      </div>
    </div>
  );
}

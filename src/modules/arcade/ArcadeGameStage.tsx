import { useRef, type PropsWithChildren, type ReactNode } from 'react';
import { GameExpandButton, GameFullscreenButton, useGameFullscreen } from './GameFullscreen';

/**
 * Wraps one playable arcade stage.
 *
 * The wrapper — not the page or the ad column — is the fullscreen target, so
 * entering native fullscreen paints the game and its chrome and deliberately
 * leaves the sibling gameplay banner outside the fullscreened subtree. The
 * expanded (theater) mode keeps the stage in-page and reserves a bottom strip
 * so the inline banner stays visible outside the play surface.
 */
export function ArcadeGameStage({
  gameId,
  title,
  children,
}: PropsWithChildren<{ gameId: string; title: string }>): ReactNode {
  const stageRef = useRef<HTMLDivElement>(null);
  const fullscreen = useGameFullscreen(stageRef);

  return (
    <div
      ref={stageRef}
      className="arcade-game-stage"
      data-game-stage={gameId}
      data-game-fullscreen={fullscreen.mode === 'idle' ? 'off' : fullscreen.mode}
      aria-label={`${title} stage`}
    >
      <div className="arcade-game-stage__chrome">
        <p className="arcade-game-stage__label">
          <span className="arcade-game-stage__dot" aria-hidden="true" />
          {title}
        </p>
        <div className="arcade-game-stage__chrome-actions">
          <GameExpandButton handle={fullscreen} />
          <GameFullscreenButton handle={fullscreen} />
        </div>
      </div>
      <div className="arcade-game-stage__surface" data-game-surface>
        {children}
      </div>
    </div>
  );
}

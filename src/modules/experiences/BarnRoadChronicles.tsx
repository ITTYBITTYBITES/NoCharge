import { recordRecentPlay } from '../../lib/recentPlay';
import { ExperienceStage } from './ExperienceStage';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useArcadeGameRuntime } from '../arcade/ArcadeRuntimeProvider';
import { barnRoadGameMarkup } from './barnRoadGameMarkup';
import { initBarnRoadGame, type BrcGameController } from './initBarnRoadGame';
import './barnRoadChroniclesGame.css';

export default function BarnRoadChronicles() {
  const gameRootRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<BrcGameController | null>(null);
  const runtimePaused = useRef(false);
  const [gameReady, setGameReady] = useState(false);
  const [rewardPending, setRewardPending] = useState(false);
  const [rewardStatus, setRewardStatus] = useState('');

  const isRewardedAvailable = import.meta.env.DEV;

  const runtimeActions = useMemo(() => ({
    init() {},
    start() {
      controllerRef.current?.setRuntimePaused(runtimePaused.current);
    },
    pause() {
      runtimePaused.current = true;
      controllerRef.current?.setRuntimePaused(true);
    },
    resume() {
      runtimePaused.current = false;
      controllerRef.current?.setRuntimePaused(false);
    },
    destroy() {
      // Teardown is not a pause. Setting the flag here used to latch the pause
      // veil on for the rest of the session: the StrictMode replay re-inits the
      // controller and immediately re-painted `runtime-paused` from this ref,
      // painting a z-index 99999 overlay over the stage that swallowed every
      // pointer event in `npm run dev` (audit T1). A destroyed game is simply
      // gone; the next init decides its own pause state.
      controllerRef.current?.setRuntimePaused(false);
    },
  }), []);
  const runtime = useArcadeGameRuntime(runtimeActions);

  useEffect(() => {
    runtime.begin();
  }, [runtime.begin]);

  useEffect(() => {
    const rootEl = gameRootRef.current;
    if (!rootEl) return;

    const controller = initBarnRoadGame(
      rootEl,
      () => recordRecentPlay('experience-barn-road-chronicles'),
      () => {
        void runtime.onRoundEnd?.({ round: 1, outcome: 'win' });
      },
    );
    controllerRef.current = controller;
    controller.setRuntimePaused(runtimePaused.current);
    setGameReady(true);

    return () => {
      controller.destroy();
      controllerRef.current = null;
      setGameReady(false);
    };
  }, []);

  const requestClue = useCallback(async () => {
    if (!gameReady || rewardPending || !isRewardedAvailable) return;
    setRewardPending(true);
    setRewardStatus('Checking whether an optional reward is available…');
    let granted = false;
    try {
      await runtime.requestRewardedBreak('field-clue', () => {
        granted = true;
        setRewardStatus('Preview reward viewed. A field clue is unlocked.');
        const controller = controllerRef.current;
        if (controller) {
          if (runtimePaused.current) {
            controller.pendingRewardClue = true;
          } else {
            controller.revealRewardClue();
          }
        }
      });
    } finally {
      setRewardPending(false);
      if (!granted) {
        setRewardStatus('Rewarded clues are unavailable right now; no clue was unlocked.');
      }
    }
  }, [gameReady, isRewardedAvailable, rewardPending, runtime]);

  return (
    <div className="interactive-module barn-road-game" data-barn-road-game="local-build">
      <section className="barn-road-game__console" aria-labelledby="barn-road-game-title">
        <div className="barn-road-game__console-copy">
          <p className="eyebrow">Local HTML5 build · Act I & Act II</p>
          <h2 id="barn-road-game-title">Pine Valley field console</h2>
          <p>Explore ten connected scenes across Act I and Act II—from the Barn Gate to Pine Valley—collect useful objects, and follow Silas’s trail. Glass menus cover pause, chapters, gallery, and settings. The game, artwork, and narration load from this site.</p>
        </div>
        <div className="barn-road-game__reward" data-reward-action="explicit-click-only">
          <div>
            <p className="barn-road-game__reward-label">Need a Field Clue?</p>
            <p className="barn-road-game__reward-copy">
              {isRewardedAvailable
                ? "Stuck on Silas's trail? Watch a short optional ad to uncover one extra hint for your current scene. No ads ever play automatically."
                : "Stuck on Silas's trail? Optional video-reward clues are unlocking soon—every scene is 100% solvable on your own."}
            </p>
          </div>
          {isRewardedAvailable && (
            <button
              className="button button--secondary"
              type="button"
              onClick={() => void requestClue()}
              disabled={!gameReady || rewardPending}
              aria-describedby={rewardStatus ? 'barn-road-clue-status' : undefined}
            >
              {rewardPending ? 'Checking reward…' : 'Watch Ad for a Clue'}
            </button>
          )}
          {rewardStatus && (
            <p id="barn-road-clue-status" className="barn-road-game__reward-status" role="status" aria-live="polite">
              {rewardStatus}
            </p>
          )}
        </div>
      </section>

      <div className="barn-road-game-stage">
      <ExperienceStage slug="barn-road-chronicles" title="Barn Road Chronicles">
      <div className="barn-road-game__frame-shell" data-game-controls-separated="true">
        <div
          ref={gameRootRef}
          className="brc-native-root"
          data-dev-nav={import.meta.env.DEV ? 'true' : undefined}
          dangerouslySetInnerHTML={{ __html: barnRoadGameMarkup }}
        />
      </div>
      </ExperienceStage>
      </div>
      <p className="barn-road-game__runtime-note" data-arcade-trophies="excluded">
        Progress and the optional call sign are saved only in this browser. Audio can be muted in-game; the page’s Light/Dark preference also updates the game controls.
      </p>
    </div>
  );
}

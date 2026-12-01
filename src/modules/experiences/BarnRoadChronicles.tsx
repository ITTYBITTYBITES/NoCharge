import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useArcadeGameRuntime } from '../arcade/ArcadeRuntimeProvider';

const GAME_URL = '/experiences/barn-road-chronicles/game/index.html';
type GameMessage = 'pause' | 'resume' | 'theme' | 'rewarded-clue';
type GameTheme = 'light' | 'dark';

export default function BarnRoadChronicles() {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const runtimePaused = useRef(false);
  const [frameReady, setFrameReady] = useState(false);
  const [rewardPending, setRewardPending] = useState(false);
  const [clueCount, setClueCount] = useState(0);
  const [rewardStatus, setRewardStatus] = useState('');

  const postToGame = useCallback((type: GameMessage, value?: GameTheme) => {
    const target = frameRef.current?.contentWindow;
    if (!target) return;
    target.postMessage(
      { source: 'nocharge-brc-shell', type, ...(value ? { value } : {}) },
      window.location.origin,
    );
  }, []);

  const runtimeActions = useMemo(() => ({
    init() {},
    start() {
      postToGame(runtimePaused.current ? 'pause' : 'resume');
    },
    pause() {
      runtimePaused.current = true;
      postToGame('pause');
    },
    resume() {
      runtimePaused.current = false;
      postToGame('resume');
    },
    destroy() {
      runtimePaused.current = true;
      postToGame('pause');
    },
  }), [postToGame]);
  const runtime = useArcadeGameRuntime(runtimeActions);

  useEffect(() => {
    runtime.begin();
  }, [runtime.begin]);

  useEffect(() => {
    const sendTheme = () => {
      const theme: GameTheme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
      postToGame('theme', theme);
    };
    sendTheme();
    const observer = new MutationObserver(sendTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, [postToGame]);

  const onGameLoaded = useCallback(() => {
    setFrameReady(true);
    const theme: GameTheme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
    postToGame('theme', theme);
    postToGame(runtimePaused.current ? 'pause' : 'resume');
  }, [postToGame]);

  const requestClue = useCallback(async () => {
    if (!frameReady || rewardPending) return;
    setRewardPending(true);
    setRewardStatus('Checking whether an optional reward is available…');
    let granted = false;
    try {
      await runtime.requestRewardedBreak('field-clue', () => {
        granted = true;
        setClueCount((count) => count + 1);
        setRewardStatus(import.meta.env.DEV
          ? 'Preview reward viewed. A field clue is unlocked.'
          : 'Reward view complete. A field clue is unlocked.');
        postToGame('rewarded-clue');
      });
    } finally {
      setRewardPending(false);
      if (!granted) {
        setRewardStatus('Rewarded clues are unavailable right now; no clue was unlocked.');
      }
    }
  }, [frameReady, postToGame, rewardPending, runtime]);

  return (
    <div className="interactive-module barn-road-game" data-barn-road-game="local-build">
      <section className="barn-road-game__console" aria-labelledby="barn-road-game-title">
        <div className="barn-road-game__console-copy">
          <p className="eyebrow">Local HTML5 build · Act I</p>
          <h2 id="barn-road-game-title">Pine Valley field console</h2>
          <p>Explore five connected scenes, collect useful objects, and follow Silas’s trail. The game, artwork, and narration load from this site.</p>
        </div>
        <div className="barn-road-game__reward" data-reward-action="explicit-click-only">
          <div>
            <p className="barn-road-game__reward-label">Optional field clue</p>
            <p className="barn-road-game__reward-copy">
              Only this button can request a clue. No live ad network is enabled; development may simulate a completed reward view, while production grants nothing when the provider is inactive.
            </p>
          </div>
          <button
            className="button button--secondary"
            type="button"
            onClick={() => void requestClue()}
            disabled={!frameReady || rewardPending}
            aria-describedby="barn-road-clue-status"
          >
            {rewardPending ? 'Checking reward…' : clueCount > 0 ? 'Ask for another clue' : 'Request a clue'}
          </button>
          <p id="barn-road-clue-status" className="barn-road-game__reward-status" role="status" aria-live="polite">
            {rewardStatus || (frameReady ? 'Clues are optional. The game is playable without them.' : 'Loading the local game…')}
          </p>
        </div>
      </section>

      <div className="barn-road-game__frame-shell" data-game-controls-separated="true">
        <iframe
          ref={frameRef}
          className="barn-road-game__frame"
          src={GAME_URL}
          title="Barn Road Chronicles: Act 1 — local browser game"
          loading="eager"
          onLoad={onGameLoaded}
          allowFullScreen
        />
      </div>
      <p className="barn-road-game__runtime-note">
        Progress and the optional call sign are saved only in this browser. Audio can be muted in-game; the page’s Light/Dark preference also updates the game controls.
      </p>
    </div>
  );
}

import type {
  H5GameAdBreakRequest,
  H5GameAdBreakResult,
  H5GamesAdsAdapter,
} from '../../integrations/advertising';
import type {
  ArcadeBreakEvent,
  ArcadeBreakPoint,
  ArcadeGameRuntime,
  ArcadePauseReason,
} from '../../content/schemas';

export interface ArcadeRuntimeAdapter {
  requestBreak(request: H5GameAdBreakRequest): Promise<H5GameAdBreakResult>;
}

export interface ArcadeRuntimeCoordinatorOptions {
  contentId: string;
  allowedBreakpoints: readonly ArcadeBreakPoint[];
  adapter: ArcadeRuntimeAdapter | Pick<H5GamesAdsAdapter, 'requestBreak'>;
  /** Safety deadline for an adapter that never settles; no network is loaded. */
  rewardTimeoutMs?: number;
  onBreakpoint?: (point: ArcadeBreakPoint, event: ArcadeBreakEvent) => void;
  onPauseStateChange?: (paused: boolean, reasons: readonly ArcadePauseReason[]) => void;
}

/**
 * Owns one mounted game's lifecycle and mediates its natural break callbacks.
 * The adapter's inactive implementation resolves immediately and never runs
 * the before/after callbacks. Visibility and blur pauses are tracked separately
 * so clearing one reason cannot resume a game that is still paused for another.
 */
export class ArcadeRuntimeCoordinator {
  private runtime: ArcadeGameRuntime | null = null;
  private readonly pauseReasons = new Set<ArcadePauseReason>();
  private disposed = false;
  private generation = 0;
  private rewardPending = false;
  private cancelReward: (() => void) | null = null;

  constructor(private readonly options: ArcadeRuntimeCoordinatorOptions) {}

  register(runtime: ArcadeGameRuntime): () => void {
    // Registration is idempotent and revives a disposed coordinator. React
    // StrictMode replays mount effects in development, and a cleanup that has
    // already run disposal must not be able to poison the live instance: a
    // throwing register() left the BRC game destroyed with its pause veil
    // painted on top of the stage forever.
    if (this.disposed) {
      this.disposed = false;
      this.generation += 1;
      this.pauseReasons.clear();
      this.rewardPending = false;
    }
    if (this.runtime && this.runtime !== runtime) this.unregister(this.runtime);

    this.runtime = runtime;
    runtime.init();
    const existingReason = this.pauseReasons.values().next().value as ArcadePauseReason | undefined;
    if (existingReason) runtime.pause(existingReason);
    this.notifyPauseState();

    return () => this.unregister(runtime);
  }

  start(): void {
    if (this.disposed || this.pauseReasons.size > 0) return;
    this.generation += 1;
    this.runtime?.start();
  }

  /** Current pause-reason snapshot (insertion order). Theater reads this to gate UI. */
  getPauseReasons(): readonly ArcadePauseReason[] {
    return [...this.pauseReasons];
  }

  isPaused(): boolean {
    return this.pauseReasons.size > 0;
  }

  setPauseReason(reason: ArcadePauseReason, active: boolean): void {
    if (this.disposed) return;
    const wasPaused = this.pauseReasons.size > 0;
    if (active) this.pauseReasons.add(reason);
    else this.pauseReasons.delete(reason);
    const isPaused = this.pauseReasons.size > 0;

    if (!wasPaused && isPaused) this.runtime?.pause(reason);
    else if (wasPaused && !isPaused) this.runtime?.resume();
    this.notifyPauseState();
  }

  // Terminal notifications remain observable, but never request an interstitial.
  requestBreak(point: ArcadeBreakPoint, event: ArcadeBreakEvent): Promise<H5GameAdBreakResult> {
    if (!this.disposed && this.options.allowedBreakpoints.includes(point)) this.options.onBreakpoint?.(point, event);
    return Promise.resolve({ status: 'inactive', type: 'next' });
  }

  /** Called only from an explicit reward control. No provider is enabled here. */
  async requestRewardedBreak(name: string, grant: () => void): Promise<void> {
    if (this.disposed || !this.runtime || this.rewardPending || this.pauseReasons.size > 0) return;
    this.rewardPending = true;
    const generation = this.generation;
    const runtime = this.runtime;
    let granted = false;
    let dismissed = false;
    let finished = false;
    let deadline: ReturnType<typeof setTimeout> | undefined;
    let cancel!: () => void;
    const cancelled = new Promise<void>(resolve => { cancel = () => { finished = true; resolve(); }; });
    this.cancelReward = cancel;
    const isCurrent = () => !finished && !this.disposed && this.runtime === runtime && this.generation === generation;
    const timeoutMs = this.options.rewardTimeoutMs ?? 120_000;
    deadline = setTimeout(cancel, Number.isFinite(timeoutMs) && timeoutMs > 0 ? timeoutMs : 120_000);
    try {
      // A stale or hung provider cannot hold the game's pause ledger forever.
      // Promise.race also observes late rejections after cancellation.
      await Promise.race([cancelled, (() => {
        if (!isCurrent()) return Promise.resolve();
        return this.options.adapter.requestBreak({
          type: 'reward', name: `${this.options.contentId}:${name}`,
          onBeforeAd: () => { if (isCurrent()) this.setPauseReason('ad-break', true); },
          onAfterAd: () => { if (isCurrent()) this.setPauseReason('ad-break', false); },
          onAdDismissed: () => { if (isCurrent()) dismissed = true; },
          onAdViewed: () => {
            if (isCurrent() && !dismissed && !granted) {
              granted = true;
              grant();
            }
          },
        });
      })()]);
    } catch {
      // A provider failure cannot grant a reward or strand the game paused.
    } finally {
      finished = true;
      clearTimeout(deadline);
      // An old request must never clear a replacement game's active ad pause.
      if (this.cancelReward === cancel) {
        this.cancelReward = null;
        this.setPauseReason('ad-break', false);
        this.rewardPending = false;
      }
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.cancelReward?.();
    this.cancelReward = null;
    this.rewardPending = false;
    this.disposed = true;
    this.generation += 1;
    const runtime = this.runtime;
    this.runtime = null;
    this.pauseReasons.clear();
    runtime?.destroy();
  }

  private unregister(runtime: ArcadeGameRuntime): void {
    if (this.runtime !== runtime) return;
    this.cancelReward?.();
    this.cancelReward = null;
    this.rewardPending = false;
    this.runtime = null;
    this.generation += 1;
    this.setPauseReason('ad-break', false);
    runtime.destroy();
    if (!this.disposed) this.notifyPauseState();
  }

  private notifyPauseState(): void {
    this.options.onPauseStateChange?.(this.pauseReasons.size > 0, this.getPauseReasons());
  }
}

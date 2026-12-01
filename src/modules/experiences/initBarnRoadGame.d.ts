export interface BrcGameController {
  setRuntimePaused: (paused: boolean) => void;
  revealRewardClue: () => void;
  pendingRewardClue?: boolean;
  destroy: () => void;
}

export function initBarnRoadGame(rootEl: HTMLElement): BrcGameController;

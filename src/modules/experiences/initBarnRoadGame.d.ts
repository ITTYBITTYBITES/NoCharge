export interface BrcGameController {
  setRuntimePaused: (paused: boolean) => void;
  revealRewardClue: () => void;
  pendingRewardClue?: boolean;
  destroy: () => void;
}

export function initBarnRoadGame(
  rootEl: HTMLElement,
  onPlay?: () => void,
  onChapterEnd?: (chapter: string) => void
): BrcGameController;

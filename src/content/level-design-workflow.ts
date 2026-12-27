/**
 * Game Level Design workflow: one source for the hub grouping, the companion
 * guides, and the sheet-to-guide links used by printable pages.
 */
export const LEVEL_DESIGN_TOPIC_SLUG = 'game-level-design';

export const LEVEL_DESIGN_PHASES = [
  {
    id: 'concept',
    title: 'Concept',
    blurb: 'Decide what the player does, how the level should feel, and which physical numbers it has to respect.',
    sheets: ['beat-chart-pacing-curve', 'level-design-document-one-page', 'player-metrics-jump-reach-reference'],
  },
  {
    id: 'blockout',
    title: 'Blockout',
    blurb: 'Draw the space in plain shapes, check scale and sightlines, and make the route loop before any art exists.',
    sheets: [
      'blockout-greybox-checklist',
      'top-down-graph-sketch-sheet',
      'isometric-room-elevation-grid',
      'spatial-flow-loop-diagram',
      'sightline-framing-landmark-sheet',
      'game-level-design-grid',
      'one-room-puzzle-map',
    ],
  },
  {
    id: 'encounter-puzzle',
    title: 'Encounter and puzzle',
    blurb: 'Build fights, stealth, keys and puzzles so each one is readable, fair and solvable.',
    sheets: [
      'encounter-combat-arena-planner',
      'stealth-patrol-vision-cone-planner',
      'lock-key-progression-matrix',
      'puzzle-dependency-chart',
      'risk-reward-loot-placement-sheet',
    ],
  },
  {
    id: 'polish-playtest',
    title: 'Polish and playtest',
    blurb: 'Dress the space, test it with people who have not seen it, then sign off the checks before release.',
    sheets: [
      'environmental-storytelling-board',
      'lighting-mood-color-script-strip',
      'audio-zones-ambience-cue-sheet',
      'playtest-heat-map-friction-log',
      'polish-pass-qa-sign-off-sheet',
    ],
  },
] as const;

export const LEVEL_DESIGN_GUIDES = [
  {
    slug: 'how-to-plan-a-game-level-on-paper',
    sheets: ['level-design-document-one-page', 'top-down-graph-sketch-sheet', 'isometric-room-elevation-grid', 'player-metrics-jump-reach-reference', 'game-level-design-grid', 'one-room-puzzle-map'],
  },
  {
    slug: 'pacing-a-level-with-a-beat-chart',
    sheets: ['beat-chart-pacing-curve', 'spatial-flow-loop-diagram', 'sightline-framing-landmark-sheet'],
  },
  {
    slug: 'designing-fair-combat-arenas-stealth-and-puzzles',
    sheets: ['encounter-combat-arena-planner', 'stealth-patrol-vision-cone-planner', 'lock-key-progression-matrix', 'puzzle-dependency-chart', 'risk-reward-loot-placement-sheet'],
  },
  {
    slug: 'how-to-run-a-playtest-pass-and-polish-checklist',
    sheets: ['blockout-greybox-checklist', 'environmental-storytelling-board', 'lighting-mood-color-script-strip', 'audio-zones-ambience-cue-sheet', 'playtest-heat-map-friction-log', 'polish-pass-qa-sign-off-sheet'],
  },
] as const;

/** Print-order sequence of all 20 sheets, phase by phase. */
export const LEVEL_DESIGN_SEQUENCE: readonly string[] = LEVEL_DESIGN_PHASES.flatMap(phase => phase.sheets);

export const LEVEL_DESIGN_PRINT_FIRST = ['level-design-document-one-page', 'top-down-graph-sketch-sheet', 'blockout-greybox-checklist'] as const;

export const LEVEL_DESIGN_HUB_DESCRIPTION = 'Plan a playable level on paper: beat charts, a one-page design document, scaled top-down and isometric grids, encounter arenas, lock and key matrices, playtest logs and QA sign-off. Free Letter and A4 printables.';

export function levelDesignGuideFor(slug: string): (typeof LEVEL_DESIGN_GUIDES)[number] | undefined {
  return LEVEL_DESIGN_GUIDES.find(guide => (guide.sheets as readonly string[]).includes(slug));
}

export function levelDesignPhaseFor(slug: string) {
  return LEVEL_DESIGN_PHASES.find(phase => (phase.sheets as readonly string[]).includes(slug));
}

export function levelDesignNeighbors(slug: string): { previous?: string; next?: string } {
  const index = LEVEL_DESIGN_SEQUENCE.indexOf(slug);
  if (index < 0) return {};
  return { previous: LEVEL_DESIGN_SEQUENCE[index - 1], next: LEVEL_DESIGN_SEQUENCE[index + 1] };
}

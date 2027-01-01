import type { BrcItem, BrcLootSpec } from './act1Data';

export interface Act2State {
  unlocked: boolean;
  completed: boolean;
  unlockedStates: {
    dinerVisited: boolean;
    ledgerFound: boolean;
    clockTowerVisited: boolean;
    cacheKeyFound: boolean;
    archiveUnlocked: boolean;
    cabinUnlocked: boolean;
    cabinRevealed: boolean;
  };
}

export function createDefaultAct2State(): Act2State {
  return {
    unlocked: false,
    completed: false,
    unlockedStates: {
      dinerVisited: false,
      ledgerFound: false,
      clockTowerVisited: false,
      cacheKeyFound: false,
      archiveUnlocked: false,
      cabinUnlocked: false,
      cabinRevealed: false,
    },
  };
}

export const ACT2_VIEWS = [
  'view-main-street',
  'view-diner',
  'view-clock-tower',
  'view-archive',
  'view-silas-cabin',
] as const;

export const ACT2_VIEW_META: Record<string, { name: string }> = {
  'view-main-street': { name: 'Pine Valley · Main Street' },
  'view-diner': { name: "Pine Valley · Rosie's Diner" },
  'view-clock-tower': { name: 'Pine Valley · Clock Tower' },
  'view-archive': { name: 'Pine Valley · Town Archive' },
  'view-silas-cabin': { name: "Pine Valley · Silas's Cabin" },
};

export const ACT2_ITEM_ICONS: Record<string, string> = {
  'ledger-page': '<path d="M6 3h10l4 4v14H6z"/><path d="M16 3v4h4M9 11h8M9 15h6"/>',
  'cache-key': '<circle cx="8" cy="15" r="4"/><path d="M11 13l9-9M17 5l2 2M15 7l2 2"/>',
  'cabin-key': '<circle cx="8" cy="15" r="4"/><path d="M11 13l9-9M18 4l3 3"/>',
};

export const ACT2_LOOT: Record<string, BrcLootSpec> = {
  'diner-booth': {
    title: 'Corner Booth',
    kicker: 'Torn oilcloth · tucked under the salt shaker',
    empty: 'The booth is empty. Just coffee rings on formica.',
    sub: 'Archive slip',
    item: { id: 'ledger-page', name: 'Ledger Page', icon: 'ledger-page', full: '1958 Archive Ledger Page' },
  },
  'tower-plaque': {
    title: 'Clock Tower Plaque',
    kicker: 'Bronze plate · loose corner bolt',
    empty: 'The recess behind the plaque is empty.',
    sub: 'Brass key',
    item: { id: 'cache-key', name: 'Cache Key', icon: 'cache-key', full: 'Brass Archive Cache Key' },
  },
};

export const ACT2_CABINET_ITEM: BrcItem = {
  id: 'cabin-key',
  name: 'Cabin Key',
  icon: 'cabin-key',
  full: "Silas's Cabin Key",
};

export const ACT2_CHAPTERS: Record<string, string> = {
  'view-finale>view-main-street': 'ACT II · CHAPTER I: PINE VALLEY',
  'view-main-street>view-archive': 'ACT II · CHAPTER II: THE TOWN ARCHIVE',
  'view-archive>view-silas-cabin': "ACT II · CHAPTER III: SILAS'S CABIN",
};

export function getAct2Clue(viewId: string, state: Act2State): string {
  const u = state.unlockedStates;
  if (viewId === 'view-main-street') {
    if (!u.ledgerFound) return "Visit Rosie's Diner to ask about Silas's last stop.";
    if (!u.cacheKeyFound) return 'Check the Clock Tower with your 1958 Postcard clue.';
    if (!u.archiveUnlocked) return 'Bring the Ledger Page and Cache Key to the Town Archive.';
    return "Follow the road up to Silas's Cabin.";
  }
  if (viewId === 'view-diner') {
    return u.ledgerFound
      ? 'You have the Ledger Page. Head back to Main Street and check the Clock Tower.'
      : 'Inspect the corner booth where Silas always sat.';
  }
  if (viewId === 'view-clock-tower') {
    return u.cacheKeyFound
      ? 'You have the Cache Key. Return to Main Street and enter the Town Archive.'
      : 'Examine the bronze plaque at the base of the Clock Tower.';
  }
  if (viewId === 'view-archive') {
    return u.archiveUnlocked
      ? "The cabinet is open. Take Silas's Cabin Key to the cabin."
      : 'Tap the Archive Cabinet once you have both the Ledger Page and the Cache Key.';
  }
  if (viewId === 'view-silas-cabin') {
    return "Inspect Silas's workbench to uncover what he left behind.";
  }
  return 'Explore Pine Valley and follow Silas’s trail.';
}

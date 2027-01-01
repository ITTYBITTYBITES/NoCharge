export interface BrcItem {
  id: string;
  name: string;
  icon: string;
  full?: string;
}

export interface BrcLootSpec {
  title: string;
  kicker: string;
  empty: string;
  sub: string;
  item: BrcItem;
}

export const ACT1_VIEWS = [
  'view-exterior',
  'view-outer-barn',
  'view-chamber',
  'view-restoration',
  'view-finale',
] as const;

export const ACT1_VIEW_META: Record<string, { name: string }> = {
  'view-exterior': { name: 'Pine Valley · Barn Gate' },
  'view-outer-barn': { name: 'Pine Valley · Outer Barn' },
  'view-chamber': { name: 'Pine Valley · Zen Chamber' },
  'view-restoration': { name: 'Pine Valley · Restoration Bay' },
  'view-finale': { name: 'Pine Valley · The Open Road' },
};

export const ACT1_ITEM_ICONS: Record<string, string> = {
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 13l9-9M17 5l2 2"/>',
  'magnifying-glass': '<circle cx="10" cy="10" r="6"/><path d="M14.5 14.5L21 21"/><circle cx="10" cy="10" r="2.5"/>',
  'postcard-1958': '<rect x="3" y="5" width="18" height="14" rx="1.5"/><rect x="5" y="7" width="8" height="6"/><path d="M15 9h4M15 12h4M5 16h14"/>',
  'crank-handle': '<path d="M7 5v10a3 3 0 0 0 6 0V9h7"/><circle cx="20" cy="9" r="2"/>',
  'glass-fuse': '<rect x="9" y="3" width="6" height="18" rx="1.5"/><path d="M9 7h6M9 17h6"/><path d="M11 9v6"/>',
  'radio-knob': '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 4v4"/>',
};

export const ACT1_BARN_LOOT: Record<string, BrcLootSpec> = {
  'tool-chest': {
    title: 'Tool Chest',
    kicker: 'Rusty drawers · oil-stained felt',
    empty: 'The chest is empty. A ghost of grease, nothing more.',
    sub: 'Cast iron',
    item: { id: 'crank-handle', name: 'Crank Handle', icon: 'crank-handle', full: 'Cast-Iron Crank Handle' },
  },
  'high-shelf': {
    title: 'Coffee Tin',
    kicker: 'High shelf · dented red tin',
    empty: 'The tin is empty. Coffee grounds and a dry rattle.',
    sub: '30 amp',
    item: { id: 'glass-fuse', name: '30A Fuse', icon: 'glass-fuse', full: '30A Glass Fuse' },
  },
  'glovebox': {
    title: 'Glovebox',
    kicker: 'Tractor cab · cracked bakelite',
    empty: 'The glovebox is empty.',
    sub: 'Bakelite',
    item: { id: 'radio-knob', name: 'Radio Knob', icon: 'radio-knob', full: 'Bakelite Radio Knob' },
  },
};

export const ACT1_MAILBOX_LOOT: BrcItem[] = [
  { id: 'magnifying-glass', name: 'Mag Glass', icon: 'magnifying-glass' },
  { id: 'postcard-1958', name: '1958 Postcard', icon: 'postcard-1958' },
];

export const ACT1_LOCK_CODE = [1, 9, 5, 8] as const;

export const ACT1_CHAPTERS: Record<string, string> = {
  'view-exterior>view-outer-barn': 'CHAPTER I: INTO THE SHADOWS',
  'view-outer-barn>view-chamber': 'CHAPTER II: THE CONCEALED VAULT',
  'view-chamber>view-restoration': 'CHAPTER III: AWAKENING THE ATOM',
};

export function getAct1Clue(viewId: string, states: Record<string, boolean>): string {
  if (viewId === 'view-exterior') {
    return states.padlockUnlocked
      ? 'The gate is open. Search the barn for the parts needed to restore power.'
      : 'The mailbox holds a postcard. Its year is the four-number combination for the gate lock.';
  }
  if (viewId === 'view-outer-barn') {
    return states.powerRestored
      ? 'A loose floor panel in the Zen Chamber hides the next part of Silas’s trail.'
      : 'Look in the tool chest, high shelf, and tractor cab. The breaker needs a crank, a fuse, and a radio knob.';
  }
  if (viewId === 'view-chamber') {
    if (!states.powerRestored) return 'Restore the barn circuit first: find the fuse and radio knob, then tune the breaker.';
    if (!states.tarpRemoved) return 'Swipe down each of the four glowing ropes to release the tarp.';
    return 'The exposed flywheel needs the crank handle. Turn it clockwise to open the bay.';
  }
  if (viewId === 'view-restoration') {
    return 'Choose the scrub tool to clear grime, then switch to spray to finish restoring the Atom.';
  }
  if (viewId === 'view-finale') {
    return 'The Apex Atom is ready. Follow the open road to close Act I.';
  }
  return 'Look closely at the active scene and inspect each glowing point.';
}

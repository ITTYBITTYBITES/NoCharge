import {
  ACT2_CABINET_ITEM,
  ACT2_CHAPTERS,
  ACT2_ITEM_ICONS,
  ACT2_LOOT,
  ACT2_VIEWS,
  ACT2_VIEW_META,
  getAct2Clue,
} from './act2Data';

export interface BrcRegistry {
  registerView: (id: string, meta: { name: string }, chapterTransitions?: Record<string, string>) => void;
  registerHotspotHandler: (hotspotId: string, handler: () => void) => void;
  registerItemIcons: (icons: Record<string, string>) => void;
  registerLootSpecs: (specs: Record<string, unknown>) => void;
  registerClueProvider: (viewIds: readonly string[], provider: (viewId: string) => string) => void;
  setAmbienceHook: (viewId: string, hook: () => void) => void;
  getState: () => any;
  hasItem: (id: string) => boolean;
  addItem: (item: { id: string; name: string; icon: string }) => boolean;
  removeItem: (id: string) => void;
  saveState: () => void;
  renderInventory: () => void;
  syncWorld: () => void;
  switchView: (viewId: string, opts?: { silent?: boolean }) => void;
  openLoot: (id: string) => void;
  showNotice: (title: string, body: string) => void;
  showToast: (msg: string) => void;
  pickupToast: (name: string) => void;
  speakLine: (body: string) => void;
  playUnlockSound: () => void;
  playTick: (harsh?: boolean) => void;
  soundRain: () => void;
  soundHum: (level?: number) => void;
}

export function registerAct2(reg: BrcRegistry): void {
  ACT2_VIEWS.forEach((viewId) => {
    reg.registerView(viewId, ACT2_VIEW_META[viewId], ACT2_CHAPTERS);
  });

  reg.registerItemIcons(ACT2_ITEM_ICONS);
  reg.registerLootSpecs(ACT2_LOOT);
  reg.registerClueProvider(ACT2_VIEWS, (viewId) => getAct2Clue(viewId, reg.getState().act2));

  reg.setAmbienceHook('view-main-street', () => reg.soundRain());
  reg.setAmbienceHook('view-clock-tower', () => reg.soundRain());
  reg.setAmbienceHook('view-diner', () => reg.soundHum(0.02));
  reg.setAmbienceHook('view-archive', () => reg.soundHum(0.02));
  reg.setAmbienceHook('view-silas-cabin', () => reg.soundHum(0.025));

  // Main Street hub
  reg.registerHotspotHandler('ms-diner', () => {
    const gs = reg.getState();
    gs.act2.unlockedStates.dinerVisited = true;
    reg.saveState();
    reg.switchView('view-diner');
    reg.speakLine("Rosie's neon is still humming. Maya waves from the counter.");
  });

  reg.registerHotspotHandler('ms-clock-tower', () => {
    const gs = reg.getState();
    gs.act2.unlockedStates.clockTowerVisited = true;
    reg.saveState();
    reg.switchView('view-clock-tower');
    reg.speakLine('The 1958 clock tower. Same spire from Silas’s postcard.');
  });

  reg.registerHotspotHandler('ms-archive', () => {
    reg.switchView('view-archive');
    reg.speakLine('Pine Valley Town Archive. The padlock on the back cabinet looks fresh.');
  });

  reg.registerHotspotHandler('ms-cabin', () => {
    const gs = reg.getState();
    if (!gs.act2.unlockedStates.cabinUnlocked && !reg.hasItem('cabin-key')) {
      reg.showNotice('Locked Gate', "Silas's cabin road is chained. Check the Town Archive first.");
      return;
    }
    gs.act2.unlockedStates.cabinUnlocked = true;
    reg.saveState();
    reg.switchView('view-silas-cabin');
    reg.speakLine("Silas's cabin. A warm lantern is still burning on the workbench.");
  });

  // Back to Main Street
  reg.registerHotspotHandler('back-main-street', () => {
    reg.switchView('view-main-street');
  });

  // Diner
  reg.registerHotspotHandler('diner-rosie', () => {
    reg.speakLine('Rosie: "Silas left in a hurry three weeks ago—said to check his corner booth."');
  });

  reg.registerHotspotHandler('diner-booth', () => {
    reg.openLoot('diner-booth');
    const gs = reg.getState();
    if (reg.hasItem('ledger-page')) {
      gs.act2.unlockedStates.ledgerFound = true;
      reg.saveState();
    }
  });

  // Clock Tower
  reg.registerHotspotHandler('tower-plaque', () => {
    reg.openLoot('tower-plaque');
    const gs = reg.getState();
    if (reg.hasItem('cache-key')) {
      gs.act2.unlockedStates.cacheKeyFound = true;
      reg.saveState();
    }
  });

  // Town Archive
  reg.registerHotspotHandler('archive-cabinet', () => {
    const gs = reg.getState();
    if (gs.act2.unlockedStates.archiveUnlocked) {
      reg.showNotice('Archive Cabinet', "The cabinet is already open. Head up to Silas's Cabin.");
      return;
    }
    const hasLedger = reg.hasItem('ledger-page');
    const hasKey = reg.hasItem('cache-key');
    if (!hasLedger || !hasKey) {
      reg.playTick(true);
      reg.showNotice(
        'Locked Cabinet',
        'Needs both the 1958 Ledger Page (from Rosie’s Diner) and the Brass Cache Key (from the Clock Tower).'
      );
      return;
    }
    reg.removeItem('ledger-page');
    reg.removeItem('cache-key');
    reg.addItem(ACT2_CABINET_ITEM);
    gs.act2.unlockedStates.archiveUnlocked = true;
    gs.act2.unlockedStates.cabinUnlocked = true;
    reg.saveState();
    reg.renderInventory();
    reg.syncWorld();
    reg.playUnlockSound();
    reg.pickupToast("Silas's Cabin Key");
    reg.speakLine('Inside the cabinet: a deed to the ridge and Silas’s cabin key.');
  });

  // Silas's Cabin
  reg.registerHotspotHandler('cabin-workbench', () => {
    const gs = reg.getState();
    gs.act2.unlockedStates.cabinRevealed = true;
    gs.act2.completed = true;
    reg.saveState();
    reg.playUnlockSound();
    reg.syncWorld();
    reg.speakLine("Silas's blueprints—and a map leading past the ridge.");
  });
}

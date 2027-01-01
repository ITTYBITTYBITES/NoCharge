export const barnRoadGameMarkup = `  <div id="game-viewport" data-view="view-exterior">

    <!-- ===================== ACT 1 SCENES (layers 1–3) ===================== -->

    <section id="view-exterior" class="scene-view active" data-view="view-exterior" aria-label="Barn Gate">
      <div class="background-layer">
        <img id="bg-exterior"
             src="/experiences/barn-road-chronicles/game/assets/scenes/barn-gate.jpg"
             alt="Night barn on a misty dirt road"
             draggable="false" />
      </div>
      <div class="overlay-assets-layer">
        <div class="scene-grade" aria-hidden="true"></div>
      </div>
      <div class="hotspot-layer">
        <button class="hotspot" type="button" data-hotspot="mailbox" data-x="0.155" data-y="0.575" aria-label="Inspect Mailbox">
          <span class="hotspot-ring"></span>
          <span class="hotspot-label">Inspect Mailbox</span>
        </button>
        <button class="hotspot amber" type="button" data-hotspot="padlock" data-x="0.572" data-y="0.545" aria-label="Examine Padlock">
          <span class="hotspot-ring"></span>
          <span class="hotspot-label">Examine Padlock</span>
        </button>
      </div>
    </section>

    <section id="view-outer-barn" class="scene-view" data-view="view-outer-barn" aria-label="Outer Barn">
      <div class="background-layer">
        <img id="bg-outer-barn"
             src="/experiences/barn-road-chronicles/game/assets/scenes/outer-barn.jpg"
             alt="Dusty barn workshop interior"
             loading="lazy"
             decoding="async"
             draggable="false" />
      </div>
      <div class="overlay-assets-layer">
        <div class="scene-grade" aria-hidden="true"></div>
        <div id="floor-reveal" class="floor-reveal" aria-hidden="true">
          <div class="hatch-glow"></div>
          <div class="hatch-plank left"></div>
          <div class="hatch-plank right"></div>
        </div>
      </div>
      <div class="hotspot-layer">
        <button class="hotspot" type="button" data-hotspot="tool-chest" data-x="0.175" data-y="0.70" aria-label="Search Tool Chest">
          <span class="hotspot-ring"></span>
          <span class="hotspot-label">Search Tool Chest</span>
        </button>
        <button class="hotspot" type="button" data-hotspot="high-shelf" data-x="0.33" data-y="0.34" aria-label="Check High Shelf">
          <span class="hotspot-ring"></span>
          <span class="hotspot-label">Check High Shelf</span>
        </button>
        <button class="hotspot amber" type="button" data-hotspot="breaker-box" data-x="0.575" data-y="0.395" aria-label="Inspect Breaker Box">
          <span class="hotspot-ring"></span>
          <span class="hotspot-label">Inspect Breaker Box</span>
        </button>
        <button class="hotspot" type="button" data-hotspot="glovebox" data-x="0.695" data-y="0.555" aria-label="Open Glovebox">
          <span class="hotspot-ring"></span>
          <span class="hotspot-label">Open Glovebox</span>
        </button>
        <button class="hotspot" type="button" data-hotspot="tractor" data-x="0.86" data-y="0.42" aria-label="Examine Tractor">
          <span class="hotspot-ring"></span>
          <span class="hotspot-label">Examine Tractor</span>
        </button>
      </div>
    </section>

    <section id="view-chamber" class="scene-view" data-view="view-chamber" aria-label="Zen Chamber">
      <div class="background-layer">
        <img id="bg-chamber"
             src="/experiences/barn-road-chronicles/game/assets/scenes/zen-chamber.jpg"
             alt="Underground zen chamber"
             loading="lazy"
             decoding="async"
             draggable="false" />
      </div>
      <div class="overlay-assets-layer">
        <div class="scene-grade" aria-hidden="true"></div>
        <img class="overlay-asset is-hidden" data-asset="tarp" data-ax="0.615" data-ay="0.46" data-aw="0.28" alt="" />
      </div>
      <div class="hotspot-layer">
        <button class="hotspot" type="button" data-hotspot="desk" data-x="0.195" data-y="0.55" aria-label="Read Letter">
          <span class="hotspot-ring"></span>
          <span class="hotspot-label">Read Letter</span>
        </button>
        <button class="hotspot amber" type="button" data-hotspot="platform" data-x="0.615" data-y="0.46" aria-label="Inspect Tarp">
          <span class="hotspot-ring"></span>
          <span class="hotspot-label">Inspect Tarp</span>
        </button>
      </div>
    </section>

    <section id="view-restoration" class="scene-view" data-view="view-restoration" aria-label="Restoration Bay">
      <div class="background-layer">
        <img id="bg-restoration"
             src="/experiences/barn-road-chronicles/game/assets/scenes/restoration-bay.jpg"
             alt="Empty restoration garage bay"
             loading="lazy"
             decoding="async"
             draggable="false" />
      </div>
      <div class="overlay-assets-layer">
        <div class="scene-grade" aria-hidden="true"></div>
        <div id="restoration-bay" class="overlay-asset" data-ax="0.50" data-ay="0.60" data-aw="0.62">
          <img id="atom-clean" src="/experiences/barn-road-chronicles/game/assets/vehicles/apex-atom-clean.webp" alt="Restored Apex Atom" loading="lazy" decoding="async" draggable="false" />
          <canvas id="paint-canvas" width="1100" height="539"></canvas>
          <canvas id="dirt-canvas" width="1100" height="539"></canvas>
        </div>
      </div>
      <div class="hotspot-layer">
        <button class="hotspot amber" type="button" data-hotspot="vehicle" data-x="0.50" data-y="0.58" aria-label="Inspect Vehicle">
          <span class="hotspot-ring"></span>
          <span class="hotspot-label">Inspect Vehicle</span>
        </button>
      </div>
    </section>

    <section id="view-finale" class="scene-view" data-view="view-finale" aria-label="The Open Road">
      <div class="background-layer">
        <img id="bg-finale"
             src="/experiences/barn-road-chronicles/game/assets/scenes/open-road.jpg"
             alt="Dawn over a misty mountain highway"
             loading="lazy"
             decoding="async"
             draggable="false" />
      </div>
      <div class="overlay-assets-layer">
        <div class="scene-grade" aria-hidden="true"></div>
      </div>
      <div class="hotspot-layer"></div>
    </section>

    <!-- ===================== ACT 2 SCENES (Pine Valley) ===================== -->

    <section id="view-main-street" class="scene-view" data-view="view-main-street" aria-label="Pine Valley Main Street">
      <div class="background-layer">
        <img id="bg-main-street"
             src="/experiences/barn-road-chronicles/game/assets/scenes/main-street.jpg"
             alt="Pine Valley Main Street at dusk"
             loading="lazy"
             decoding="async"
             draggable="false" />
      </div>
      <div class="overlay-assets-layer">
        <div class="scene-grade" aria-hidden="true"></div>
      </div>
      <div class="hotspot-layer">
        <button class="hotspot amber" type="button" data-hotspot="ms-diner" data-x="0.22" data-y="0.56" aria-label="Enter Rosie's Diner">
          <span class="hotspot-ring"></span>
          <span class="hotspot-label">Rosie's Diner</span>
        </button>
        <button class="hotspot" type="button" data-hotspot="ms-clock-tower" data-x="0.50" data-y="0.38" aria-label="Visit Clock Tower">
          <span class="hotspot-ring"></span>
          <span class="hotspot-label">Clock Tower</span>
        </button>
        <button class="hotspot" type="button" data-hotspot="ms-archive" data-x="0.76" data-y="0.55" aria-label="Enter Town Archive">
          <span class="hotspot-ring"></span>
          <span class="hotspot-label">Town Archive</span>
        </button>
        <button class="hotspot" type="button" data-hotspot="ms-cabin" data-x="0.86" data-y="0.72" aria-label="Drive to Silas's Cabin">
          <span class="hotspot-ring"></span>
          <span class="hotspot-label">Silas's Cabin</span>
        </button>
      </div>
    </section>

    <section id="view-diner" class="scene-view" data-view="view-diner" aria-label="Rosie's Diner">
      <div class="background-layer">
        <img id="bg-diner"
             src="/experiences/barn-road-chronicles/game/assets/scenes/rosies-diner.jpg"
             alt="Rosie's Diner interior at night"
             loading="lazy"
             decoding="async"
             draggable="false" />
      </div>
      <div class="overlay-assets-layer">
        <div class="scene-grade" aria-hidden="true"></div>
      </div>
      <div class="hotspot-layer">
        <button class="hotspot" type="button" data-hotspot="diner-rosie" data-x="0.34" data-y="0.48" aria-label="Talk to Rosie">
          <span class="hotspot-ring"></span>
          <span class="hotspot-label">Talk to Rosie</span>
        </button>
        <button class="hotspot amber" type="button" data-hotspot="diner-booth" data-x="0.68" data-y="0.62" aria-label="Search Corner Booth">
          <span class="hotspot-ring"></span>
          <span class="hotspot-label">Corner Booth</span>
        </button>
        <button class="hotspot" type="button" data-hotspot="back-main-street" data-x="0.14" data-y="0.78" aria-label="Back to Main Street">
          <span class="hotspot-ring"></span>
          <span class="hotspot-label">Main Street</span>
        </button>
      </div>
    </section>

    <section id="view-clock-tower" class="scene-view" data-view="view-clock-tower" aria-label="Clock Tower">
      <div class="background-layer">
        <img id="bg-clock-tower"
             src="/experiences/barn-road-chronicles/game/assets/scenes/clock-tower.jpg"
             alt="Pine Valley Clock Tower base at night"
             loading="lazy"
             decoding="async"
             draggable="false" />
      </div>
      <div class="overlay-assets-layer">
        <div class="scene-grade" aria-hidden="true"></div>
      </div>
      <div class="hotspot-layer">
        <button class="hotspot amber" type="button" data-hotspot="tower-plaque" data-x="0.52" data-y="0.60" aria-label="Inspect Bronze Plaque">
          <span class="hotspot-ring"></span>
          <span class="hotspot-label">Bronze Plaque</span>
        </button>
        <button class="hotspot" type="button" data-hotspot="back-main-street" data-x="0.14" data-y="0.78" aria-label="Back to Main Street">
          <span class="hotspot-ring"></span>
          <span class="hotspot-label">Main Street</span>
        </button>
      </div>
    </section>

    <section id="view-archive" class="scene-view" data-view="view-archive" aria-label="Town Archive">
      <div class="background-layer">
        <img id="bg-archive"
             src="/experiences/barn-road-chronicles/game/assets/scenes/town-archive.jpg"
             alt="Pine Valley Town Archive room"
             loading="lazy"
             decoding="async"
             draggable="false" />
      </div>
      <div class="overlay-assets-layer">
        <div class="scene-grade" aria-hidden="true"></div>
        <img class="overlay-asset" src="/experiences/barn-road-chronicles/game/assets/overlays/archive-cabinet-open.png" data-asset="archive-cabinet-open" data-ax="0.56" data-ay="0.52" data-aw="0.24" alt="" loading="lazy" decoding="async" draggable="false" />
      </div>
      <div class="hotspot-layer">
        <button class="hotspot amber" type="button" data-hotspot="archive-cabinet" data-x="0.56" data-y="0.52" aria-label="Unlock Archive Cabinet">
          <span class="hotspot-ring"></span>
          <span class="hotspot-label">Archive Cabinet</span>
        </button>
        <button class="hotspot" type="button" data-hotspot="back-main-street" data-x="0.14" data-y="0.78" aria-label="Back to Main Street">
          <span class="hotspot-ring"></span>
          <span class="hotspot-label">Main Street</span>
        </button>
      </div>
    </section>

    <section id="view-silas-cabin" class="scene-view" data-view="view-silas-cabin" aria-label="Silas's Cabin">
      <div class="background-layer">
        <img id="bg-silas-cabin"
             src="/experiences/barn-road-chronicles/game/assets/scenes/silas-cabin.jpg"
             alt="Silas's Cabin workbench at night"
             loading="lazy"
             decoding="async"
             draggable="false" />
      </div>
      <div class="overlay-assets-layer">
        <div class="scene-grade" aria-hidden="true"></div>
        <img class="overlay-asset" src="/experiences/barn-road-chronicles/game/assets/overlays/cabin-lantern-lit.png" data-asset="cabin-lantern-lit" data-ax="0.52" data-ay="0.50" data-aw="0.18" alt="" loading="lazy" decoding="async" draggable="false" />
      </div>
      <div class="hotspot-layer">
        <button class="hotspot amber" type="button" data-hotspot="cabin-workbench" data-x="0.52" data-y="0.56" aria-label="Inspect Workbench">
          <span class="hotspot-ring"></span>
          <span class="hotspot-label">Silas's Workbench</span>
        </button>
        <button class="hotspot" type="button" data-hotspot="back-main-street" data-x="0.14" data-y="0.78" aria-label="Back to Main Street">
          <span class="hotspot-ring"></span>
          <span class="hotspot-label">Main Street</span>
        </button>
      </div>
    </section>

    <canvas id="particle-canvas" aria-hidden="true"></canvas>

    <!-- ===================== LAYER 4 — GLASS UI ===================== -->
    <div id="glass-ui-layer">
      <header id="hud-header">
        <div class="brand">Barn Road Chronicles</div>
        <div id="location-chip" aria-live="polite">
          <span class="dot" aria-hidden="true"></span>
          <span id="location-name">Pine Valley · Barn Gate</span>
        </div>
        <div class="header-right">
          <button id="btn-mute" type="button" aria-pressed="false" title="Toggle audio">Audio</button>
          <button id="btn-reset" type="button">Reset Game</button>
          <button id="btn-menu" type="button" aria-label="Open pause menu" title="Menu">&#9776;</button>
        </div>
      </header>

      <div id="restore-hud" class="view-chrome">
        <div class="restore-meta">
          <span>Restoration</span>
          <span id="restore-pct">0%</span>
        </div>
        <div class="restore-track" id="restore-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
          <div id="restore-fill"></div>
        </div>
      </div>

      <div id="tool-dock" class="view-chrome" role="toolbar" aria-label="Restoration tools">
        <button type="button" class="tool-slot active" data-tool="scrub">
          <svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="7" rx="1"/><path d="M8 10V7h8v3"/></svg>
          Nano-Scrub
        </button>
        <button type="button" class="tool-slot" data-tool="sonic">
          <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/></svg>
          Sonic Wave
        </button>
        <button type="button" class="tool-slot" data-tool="paint">
          <svg viewBox="0 0 24 24"><path d="M14 3l7 7-9 9H5v-7z"/><path d="M12 5l7 7"/></svg>
          Quantum
        </button>
      </div>

      <div id="finale-card" class="view-chrome">
        <p class="finale-kicker">Act 1 Complete</p>
        <h2>The Road Opens</h2>
        <p class="maya-line"><strong>MAYA</strong><br>You actually did it. She looks like herself again. Pine Valley’s waiting — let’s drive.</p>
        <p>The barn yields its secret. Dawn sits on the ridge. The valley is just beyond the treeline.</p>
        <button id="btn-pine-valley" type="button">Drive to Pine Valley</button>
      </div>

      <div id="act2-finale-card" class="view-chrome">
        <p class="finale-kicker">Act 2 Complete</p>
        <h2>Beyond the Ridge</h2>
        <p class="maya-line"><strong>MAYA</strong><br>Silas didn't vanish — he's waiting past the ridge. Whatever he built, we're finishing it together.</p>
        <p>The cabin blueprints point north into the high pines. The Apex Atom is fueled and ready.</p>
        <button id="btn-act3-soon" type="button" disabled aria-disabled="true">Continue to Act 3 — Coming soon</button>
      </div>

      <div id="narrative-banner" aria-live="polite">
        <p style="margin:0"><span class="nar-name"></span><span class="nar-body"></span></p>
      </div>

      <footer id="hud-inventory">
        <button class="inv-handle" id="inv-toggle" type="button" aria-expanded="true">
          Inventory <span class="chev" aria-hidden="true"></span>
        </button>
        <div id="inventory-track" aria-live="polite"></div>
      </footer>

      <aside id="dev-nav">
        <div id="dev-panel" role="navigation" aria-label="Developer view switcher">
          <button type="button" data-jump="view-exterior">Barn Gate</button>
          <button type="button" data-jump="view-outer-barn">Outer Barn</button>
          <button type="button" data-jump="view-chamber">Zen Chamber</button>
          <button type="button" data-jump="view-restoration">Restoration</button>
          <button type="button" data-jump="view-finale">Finale</button>
          <button type="button" data-jump="view-main-street">Main St</button>
          <button type="button" data-jump="view-diner">Diner</button>
          <button type="button" data-jump="view-clock-tower">Clock</button>
          <button type="button" data-jump="view-archive">Archive</button>
          <button type="button" data-jump="view-silas-cabin">Cabin</button>
        </div>
        <button id="dev-toggle" type="button" aria-expanded="false" aria-controls="dev-panel">Dev Nav</button>
      </aside>

      <!-- ===================== MENUS ===================== -->

      <div id="title-menu-modal" class="scrim" aria-hidden="true">
        <div class="glass-panel brc-menu-panel" role="dialog" aria-labelledby="title-menu-heading" aria-modal="true">
          <p class="panel-kicker">ITTYBITTYBITES · LOCAL HTML5</p>
          <h2 id="title-menu-heading">Barn Road Chronicles</h2>
          <div class="brc-menu-actions">
            <button type="button" id="btn-title-continue" class="panel-action" style="display:none">Continue</button>
            <button type="button" id="btn-title-new" class="panel-action">New Game (Act 1)</button>
            <button type="button" id="btn-title-chapters" class="brc-menu-btn">Chapter Select</button>
            <button type="button" id="btn-title-gallery" class="brc-menu-btn">Gallery</button>
            <button type="button" id="btn-title-settings" class="brc-menu-btn">Settings</button>
            <button type="button" id="btn-title-credits" class="brc-menu-btn">Credits</button>
          </div>
        </div>
      </div>

      <div id="pause-menu-modal" class="scrim" aria-hidden="true">
        <div class="glass-panel brc-menu-panel" role="dialog" aria-labelledby="pause-menu-heading" aria-modal="true">
          <p class="panel-kicker">GAME PAUSED</p>
          <h2 id="pause-menu-heading">Field Menu</h2>
          <div class="brc-menu-actions">
            <button type="button" id="btn-pause-resume" class="panel-action">Resume</button>
            <button type="button" id="btn-pause-chapters" class="brc-menu-btn">Chapter Select</button>
            <button type="button" id="btn-pause-gallery" class="brc-menu-btn">Gallery</button>
            <button type="button" id="btn-pause-settings" class="brc-menu-btn">Settings</button>
            <button type="button" id="btn-pause-quit" class="brc-menu-btn">Save &amp; Quit to Title</button>
            <button type="button" id="btn-pause-reset" class="brc-menu-btn danger">Reset Progress</button>
          </div>
          <button id="pause-close" class="panel-close" type="button" aria-label="Close">&times;</button>
        </div>
      </div>

      <div id="settings-modal" class="scrim" aria-hidden="true">
        <div class="glass-panel brc-menu-panel" role="dialog" aria-labelledby="settings-heading" aria-modal="true">
          <p class="panel-kicker">PREFERENCES</p>
          <h2 id="settings-heading">Settings</h2>
          <div class="brc-settings-list">
            <label class="brc-setting-row">
              <span>Audio</span>
              <button type="button" id="btn-settings-audio" class="brc-menu-btn">On</button>
            </label>
            <label class="brc-setting-row" for="settings-volume">
              <span>Master Volume</span>
              <input id="settings-volume" type="range" min="0" max="100" value="42" />
            </label>
            <label class="brc-setting-row">
              <span>Subtitles</span>
              <button type="button" id="btn-settings-subtitles" class="brc-menu-btn">On</button>
            </label>
            <div class="brc-setting-row brc-setting-col">
              <label for="settings-callsign">Call Sign (1–16 chars)</label>
              <div class="brc-callsign-edit">
                <input id="settings-callsign" type="text" maxlength="16" placeholder="Mechanic" autocomplete="off" spellcheck="false" />
                <button type="button" id="btn-settings-save-name" class="brc-menu-btn">Save</button>
              </div>
            </div>
            <button type="button" id="btn-settings-reset" class="brc-menu-btn danger">Reset Progress</button>
          </div>
          <button id="settings-close" class="panel-close" type="button" aria-label="Close">&times;</button>
        </div>
      </div>

      <div id="chapter-modal" class="scrim" aria-hidden="true">
        <div class="glass-panel brc-menu-panel" role="dialog" aria-labelledby="chapter-heading" aria-modal="true">
          <p class="panel-kicker">SCENE JUMP</p>
          <h2 id="chapter-heading">Chapter Select</h2>
          <div id="chapter-list" class="brc-chapter-list"></div>
          <button id="chapter-close" class="panel-close" type="button" aria-label="Close">&times;</button>
        </div>
      </div>

      <div id="gallery-modal" class="scrim" aria-hidden="true">
        <div class="glass-panel brc-menu-panel" role="dialog" aria-labelledby="gallery-heading" aria-modal="true">
          <p class="panel-kicker">ARCHIVE STILLS &amp; APEX ATOM</p>
          <h2 id="gallery-heading">Gallery</h2>
          <div id="gallery-grid" class="brc-gallery-grid"></div>
          <button id="gallery-close" class="panel-close" type="button" aria-label="Close">&times;</button>
        </div>
      </div>

      <div id="credits-modal" class="scrim" aria-hidden="true">
        <div class="glass-panel brc-menu-panel" role="dialog" aria-labelledby="credits-heading" aria-modal="true">
          <p class="panel-kicker">CREDITS</p>
          <h2 id="credits-heading">Barn Road Chronicles</h2>
          <p class="panel-kicker" style="line-height:1.6">Created by ITTYBITTYBITES. Local HTML5 build for NoCharge with procedural Web Audio SFX and browser-only saves.</p>
          <button id="credits-close" class="panel-close" type="button" aria-label="Close">&times;</button>
        </div>
      </div>

      <!-- ===================== EXISTING MODALS ===================== -->

      <div id="letter-root" aria-hidden="true">
        <article class="letter-card" role="dialog" aria-labelledby="letter-title" aria-modal="true">
          <button id="letter-x" class="letter-x" type="button" aria-label="Close letter">&times;</button>
          <p class="letter-kicker" id="letter-from">A letter from Uncle Silas</p>
          <h2 id="letter-title">The Barn</h2>
          <div class="letter-body" id="letter-body"></div>
          <button id="letter-close" type="button">Fold Letter</button>
        </article>
      </div>

      <div id="inspect-modal" class="scrim" aria-hidden="true">
        <div class="glass-panel" role="dialog" aria-labelledby="inspect-title">
          <h2 id="inspect-title">Mailbox</h2>
          <p class="panel-kicker" id="inspect-kicker">Weathered tin · latch loose</p>
          <div id="inspect-loot" class="loot-grid">
            <div class="loot-card">
              <svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6"/><path d="M14.5 14.5L21 21"/><circle cx="10" cy="10" r="2.5"/></svg>
              <span class="loot-name">Brass Magnifying Glass</span>
              <span class="loot-sub">Fine lens</span>
            </div>
            <div class="loot-card">
              <svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="1.5"/><rect x="5" y="7" width="8" height="6"/><path d="M15 9h4M15 12h4M5 16h14"/></svg>
              <span class="loot-name">1958 Postcard</span>
              <span class="loot-sub">Pine Valley</span>
            </div>
          </div>
          <p id="inspect-empty">The mailbox is empty. Dust and a dry spider, nothing more.</p>
          <button id="btn-collect" class="panel-action" type="button">Collect Items</button>
          <button id="inspect-close" class="panel-close" type="button" aria-label="Close">&times;</button>
        </div>
      </div>

      <div id="padlock-modal" class="scrim" aria-hidden="true">
        <div id="padlock-card" role="dialog" aria-labelledby="padlock-title">
          <h2 id="padlock-title">Barn Gate Lock</h2>
          <p class="panel-kicker">Heavy iron · four tumblers</p>
          <button type="button" id="lock-shackle" aria-label="Pull shackle">
            <span class="shackle-arch"></span>
            <span class="shackle-cta">Pull Shackle</span>
          </button>
          <div class="lock-dials" id="lock-dials"></div>
          <p class="lock-hint">Set the year · pull the shackle</p>
          <button id="padlock-close" class="panel-close" type="button" aria-label="Close">&times;</button>
        </div>
      </div>

      <div id="postcard-root" class="scrim" aria-hidden="true">
        <div id="postcard-panel" class="glass-panel" role="dialog" aria-labelledby="postcard-title">
          <h2 id="postcard-title">1958 Postcard</h2>
          <p class="panel-kicker">Front · Pine Valley in high summer</p>
          <div id="postcard-stage">
            <img id="postcard-photo" src="/experiences/barn-road-chronicles/game/assets/ui/postcard-1958.jpg" alt="Vintage postcard of Pine Valley clock tower" draggable="false" />
            <span class="plaque-date">1958</span>
            <div id="mag-lens">
              <div id="lens-clone">
                <img src="/experiences/barn-road-chronicles/game/assets/ui/postcard-1958.jpg" alt="" draggable="false" />
                <span class="plaque-date is-revealed">1958</span>
              </div>
            </div>
          </div>
          <div class="postcard-back">
            <p class="from">On the back · Uncle Silas</p>
            <p>The year Pine Valley had its grandest summer.</p>
          </div>
          <p class="postcard-hint" id="postcard-hint">Tap the Magnifying Glass in your inventory, then drag it over the clock tower</p>
          <button id="btn-done-inspect" class="panel-action" type="button">Done Inspecting</button>
          <button id="postcard-close" class="panel-close" type="button" aria-label="Close">&times;</button>
        </div>
      </div>

      <div id="loot-modal" class="scrim" aria-hidden="true">
        <div class="glass-panel" role="dialog" aria-labelledby="loot-title">
          <h2 id="loot-title">Container</h2>
          <p class="panel-kicker" id="loot-kicker"></p>
          <div id="loot-item" class="loot-grid">
            <div class="loot-card">
              <svg id="loot-svg" viewBox="0 0 24 24"></svg>
              <span class="loot-name" id="loot-name"></span>
              <span class="loot-sub" id="loot-sub"></span>
            </div>
          </div>
          <p id="loot-empty"></p>
          <button id="btn-loot-collect" class="panel-action" type="button">Collect</button>
          <button id="loot-close" class="panel-close" type="button" aria-label="Close">&times;</button>
        </div>
      </div>

      <div id="notice-modal" class="scrim" aria-hidden="true">
        <div class="glass-panel" role="dialog" aria-labelledby="notice-title">
          <h2 id="notice-title">Notice</h2>
          <p class="panel-kicker" id="notice-body" style="line-height:1.5"></p>
          <button id="notice-close" class="panel-close" type="button" aria-label="Close">&times;</button>
        </div>
      </div>

      <div id="breaker-modal" class="scrim" aria-hidden="true">
        <div id="breaker-panel" class="glass-panel" role="dialog" aria-labelledby="breaker-title">
          <h2 id="breaker-title">Breaker Box</h2>
          <p class="panel-kicker">Dead panel · missing fuse &amp; tuner</p>
          <div class="breaker-grid">
            <button type="button" class="fuse-socket" id="fuse-socket" data-drop="glass-fuse">
              <span class="slot-label">Fuse socket</span>
              <span class="fuse-empty" id="fuse-empty"></span>
              <span class="fuse-body" id="fuse-filled" style="display:none"></span>
            </button>
            <div class="meter" aria-hidden="true">
              <div class="meter-arc"></div>
              <div class="static-bars"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>
              <div id="meter-needle"></div>
            </div>
          </div>
          <div class="tuner-well" id="tuner-well" data-drop="radio-knob" style="margin-top:12px">
            <span class="slot-label">Tuner spindle</span>
            <span class="spindle" id="tuner-spindle"></span>
            <div id="tuner-knob" style="display:none" aria-label="Radio tuner knob">
              <span class="tick"></span>
            </div>
          </div>
          <p id="breaker-hint">Tap or drag the 30A fuse and bakelite knob from inventory</p>
          <button id="breaker-close" class="panel-close" type="button" aria-label="Close">&times;</button>
        </div>
      </div>

      <div id="crank-modal" class="scrim" aria-hidden="true">
        <div id="crank-panel" class="glass-panel" role="dialog" aria-labelledby="crank-title">
          <h2 id="crank-title">Tractor Flywheel</h2>
          <p class="panel-kicker">Hydraulics live · crank clockwise &times; 3</p>
          <div id="flywheel" data-drop="crank-handle">
            <div class="arm" id="flywheel-arm"></div>
            <div class="gesture-hint" id="hint-crank">
              <div class="ghost-circle"></div>
            </div>
          </div>
          <div class="crank-progress" id="crank-progress" aria-label="Rotations">
            <i></i><i></i><i></i>
          </div>
          <p class="postcard-hint">Drag around the wheel in a clockwise circle</p>
          <button id="crank-close" class="panel-close" type="button" aria-label="Close">&times;</button>
        </div>
      </div>

      <div class="gesture-hint" id="hint-restore">
        <div class="ghost-swipe-side"></div>
        <span>Drag to clean</span>
      </div>

      <div id="pickup-toast" aria-live="polite"></div>
      <div id="drag-ghost" class="inv-card" aria-hidden="true"></div>

      <div id="tarp-modal" class="scrim" aria-hidden="true">
        <div class="glass-panel" role="dialog" aria-labelledby="tarp-title" style="width:min(560px,100%)">
          <h2 id="tarp-title">Covered Platform</h2>
          <p class="panel-kicker">Four knots · swipe down the dashed lines</p>
          <div id="tarp-stage">
            <img id="tarp-car" src="/experiences/barn-road-chronicles/game/assets/vehicles/apex-atom-dirty.webp" alt="" loading="lazy" decoding="async" draggable="false" />
            <div id="tarp-cloth"></div>
            <span class="rope" style="left:20%"></span>
            <span class="rope" style="left:40%"></span>
            <span class="rope" style="left:60%"></span>
            <span class="rope" style="left:80%"></span>
            <button type="button" class="knot" data-knot="0" style="left:20%;top:16%" aria-label="Untie knot 1"></button>
            <button type="button" class="knot" data-knot="1" style="left:40%;top:16%" aria-label="Untie knot 2"></button>
            <button type="button" class="knot" data-knot="2" style="left:60%;top:16%" aria-label="Untie knot 3"></button>
            <button type="button" class="knot" data-knot="3" style="left:80%;top:16%" aria-label="Untie knot 4"></button>
            <div class="gesture-hint" id="hint-tarp">
              <div class="ghost-swipe-down"></div>
              <span>Swipe down</span>
            </div>
          </div>
          <p class="postcard-hint" id="tarp-hint">Swipe down each glowing rope to free the tarp</p>
          <button id="tarp-close" class="panel-close" type="button" aria-label="Close">&times;</button>
        </div>
      </div>

      <div id="unlock-flash" aria-hidden="true"></div>

      <div id="modal-root" aria-hidden="true">
        <div class="dialog-card" role="alertdialog" aria-labelledby="modal-title" aria-describedby="modal-body">
          <h2 id="modal-title">Reset Progress?</h2>
          <p id="modal-body">This clears local save data for Act 1 and Act 2 and returns you to the Barn Gate.</p>
          <div class="dialog-actions">
            <button type="button" id="modal-cancel">Cancel</button>
            <button type="button" id="modal-confirm" class="danger">Reset</button>
          </div>
        </div>
      </div>

      <div id="player-name-modal" aria-hidden="true">
        <div class="dialog-card name-card" role="dialog" aria-labelledby="name-title">
          <h2 id="name-title">Call Sign</h2>
          <p>What does Silas call you?</p>
          <input id="player-name-input" type="text" maxlength="16" placeholder="Mechanic" autocomplete="off" spellcheck="false" />
          <div class="dialog-actions">
            <button type="button" id="btn-name-default">Use Default</button>
            <button type="button" id="btn-name-confirm">Confirm</button>
          </div>
        </div>
      </div>

      <div id="chapter-card" aria-hidden="true">
        <div>
          <p id="chapter-kicker">Now entering</p>
          <h2 id="chapter-title"></h2>
        </div>
      </div>

      <div id="arrival-overlay" aria-hidden="true">
        <canvas id="arrival-canvas" aria-hidden="true"></canvas>
        <div id="arrival-copy">
          <p class="arrival-line kicker">PINE VALLEY — 11:42 PM</p>
          <p class="arrival-line story">Uncle Silas hasn't answered a call in three weeks.</p>
          <p class="arrival-line story">The coordinates led straight to the old Barn Road.</p>
          <button id="btn-step-out" type="button">Step Out into the Night</button>
        </div>
      </div>
    </div>
  </div>
`;

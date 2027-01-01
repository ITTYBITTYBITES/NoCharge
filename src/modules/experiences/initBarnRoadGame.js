import { createItemFlip } from './itemFlip';
import {
  ACT1_VIEWS,
  ACT1_VIEW_META,
  ACT1_ITEM_ICONS,
  ACT1_BARN_LOOT,
  ACT1_MAILBOX_LOOT,
  ACT1_LOCK_CODE,
  ACT1_CHAPTERS,
  getAct1Clue,
} from './brc/act1Data';
import { createDefaultAct2State } from './brc/act2Data';
import { registerAct2 } from './brc/act2Handlers';

export function initBarnRoadGame(rootEl, onPlay = () => {}, onChapterEnd = () => {}) {
    /* Keep every game timer frozen across an optional rewarded break without mutating global window timers. */
    var runtimePaused = false;
    var runtimeTimerRecords = new Map();
    var runtimeTimerId = 0;
    var lifecycleAbort = new AbortController();
    var lifecycleSignal = lifecycleAbort.signal;
    var nativeSetTimeout = window.setTimeout.bind(window);
    var nativeClearTimeout = window.clearTimeout.bind(window);

    function scheduleRuntimeTimer(record, delay) {
      if (record.cancelled || runtimePaused) return;
      record.remaining = Math.max(0, delay);
      record.startedAt = performance.now();
      record.nativeId = nativeSetTimeout(function () {
        record.nativeId = null;
        if (record.cancelled) return;
        if (!record.repeat) runtimeTimerRecords.delete(record.id);
        try {
          if (typeof record.callback === 'function') record.callback.apply(window, record.args);
          else if (typeof record.callback === 'string') window.eval(record.callback);
        } finally {
          if (record.repeat && runtimeTimerRecords.has(record.id)) scheduleRuntimeTimer(record, record.delay);
        }
      }, record.remaining);
    }

    function createRuntimeTimer(callback, delay, repeat, args) {
      var record = {
        id: ++runtimeTimerId,
        callback: callback,
        args: args,
        delay: Math.max(0, Number(delay) || 0),
        remaining: Math.max(0, Number(delay) || 0),
        repeat: repeat,
        startedAt: 0,
        nativeId: null,
        cancelled: false
      };
      runtimeTimerRecords.set(record.id, record);
      scheduleRuntimeTimer(record, record.delay);
      return record.id;
    }

    var setTimeout = function (callback, delay) {
      return createRuntimeTimer(callback, delay, false, Array.prototype.slice.call(arguments, 2));
    };
    var setInterval = function (callback, delay) {
      return createRuntimeTimer(callback, delay, true, Array.prototype.slice.call(arguments, 2));
    };
    var clearTimeout = function (id) {
      var record = runtimeTimerRecords.get(id);
      if (!record) { nativeClearTimeout(id); return; }
      record.cancelled = true;
      if (record.nativeId !== null) nativeClearTimeout(record.nativeId);
      runtimeTimerRecords.delete(id);
    };
    var clearInterval = clearTimeout;

    function pauseRuntimeTimers() {
      var now = performance.now();
      runtimeTimerRecords.forEach(function (record) {
        if (record.nativeId === null) return;
        record.remaining = Math.max(0, record.remaining - (now - record.startedAt));
        nativeClearTimeout(record.nativeId);
        record.nativeId = null;
      });
    }

    function resumeRuntimeTimers() {
      runtimeTimerRecords.forEach(function (record) {
        if (record.nativeId === null && !record.cancelled) scheduleRuntimeTimer(record, record.remaining);
      });
    }

    /* ============================================================
       PRODUCTION ENGINE — Phase 1
       Scene plates, vehicle art, postcard, and narration are served locally.
       ============================================================ */
    return (function BRC() {
      'use strict';

      var STORAGE_KEY = 'brc_act1_state';

      var VIEWS = ACT1_VIEWS.slice();
      var VIEW_META = Object.assign({}, ACT1_VIEW_META);
      var ITEM_ICONS = Object.assign({}, ACT1_ITEM_ICONS);
      var BARN_LOOT = Object.assign({}, ACT1_BARN_LOOT);
      var MAILBOX_LOOT = ACT1_MAILBOX_LOOT;
      var LOCK_CODE = ACT1_LOCK_CODE;
      var CHAPTERS = Object.assign({}, ACT1_CHAPTERS);
      var hotspotHandlers = {};
      var clueProviders = {};
      var ambienceHooks = {};
      var MAG_ZOOM = 2.6;
      var MAG_TOUCH_OFFSET_Y = 60;

      var lockDigits = [0, 0, 0, 0];
      var magEquipped = false;
      var magDragging = false;
      var magLocked = false;
      var magPosition = null;
      var magSrc = null;
      var restoreTool = 'scrub';
      var restoreReady = false;
      var dirtMask = null;
      var restorePainting = false;
      var sonicTimer = null;
      var knotState = [false, false, false, false];
      var knotSwipe = { i: -1, y: 0 };
      var hintSeen = { tarp: false, crank: false, restore: false };
      var currentLootId = null;
      var tuneAngle = 40;
      var tuneFreq = 0.18;
      var crankAccum = 0;
      var crankTurns = 0;
      var crankLastAng = null;
      var cranking = false;
      var dragState = { id: null, active: false, startX: 0, startY: 0 };
      var skipInvClick = false;
      var TUNE_MIN = 0.62;
      var TUNE_MAX = 0.74;

      function createDefaultState() {
        return {
          version: 2,
          currentView: 'view-exterior',
          inventory: [],
          unlockedStates: {
            padlockUnlocked: false,
            fuseInstalled: false,
            radioKnobInstalled: false,
            powerRestored: false,
            floorOpened: false,
            tarpRemoved: false,
            carRestored: false
          },
          restorationProgress: 0,
          playerName: '',
          arrivalSeen: false,
          act2: createDefaultAct2State(),
          settings: {
            volume: 0.42,
            subtitles: true
          }
        };
      }

      var GameState = createDefaultState();

      function hasItem(id) {
        return GameState.inventory.some(function (it) { return it.id === id; });
      }

      function addItem(item) {
        if (hasItem(item.id)) return false;
        GameState.inventory.push({ id: item.id, name: item.name, icon: item.icon });
        return true;
      }

      function removeItem(id) {
        GameState.inventory = GameState.inventory.filter(function (it) { return it.id !== id; });
      }

      function setScrim(id, open) {
        var el = document.getElementById(id);
        if (!el) return;
        el.classList.toggle('open', open);
        el.setAttribute('aria-hidden', open ? 'false' : 'true');
        if (typeof FX !== 'undefined' && FX.kick) FX.kick();
      }

      function eventPoint(e) {
        if (e.touches && e.touches[0]) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
        if (e.changedTouches && e.changedTouches[0]) return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
        return { x: e.clientX, y: e.clientY };
      }

      function dismissHint(id) {
        var el = document.getElementById(id);
        if (el) el.classList.add('dismissed');
      }

      function resetHints() {
        hintSeen = { tarp: false, crank: false, restore: false };
        document.querySelectorAll('.gesture-hint').forEach(function (el) {
          el.classList.remove('dismissed');
        });
      }

      function closePuzzleOverlays() {
        setScrim('inspect-modal', false);
        setScrim('padlock-modal', false);
        setScrim('postcard-root', false);
        setScrim('loot-modal', false);
        setScrim('notice-modal', false);
        setScrim('breaker-modal', false);
        setScrim('crank-modal', false);
        setScrim('tarp-modal', false);
        magEquipped = false;
        magDragging = false;
        magLocked = false;
        magSrc = null;
        restorePainting = false;
        if (sonicTimer) { clearInterval(sonicTimer); sonicTimer = null; }
        var lens = document.getElementById('mag-lens');
        if (lens) lens.classList.remove('active');
        document.querySelectorAll('.inv-card.selected').forEach(function (c) {
          c.classList.remove('selected');
        });
      }

      /* ---------- Persistence ---------- */
      function saveState() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(GameState)); }
        catch (err) { console.warn('[BRC] save failed', err); }
      }

      function normalizeInventory(list) {
        if (!Array.isArray(list)) return [];
        return list.map(function (it) {
          if (typeof it === 'string') return { id: it, name: it, icon: it };
          return {
            id: it.id,
            name: it.name || it.id,
            icon: it.icon || it.id
          };
        }).filter(function (it) { return !!it.id; });
      }

      var hasSavedSession = false;

      function loadState() {
        try {
          var raw = localStorage.getItem(STORAGE_KEY);
          if (!raw) return;
          var parsed = JSON.parse(raw);
          if (!parsed || typeof parsed !== 'object') return;
          hasSavedSession = true;
          if (VIEWS.indexOf(parsed.currentView) !== -1) GameState.currentView = parsed.currentView;
          GameState.inventory = normalizeInventory(parsed.inventory);
          if (parsed.unlockedStates && typeof parsed.unlockedStates === 'object') {
            Object.keys(GameState.unlockedStates).forEach(function (k) {
              if (typeof parsed.unlockedStates[k] === 'boolean') {
                GameState.unlockedStates[k] = parsed.unlockedStates[k];
              }
            });
          }
          if (typeof parsed.restorationProgress === 'number') {
            GameState.restorationProgress = Math.max(0, Math.min(100, parsed.restorationProgress));
          }
          if (typeof parsed.playerName === 'string' && parsed.playerName) {
            GameState.playerName = parsed.playerName;
          }
          if (parsed.arrivalSeen === true) GameState.arrivalSeen = true;
          if (parsed.act2 && typeof parsed.act2 === 'object') {
            if (typeof parsed.act2.unlocked === 'boolean') GameState.act2.unlocked = parsed.act2.unlocked;
            if (typeof parsed.act2.completed === 'boolean') GameState.act2.completed = parsed.act2.completed;
            if (parsed.act2.unlockedStates && typeof parsed.act2.unlockedStates === 'object') {
              Object.keys(GameState.act2.unlockedStates).forEach(function (k) {
                if (typeof parsed.act2.unlockedStates[k] === 'boolean') {
                  GameState.act2.unlockedStates[k] = parsed.act2.unlockedStates[k];
                }
              });
            }
          }
          if (parsed.settings && typeof parsed.settings === 'object') {
            if (typeof parsed.settings.volume === 'number') {
              GameState.settings.volume = Math.max(0, Math.min(1, parsed.settings.volume));
            }
            if (typeof parsed.settings.subtitles === 'boolean') {
              GameState.settings.subtitles = parsed.settings.subtitles;
            }
          }
          if (GameState.unlockedStates.fuseInstalled) removeItem('glass-fuse');
          if (GameState.unlockedStates.radioKnobInstalled) removeItem('radio-knob');
        } catch (err) { console.warn('[BRC] load failed', err); }
      }

      function resetState() {
        var fresh = createDefaultState();
        hasSavedSession = false;
        GameState.version = 2;
        GameState.currentView = fresh.currentView;
        GameState.inventory = fresh.inventory;
        GameState.unlockedStates = fresh.unlockedStates;
        GameState.restorationProgress = fresh.restorationProgress;
        GameState.playerName = '';
        GameState.arrivalSeen = false;
        GameState.act2 = fresh.act2;
        spokeRestore50 = false;
        clearArrivalTimers();
        if (chapterTimer) { clearTimeout(chapterTimer); chapterTimer = null; }
        if (narrativeTimer) { clearTimeout(narrativeTimer); narrativeTimer = null; }
        cancelAnimationFrame(arrivalRaf);
        arrivalRaf = 0;
        lockDigits = [0, 0, 0, 0];
        tuneAngle = 40;
        tuneFreq = 0.18;
        crankAccum = 0;
        crankTurns = 0;
        closePuzzleOverlays();
        var card = document.getElementById('padlock-card');
        if (card) card.classList.remove('unlocked', 'shake');
        var hatch = document.getElementById('floor-reveal');
        if (hatch) hatch.classList.remove('opening', 'open');
        var bp = document.getElementById('breaker-panel');
        if (bp) bp.classList.remove('tuned');
        knotState = [false, false, false, false];
        resetHints();
        restoreTool = 'scrub';
        var cloth = document.getElementById('tarp-cloth');
        if (cloth) cloth.classList.remove('falling');
        document.querySelectorAll('.knot').forEach(function (k) { k.classList.remove('untied'); });
        var bay = document.getElementById('restoration-bay');
        if (bay) bay.classList.remove('glowing');
        try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
        saveState();
        renderAll();
        renderLockDials();
        restoreReady = false;
        dirtMask = null;
        ensureRestoreCanvas._dirty = null;
        ensureRestoreCanvas();
      }

      /* ---------- Asset fallbacks ---------- */
      /* ---------- Scene-space projection (cover / contain) ---------- */
      function fitRect(mode, iw, ih, vw, vh) {
        var ir = iw / ih;
        var vr = vw / vh;
        if (mode === 'contain') {
          if (vr > ir) {
            var rh = vh, rw = vh * ir;
            return { rw: rw, rh: rh, ox: (vw - rw) / 2, oy: 0 };
          }
          var rw2 = vw, rh2 = vw / ir;
          return { rw: rw2, rh: rh2, ox: 0, oy: (vh - rh2) / 2 };
        }
        if (vr > ir) {
          var rh3 = vw / ir;
          return { rw: vw, rh: rh3, ox: 0, oy: (vh - rh3) / 2 };
        }
        var rw4 = vh * ir;
        return { rw: rw4, rh: vh, ox: (vw - rw4) / 2, oy: 0 };
      }

      /* The plate is fitted *exactly* to the stage box and the stage box itself
         is sized from the plate ratio (see the PLAYABILITY OVERRIDES block in
         barnRoadChroniclesGame.css). That removes the portrait letterbox band
         and the landscape side crop: scene space and stage space are now the
         same rectangle, so a projected hotspot lands under the art it names.
         `contain` is kept as a safety net for the one frame before the plate has
         intrinsic dimensions or when a host constrains the root's height. */
      function activeFit(view) {
        var img = view.querySelector('.background-layer img');
        var layer = view.querySelector('.hotspot-layer') || view;
        var vw = layer.clientWidth;
        var vh = layer.clientHeight;
        var iw = (img && img.naturalWidth) || 1376;
        var ih = (img && img.naturalHeight) || 768;
        if (!vw || !vh) return { rw: iw, rh: ih, ox: 0, oy: 0 };
        // Match the CSS exactly: no crop, centred, whatever the stage ratio is.
        return fitRect('contain', iw, ih, vw, vh);
      }

      /* Keep the projected rect and the CSS fit variables in sync so the
         background layer, scene grade and overlays share one geometry. */
      function publishFit(fit, view) {
        var root = view.closest('.brc-native-root');
        if (!root) return;
        root.style.setProperty('--brc-fit-w', fit.rw + 'px');
        root.style.setProperty('--brc-fit-h', fit.rh + 'px');
        root.style.setProperty('--brc-fit-x', fit.ox + 'px');
        root.style.setProperty('--brc-fit-y', fit.oy + 'px');
      }

      function layoutScene(view) {
        view = view || document.querySelector('.scene-view.active');
        if (!view) return;
        var fit = activeFit(view);
        publishFit(fit, view);

        var root = view.closest('.brc-native-root');
        var touch = 44;
        if (root) {
          var cssTouch = parseFloat(getComputedStyle(root).getPropertyValue('--touch'));
          if (!isNaN(cssTouch) && cssTouch > 0) touch = cssTouch;
        }
        var half = touch / 2;
        view.querySelectorAll('.hotspot').forEach(function (hs) {
          var x = parseFloat(hs.getAttribute('data-x'));
          var y = parseFloat(hs.getAttribute('data-y'));
          if (isNaN(x) || isNaN(y)) return;
          // R5: clamp the centre so the 44px target (and its label) stay inside
          // the stage instead of being half-cropped at the right edge.
          var left = fit.ox + x * fit.rw;
          var top  = fit.oy + y * fit.rh;
          left = Math.max(half + 2, Math.min(fit.ox + fit.rw - half - 2, left));
          top  = Math.max(half + 2 + 28, Math.min(fit.oy + fit.rh - half - 2, top));
          hs.style.left = left + 'px';
          hs.style.top  = top + 'px';
          hs.classList.toggle('label-flip', left > fit.ox + fit.rw - 110);
        });

        view.querySelectorAll('.overlay-asset').forEach(function (el) {
          if (el.classList.contains('is-hidden') && !el.getAttribute('src')) return;
          var ax = parseFloat(el.getAttribute('data-ax'));
          var ay = parseFloat(el.getAttribute('data-ay'));
          var aw = parseFloat(el.getAttribute('data-aw'));
          if (isNaN(ax) || isNaN(ay)) return;
          el.style.left = (fit.ox + ax * fit.rw) + 'px';
          el.style.top  = (fit.oy + ay * fit.rh) + 'px';
          if (!isNaN(aw)) el.style.width = (aw * fit.rw) + 'px';
        });
      }

      /* ---------- View router ---------- */
      function switchView(viewId, opts) {
        if (VIEWS.indexOf(viewId) === -1) return;
        opts = opts || {};
        var prev = GameState.currentView;
        var changed = prev !== viewId;
        GameState.currentView = viewId;
        document.getElementById('game-viewport').setAttribute('data-view', viewId);

        VIEWS.forEach(function (id) {
          var el = document.getElementById(id);
          if (el) el.classList.toggle('active', id === viewId);
        });

        var loc = document.getElementById('location-name');
        if (loc) loc.textContent = VIEW_META[viewId].name;

        document.querySelectorAll('#dev-panel [data-jump]').forEach(function (btn) {
          btn.classList.toggle('active', btn.getAttribute('data-jump') === viewId);
        });

        document.querySelectorAll('.hotspot.is-open').forEach(function (h) {
          h.classList.remove('is-open');
        });

        saveState();
        // Project the *newly activated* scene (audit T3: this used to always
        // re-layout whatever was already `.active`).
        layoutScene(document.getElementById(viewId));
        syncWorld();
        if (viewId !== 'view-chamber') hideLetter();
        if (viewId === 'view-restoration') ensureRestoreCanvas();
        if (!opts.silent) {
          SoundEngine.setAmbience(viewId);
          if (changed) playViewNarrative(prev, viewId);
        }
      }

      /* ---------- Inventory ---------- */
      function renderInventory() {
        var track = document.getElementById('inventory-track');
        track.innerHTML = '';
        if (!GameState.inventory.length) {
          track.innerHTML = '<div class="inv-empty">Nothing collected</div>';
          return;
        }
        GameState.inventory.forEach(function (item) {
          var inner = ITEM_ICONS[item.icon] || ITEM_ICONS.key;
          var card = document.createElement('button');
          card.type = 'button';
          card.className = 'inv-card';
          if (magEquipped && item.id === 'magnifying-glass') card.classList.add('selected');
          card.setAttribute('data-item', item.id);
          card.innerHTML =
            '<svg viewBox="0 0 24 24">' + inner + '</svg>' +
            '<span class="ic-name">' + item.name + '</span>';
          track.appendChild(card);
        });
      }

      function syncWorld() {
        var u = GameState.unlockedStates;
        function lab(hs, text) {
          var el = document.querySelector('[data-hotspot="' + hs + '"] .hotspot-label');
          if (el) el.textContent = text;
        }
        lab('mailbox', hasItem('postcard-1958') ? 'Empty Mailbox' : 'Inspect Mailbox');
        lab('padlock', u.padlockUnlocked ? 'Enter Barn' : 'Examine Padlock');
        var inspect = document.getElementById('inspect-modal');
        if (inspect) inspect.classList.toggle('empty', hasItem('postcard-1958'));

        lab('tool-chest', hasItem('crank-handle') ? 'Empty Chest' : 'Search Tool Chest');
        lab('high-shelf', (hasItem('glass-fuse') || u.fuseInstalled) ? 'Empty Tin' : 'Check High Shelf');
        lab('glovebox', (hasItem('radio-knob') || u.radioKnobInstalled) ? 'Empty Glovebox' : 'Open Glovebox');
        lab('breaker-box', u.powerRestored ? 'Live Panel' : 'Inspect Breaker Box');
        var tractor = document.querySelector('[data-hotspot="tractor"]');
        if (u.floorOpened) lab('tractor', 'Descend');
        else if (u.powerRestored && hasItem('crank-handle')) lab('tractor', 'Crank Flywheel');
        else if (u.powerRestored) lab('tractor', 'Needs Crank');
        else lab('tractor', 'Dead Flywheel');
        if (tractor) {
          tractor.classList.toggle('amber', u.powerRestored && !u.floorOpened);
          tractor.classList.toggle('live', u.floorOpened);
        }
        var brk = document.querySelector('[data-hotspot="breaker-box"]');
        if (brk) brk.classList.toggle('live', u.powerRestored);
        var barn = document.getElementById('view-outer-barn');
        if (barn) barn.classList.toggle('power-on', u.powerRestored);
        var hatch = document.getElementById('floor-reveal');
        if (hatch && u.floorOpened && !hatch.classList.contains('opening')) hatch.classList.add('open');

        lab('desk', 'Read Letter');
        lab('platform', u.tarpRemoved ? 'Restoration Bay' : 'Inspect Tarp');
        var vp = document.getElementById('game-viewport');
        if (vp) vp.classList.toggle('act2-complete', Boolean(GameState.act2 && GameState.act2.completed));
        if (typeof syncBreakerUI === 'function') syncBreakerUI();
      }

      function onInventoryItem(id) {
        if (skipInvClick) { skipInvClick = false; return; }
        var breakerOpen = document.getElementById('breaker-modal') && document.getElementById('breaker-modal').classList.contains('open');
        if (breakerOpen) {
          if (id === 'glass-fuse') { installFuse(); return; }
          if (id === 'radio-knob') { installKnob(); return; }
        }
        if (id === 'postcard-1958') { openPostcard(); return; }
        if (id === 'magnifying-glass') {
          if (!hasItem('postcard-1958')) return;
          openPostcard();
          equipMagnifier(true);
        }
      }

      function renderRestoration() {
        var pct = Math.round(GameState.restorationProgress);
        var fill = document.getElementById('restore-fill');
        var label = document.getElementById('restore-pct');
        var bar = document.getElementById('restore-bar');
        if (fill) fill.style.width = pct + '%';
        if (label) label.textContent = pct + '%';
        if (bar) bar.setAttribute('aria-valuenow', String(pct));
      }

      /* ---------- Letter system ---------- */
      function escapeHtml(s) {
        return String(s)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      function showLetter(opts) {
        opts = opts || {};
        document.getElementById('letter-from').textContent = opts.from || 'A letter from Uncle Silas';
        document.getElementById('letter-title').textContent = opts.title || 'The Barn';
        var body = document.getElementById('letter-body');
        if (opts.html) body.innerHTML = opts.html;
        else body.textContent = opts.body || '';
        var root = document.getElementById('letter-root');
        root.classList.add('open');
        root.setAttribute('aria-hidden', 'false');
        var card = root.querySelector('.letter-card');
        if (card) card.scrollTop = 0;
      }

      function hideLetter() {
        var root = document.getElementById('letter-root');
        root.classList.remove('open');
        root.setAttribute('aria-hidden', 'true');
        if (typeof FX !== 'undefined' && FX.kick) FX.kick();
      }

      /* ---------- Phase 2: Mailbox ---------- */
      function openMailbox() {
        var inspect = document.getElementById('inspect-modal');
        inspect.classList.toggle('empty', hasItem('postcard-1958'));
        speakLine('Rusted shut. But Silas always kept his brass tools in here.', 'mailbox');
        document.getElementById('inspect-title').textContent = hasItem('postcard-1958') ? 'Mailbox' : 'Mailbox';
        document.getElementById('inspect-kicker').textContent = hasItem('postcard-1958')
          ? 'Already searched'
          : 'Weathered tin · latch loose';
        setScrim('inspect-modal', true);
      }

      function collectMailbox() {
        if (hasItem('postcard-1958')) return;
        MAILBOX_LOOT.forEach(addItem);
        saveState();
        renderInventory();
        syncWorld();
        var tray = document.getElementById('hud-inventory');
        if (tray) tray.classList.remove('collapsed');
        SoundEngine.pickup();
        setScrim('inspect-modal', false);
      }

      /* ---------- Phase 2: Postcard + magnifier ---------- */
      function openPostcard() {
        if (!hasItem('postcard-1958')) return;
        setScrim('postcard-root', true);
        var hint = document.getElementById('postcard-hint');
        if (hint) {
          hint.textContent = magEquipped
            ? 'Drag across the clock tower — lens stays when you lift'
            : 'Tap the Magnifying Glass in your inventory, then drag it over the clock tower';
        }
        requestAnimationFrame(sizeLensClone);
      }

      function sizeLensClone() {
        var stage = document.getElementById('postcard-stage');
        var clone = document.getElementById('lens-clone');
        if (!stage || !clone) return;
        var w = stage.clientWidth;
        var h = stage.clientHeight;
        clone.style.width = (w * MAG_ZOOM) + 'px';
        clone.style.height = (h * MAG_ZOOM) + 'px';
      }

      function equipMagnifier(on) {
        magEquipped = !!on;
        if (!on) {
          magLocked = false;
          magDragging = false;
          magSrc = null;
        }
        var lens = document.getElementById('mag-lens');
        if (!on && lens) lens.classList.remove('active');
        renderInventory();
        var hint = document.getElementById('postcard-hint');
        if (hint && document.getElementById('postcard-root').classList.contains('open')) {
          hint.textContent = magEquipped
            ? 'Drag across the clock tower — lens stays when you lift'
            : 'Tap the Magnifying Glass in your inventory, then drag it over the clock tower';
        }
      }

      function releaseLensLock() {
        magLocked = false;
        magDragging = false;
        magSrc = null;
        var lens = document.getElementById('mag-lens');
        if (lens) lens.classList.remove('active');
      }

      function moveLens(clientX, clientY, isTouch) {
        var stage = document.getElementById('postcard-stage');
        var lens = document.getElementById('mag-lens');
        var clone = document.getElementById('lens-clone');
        if (!stage || !lens || !clone) return;
        var rect = stage.getBoundingClientRect();
        var x = clientX - rect.left;
        var y = clientY - (isTouch ? MAG_TOUCH_OFFSET_Y : 0) - rect.top;
        var lw = lens.offsetWidth || 100;
        var lh = lens.offsetHeight || 100;
        x = Math.max(0, Math.min(rect.width, x));
        y = Math.max(0, Math.min(rect.height, y));
        magPosition = { x: x / (rect.width || 1), y: y / (rect.height || 1) };
        lens.style.left = (x - lw / 2) + 'px';
        lens.style.top  = (y - lh / 2) + 'px';
        lens.classList.add('active');
        clone.style.left = (-x * MAG_ZOOM + lw / 2) + 'px';
        clone.style.top  = (-y * MAG_ZOOM + lh / 2) + 'px';
      }

      /* ---------- Phase 2: Padlock ---------- */
      function renderLockDials() {
        var host = document.getElementById('lock-dials');
        if (!host) return;
        host.innerHTML = '';
        for (var i = 0; i < 4; i++) {
          (function (idx) {
            var col = document.createElement('div');
            col.className = 'dial';
            col.innerHTML =
              '<button type="button" class="dial-btn" data-dir="1" aria-label="Increase digit">▲</button>' +
              '<div class="dial-window" data-idx="' + idx + '">' + lockDigits[idx] + '</div>' +
              '<button type="button" class="dial-btn" data-dir="-1" aria-label="Decrease digit">▼</button>';
            col.querySelectorAll('.dial-btn').forEach(function (btn) {
              btn.addEventListener('click', function () {
                nudgeDial(idx, parseInt(btn.getAttribute('data-dir'), 10));
              });
            });
            bindDialSwipe(col.querySelector('.dial-window'), idx);
            host.appendChild(col);
          })(i);
        }
      }

      function nudgeDial(idx, dir) {
        lockDigits[idx] = (lockDigits[idx] + dir + 10) % 10;
        var win = document.querySelector('.dial-window[data-idx="' + idx + '"]');
        if (win) win.textContent = String(lockDigits[idx]);
        playTick();
      }

      function bindDialSwipe(el, idx) {
        var dragging = false;
        var startY = 0;
        var acc = 0;
        var src = null;
        function down(ev, kind) {
          if (dragging) return;
          dragging = true;
          src = kind;
          var p = eventPoint(ev);
          startY = p.y;
          acc = 0;
          if (kind === 'pointer' && ev.pointerId != null) {
            try { el.setPointerCapture(ev.pointerId); } catch (err) {}
          }
          if (kind === 'touch' && ev.cancelable) ev.preventDefault();
        }
        function move(ev, kind) {
          if (!dragging || (src && kind !== src)) return;
          if (kind === 'touch' && ev.cancelable) ev.preventDefault();
          var p = eventPoint(ev);
          acc += (startY - p.y);
          startY = p.y;
          while (acc > 22) { nudgeDial(idx, 1); acc -= 22; }
          while (acc < -22) { nudgeDial(idx, -1); acc += 22; }
        }
        function end(kind) {
          if (src && kind !== src) return;
          dragging = false;
          acc = 0;
          src = null;
        }
        el.addEventListener('pointerdown', function (ev) { down(ev, 'pointer'); });
        el.addEventListener('pointermove', function (ev) { move(ev, 'pointer'); });
        el.addEventListener('pointerup', function () { end('pointer'); });
        el.addEventListener('pointercancel', function () { end('pointer'); });
        el.addEventListener('touchstart', function (ev) { down(ev, 'touch'); }, { passive: false });
        el.addEventListener('touchmove', function (ev) { move(ev, 'touch'); }, { passive: false });
        el.addEventListener('touchend', function () { end('touch'); }, { passive: false });
        el.addEventListener('touchcancel', function () { end('touch'); }, { passive: false });
      }

      function openPadlock() {
        if (GameState.unlockedStates.padlockUnlocked) {
          switchView('view-outer-barn');
          return;
        }
        document.getElementById('padlock-card').classList.remove('unlocked', 'shake');
        renderLockDials();
        setScrim('padlock-modal', true);
      }

      function tryUnlock() {
        if (GameState.unlockedStates.padlockUnlocked) {
          setScrim('padlock-modal', false);
          switchView('view-outer-barn');
          return;
        }
        var ok = lockDigits[0] === LOCK_CODE[0]
          && lockDigits[1] === LOCK_CODE[1]
          && lockDigits[2] === LOCK_CODE[2]
          && lockDigits[3] === LOCK_CODE[3];
        var card = document.getElementById('padlock-card');
        if (!ok) {
          card.classList.remove('shake');
          void card.offsetWidth;
          card.classList.add('shake');
          playTick(true);
          return;
        }
        GameState.unlockedStates.padlockUnlocked = true;
        saveState();
        card.classList.add('unlocked');
        speakLine('1958. The year Pine Valley banned the Atom project. It actually worked.', 'padlock');
        playUnlockSound();
        var flash = document.getElementById('unlock-flash');
        flash.classList.remove('burst');
        void flash.offsetWidth;
        flash.classList.add('burst');
        setTimeout(function () {
          setScrim('padlock-modal', false);
          switchView('view-outer-barn');
          syncWorld();
        }, 700);
      }


      /* ---------- Phase 5: SoundEngine + Particle FX ---------- */
      var SoundEngine = {
        ctx: null,
        master: null,
        muted: false,
        _static: null,
        _hum: null,
        _last: {},
        resume: function () {
          if (!this.ctx) {
            try {
              this.ctx = new (window.AudioContext || window.webkitAudioContext)();
              this.master = this.ctx.createGain();
              this.master.gain.value = this.muted ? 0 : (GameState.settings.volume ?? 0.42);
              this.master.connect(this.ctx.destination);
            } catch (e) { this.ctx = null; return null; }
          }
          if (this.ctx.state === 'suspended') {
            var p = this.ctx.resume();
            if (p && p.catch) p.catch(function () {});
          }
          if (!this.muted && this.master) this.master.gain.setTargetAtTime(GameState.settings.volume ?? 0.42, this.ctx.currentTime, 0.02);
          return this.ctx;
        },
        unlockContext: function () {
          var ctx = this.resume();
          if (!ctx) return null;
          try {
            var buf = ctx.createBuffer(1, 1, ctx.sampleRate);
            var src = ctx.createBufferSource();
            src.buffer = buf;
            src.connect(ctx.destination);
            src.start(0);
            src.onended = function () { try { src.disconnect(); } catch (e) {} };
          } catch (e) {}
          if (!this.muted && !this._amb) this.setAmbience(GameState.currentView);
          return ctx;
        },
        out: function () { return this.master || (this.resume() && this.master); },
        throttle: function (key, ms) {
          var t = Date.now();
          if (this._last[key] && t - this._last[key] < ms) return true;
          this._last[key] = t;
          return false;
        },
        noiseBuf: function () {
          if (this._nbuf) return this._nbuf;
          var ctx = this.resume(); if (!ctx) return null;
          var n = ctx.sampleRate * 1;
          var buf = ctx.createBuffer(1, n, ctx.sampleRate);
          var d = buf.getChannelData(0);
          var b0 = 0, b1 = 0, b2 = 0;
          for (var i = 0; i < n; i++) {
            var w = Math.random() * 2 - 1;
            b0 = 0.997 * b0 + 0.003 * w;
            b1 = 0.97 * b1 + 0.03 * w;
            b2 = 0.8 * b2 + 0.2 * w;
            d[i] = (w * 0.15 + b0 * 0.35 + b1 * 0.3 + b2 * 0.2);
          }
          this._nbuf = buf;
          return buf;
        },
        beep: function (type, freq, dur, vol, start, slide) {
          var ctx = this.resume(); if (!ctx || this.muted) return;
          var t = ctx.currentTime + (start || 0);
          var osc = ctx.createOscillator();
          var g = ctx.createGain();
          osc.type = type || 'sine';
          osc.frequency.setValueAtTime(freq, t);
          if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t + dur);
          g.gain.setValueAtTime(vol, t);
          g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
          osc.connect(g); g.connect(this.out());
          osc.start(t); osc.stop(t + dur + 0.03);
          osc.onended = function () {
            try { osc.disconnect(); } catch (e) {}
            try { g.disconnect(); } catch (e) {}
          };
        },
        burstNoise: function (dur, vol, hp, lp) {
          var ctx = this.resume(); if (!ctx || this.muted) return;
          var src = ctx.createBufferSource();
          src.buffer = this.noiseBuf();
          var g = ctx.createGain();
          var f = ctx.createBiquadFilter();
          f.type = 'bandpass';
          f.frequency.value = hp || 1800;
          f.Q.value = 0.7;
          if (lp) {
            var l = ctx.createBiquadFilter();
            l.type = 'lowpass';
            l.frequency.value = lp;
            src.connect(f); f.connect(l); l.connect(g);
          } else {
            src.connect(f); f.connect(g);
          }
          var t = ctx.currentTime;
          g.gain.setValueAtTime(vol, t);
          g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
          g.connect(this.out());
          src.start(t); src.stop(t + dur + 0.02);
          src.onended = function () {
            try { src.disconnect(); } catch (e) {}
            try { f.disconnect(); } catch (e) {}
            try { if (typeof l !== 'undefined' && l) l.disconnect(); } catch (e) {}
            try { g.disconnect(); } catch (e) {}
          };
        },
        lockClick: function (harsh) {
          if (this.throttle('click', 40)) return;
          this.beep(harsh ? 'square' : 'triangle', harsh ? 160 : 520, 0.09, harsh ? 0.14 : 0.1, 0, harsh ? 70 : 180);
          this.beep('square', harsh ? 90 : 2400, 0.05, 0.06, 0.01, 400);
        },
        pickup: function () {
          this.beep('sine', 880, 0.1, 0.12, 0, 0);
          this.beep('sine', 1320, 0.14, 0.1, 0.07, 0);
        },
        tune: function (freq) {
          var ctx = this.resume(); if (!ctx || this.muted) return;
          var dist = Math.abs(freq - 0.68);
          var intensity = Math.min(1, dist * 2.4) * 0.12 + 0.02;
          if (!this._static) {
            var src = ctx.createBufferSource();
            src.buffer = this.noiseBuf();
            src.loop = true;
            var bp = ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.value = 1400;
            bp.Q.value = 0.6;
            var g = ctx.createGain();
            g.gain.value = intensity;
            src.connect(bp); bp.connect(g); g.connect(this.out());
            src.start();
            this._static = { src: src, gain: g, filter: bp };
          }
          this._static.gain.gain.setTargetAtTime(Math.min(0.08, intensity), ctx.currentTime, 0.08);
          this._static.filter.frequency.setTargetAtTime(700 + dist * 2200, ctx.currentTime, 0.08);
        },
        stopStatic: function () {
          if (!this._static || !this.ctx) return;
          var st = this._static;
          this._static = null;
          try { st.gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.12); } catch (e) {}
          setTimeout(function () {
            try { st.src.stop(); } catch (e) {}
            try { st.src.disconnect(); } catch (e) {}
            try { st.filter.disconnect(); } catch (e) {}
            try { st.gain.disconnect(); } catch (e) {}
          }, 400);
        },
        powerHum: function () {
          var ctx = this.resume(); if (!ctx || this.muted) return;
          this.stopStatic();
          if (this._hum) return;
          var o1 = ctx.createOscillator();
          var g = ctx.createGain();
          o1.type = 'sine';
          o1.frequency.value = 60;
          o1.connect(g); g.connect(this.out());
          var t = ctx.currentTime;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.035, t + 0.4);
          g.gain.linearRampToValueAtTime(0.0001, t + 2.2);
          o1.start(t);
          o1.stop(t + 2.4);
          this._hum = { o1: o1, o2: null, g: g };
          var self = this;
          o1.onended = function () {
            try { o1.disconnect(); } catch (e) {}
            try { g.disconnect(); } catch (e) {}
            if (self._hum && self._hum.g === g) self._hum = null;
          };
        },
        gear: function () {
          if (this.throttle('gear', 70)) return;
          this.beep('sawtooth', 70 + Math.random() * 18, 0.1, 0.1, 0, 42);
          this.burstNoise(0.06, 0.07, 280, 700);
        },
        scrub: function () {
          if (this.throttle('scrub', 45)) return;
          this.burstNoise(0.07, 0.1, 2200, 4000);
        },
        sonic: function () {
          if (this.throttle('sonic', 80)) return;
          this.beep('sine', 240 + Math.random() * 90, 0.16, 0.1, 0, 520);
        },
        spray: function () {
          if (this.throttle('spray', 50)) return;
          this.burstNoise(0.08, 0.08, 4200, 8000);
        },
        unlock: function () {
          this.beep('square', 180, 0.22, 0.14, 0, 70);
          this.beep('triangle', 880, 0.14, 0.1, 0.02, 220);
          this.beep('sine', 240, 0.32, 0.08, 0.1, 90);
        },
        chime: function () {
          var notes = [261.6, 329.6, 392.0, 523.3];
          for (var i = 0; i < notes.length; i++) {
            this.beep('sine', notes[i], 0.55, 0.12, i * 0.12, 0);
            this.beep('triangle', notes[i] * 2, 0.4, 0.06, i * 0.12, 0);
          }
        },
        stopAmbience: function (quick) {
          var a = this._amb;
          this._amb = null;
          if (!a) return;
          if (a.timers) a.timers.forEach(function (t) { clearInterval(t); });
          var ctx = this.ctx;
          var fade = quick ? 0.12 : 1.5;
          var t = ctx ? ctx.currentTime : 0;
          if (ctx && a.master) {
            try {
              a.master.gain.cancelScheduledValues(t);
              a.master.gain.setValueAtTime(Math.max(0.0001, a.master.gain.value), t);
              a.master.gain.linearRampToValueAtTime(0.0001, t + fade);
            } catch (e) {}
          }
          var srcs = a.srcs || [];
          var master = a.master;
          setTimeout(function () {
            srcs.forEach(function (s) {
              try { s.stop(); } catch (err) {}
              try { s.disconnect(); } catch (err) {}
            });
            if (master) try { master.disconnect(); } catch (err) {}
          }, fade * 1000 + 80);
        },
        _ambMaster: function (ctx) {
          var m = ctx.createGain();
          var t = ctx.currentTime;
          m.gain.setValueAtTime(0.0001, t);
          m.gain.linearRampToValueAtTime(1, t + 1.5);
          m.connect(this.out());
          return m;
        },
        _softRain: function (ctx, amb) {
          var src = ctx.createBufferSource();
          src.buffer = this.noiseBuf();
          src.loop = true;
          var lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.value = 300;
          lp.Q.value = 0.5;
          var rain = ctx.createGain();
          rain.gain.value = 0.04;
          var lfo = ctx.createOscillator();
          lfo.type = 'sine';
          lfo.frequency.value = 0.2;
          var depth = ctx.createGain();
          depth.gain.value = 0.008;
          lfo.connect(depth);
          depth.connect(rain.gain);
          src.connect(lp);
          lp.connect(rain);
          rain.connect(amb.master);
          src.start();
          lfo.start();
          amb.srcs.push(src, lfo);
        },
        _softHum: function (ctx, amb, level) {
          var o = ctx.createOscillator();
          o.type = 'sine';
          o.frequency.value = 60;
          var g = ctx.createGain();
          g.gain.value = level;
          o.connect(g);
          g.connect(amb.master);
          o.start();
          amb.srcs.push(o);
          var src = ctx.createBufferSource();
          src.buffer = this.noiseBuf();
          src.loop = true;
          var lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.value = 280;
          lp.Q.value = 0.4;
          var ng = ctx.createGain();
          ng.gain.value = 0.012;
          src.connect(lp);
          lp.connect(ng);
          ng.connect(amb.master);
          src.start();
          amb.srcs.push(src);
        },
        setAmbience: function (viewId) {
          this.stopAmbience(false);
          if (this.muted) return;
          var ctx = this.resume(); if (!ctx) return;
          var amb = { srcs: [], timers: [], master: this._ambMaster(ctx) };
          this._amb = amb;
          if (ambienceHooks[viewId]) {
            ambienceHooks[viewId](ctx, amb, this);
          } else if (viewId === 'view-exterior' || viewId === 'view-finale') {
            this._softRain(ctx, amb);
          } else if (GameState.unlockedStates && GameState.unlockedStates.powerRestored &&
                     (viewId === 'view-outer-barn' || viewId === 'view-restoration' || viewId === 'view-chamber')) {
            this._softHum(ctx, amb, 0.03);
          }
        },
        arrival: function () {
          var ctx = this.resume(); if (!ctx || this.muted) return;
          this.setAmbience('view-exterior');
          var self = this;
          if (this._gravel) clearInterval(this._gravel);
          this._gravel = setInterval(function () {
            if (self.muted) return;
            self.burstNoise(0.07, 0.018, 220, 420);
          }, 1600);
        },
        stopArrival: function () {
          if (this._gravel) { clearInterval(this._gravel); this._gravel = null; }
        },
        pauseForRuntime: function () {
          this.stopLoops();
          if (this.ctx && this.ctx.state === 'running') {
            var context = this.ctx;
            var suspended = context.suspend();
            if (suspended && suspended.catch) suspended.catch(function () {});
          }
        },
        resumeAfterRuntime: function () {
          if (this.muted) return;
          var arrival = document.getElementById('arrival-overlay');
          if (arrival && arrival.classList.contains('open')) this.arrival();
          else {
            this.setAmbience(GameState.currentView || 'view-exterior');
            if (GameState.unlockedStates && GameState.unlockedStates.powerRestored) this.powerHum();
          }
        },
        stopLoops: function () {
          this.stopStatic();
          this.stopArrival();
          this.stopAmbience();
          if (this._hum && this.ctx) {
            var hum = this._hum;
            this._hum = null;
            try {
              hum.g.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.05);
              if (hum.o1) hum.o1.stop(this.ctx.currentTime + 0.2);
              if (hum.o2) hum.o2.stop(this.ctx.currentTime + 0.2);
            } catch (e) {}
            setTimeout(function () {
              try { if (hum.o1) hum.o1.disconnect(); } catch (e) {}
              try { if (hum.o2) hum.o2.disconnect(); } catch (e) {}
              try { hum.g.disconnect(); } catch (e) {}
            }, 250);
          }
        },
        toggleMute: function () {
          this.muted = !this.muted;
          try { localStorage.setItem('brc_act1_mute', this.muted ? '1' : '0'); } catch (e) {}
          var ctx = this.resume();
          if (this.master && ctx) {
            this.master.gain.setTargetAtTime(this.muted ? 0 : (GameState.settings.volume ?? 0.42), ctx.currentTime, 0.04);
          }
          if (this.muted) {
            this.stopLoops();
          } else {
            this.setAmbience(GameState.currentView);
            if (GameState.unlockedStates.powerRestored) this.powerHum();
          }
          this.syncBtn();
          return this.muted;
        },
        syncBtn: function () {
          var btn = document.getElementById('btn-mute');
          if (!btn) return;
          btn.setAttribute('aria-pressed', this.muted ? 'true' : 'false');
          btn.textContent = this.muted ? 'Muted' : 'Audio';
        },
        loadMute: function () {
          try { this.muted = localStorage.getItem('brc_act1_mute') === '1'; } catch (e) {}
          this.syncBtn();
        }
      };

      var FX = {
        canvas: null,
        ctx: null,
        bits: [],
        rings: [],
        w: 1,
        h: 1,
        raf: 0,
        paused: false,
        shouldPause: function () {
          if (document.hidden || runtimePaused) return true;
          var ov = document.getElementById('arrival-overlay');
          if (ov && ov.classList.contains('open')) return true;
          var ch = document.getElementById('chapter-card');
          if (ch && ch.classList.contains('show')) return true;
          if (document.querySelector('.scrim.open, #letter-root.open, #player-name-modal.open, #modal-root.open')) return true;
          return false;
        },
        kick: function () {
          if (this.raf || !this.ctx) return;
          this.paused = false;
          this.loop();
        },
        init: function () {
          this.canvas = document.getElementById('particle-canvas');
          if (!this.canvas) return;
          this.ctx = this.canvas.getContext('2d');
          this.resize();
          var self = this;
          window.addEventListener('resize', function () { self.resize(); }, { signal: lifecycleSignal });
          document.addEventListener('visibilitychange', function () { self.kick(); }, { signal: lifecycleSignal });
          window.addEventListener('pageshow', function () { self.kick(); }, { signal: lifecycleSignal });
          this.kick();
        },
        resize: function () {
          if (!this.canvas) return;
          var dpr = Math.min(window.devicePixelRatio || 1, 2);
          this.w = this.canvas.clientWidth || window.innerWidth;
          this.h = this.canvas.clientHeight || window.innerHeight;
          this.canvas.width = this.w * dpr;
          this.canvas.height = this.h * dpr;
          this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        },
        add: function (p) {
          this.bits.push(p);
          if (this.bits.length > 240) this.bits.splice(0, 50);
        },
        sparks: function (x, y) {
          for (var i = 0; i < 7; i++) {
            var a = Math.random() * Math.PI * 2;
            var s = 1.2 + Math.random() * 3.4;
            this.add({
              t: 'spark', x: x, y: y,
              vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.2,
              life: 1, decay: 0.035 + Math.random() * 0.03,
              r: 1.2 + Math.random() * 1.6,
              c: Math.random() > 0.4 ? '#ffb700' : '#ffe08a'
            });
          }
        },
        ring: function (x, y) {
          this.rings.push({ x: x, y: y, r: 6, max: 58, life: 1 });
          if (this.rings.length > 18) this.rings.shift();
        },
        ember: function (x, y) {
          this.add({
            t: 'ember', x: x, y: y,
            vx: (Math.random() - 0.5) * 0.5,
            vy: -0.4 - Math.random() * 0.8,
            life: 1, decay: 0.008 + Math.random() * 0.01,
            r: 1.4 + Math.random() * 2.2,
            c: Math.random() > 0.3 ? '#00d2ff' : '#7af0ff'
          });
        },
        dust: function (x, y) {
          this.add({
            t: 'dust', x: x, y: y,
            vx: (Math.random() - 0.5) * 0.25,
            vy: -0.12 - Math.random() * 0.2,
            life: 1, decay: 0.006,
            r: 0.8 + Math.random() * 1.4,
            c: 'rgba(232,238,246,0.8)'
          });
        },
        hotspotDust: function () {
          if (Math.random() > 0.35) return;
          var view = document.querySelector('.scene-view.active');
          if (!view) return;
          var nodes = view.querySelectorAll('.hotspot');
          if (!nodes.length) return;
          var hs = nodes[(Math.random() * nodes.length) | 0];
          var r = hs.getBoundingClientRect();
          var host = this.canvas.getBoundingClientRect();
          this.dust(r.left - host.left + r.width / 2 + (Math.random() - 0.5) * 18,
                    r.top - host.top + r.height / 2 + (Math.random() - 0.5) * 18);
        },
        sceneWeather: function () {
          if (typeof GameState === 'undefined') return;
          var v = GameState.currentView;
          var w = this.w, h = this.h;
          if (v === 'view-exterior' || v === 'view-finale') {
            if (Math.random() < 0.6) {
              this.add({
                t: 'rain', x: Math.random() * w, y: -6,
                vx: -0.5, vy: 4.2 + Math.random() * 3.2,
                life: 1, decay: 0.03, r: 0.7, c: 'rgba(170,190,210,0.4)'
              });
            }
          } else if (v === 'view-outer-barn' || v === 'view-restoration') {
            if (Math.random() < 0.22) {
              this.add({
                t: 'mote', x: Math.random() * w, y: Math.random() * h * 0.85,
                vx: (Math.random() - 0.5) * 0.16, vy: -0.06 - Math.random() * 0.08,
                life: 1, decay: 0.004, r: 1.05, c: 'rgba(220,208,176,0.4)'
              });
            }
          } else if (v === 'view-chamber') {
            if (Math.random() < 0.2) {
              this.ember(w * (0.28 + Math.random() * 0.44), h * (0.4 + Math.random() * 0.35));
            }
          }
        },
        restoreEmbers: function () {
          var pct = GameState.restorationProgress || 0;
          if (GameState.currentView !== 'view-restoration' || pct < 12) return;
          if (Math.random() > pct / 140) return;
          var bay = document.getElementById('restoration-bay');
          if (!bay) return;
          var r = bay.getBoundingClientRect();
          var host = this.canvas.getBoundingClientRect();
          this.ember(
            r.left - host.left + Math.random() * r.width,
            r.top - host.top + r.height * (0.35 + Math.random() * 0.4)
          );
        },
        loop: function () {
          var self = FX;
          self.raf = 0;
          if (!self.ctx) return;
          if (self.shouldPause()) {
            self.paused = true;
            self.ctx.clearRect(0, 0, self.w, self.h);
            self.ctx.globalAlpha = 1;
            return;
          }
          self.ctx.clearRect(0, 0, self.w, self.h);
          self.hotspotDust();
          self.restoreEmbers();
          self.sceneWeather();
          var i, p;
          for (i = self.bits.length - 1; i >= 0; i--) {
            p = self.bits[i];
            p.x += p.vx; p.y += p.vy;
            if (p.t === 'spark') p.vy += 0.12;
            p.life -= p.decay;
            if (p.life <= 0) { self.bits.splice(i, 1); continue; }
            self.ctx.globalAlpha = Math.max(0, p.life);
            if (p.t === 'rain') {
              self.ctx.strokeStyle = p.c;
              self.ctx.lineWidth = 1;
              self.ctx.beginPath();
              self.ctx.moveTo(p.x, p.y);
              self.ctx.lineTo(p.x + p.vx * 2, p.y + 7);
              self.ctx.stroke();
            } else {
              self.ctx.fillStyle = p.c;
              self.ctx.beginPath();
              self.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
              self.ctx.fill();
            }
          }
          for (i = self.rings.length - 1; i >= 0; i--) {
            p = self.rings[i];
            p.r += 2.4;
            p.life -= 0.03;
            if (p.life <= 0 || p.r > p.max) { self.rings.splice(i, 1); continue; }
            self.ctx.globalAlpha = p.life * 0.7;
            self.ctx.strokeStyle = '#00d2ff';
            self.ctx.lineWidth = 2;
            self.ctx.beginPath();
            self.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            self.ctx.stroke();
          }
          self.ctx.globalAlpha = 1;
          self.raf = requestAnimationFrame(function () { self.loop(); });
        }
      };


      function playTick(harsh) { SoundEngine.lockClick(harsh); }
      function playUnlockSound() { SoundEngine.unlock(); }

      /* ---------- Phase 3: pickups ---------- */
      function showNotice(title, body) {
        document.getElementById('notice-title').textContent = title;
        document.getElementById('notice-body').textContent = body;
        setScrim('notice-modal', true);
      }

      function showToast(msg) {
        var t = document.getElementById('pickup-toast');
        if (!t) return;
        t.textContent = msg;
        t.classList.remove('show');
        void t.offsetWidth;
        t.classList.add('show');
      }

      function revealRewardClue() {
        var clue = clueProviders[GameState.currentView]
          ? clueProviders[GameState.currentView](GameState.currentView)
          : getAct1Clue(GameState.currentView, GameState.unlockedStates);
        showToast('FIELD CLUE · ' + clue);
      }
      function pickupToast(name) {
        showToast('+ ' + name);
        SoundEngine.pickup();
      }

      function openLoot(id) {
        var spec = BARN_LOOT[id];
        if (!spec) return;
        currentLootId = id;
        var owned = hasItem(spec.item.id) ||
          (spec.item.id === 'glass-fuse' && GameState.unlockedStates.fuseInstalled) ||
          (spec.item.id === 'radio-knob' && GameState.unlockedStates.radioKnobInstalled);
        var modal = document.getElementById('loot-modal');
        modal.classList.toggle('empty', owned);
        document.getElementById('loot-title').textContent = spec.title;
        document.getElementById('loot-kicker').textContent = owned ? 'Already searched' : spec.kicker;
        document.getElementById('loot-name').textContent = spec.item.full;
        document.getElementById('loot-sub').textContent = spec.sub;
        document.getElementById('loot-empty').textContent = spec.empty;
        document.getElementById('loot-svg').innerHTML = ITEM_ICONS[spec.item.icon] || '';
        setScrim('loot-modal', true);
      }

      function collectLoot() {
        var spec = BARN_LOOT[currentLootId];
        if (!spec) return;
        if (hasItem(spec.item.id)) return;
        addItem(spec.item);
        saveState();
        renderInventory();
        syncWorld();
        pickupToast(spec.item.full);
        var card = document.querySelector('.inv-card[data-item="' + spec.item.id + '"]');
        if (card) card.classList.add('just-got');
        var tray = document.getElementById('hud-inventory');
        if (tray) tray.classList.remove('collapsed');
        setScrim('loot-modal', false);
      }

      /* ---------- Phase 3: breaker ---------- */
      function syncBreakerUI() {
        var u = GameState.unlockedStates;
        var sock = document.getElementById('fuse-socket');
        var well = document.getElementById('tuner-well');
        var empty = document.getElementById('fuse-empty');
        var filled = document.getElementById('fuse-filled');
        var spindle = document.getElementById('tuner-spindle');
        var knob = document.getElementById('tuner-knob');
        var panel = document.getElementById('breaker-panel');
        var hint = document.getElementById('breaker-hint');
        if (!sock) return;
        sock.classList.toggle('filled', u.fuseInstalled);
        well.classList.toggle('filled', u.radioKnobInstalled);
        if (empty) empty.style.display = u.fuseInstalled ? 'none' : 'block';
        if (filled) filled.style.display = u.fuseInstalled ? 'block' : 'none';
        if (spindle) spindle.style.display = u.radioKnobInstalled ? 'none' : 'block';
        if (knob) knob.style.display = u.radioKnobInstalled ? 'block' : 'none';
        if (panel) panel.classList.toggle('tuned', u.powerRestored);
        if (u.powerRestored) {
          tuneFreq = 0.68;
          setNeedle(tuneFreq);
          if (hint) hint.textContent = 'Circuit live · hydraulics online';
        } else if (u.fuseInstalled && u.radioKnobInstalled) {
          if (hint) hint.textContent = 'Turn the knob · find the green band';
        } else {
          if (hint) hint.textContent = 'Tap or drag the 30A fuse and bakelite knob from inventory';
        }
        setNeedle(tuneFreq);
      }

      function setNeedle(freq) {
        var needle = document.getElementById('meter-needle');
        if (!needle) return;
        var deg = -70 + 140 * Math.max(0, Math.min(1, freq));
        needle.style.transform = 'translateX(-50%) rotate(' + deg + 'deg)';
        var knob = document.getElementById('tuner-knob');
        if (knob) knob.style.transform = 'rotate(' + (freq * 280 - 40) + 'deg)';
      }

      function openBreaker() {
        if (GameState.unlockedStates.powerRestored) {
          syncBreakerUI();
        }
        setScrim('breaker-modal', true);
        syncBreakerUI();
      }

      function installFuse() {
        if (GameState.unlockedStates.fuseInstalled) return;
        if (!hasItem('glass-fuse')) return;
        removeItem('glass-fuse');
        GameState.unlockedStates.fuseInstalled = true;
        saveState();
        renderInventory();
        syncBreakerUI();
        pickupToast('Fuse seated');
        playTick();
      }

      function installKnob() {
        if (GameState.unlockedStates.radioKnobInstalled) return;
        if (!hasItem('radio-knob')) return;
        removeItem('radio-knob');
        GameState.unlockedStates.radioKnobInstalled = true;
        saveState();
        renderInventory();
        syncBreakerUI();
        pickupToast('Knob seated');
        playTick();
      }

      function onTunePointer(clientX, clientY, first) {
        if (!GameState.unlockedStates.fuseInstalled || !GameState.unlockedStates.radioKnobInstalled) return;
        if (GameState.unlockedStates.powerRestored) return;
        var knob = document.getElementById('tuner-knob');
        var r = knob.getBoundingClientRect();
        var ang = Math.atan2(clientY - (r.top + r.height / 2), clientX - (r.left + r.width / 2));
        if (first) { tuneAngle = ang; return; }
        var d = ang - tuneAngle;
        if (d > Math.PI) d -= Math.PI * 2;
        if (d < -Math.PI) d += Math.PI * 2;
        tuneAngle = ang;
        tuneFreq = Math.max(0, Math.min(1, tuneFreq + d / (Math.PI * 1.6)));
        setNeedle(tuneFreq);
        SoundEngine.tune(tuneFreq);
        if (tuneFreq >= TUNE_MIN && tuneFreq <= TUNE_MAX) lockPower();
      }

      function lockPower() {
        if (GameState.unlockedStates.powerRestored) return;
        GameState.unlockedStates.powerRestored = true;
        saveState();
        syncWorld();
        speakLine("The grid's back on. Silas wired this entire barn to run on an isolated core.", 'breaker');
        SoundEngine.setAmbience(GameState.currentView);
        SoundEngine.powerHum();
        var flash = document.getElementById('unlock-flash');
        flash.classList.remove('burst');
        void flash.offsetWidth;
        flash.classList.add('burst');
        pickupToast('Power restored');
      }

      /* ---------- Phase 3: tractor crank + hatch ---------- */
      function openTractor() {
        var u = GameState.unlockedStates;
        if (u.floorOpened) {
          switchView('view-chamber');
          return;
        }
        if (!u.powerRestored) {
          showNotice('Dead Iron', 'No power to the hydraulics. The flywheel will not turn.');
          return;
        }
        if (!hasItem('crank-handle')) {
          showNotice('Flywheel', 'A square shaft. It needs a crank handle.');
          return;
        }
        crankAccum = 0;
        crankTurns = 0;
        crankLastAng = null;
        updateCrankProgress();
        var hc = document.getElementById('hint-crank');
        if (hc) hc.classList.toggle('dismissed', !!hintSeen.crank);
        setScrim('crank-modal', true);
      }

      function updateCrankProgress() {
        var ticks = document.querySelectorAll('#crank-progress i');
        ticks.forEach(function (el, i) { el.classList.toggle('on', i < crankTurns); });
        var arm = document.getElementById('flywheel-arm');
        if (arm) arm.style.transform = 'translate(-50%, 0) rotate(' + (crankAccum * 180 / Math.PI) + 'deg)';
      }

      function onCrankPointer(clientX, clientY, first) {
        var wheel = document.getElementById('flywheel');
        var r = wheel.getBoundingClientRect();
        var ang = Math.atan2(clientY - (r.top + r.height / 2), clientX - (r.left + r.width / 2));
        if (first || crankLastAng == null) { crankLastAng = ang; return; }
        var d = ang - crankLastAng;
        if (d > Math.PI) d -= Math.PI * 2;
        if (d < -Math.PI) d += Math.PI * 2;
        crankLastAng = ang;
        if (d > 0) {
          crankAccum += d;
          if (!hintSeen.crank) { hintSeen.crank = true; dismissHint('hint-crank'); }
          SoundEngine.gear();
          var turns = Math.floor(crankAccum / (Math.PI * 2));
          if (turns > crankTurns) {
            crankTurns = turns;
            playTick();
          }
          updateCrankProgress();
          if (crankTurns >= 3) completeCrank();
        }
      }

      function completeCrank() {
        if (GameState.unlockedStates.floorOpened) return;
        GameState.unlockedStates.floorOpened = true;
        saveState();
        setScrim('crank-modal', false);
        var hatch = document.getElementById('floor-reveal');
        hatch.classList.remove('open');
        hatch.classList.add('opening');
        playUnlockSound();
        pickupToast('Hatch opening');
        syncWorld();
        setTimeout(function () {
          hatch.classList.add('open');
          switchView('view-chamber');
        }, 1500);
      }

      /* ---------- Inventory drag ---------- */
      function ghostOn(id, x, y) {
        var g = document.getElementById('drag-ghost');
        var inner = ITEM_ICONS[id] || ITEM_ICONS.key;
        g.innerHTML = '<svg viewBox="0 0 24 24">' + inner + '</svg><span class="ic-name">Use</span>';
        g.classList.add('on');
        g.style.left = x + 'px';
        g.style.top = y + 'px';
      }
      function ghostMove(x, y) {
        var g = document.getElementById('drag-ghost');
        g.style.left = x + 'px';
        g.style.top = y + 'px';
      }
      function ghostOff() {
        document.getElementById('drag-ghost').classList.remove('on');
        document.querySelectorAll('.drop-hot').forEach(function (el) { el.classList.remove('drop-hot'); });
      }
      function dropItem(id, x, y) {
        var el = document.elementFromPoint(x, y);
        if (!el) return;
        var zone = el.closest('[data-drop]');
        if (!zone) return;
        var need = zone.getAttribute('data-drop');
        if (need !== id) return;
        if (id === 'glass-fuse') installFuse();
        else if (id === 'radio-knob') installKnob();
      }


      /* ---------- Phase 4: letter, tarp, restoration canvas ---------- */
      function silasLetterHtml() {
        var name = escapeHtml(GameState.playerName || 'Mechanic');
        return '<p class="letter-salute"><span class="player-name-highlight">' + name + '</span> —</p>' +
          '<p>If you\'re reading this, you found the chamber. Keep her hidden until she\'s ready. The Apex Atom was built for more than just the open road.</p>' +
          '<p>Clean her up, fire up the atomic core, and bring her down to Rosie\'s Diner when you\'re done.</p>' +
          '<p class="letter-sign">— Uncle Silas</p>';
      }

      function openSilasLetter() {
        showLetter({
          from: 'A letter from Uncle Silas',
          title: 'Keep Her Hidden',
          html: silasLetterHtml()
        });
      }

      function openTarp() {
        if (GameState.unlockedStates.tarpRemoved) {
          switchView('view-restoration');
          return;
        }
        knotState = knotState || [false, false, false, false];
        document.querySelectorAll('.knot').forEach(function (k, i) {
          k.classList.toggle('untied', !!knotState[i]);
        });
        var cloth = document.getElementById('tarp-cloth');
        if (cloth) cloth.classList.remove('falling');
        var ht = document.getElementById('hint-tarp');
        if (ht) ht.classList.toggle('dismissed', !!hintSeen.tarp);
        setScrim('tarp-modal', true);
      }

      function untieKnot(i) {
        if (knotState[i]) return;
        hintSeen.tarp = true;
        dismissHint('hint-tarp');
        knotState[i] = true;
        var btn = document.querySelector('.knot[data-knot="' + i + '"]');
        if (btn) btn.classList.add('untied');
        playTick();
        var left = knotState.filter(Boolean).length;
        var hint = document.getElementById('tarp-hint');
        if (hint) hint.textContent = (4 - left) ? (4 - left) + ' ropes remaining' : 'Tarp releasing…';
        if (left >= 4) releaseTarp();
      }

      function releaseTarp() {
        if (GameState.unlockedStates.tarpRemoved) return;
        var cloth = document.getElementById('tarp-cloth');
        if (cloth) cloth.classList.add('falling');
        GameState.unlockedStates.tarpRemoved = true;
        saveState();
        speakLine("My chest tightened. Under forty years of dust... she's still here.", 'tarp');
        playUnlockSound();
        setTimeout(function () {
          setScrim('tarp-modal', false);
          switchView('view-restoration');
          syncWorld();
        }, 1100);
      }

      function setRestoreTool(tool) {
        restoreTool = tool;
        document.querySelectorAll('#tool-dock .tool-slot').forEach(function (el) {
          el.classList.toggle('active', el.getAttribute('data-tool') === tool);
        });
        var hr = document.getElementById('hint-restore');
        if (hr && !hintSeen.restore) hr.classList.remove('dismissed');
      }

      function restoreCanvases() {
        return {
          dirt: document.getElementById('dirt-canvas'),
          paint: document.getElementById('paint-canvas'),
          clean: document.getElementById('atom-clean'),
          bay: document.getElementById('restoration-bay')
        };
      }

      function canvasXY(canvas, clientX, clientY) {
        var r = canvas.getBoundingClientRect();
        return {
          x: (clientX - r.left) * (canvas.width / Math.max(1, r.width)),
          y: (clientY - r.top) * (canvas.height / Math.max(1, r.height)),
          scale: canvas.width / Math.max(1, r.width)
        };
      }

      function ensureRestoreCanvas() {
        var c = restoreCanvases();
        if (!c.dirt || !c.paint || !c.clean) return;
        var imgDirty = ensureRestoreCanvas._dirty;
        if (!imgDirty) {
          imgDirty = new Image();
          imgDirty.onload = function () { paintDirtLayer(imgDirty); };
          imgDirty.src = '/experiences/barn-road-chronicles/game/assets/vehicles/apex-atom-dirty.webp';
          ensureRestoreCanvas._dirty = imgDirty;
        }
        if (c.clean.complete) sizeRestoreCanvas(imgDirty);
        else c.clean.addEventListener('load', function () { sizeRestoreCanvas(imgDirty); }, { once: true });
      }

      function sizeRestoreCanvas(imgDirty) {
        var c = restoreCanvases();
        if (!c.dirt) return;
        var w = c.clean.naturalWidth || 1100;
        var h = c.clean.naturalHeight || 539;
        if (c.dirt.width === w && c.dirt.height === h && restoreReady) return;
        c.dirt.width = w; c.dirt.height = h;
        c.paint.width = w; c.paint.height = h;
        if (imgDirty && imgDirty.complete) paintDirtLayer(imgDirty);
      }

      function paintDirtLayer(imgDirty) {
        var c = restoreCanvases();
        if (!c.dirt) return;
        var ctx = c.dirt.getContext('2d');
        ctx.clearRect(0, 0, c.dirt.width, c.dirt.height);
        if (GameState.unlockedStates.carRestored) {
          restoreReady = true;
          GameState.restorationProgress = 100;
          renderRestoration();
          return;
        }
        ctx.drawImage(imgDirty, 0, 0, c.dirt.width, c.dirt.height);
        var data = ctx.getImageData(0, 0, c.dirt.width, c.dirt.height).data;
        var mask = new Uint8Array(data.length / 4);
        for (var i = 0; i < mask.length; i++) mask[i] = data[i * 4 + 3] > 24 ? 1 : 0;
        dirtMask = mask;
        restoreReady = true;
        sampleRestoreProgress();
      }

      function eraseAt(clientX, clientY, radiusPx, pulse) {
        var c = restoreCanvases();
        if (!c.dirt || !restoreReady || GameState.unlockedStates.carRestored) return;
        var p = canvasXY(c.dirt, clientX, clientY);
        var r = Math.max(8, radiusPx * p.scale);
        var ctx = c.dirt.getContext('2d');
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        var g = ctx.createRadialGradient(p.x, p.y, r * 0.15, p.x, p.y, r);
        g.addColorStop(0, 'rgba(0,0,0,' + (pulse ? 0.85 : 1) + ')');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      function paintAt(clientX, clientY) {
        var c = restoreCanvases();
        if (!c.paint || !restoreReady || GameState.unlockedStates.carRestored) return;
        var p = canvasXY(c.paint, clientX, clientY);
        var r = 22 * p.scale;
        var ctx = c.paint.getContext('2d');
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        g.addColorStop(0, 'rgba(0, 210, 255, 0.28)');
        g.addColorStop(1, 'rgba(0, 210, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      function sampleRestoreProgress() {
        var c = restoreCanvases();
        if (!c.dirt || !dirtMask) return;
        var ctx = c.dirt.getContext('2d');
        var data = ctx.getImageData(0, 0, c.dirt.width, c.dirt.height).data;
        var total = 0, left = 0, step = 3;
        for (var i = 0; i < dirtMask.length; i += step) {
          if (!dirtMask[i]) continue;
          total++;
          if (data[i * 4 + 3] > 24) left++;
        }
        if (!total) return;
        var pct = Math.round(100 * (1 - left / total));
        GameState.restorationProgress = pct;
        renderRestoration();
        if (pct >= 50 && pct < 90 && !spokeRestore50) {
          spokeRestore50 = true;
          speakLine("The paint under this rust isn't standard enamel. It's glowing...", 'restore50');
        }
        if (pct >= 90 && !GameState.unlockedStates.carRestored) finishRestoration();
        else saveState();
      }

      function finishRestoration() {
        GameState.restorationProgress = 100;
        GameState.unlockedStates.carRestored = true;
        saveState();
        renderRestoration();
        var c = restoreCanvases();
        if (c.dirt) {
          var ctx = c.dirt.getContext('2d');
          ctx.save();
          ctx.globalCompositeOperation = 'destination-out';
          ctx.fillStyle = 'rgba(0,0,0,1)';
          ctx.fillRect(0, 0, c.dirt.width, c.dirt.height);
          ctx.restore();
        }
        if (c.bay) {
          c.bay.classList.remove('glowing');
          void c.bay.offsetWidth;
          c.bay.classList.add('glowing');
        }
        SoundEngine.chime();
        var flash = document.getElementById('unlock-flash');
        if (flash) {
          flash.classList.remove('burst');
          void flash.offsetWidth;
          flash.classList.add('burst');
        }
        setTimeout(function () { switchView('view-finale'); }, 1400);
      }

      var restoreSrc = null;
      function restoreXY(e) {
        return eventPoint(e);
      }
      function applyRestoreAt(x, y, isDown) {
        var fat = restoreSrc === 'touch';
        if (restoreTool === 'scrub') {
          eraseAt(x, y, fat ? 46 : 30, false);
          SoundEngine.scrub();
          FX.sparks(x, y);
        } else if (restoreTool === 'sonic') {
          if (isDown) {
            eraseAt(x, y, fat ? 48 : 36, true);
            SoundEngine.sonic();
            FX.ring(x, y);
            if (sonicTimer) clearInterval(sonicTimer);
            var sx = x, sy = y, rad = 28;
            sonicTimer = setInterval(function () {
              rad = rad >= 70 ? 28 : rad + 8;
              eraseAt(sx, sy, rad, true);
              SoundEngine.sonic();
              FX.ring(sx, sy);
            }, 90);
          } else {
            if (sonicTimer) { clearInterval(sonicTimer); sonicTimer = null; }
            eraseAt(x, y, fat ? 56 : 48, true);
            SoundEngine.sonic();
            FX.ring(x, y);
          }
        } else if (restoreTool === 'paint') {
          paintAt(x, y);
          SoundEngine.spray();
        }
      }
      function onRestoreDown(e, src) {
        if (GameState.currentView !== 'view-restoration') return;
        if (restorePainting) return;
        if (src === 'touch' && e.cancelable) e.preventDefault();
        restoreSrc = src;
        restorePainting = true;
        if (!hintSeen.restore) { hintSeen.restore = true; dismissHint('hint-restore'); }
        if (src === 'pointer' && e.pointerId != null) {
          var bay = document.getElementById('restoration-bay');
          try { if (bay) bay.setPointerCapture(e.pointerId); } catch (err) {}
        }
        var p = restoreXY(e);
        applyRestoreAt(p.x, p.y, true);
      }
      function onRestoreMove(e, src) {
        if (!restorePainting) return;
        if (restoreSrc && src !== restoreSrc) return;
        if (src === 'touch' && e.cancelable) e.preventDefault();
        var p = restoreXY(e);
        applyRestoreAt(p.x, p.y, false);
      }
      function onRestoreUp(e, src) {
        if (!restorePainting) return;
        if (restoreSrc && src && src !== restoreSrc) return;
        restorePainting = false;
        restoreSrc = null;
        if (sonicTimer) { clearInterval(sonicTimer); sonicTimer = null; }
        sampleRestoreProgress();
      }

      function renderAll() {
        switchView(GameState.currentView, { silent: true });
        renderInventory();
        renderRestoration();
        syncWorld();
        renderLockDials();
        ensureRestoreCanvas();
        setRestoreTool(restoreTool);
      }

      /* ---------- Bindings ---------- */
      function setModal(open) {
        var root = document.getElementById('modal-root');
        root.classList.toggle('open', open);
        root.setAttribute('aria-hidden', open ? 'false' : 'true');
      }

      function on(el, type, fn, opts) {
        if (!el) return;
        var o = typeof opts === 'object' && opts ? Object.assign({}, opts, { signal: lifecycleSignal }) : { capture: Boolean(opts), signal: lifecycleSignal };
        el.addEventListener(type, fn, o);
      }

      function bind() {
        function armUnlock() {
          SoundEngine.unlockContext();
          FX.kick();
        }
        on(rootEl, 'pointerdown', armUnlock, { capture: true });
        on(rootEl, 'touchstart', armUnlock, { capture: true, passive: true });
        on(document.getElementById('game-viewport'), 'pointerdown', armUnlock);
        on(document.getElementById('btn-mute'), 'click', function () {
          SoundEngine.toggleMute();
          syncSettingsUI();
        });
        on(window, 'blur', function () {
          restorePainting = false;
          restoreSrc = null;
          if (sonicTimer) { clearInterval(sonicTimer); sonicTimer = null; }
        });

        document.getElementById('dev-toggle').addEventListener('click', function () {
          var panel = document.getElementById('dev-panel');
          var open = !panel.classList.contains('open');
          panel.classList.toggle('open', open);
          this.setAttribute('aria-expanded', open ? 'true' : 'false');
        });

        document.getElementById('dev-panel').addEventListener('click', function (e) {
          var btn = e.target.closest('[data-jump]');
          if (!btn) return;
          switchView(btn.getAttribute('data-jump'));
        });

        document.getElementById('inv-toggle').addEventListener('click', function () {
          var tray = document.getElementById('hud-inventory');
          var collapsed = tray.classList.toggle('collapsed');
          this.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        });

        document.getElementById('btn-reset').addEventListener('click', function () { setModal(true); });
        document.getElementById('modal-cancel').addEventListener('click', function () { setModal(false); });
        document.getElementById('modal-confirm').addEventListener('click', function () {
          setModal(false);
          resetState();
          openPlayerNameModal();
        });
        document.getElementById('modal-root').addEventListener('click', function (e) {
          if (e.target.id === 'modal-root') setModal(false);
        });

        document.getElementById('letter-close').addEventListener('click', hideLetter);
        document.getElementById('letter-x').addEventListener('click', hideLetter);
        document.getElementById('letter-root').addEventListener('click', function (e) {
          if (e.target.id === 'letter-root') hideLetter();
        });
        document.addEventListener('keydown', function (e) {
          if (e.key === 'Escape' && document.getElementById('letter-root')?.classList.contains('open')) hideLetter();
        }, { signal: lifecycleSignal });

        document.getElementById('inspect-close').addEventListener('click', function () {
          setScrim('inspect-modal', false);
        });
        document.getElementById('inspect-modal').addEventListener('click', function (e) {
          if (e.target.id === 'inspect-modal') setScrim('inspect-modal', false);
        });
        document.getElementById('btn-collect').addEventListener('click', collectMailbox);

        document.getElementById('padlock-close').addEventListener('click', function () {
          setScrim('padlock-modal', false);
        });
        document.getElementById('padlock-modal').addEventListener('click', function (e) {
          if (e.target.id === 'padlock-modal') setScrim('padlock-modal', false);
        });
        var shackleTouch = false;
        document.getElementById('lock-shackle').addEventListener('click', function () {
          if (shackleTouch) { shackleTouch = false; return; }
          tryUnlock();
        });
        document.getElementById('lock-shackle').addEventListener('touchend', function (e) {
          if (e.cancelable) e.preventDefault();
          shackleTouch = true;
          tryUnlock();
        }, { passive: false });

        document.getElementById('postcard-close').addEventListener('click', function () {
          equipMagnifier(false);
          setScrim('postcard-root', false);
        });
        document.getElementById('postcard-root').addEventListener('click', function (e) {
          if (e.target.id === 'postcard-root') {
            equipMagnifier(false);
            setScrim('postcard-root', false);
          }
        });

        document.getElementById('loot-close').addEventListener('click', function () { setScrim('loot-modal', false); });
        document.getElementById('loot-modal').addEventListener('click', function (e) {
          if (e.target.id === 'loot-modal') setScrim('loot-modal', false);
        });
        document.getElementById('btn-loot-collect').addEventListener('click', collectLoot);
        document.getElementById('notice-close').addEventListener('click', function () { setScrim('notice-modal', false); });
        document.getElementById('notice-modal').addEventListener('click', function (e) {
          if (e.target.id === 'notice-modal') setScrim('notice-modal', false);
        });
        document.getElementById('breaker-close').addEventListener('click', function () { setScrim('breaker-modal', false); });
        document.getElementById('breaker-modal').addEventListener('click', function (e) {
          if (e.target.id === 'breaker-modal') setScrim('breaker-modal', false);
        });
        document.getElementById('fuse-socket').addEventListener('click', function () { installFuse(); });
        document.getElementById('tuner-well').addEventListener('click', function (e) {
          if (e.target.closest('#tuner-knob')) return;
          installKnob();
        });
        document.getElementById('crank-close').addEventListener('click', function () { setScrim('crank-modal', false); });
        document.getElementById('crank-modal').addEventListener('click', function (e) {
          if (e.target.id === 'crank-modal') setScrim('crank-modal', false);
        });

        var knob = document.getElementById('tuner-knob');
        var tuning = false;
        var tuneSrc = null;
        function tuneDown(e, src) {
          if (!GameState.unlockedStates.radioKnobInstalled) return;
          if (tuning) return;
          if (src === 'touch' && e.cancelable) e.preventDefault();
          tuning = true;
          tuneSrc = src;
          if (src === 'pointer' && e.pointerId != null) {
            try { knob.setPointerCapture(e.pointerId); } catch (err) {}
          }
          var p = eventPoint(e);
          onTunePointer(p.x, p.y, true);
          e.stopPropagation();
        }
        function tuneMove(e, src) {
          if (!tuning || (tuneSrc && src !== tuneSrc)) return;
          if (src === 'touch' && e.cancelable) e.preventDefault();
          var p = eventPoint(e);
          onTunePointer(p.x, p.y, false);
        }
        function tuneUp(src) {
          if (tuneSrc && src !== tuneSrc) return;
          tuning = false;
          tuneSrc = null;
        }
        knob.addEventListener('pointerdown', function (e) { tuneDown(e, 'pointer'); });
        knob.addEventListener('pointermove', function (e) { tuneMove(e, 'pointer'); });
        knob.addEventListener('pointerup', function () { tuneUp('pointer'); });
        knob.addEventListener('pointercancel', function () { tuneUp('pointer'); });
        knob.addEventListener('touchstart', function (e) { tuneDown(e, 'touch'); }, { passive: false });
        knob.addEventListener('touchmove', function (e) { tuneMove(e, 'touch'); }, { passive: false });
        knob.addEventListener('touchend', function () { tuneUp('touch'); }, { passive: false });
        knob.addEventListener('touchcancel', function () { tuneUp('touch'); }, { passive: false });

        var wheel = document.getElementById('flywheel');
        var crankSrc = null;
        function crankDown(e, src) {
          if (cranking) return;
          if (src === 'touch' && e.cancelable) e.preventDefault();
          cranking = true;
          crankSrc = src;
          crankLastAng = null;
          if (src === 'pointer' && e.pointerId != null) {
            try { wheel.setPointerCapture(e.pointerId); } catch (err) {}
          }
          var p = eventPoint(e);
          onCrankPointer(p.x, p.y, true);
        }
        function crankMove(e, src) {
          if (!cranking || (crankSrc && src !== crankSrc)) return;
          if (src === 'touch' && e.cancelable) e.preventDefault();
          var p = eventPoint(e);
          onCrankPointer(p.x, p.y, false);
        }
        function crankUp(src) {
          if (crankSrc && src !== crankSrc) return;
          cranking = false;
          crankLastAng = null;
          crankSrc = null;
        }
        wheel.addEventListener('pointerdown', function (e) { crankDown(e, 'pointer'); });
        wheel.addEventListener('pointermove', function (e) { crankMove(e, 'pointer'); });
        wheel.addEventListener('pointerup', function () { crankUp('pointer'); });
        wheel.addEventListener('pointercancel', function () { crankUp('pointer'); });
        wheel.addEventListener('touchstart', function (e) { crankDown(e, 'touch'); }, { passive: false });
        wheel.addEventListener('touchmove', function (e) { crankMove(e, 'touch'); }, { passive: false });
        wheel.addEventListener('touchend', function () { crankUp('touch'); }, { passive: false });
        wheel.addEventListener('touchcancel', function () { crankUp('touch'); }, { passive: false });

        document.getElementById('inventory-track').addEventListener('click', function (e) {
          var card = e.target.closest('[data-item]');
          if (!card) return;
          onInventoryItem(card.getAttribute('data-item'));
        });

        document.getElementById('inventory-track').addEventListener('pointerdown', function (e) {
          var card = e.target.closest('[data-item]');
          if (!card) return;
          dragState.id = card.getAttribute('data-item');
          dragState.active = false;
          dragState.startX = e.clientX;
          dragState.startY = e.clientY;
        });
        window.addEventListener('pointermove', function (e) {
          if (!dragState.id) return;
          if (!dragState.active) {
            if (Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY) < 12) return;
            dragState.active = true;
            skipInvClick = true;
            ghostOn(dragState.id, e.clientX, e.clientY);
          }
          ghostMove(e.clientX, e.clientY);
          document.querySelectorAll('[data-drop]').forEach(function (z) {
            var r = z.getBoundingClientRect();
            var hit = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
            z.classList.toggle('drop-hot', hit && z.getAttribute('data-drop') === dragState.id);
          });
        }, { signal: lifecycleSignal });
        function endDrag(e, cancelled) {
          if (!dragState.id) return;
          if (dragState.active && !cancelled) dropItem(dragState.id, e.clientX, e.clientY);
          dragState.id = null;
          dragState.active = false;
          ghostOff();
          document.querySelectorAll('[data-drop].drop-hot').forEach(function (z) {
            z.classList.remove('drop-hot');
          });
        }
        window.addEventListener('pointerup', function (e) { endDrag(e, false); }, { signal: lifecycleSignal });
        // A touch scroll takeover sends pointercancel, not pointerup. Without
        // this the drag ghost survived on screen and the next pointermove
        // anywhere resumed a phantom drag (audit T4e).
        window.addEventListener('pointercancel', function (e) { endDrag(e, true); }, { signal: lifecycleSignal });

        var stage = document.getElementById('postcard-stage');
        var postcard = document.createElement('div');
        postcard.className = 'postcard-item';
        stage.before(postcard);
        var flipControls = document.createElement('div');
        flipControls.className = 'postcard-flip-controls';
        postcard.after(flipControls);
        var postcardBack = document.querySelector('.postcard-back');
        var removeFlip = createItemFlip({
          item: postcard, front: stage, back: postcardBack,
          controlsHost: flipControls, label: '1958 Postcard', onChange: function (reversed) {
            releaseLensLock();
            document.querySelector('#postcard-panel .panel-kicker').textContent = reversed ? 'Back · A note from Uncle Silas' : 'Front · Pine Valley in high summer';
          }
        });
        lifecycleSignal.addEventListener('abort', function () {
          removeFlip(); postcard.replaceWith(stage, postcardBack); flipControls.remove();
        });
        function onMagDown(e, src) {
          if (magDragging || stage.closest('[data-flip-face="back"]')) return;
          if (!magEquipped) {
            if (hasItem('magnifying-glass')) equipMagnifier(true);
            else return;
          }
          magSrc = src;
          magDragging = true;
          magLocked = false;
          if (src === 'touch' && e.cancelable) e.preventDefault();
          if (src === 'pointer' && e.pointerId != null) {
            try { stage.setPointerCapture(e.pointerId); } catch (err) {}
          }
          var p = eventPoint(e);
          moveLens(p.x, p.y, src === 'touch');
        }
        function onMagMove(e, src) {
          if (!magEquipped) return;
          if (src === 'touch' && e.cancelable) e.preventDefault();
          var p = eventPoint(e);
          if (magDragging && (!magSrc || magSrc === src)) {
            moveLens(p.x, p.y, src === 'touch');
            return;
          }
          if (!magLocked && !magDragging && src === 'pointer' && e.pointerType === 'mouse' && e.buttons === 0) {
            moveLens(p.x, p.y, false);
          }
        }
        function onMagUp(e, src) {
          if (magSrc && src !== magSrc) return;
          if (magDragging) magLocked = true;
          magDragging = false;
          magSrc = null;
        }
        stage.addEventListener('pointerdown', function (e) { onMagDown(e, 'pointer'); });
        stage.addEventListener('pointermove', function (e) { onMagMove(e, 'pointer'); });
        stage.addEventListener('pointerup', function (e) { onMagUp(e, 'pointer'); });
        stage.addEventListener('pointercancel', function (e) { onMagUp(e, 'pointer'); });
        stage.addEventListener('touchstart', function (e) { onMagDown(e, 'touch'); }, { passive: false });
        stage.addEventListener('touchmove', function (e) { onMagMove(e, 'touch'); }, { passive: false });
        stage.addEventListener('touchend', function (e) { onMagUp(e, 'touch'); }, { passive: false });
        stage.addEventListener('touchcancel', function (e) { onMagUp(e, 'touch'); }, { passive: false });
        document.getElementById('btn-done-inspect').addEventListener('click', function () {
          releaseLensLock();
        });
        document.getElementById('postcard-panel').addEventListener('click', function (e) {
          if (e.target.closest('#postcard-stage') || e.target.closest('#postcard-close') || e.target.closest('#btn-done-inspect')) return;
          releaseLensLock();
        });

        document.getElementById('game-viewport').addEventListener('click', function (e) {
          onPlay();
          if (e.target.closest('#glass-ui-layer')) return;
          var hs = e.target.closest('.hotspot');
          document.querySelectorAll('.hotspot.is-open').forEach(function (h) {
            if (h !== hs) h.classList.remove('is-open');
          });
          if (!hs) return;
          var id = hs.getAttribute('data-hotspot');
          if (hotspotHandlers[id]) { hotspotHandlers[id](); return; }
          if (id === 'mailbox') { openMailbox(); return; }
          if (id === 'padlock') { openPadlock(); return; }
          if (id === 'tool-chest' || id === 'high-shelf' || id === 'glovebox') { openLoot(id); return; }
          if (id === 'breaker-box') { openBreaker(); return; }
          if (id === 'tractor') { openTractor(); return; }
          if (id === 'desk') { openSilasLetter(); return; }
          if (id === 'platform') { openTarp(); return; }
          hs.classList.toggle('is-open');
        });

        // Re-project on any geometry change. `window.resize` alone misses a
        // mobile URL-bar collapse, and the scene box can change without the
        // window changing (art loads, console copy reflows, container queries).
        window.addEventListener('resize', function () { layoutScene(); }, { signal: lifecycleSignal });
        window.addEventListener('orientationchange', function () {
          setTimeout(function () { layoutScene(); }, 120);
        }, { signal: lifecycleSignal });
        if (window.visualViewport) {
          window.visualViewport.addEventListener('resize', function () { layoutScene(); }, { signal: lifecycleSignal });
        }
        if (typeof ResizeObserver === 'function') {
          var sceneBox = document.getElementById('game-viewport');
          if (sceneBox) {
            var sceneObserver = new ResizeObserver(function () { layoutScene(); });
            sceneObserver.observe(sceneBox);
            lifecycleSignal.addEventListener('abort', function () { sceneObserver.disconnect(); });
          }
        }

        // Layout each scene from its real plate dimensions as soon as they exist
        // (T3: the first scene used to be projected from a guessed 1376×768).
        document.querySelectorAll('.background-layer img, .overlay-asset').forEach(function (img) {
          if (img.complete) return;
          img.addEventListener('load', function () { layoutScene(); });
          if (typeof img.decode === 'function') img.decode().then(function () { layoutScene(); }, function () {});
        });
        if (typeof ResizeObserver === 'function') {
          var postcardObserver = new ResizeObserver(function () {
            sizeLensClone();
            // Reproject the active lens in normalized postcard space.
            var lens = document.getElementById('mag-lens');
            if (magPosition && lens.classList.contains('active')) {
              var bounds = document.getElementById('postcard-stage').getBoundingClientRect();
              moveLens(bounds.left + magPosition.x * bounds.width, bounds.top + magPosition.y * bounds.height, false);
            }
          });
          postcardObserver.observe(document.getElementById('postcard-stage'));
          lifecycleSignal.addEventListener('abort', function () { postcardObserver.disconnect(); });
        }
        var photo = document.getElementById('postcard-photo');
        if (photo) photo.addEventListener('load', sizeLensClone);

        document.getElementById('tarp-close').addEventListener('click', function () { setScrim('tarp-modal', false); });
        document.getElementById('tarp-modal').addEventListener('click', function (e) {
          if (e.target.id === 'tarp-modal') setScrim('tarp-modal', false);
        });
        var tarpStage = document.getElementById('tarp-stage');
        var tarpSrc = null;
        function tarpDown(e, src) {
          var knot = e.target.closest('.knot');
          if (!knot) return;
          if (knotSwipe.i >= 0) return;
          if (src === 'touch' && e.cancelable) e.preventDefault();
          tarpSrc = src;
          knotSwipe.i = parseInt(knot.getAttribute('data-knot'), 10);
          knotSwipe.y = eventPoint(e).y;
          if (src === 'pointer' && e.pointerId != null) {
            try { tarpStage.setPointerCapture(e.pointerId); } catch (err) {}
          }
        }
        function tarpMove(e, src) {
          if (knotSwipe.i < 0 || (tarpSrc && src !== tarpSrc)) return;
          if (src === 'touch' && e.cancelable) e.preventDefault();
          if (eventPoint(e).y - knotSwipe.y > 40) {
            untieKnot(knotSwipe.i);
            knotSwipe.i = -1;
            tarpSrc = null;
          }
        }
        function tarpUp(src) {
          if (tarpSrc && src !== tarpSrc) return;
          knotSwipe.i = -1;
          tarpSrc = null;
        }
        tarpStage.addEventListener('pointerdown', function (e) { tarpDown(e, 'pointer'); });
        tarpStage.addEventListener('pointermove', function (e) { tarpMove(e, 'pointer'); });
        tarpStage.addEventListener('pointerup', function () { tarpUp('pointer'); });
        tarpStage.addEventListener('pointercancel', function () { tarpUp('pointer'); });
        tarpStage.addEventListener('touchstart', function (e) { tarpDown(e, 'touch'); }, { passive: false });
        tarpStage.addEventListener('touchmove', function (e) { tarpMove(e, 'touch'); }, { passive: false });
        tarpStage.addEventListener('touchend', function () { tarpUp('touch'); }, { passive: false });
        tarpStage.addEventListener('touchcancel', function () { tarpUp('touch'); }, { passive: false });

        document.querySelectorAll('#tool-dock .tool-slot').forEach(function (el) {
          el.addEventListener('click', function () { setRestoreTool(el.getAttribute('data-tool')); });
        });
        var bay = document.getElementById('restoration-bay');
        function bindRestore(el) {
          if (!el) return;
          el.addEventListener('pointerdown', function (e) { onRestoreDown(e, 'pointer'); });
          el.addEventListener('touchstart', function (e) { onRestoreDown(e, 'touch'); }, { passive: false });
        }
        bindRestore(bay);
        window.addEventListener('pointermove', function (e) {
          if (!restorePainting) return;
          onRestoreMove(e, 'pointer');
        }, { signal: lifecycleSignal });
        window.addEventListener('pointerup', function (e) {
          if (!restorePainting) return;
          onRestoreUp(e, 'pointer');
        }, { signal: lifecycleSignal });
        window.addEventListener('pointercancel', function (e) {
          if (!restorePainting) return;
          onRestoreUp(e, 'pointer');
        }, { signal: lifecycleSignal });
        window.addEventListener('touchmove', function (e) {
          if (!restorePainting) return;
          onRestoreMove(e, 'touch');
        }, { passive: false, signal: lifecycleSignal });
        window.addEventListener('touchend', function (e) {
          if (!restorePainting) return;
          onRestoreUp(e, 'touch');
        }, { passive: false, signal: lifecycleSignal });
        window.addEventListener('touchcancel', function (e) {
          if (!restorePainting) return;
          onRestoreUp(e, 'touch');
        }, { passive: false, signal: lifecycleSignal });

        bindPlayerNameModal();
        on(document.getElementById('btn-step-out'), 'click', function () {
          SoundEngine.unlockContext();
          endArrival();
        });
        on(document.getElementById('arrival-overlay'), 'pointerdown', function () {
          SoundEngine.unlockContext();
          SoundEngine.arrival();
        });
        on(document.getElementById('arrival-overlay'), 'touchstart', function () {
          SoundEngine.unlockContext();
        }, { passive: true });
        on(document.getElementById('btn-pine-valley'), 'click', function () {
          onPlay();
          GameState.act2.unlocked = true;
          saveState();
          switchView('view-main-street');
        });
        bindMenus();
      }

      var NAME_BLOCK = [
        'fuck','shit','bitch','asshole','bastard','cunt','dick','piss','slut','whore',
        'nigger','nigga','faggot','retard','rape','porn','cock','pussy','nazi','fag'
      ];

      function sanitizePlayerName(input) {
        var stripped = String(input == null ? '' : input)
          .replace(/<\/?[^>]+(>|$)/g, '')
          .replace(/[<>]/g, '')
          .replace(/\s+/g, ' ')
          .trim();
        if (stripped.length > 16) stripped = stripped.slice(0, 16).trim();
        var letters = stripped.replace(/[^a-zA-Z0-9]/g, '');
        var lower = stripped.toLowerCase();
        var tokens = lower.split(/[^a-z0-9]+/).filter(Boolean);
        var blocked = tokens.some(function (t) { return NAME_BLOCK.indexOf(t) !== -1; })
          || NAME_BLOCK.indexOf(lower.replace(/[^a-z0-9]/g, '')) !== -1;
        var spam = !letters || letters.length < 2 || (stripped.length >= 3 && letters.length / stripped.length < 0.45);
        if (!stripped || blocked || spam || !/^[a-zA-Z0-9][a-zA-Z0-9 '\-]*$/.test(stripped)) {
          return { name: 'Mechanic', fallback: true };
        }
        return { name: stripped, fallback: false };
      }

      function openPlayerNameModal() {
        var root = document.getElementById('player-name-modal');
        var input = document.getElementById('player-name-input');
        if (!root) return;
        root.classList.add('open');
        root.setAttribute('aria-hidden', 'false');
        if (input) {
          input.value = GameState.playerName || '';
          setTimeout(function () { try { input.focus(); } catch (e) {} }, 80);
        }
      }

      function closePlayerNameModal() {
        var root = document.getElementById('player-name-modal');
        if (!root) return;
        root.classList.remove('open');
        root.setAttribute('aria-hidden', 'true');
      }

      function commitPlayerName(raw, useDefault) {
        onPlay();
        var result = useDefault ? { name: 'Mechanic', fallback: false } : sanitizePlayerName(raw);
        GameState.playerName = result.name;
        saveState();
        closePlayerNameModal();
        if (result.fallback) showToast('Using standard designation');
        if (!GameState.arrivalSeen) startArrival();
        else speakView(GameState.currentView || 'view-exterior');
      }

      function bindPlayerNameModal() {
        var input = document.getElementById('player-name-input');
        document.getElementById('btn-name-confirm').addEventListener('click', function () {
          commitPlayerName(input ? input.value : '', false);
        });
        document.getElementById('btn-name-default').addEventListener('click', function () {
          commitPlayerName('', true);
        });
        if (input) {
          input.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
              e.preventDefault();
              commitPlayerName(input.value, false);
            }
          });
        }
      }

      var spokeRestore50 = false;
      var chapterTimer = null;
      var arrivalRaf = 0;
      var arrivalTimers = [];
      var narrativeTimer = null;
      function clearArrivalTimers() {
        arrivalTimers.forEach(function (id) { clearTimeout(id); });
        arrivalTimers = [];
      }
      var CHAPTERS = {
        'view-exterior>view-outer-barn': 'CHAPTER I: INTO THE SHADOWS',
        'view-outer-barn>view-chamber': 'CHAPTER II: THE CONCEALED VAULT',
        'view-chamber>view-restoration': 'CHAPTER III: AWAKENING THE ATOM'
      };

      function liveName() {
        return GameState.playerName || 'Mechanic';
      }

      function speakLine(body) {
        var el = document.getElementById('narrative-banner');
        if (!el) return;
        var nameEl = el.querySelector('.nar-name');
        var bodyEl = el.querySelector('.nar-body');
        if (nameEl) nameEl.textContent = liveName() + ': ';
        if (bodyEl) bodyEl.textContent = body;
        el.classList.remove('show');
        void el.offsetWidth;
        el.classList.add('show');
      }

      function speakView(viewId) {
        if (viewId === 'view-exterior') {
          speakLine('Silas left the gate locked. He always hid the backup combination near the old clock tower postcard.', 'gate');
        } else if (viewId === 'view-outer-barn') {
          speakLine('Smells like machine oil and ozone. The main power grid in here is dead.', 'barn');
        } else if (viewId === 'view-finale') {
          speakLine("She's purring like she never stopped. Time to go see what Silas was hiding.", 'finale');
        }
      }

      function showChapter(title) {
        var card = document.getElementById('chapter-card');
        var h = document.getElementById('chapter-title');
        if (!card || !h) return;
        h.textContent = title;
        card.classList.add('show');
        card.setAttribute('aria-hidden', 'false');
        if (chapterTimer) clearTimeout(chapterTimer);
        chapterTimer = setTimeout(function () {
          card.classList.remove('show');
          card.setAttribute('aria-hidden', 'true');
          if (typeof FX !== 'undefined' && FX.kick) FX.kick();
        }, 2000);
      }

      function playViewNarrative(prev, next) {
        var title = CHAPTERS[prev + '>' + next];
        if (narrativeTimer) { clearTimeout(narrativeTimer); narrativeTimer = null; }
        if (title) {
          showChapter(title);
          onChapterEnd(title);
          narrativeTimer = setTimeout(function () { speakView(next); }, 2000);
        } else {
          speakView(next);
        }
      }

      function drawPines(ctx, w, h, t) {
        ctx.fillStyle = '#020304';
        ctx.fillRect(0, 0, w, h);
        var sweep = (Math.sin(t * 0.00055) * 0.42 + 0.5) * w;
        var grd = ctx.createRadialGradient(sweep, h * 0.72, 12, sweep, h * 0.72, w * 0.55);
        grd.addColorStop(0, 'rgba(255, 236, 190, 0.22)');
        grd.addColorStop(0.35, 'rgba(180, 160, 90, 0.08)');
        grd.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, w, h);
        var i;
        for (i = 0; i < 18; i++) {
          var x = (i / 18) * w + Math.sin(i * 1.7) * 18;
          var base = h * (0.62 + (i % 3) * 0.05);
          var th = 70 + (i % 5) * 28;
          ctx.fillStyle = i % 2 ? '#07110c' : '#050c09';
          ctx.beginPath();
          ctx.moveTo(x, base - th);
          ctx.lineTo(x + 28 + (i % 4) * 8, base);
          ctx.lineTo(x - 28 - (i % 4) * 8, base);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#05070a';
        ctx.fillRect(0, h * 0.78, w, h * 0.22);
      }

      function runHeadlights() {
        var canvas = document.getElementById('arrival-canvas');
        if (!canvas) return;
        var ctx = canvas.getContext('2d');
        var start = performance.now();
        function frame(now) {
          var ov = document.getElementById('arrival-overlay');
          if (!ov || !ov.classList.contains('open')) return;
          var dpr = Math.min(window.devicePixelRatio || 1, 3);
          var w = canvas.clientWidth || window.innerWidth;
          var h = canvas.clientHeight || window.innerHeight;
          if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
            canvas.width = w * dpr;
            canvas.height = h * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          }
          drawPines(ctx, w, h, now - start);
          arrivalRaf = requestAnimationFrame(frame);
        }
        cancelAnimationFrame(arrivalRaf);
        arrivalRaf = requestAnimationFrame(frame);
      }

      function startArrival() {
        var ov = document.getElementById('arrival-overlay');
        if (!ov) return;
        ov.classList.add('open');
        ov.setAttribute('aria-hidden', 'false');
        ov.querySelectorAll('.arrival-line').forEach(function (el) { el.classList.remove('in'); });
        var btn = document.getElementById('btn-step-out');
        if (btn) btn.classList.remove('ready');
        runHeadlights();
        SoundEngine.unlockContext();
        SoundEngine.arrival();
        clearArrivalTimers();
        var lines = ov.querySelectorAll('.arrival-line');
        lines.forEach(function (el, i) {
          arrivalTimers.push(setTimeout(function () { el.classList.add('in'); }, 500 + i * 1100));
        });
        arrivalTimers.push(setTimeout(function () {
          if (btn) btn.classList.add('ready');
        }, 4800));
      }

      function endArrival() {
        onPlay();
        GameState.arrivalSeen = true;
        saveState();
        SoundEngine.stopArrival();
        cancelAnimationFrame(arrivalRaf);
        arrivalRaf = 0;
        clearArrivalTimers();
        var ov = document.getElementById('arrival-overlay');
        if (ov) {
          ov.classList.remove('open');
          ov.setAttribute('aria-hidden', 'true');
        }
        SoundEngine.setAmbience(GameState.currentView || 'view-exterior');
        speakView(GameState.currentView || 'view-exterior');
        onChapterEnd('arrival');
        FX.kick();
      }

      function syncSettingsUI() {
        var audioBtn = document.getElementById('btn-settings-audio');
        if (audioBtn) audioBtn.textContent = SoundEngine.muted ? 'Off' : 'On';
        var vol = document.getElementById('settings-volume');
        if (vol) vol.value = String(Math.round((GameState.settings.volume ?? 0.42) * 100));
        var subBtn = document.getElementById('btn-settings-subtitles');
        if (subBtn) subBtn.textContent = GameState.settings.subtitles ? 'On' : 'Off';
        rootEl.classList.toggle('subtitles-off', !GameState.settings.subtitles);
        var cs = document.getElementById('settings-callsign');
        if (cs) cs.value = GameState.playerName || 'Mechanic';
      }

      function renderChapterSelect() {
        var host = document.getElementById('chapter-list');
        if (!host) return;
        var u = GameState.unlockedStates;
        var a2 = GameState.act2.unlockedStates;
        var chapters = [
          { view: 'view-exterior', label: 'Act I · Barn Gate', unlocked: true },
          { view: 'view-outer-barn', label: 'Act I · Chapter I: Outer Barn', unlocked: u.padlockUnlocked },
          { view: 'view-chamber', label: 'Act I · Chapter II: Zen Chamber', unlocked: u.floorOpened },
          { view: 'view-restoration', label: 'Act I · Chapter III: Restoration Bay', unlocked: u.tarpRemoved },
          { view: 'view-main-street', label: 'Act II · Chapter I: Pine Valley', unlocked: GameState.act2.unlocked },
          { view: 'view-archive', label: 'Act II · Chapter II: Town Archive', unlocked: GameState.act2.unlocked && (a2.ledgerFound || a2.archiveUnlocked) },
          { view: 'view-silas-cabin', label: "Act II · Chapter III: Silas's Cabin", unlocked: a2.cabinUnlocked },
        ];
        host.innerHTML = '';
        chapters.forEach(function (ch) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'brc-chapter-item';
          btn.disabled = !ch.unlocked;
          btn.innerHTML = '<span>' + ch.label + '</span><span>' + (ch.unlocked ? 'Play' : 'Locked') + '</span>';
          if (ch.unlocked) {
            btn.addEventListener('click', function () {
              setScrim('chapter-modal', false);
              setScrim('title-menu-modal', false);
              setScrim('pause-menu-modal', false);
              switchView(ch.view);
            }, { signal: lifecycleSignal });
          }
          host.appendChild(btn);
        });
      }

      function renderGallery() {
        var host = document.getElementById('gallery-grid');
        if (!host) return;
        var cards = [
          { title: 'Apex Atom (Dirty)', src: '/experiences/barn-road-chronicles/game/assets/vehicles/apex-atom-dirty.webp', unlocked: GameState.unlockedStates.tarpRemoved },
          { title: 'Apex Atom (Restored)', src: '/experiences/barn-road-chronicles/game/assets/vehicles/apex-atom-clean.webp', unlocked: GameState.unlockedStates.carRestored },
          { title: 'Apex Atom (Painted)', src: '/experiences/barn-road-chronicles/game/assets/vehicles/apex-atom-paint.webp', unlocked: GameState.unlockedStates.carRestored },
          { title: '1958 Postcard', src: '/experiences/barn-road-chronicles/game/assets/ui/postcard-1958.jpg', unlocked: hasItem('postcard-1958') },
        ];
        host.innerHTML = '';
        cards.forEach(function (c) {
          var el = document.createElement('div');
          el.className = 'brc-gallery-card';
          if (c.unlocked) {
            el.innerHTML = '<img src="' + c.src + '" alt="' + c.title + '" loading="lazy" /><span>' + c.title + '</span>';
          } else {
            el.innerHTML = '<span>Locked · ' + c.title + '</span>';
          }
          host.appendChild(el);
        });
      }

      function openTitleMenu() {
        var cont = document.getElementById('btn-title-continue');
        if (cont) cont.style.display = hasSavedSession ? 'block' : 'none';
        setScrim('title-menu-modal', true);
      }

      function bindMenus() {
        on(document.getElementById('btn-menu'), 'click', function () {
          setScrim('pause-menu-modal', true);
        });
        on(document.getElementById('pause-close'), 'click', function () { setScrim('pause-menu-modal', false); });
        on(document.getElementById('btn-pause-resume'), 'click', function () { setScrim('pause-menu-modal', false); });
        on(document.getElementById('btn-pause-chapters'), 'click', function () {
          setScrim('pause-menu-modal', false);
          renderChapterSelect();
          setScrim('chapter-modal', true);
        });
        on(document.getElementById('btn-pause-gallery'), 'click', function () {
          setScrim('pause-menu-modal', false);
          renderGallery();
          setScrim('gallery-modal', true);
        });
        on(document.getElementById('btn-pause-settings'), 'click', function () {
          setScrim('pause-menu-modal', false);
          syncSettingsUI();
          setScrim('settings-modal', true);
        });
        on(document.getElementById('btn-pause-quit'), 'click', function () {
          saveState();
          setScrim('pause-menu-modal', false);
          openTitleMenu();
        });
        on(document.getElementById('btn-pause-reset'), 'click', function () {
          setScrim('pause-menu-modal', false);
          setModal(true);
        });

        on(document.getElementById('btn-title-continue'), 'click', function () {
          setScrim('title-menu-modal', false);
        });
        on(document.getElementById('btn-title-new'), 'click', function () {
          setScrim('title-menu-modal', false);
          resetState();
          openPlayerNameModal();
        });
        on(document.getElementById('btn-title-chapters'), 'click', function () {
          renderChapterSelect();
          setScrim('chapter-modal', true);
        });
        on(document.getElementById('btn-title-gallery'), 'click', function () {
          renderGallery();
          setScrim('gallery-modal', true);
        });
        on(document.getElementById('btn-title-settings'), 'click', function () {
          syncSettingsUI();
          setScrim('settings-modal', true);
        });
        on(document.getElementById('btn-title-credits'), 'click', function () {
          setScrim('credits-modal', true);
        });

        on(document.getElementById('settings-close'), 'click', function () { setScrim('settings-modal', false); });
        on(document.getElementById('chapter-close'), 'click', function () { setScrim('chapter-modal', false); });
        on(document.getElementById('gallery-close'), 'click', function () { setScrim('gallery-modal', false); });
        on(document.getElementById('credits-close'), 'click', function () { setScrim('credits-modal', false); });

        on(document.getElementById('btn-settings-audio'), 'click', function () {
          SoundEngine.toggleMute();
          syncSettingsUI();
        });
        on(document.getElementById('settings-volume'), 'input', function (e) {
          var v = Math.max(0, Math.min(1, Number(e.target.value) / 100));
          GameState.settings.volume = v;
          saveState();
          if (SoundEngine.master && SoundEngine.ctx && !SoundEngine.muted) {
            SoundEngine.master.gain.setTargetAtTime(v, SoundEngine.ctx.currentTime, 0.02);
          }
        });
        on(document.getElementById('btn-settings-subtitles'), 'click', function () {
          GameState.settings.subtitles = !GameState.settings.subtitles;
          saveState();
          syncSettingsUI();
        });
        on(document.getElementById('btn-settings-save-name'), 'click', function () {
          var cs = document.getElementById('settings-callsign');
          var res = sanitizePlayerName(cs ? cs.value : '');
          GameState.playerName = res.name;
          saveState();
          syncSettingsUI();
          showToast('Call sign updated');
        });
        on(document.getElementById('btn-settings-reset'), 'click', function () {
          setScrim('settings-modal', false);
          setModal(true);
        });
      }

      function init() {
        registerAct2({
          registerView: function (id, meta, ch) {
            if (VIEWS.indexOf(id) === -1) VIEWS.push(id);
            VIEW_META[id] = meta;
            if (ch) Object.assign(CHAPTERS, ch);
          },
          registerHotspotHandler: function (id, fn) { hotspotHandlers[id] = fn; },
          registerItemIcons: function (icons) { Object.assign(ITEM_ICONS, icons); },
          registerLootSpecs: function (specs) { Object.assign(BARN_LOOT, specs); },
          registerClueProvider: function (viewIds, fn) {
            viewIds.forEach(function (v) { clueProviders[v] = fn; });
          },
          setAmbienceHook: function (viewId, fn) { ambienceHooks[viewId] = fn; },
          getState: function () { return GameState; },
          hasItem: hasItem,
          addItem: addItem,
          removeItem: removeItem,
          saveState: saveState,
          renderInventory: renderInventory,
          syncWorld: syncWorld,
          switchView: switchView,
          openLoot: openLoot,
          showNotice: showNotice,
          showToast: showToast,
          pickupToast: pickupToast,
          speakLine: speakLine,
          playUnlockSound: playUnlockSound,
          playTick: playTick,
          soundRain: function () {
            var ctx = SoundEngine.resume();
            if (ctx && SoundEngine._amb) SoundEngine._softRain(ctx, SoundEngine._amb);
          },
          soundHum: function (lvl) {
            var ctx = SoundEngine.resume();
            if (ctx && SoundEngine._amb) SoundEngine._softHum(ctx, SoundEngine._amb, lvl || 0.02);
          },
        });
        loadState();
        SoundEngine.loadMute();
        syncSettingsUI();
        bind();
        FX.init();
        renderAll();
        if (!GameState.playerName) openPlayerNameModal();
        else if (!GameState.arrivalSeen) startArrival();
        else SoundEngine.setAmbience(GameState.currentView);
      }

      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
      else init();

      var brcController = {
        getState: function () { return GameState; },
        pendingRewardClue: false,
        switchView: switchView,
        saveState: saveState,
        resetState: resetState,
        showLetter: showLetter,
        hideLetter: hideLetter,
        sanitizePlayerName: sanitizePlayerName,
        layoutScene: layoutScene,
        openBreaker: openBreaker,
        openTractor: openTractor,
        revealRewardClue: revealRewardClue,
        setRuntimePaused: function (paused) {
          var next = Boolean(paused);
          if (runtimePaused === next) return;
          runtimePaused = next;
          rootEl.classList.toggle('runtime-paused', next);
          // The veil is presentational only: mirror it onto an attribute so CSS
          // and tests can distinguish "paused by a live controller" from a
          // stale class left on a controller that has already been destroyed.
          if (next) rootEl.setAttribute('data-runtime-paused', 'true');
          else rootEl.removeAttribute('data-runtime-paused');
          if (next) {
            pauseRuntimeTimers();
            if (FX.raf) cancelAnimationFrame(FX.raf);
            FX.raf = 0;
            if (arrivalRaf) cancelAnimationFrame(arrivalRaf);
            arrivalRaf = 0;
            SoundEngine.pauseForRuntime();
          } else {
            resumeRuntimeTimers();
            SoundEngine.resumeAfterRuntime();
            if (document.getElementById('arrival-overlay')?.classList.contains('open')) runHeadlights();
            if (brcController.pendingRewardClue) {
              brcController.pendingRewardClue = false;
              brcController.revealRewardClue();
            }
            FX.kick();
          }
        },
        destroy: function () {
          runtimePaused = false;
          rootEl.removeAttribute('data-runtime-paused');
          rootEl.classList.remove('runtime-paused');
          lifecycleAbort.abort();
          if (FX.raf) { cancelAnimationFrame(FX.raf); FX.raf = 0; }
          FX.paused = true;
          if (arrivalRaf) { cancelAnimationFrame(arrivalRaf); arrivalRaf = 0; }
          if (SoundEngine.ctx && SoundEngine.ctx.state !== 'closed') {
            try { SoundEngine.ctx.close(); } catch (e) {}
            SoundEngine.ctx = null;
          }
          runtimeTimerRecords.forEach(function (record) {
            record.cancelled = true;
            if (record.nativeId !== null) nativeClearTimeout(record.nativeId);
          });
          runtimeTimerRecords.clear();
          if (import.meta.env.DEV && window.BRC === brcController) delete window.BRC;
        }
      };

      if (import.meta.env.DEV) window.BRC = brcController;
      return brcController;
    })();
}
import { AdSlot } from '../../components/AdSlot';
import { useCallback, useEffect, useId, useRef, useState, type PropsWithChildren, type ReactNode } from 'react';
import { useT } from '../../i18n/useT';
import { releaseLandscapeLock, requestLandscapeLock, requestOrientationLock } from '../../lib/landscapeLock';
import './experienceStage.css';

/** Best-effort read of the device's current orientation; defaults to portrait. */
function detectOrientation(): 'portrait' | 'landscape' {
  try {
    const type = typeof screen !== 'undefined' ? screen.orientation?.type : undefined;
    if (type) return type.startsWith('landscape') ? 'landscape' : 'portrait';
  } catch { /* best effort */ }
  try {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(orientation: landscape)').matches ? 'landscape' : 'portrait';
    }
  } catch { /* best effort */ }
  return 'portrait';
}

export interface ExperienceStageProps {
  title: string;
  slug: string;
  preview?: boolean;
  previewCard?: ReactNode;
  /**
   * Below-stage banner policy while the stage owns the viewport. `hidden` drops
   * the rail entirely, mirroring `fullscreenBanner: 'hidden'` on the Arcade
   * stage (Solitaire); the normal on-page slot is unaffected.
   */
  fullscreenBanner?: 'reserved' | 'hidden';
  /**
   * Asks for a landscape lock while immersive, using the experience's own stored
   * preference. A no-op where the platform cannot lock (iOS Safari, desktop).
   */
  landscapeLock?: boolean;
  /**
   * Immersive chrome. `toolbar` (default) keeps the full control strip above
   * the game. `corner-menu` folds that strip into one corner trigger while a
   * short landscape viewport is immersive, so the game owns the whole screen
   * and there is no second header. Portrait and every other viewport keep the
   * strip. Only the Experiences that opt in are affected.
   */
  chrome?: 'toolbar' | 'corner-menu';
}

/** Presentation only: never remounts the game or owns its saves/audio/ad lifecycle. */
export function ExperienceStage({ title, slug, preview = false, previewCard, fullscreenBanner = 'reserved', landscapeLock = false, chrome = 'toolbar', children }: PropsWithChildren<ExperienceStageProps>) {
  const { t } = useT();
  const stage = useRef<HTMLDivElement>(null);
  const enter = useRef<HTMLButtonElement>(null);
  const exit = useRef<HTMLButtonElement>(null);
  const helpButton = useRef<HTMLButtonElement>(null);
  const actionsId = useId();
  const [active, setActive] = useState(false);
  const [native, setNative] = useState(false);
  const [help, setHelp] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const helpRef = useRef(false); helpRef.current = help;
  const [notice, setNotice] = useState(false);
  const [orientationNotice, setOrientationNotice] = useState(false);
  const [supported, setSupported] = useState(false);
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>(() => detectOrientation());
  /**
   * Every exit path runs this: the orientation lock releases synchronously
   * first (the stuck-sideways state is the dangerous one), then the native
   * fullscreen exit is attempted. Best-effort everywhere — iOS Safari has no
   * orientation API and desktop can reject the fullscreen request — and it
   * never throws, so callers can run it from render-commit and unload hooks.
   * Resolves `false` when a native fullscreen exit actually failed.
   */
  const releaseViewportTraps = useCallback(async (): Promise<boolean> => {
    try { screen.orientation?.unlock?.(); } catch { /* best effort */ }
    try { releaseLandscapeLock(); } catch { /* best effort */ }
    if (document.fullscreenElement === stage.current) {
      try { await document.exitFullscreen(); } catch { return false; }
    }
    return true;
  }, []);
  useEffect(() => {
    const host = stage.current;
    const legacy = () => setActive(true);
    host?.addEventListener('experience-request-immersive', legacy);
    setSupported(Boolean(document.fullscreenEnabled && stage.current?.requestFullscreen));
    const changed = () => setNative(document.fullscreenElement === stage.current);
    document.addEventListener('fullscreenchange', changed);
    return () => { document.removeEventListener('fullscreenchange', changed); host?.removeEventListener('experience-request-immersive', legacy); };
  }, []);
  useEffect(() => {
    // Let a child engine pause audio and show its menu when the shared stage
    // gates play. State stays mounted so Play can resume the same session.
    window.dispatchEvent(new CustomEvent('nocharge:experience-stage-active', { detail: { slug, active } }));
    return () => {
      window.dispatchEvent(new CustomEvent('nocharge:experience-stage-active', { detail: { slug, active: false } }));
    };
  }, [active, slug]);
  // Landscape: the ported controller redirects its own fullscreen button into
  // this shared stage, so it never reached its orientation lock. Ask for the
  // lock here instead, and re-ask after native fullscreen changes (Android only
  // honours lock() in fullscreen). Everything else resolves as a no-op.
  // Release the viewport traps on every way out of the experience, not just
  // the Exit button: unload, backgrounding, and browser/SPA Back. Listeners
  // exist only while immersive so nothing fires outside a session.
  useEffect(() => {
    if (!active) return undefined;
    const onPageHide = () => { void releaseViewportTraps(); };
    const onVisibilityChange = () => { if (document.hidden) void releaseViewportTraps(); };
    const onPopState = () => { void releaseViewportTraps(); setActive(false); };
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('popstate', onPopState, true);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('popstate', onPopState, true);
    };
  }, [active, releaseViewportTraps]);
  // Keep the toolbar toggle honest about the real device orientation.
  useEffect(() => {
    if (!active) return undefined;
    const sync = () => setOrientation(detectOrientation());
    sync();
    const orientationApi = typeof screen !== 'undefined' ? screen.orientation : undefined;
    orientationApi?.addEventListener?.('change', sync);
    window.addEventListener('orientationchange', sync);
    return () => {
      orientationApi?.removeEventListener?.('change', sync);
      window.removeEventListener('orientationchange', sync);
    };
  }, [active]);
  // Corner-menu chrome applies only to a short landscape immersive viewport,
  // the same window the Shattered Foil board is laid out for. Portrait never
  // folds the strip, so the phone-frame controls stay exactly as before.
  useEffect(() => {
    if (!active || chrome !== 'corner-menu' || typeof window.matchMedia !== 'function') {
      setCompact(false);
      return undefined;
    }
    const query = window.matchMedia('(orientation: landscape) and (max-height: 620px)');
    const sync = () => setCompact(query.matches);
    sync();
    query.addEventListener?.('change', sync);
    return () => query.removeEventListener?.('change', sync);
  }, [active, chrome]);
  const corner = active && chrome === 'corner-menu' && compact;
  useEffect(() => {
    // Leaving the corner state (or the stage) always closes the menu and its help.
    if (!corner) { setMenuOpen(false); setHelp(false); }
  }, [corner]);
  const toggleMenu = () => {
    if (menuOpen) setHelp(false);
    setMenuOpen(!menuOpen);
  };
  useEffect(() => {
    if (!active || !landscapeLock) return undefined;
    const attempt = () => { if (document.fullscreenElement === stage.current) void requestLandscapeLock(); };
    attempt();
    document.addEventListener('fullscreenchange', attempt);
    return () => {
      document.removeEventListener('fullscreenchange', attempt);
      releaseLandscapeLock();
    };
  }, [active, landscapeLock]);

  useEffect(() => {
    if (!active || !stage.current) return;
    const host = stage.current;
    const x = window.scrollX, y = window.scrollY;
    const overflow = document.documentElement.style.overflow;
    const previous = document.documentElement.dataset.experienceImmersive;
    document.documentElement.style.overflow = 'hidden';
    document.documentElement.dataset.experienceImmersive = slug;
    // Inert only siblings along the ancestry path, never the live game itself.
    const siblings: Array<{ element: HTMLElement; inert: boolean }> = [];
    let node: HTMLElement = host;
    while (node.parentElement && node !== document.body) {
      for (const sibling of node.parentElement.children) if (sibling !== node && sibling instanceof HTMLElement) {
        siblings.push({ element: sibling, inert: sibling.inert }); sibling.inert = true;
      }
      node = node.parentElement;
    }
    exit.current?.focus({ preventScroll: true });
    window.dispatchEvent(new Event('resize'));
    const keydown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === 'Escape') {
        // Browser Escape exits native fullscreen first; leave immersive mode intact.
        if (document.fullscreenElement === host) return;
        if (helpRef.current) { event.preventDefault(); setHelp(false); helpButton.current?.focus(); return; }
        if ([...host.querySelectorAll<HTMLElement>('.modal-overlay.open, [role="dialog"], .scrim[aria-hidden="false"]')].some(element => element.getClientRects().length && getComputedStyle(element).visibility !== 'hidden' && !element.closest('[aria-hidden="true"]'))) return;
        event.preventDefault(); setActive(false);
      }
      if (event.key === 'Tab') {
        const focusable = [...host.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea, [tabindex]')]
          .filter(element => element.tabIndex >= 0 && !element.matches(':disabled') && element.getClientRects().length && !element.closest('[inert]'));
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (!host.contains(document.activeElement)) { event.preventDefault(); first?.focus(); }
        else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    window.addEventListener('keydown', keydown, true);
    return () => {
      void releaseViewportTraps();
      window.removeEventListener('keydown', keydown, true);
      for (const sibling of siblings) sibling.element.inert = sibling.inert;
      document.documentElement.style.overflow = overflow;
      if (previous === undefined) delete document.documentElement.dataset.experienceImmersive;
      else document.documentElement.dataset.experienceImmersive = previous;
      window.scrollTo(x, y);
      window.dispatchEvent(new Event('resize'));
      enter.current?.focus({ preventScroll: true });
    };
  }, [active, slug, releaseViewportTraps]);
  useEffect(() => {
    if (!active) return;
    const host = stage.current;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        // Native fullscreen and pinch zoom use CSS dynamic viewport sizing.
        // At normal scale, VisualViewport also tracks mobile keyboard/chrome.
        const viewport = window.visualViewport;
        if (host && viewport && viewport.scale === 1 && !document.fullscreenElement) {
          host.style.setProperty('--experience-viewport-height', `${viewport.height}px`);
        } else host?.style.removeProperty('--experience-viewport-height');
      });
    };
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    document.addEventListener('visibilitychange', measure);
    document.addEventListener('fullscreenchange', measure);
    window.visualViewport?.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
      document.removeEventListener('visibilitychange', measure);
      document.removeEventListener('fullscreenchange', measure);
      window.visualViewport?.removeEventListener('resize', measure);
      host?.style.removeProperty('--experience-viewport-height');
    };
  }, [active]);
  // Orientation toggle: switches the stage between landscape and portrait.
  // Android only honours orientation locks in fullscreen, so asking for
  // landscape enters fullscreen first when supported — the visitor never has
  // to guess through a separate button. Any failure (no API, a rejected lock,
  // a rejected fullscreen request) runs the safe fallback — a guarded
  // unlock() — plus a visible status, never a silent no-op. The stage stays
  // open either way; the Exit control remains the way out.
  const toggleOrientation = useCallback(async () => {
    const target = orientation === 'landscape' ? 'portrait' : 'landscape';
    setOrientationNotice(false);
    let outcome = await requestOrientationLock(target);
    if (outcome !== 'locked' && target === 'landscape' && supported && document.fullscreenElement !== stage.current) {
      // Entering fullscreen inside the same gesture is what makes the lock
      // legal on Android — no separate button to discover.
      try {
        await stage.current?.requestFullscreen();
        setNotice(false);
        outcome = await requestOrientationLock('landscape');
      } catch { /* fall through to the safe fallback below */ }
    }
    if (outcome !== 'locked') {
      try { screen.orientation?.unlock?.(); } catch { /* best effort */ }
      try { releaseLandscapeLock(); } catch { /* best effort */ }
      setOrientationNotice(true);
    } else {
      setNotice(false);
    }
    setOrientation(detectOrientation());
    window.dispatchEvent(new Event('resize'));
  }, [orientation, supported]);
  // Full screen / Exit full screen. Exiting is a trap-release path: it runs
  // the shared helper so the orientation lock and native fullscreen both go,
  // never fullscreen alone. Entering only asks for fullscreen.
  const toggleFullscreen = useCallback(async () => {
    if (document.fullscreenElement === stage.current) {
      const released = await releaseViewportTraps();
      setNotice(!released);
      setOrientationNotice(false);
      window.dispatchEvent(new Event('resize'));
      return;
    }
    try {
      await stage.current?.requestFullscreen();
      setNotice(false);
    } catch { setNotice(true); }
  }, [releaseViewportTraps]);
  // One-tap exit from immersive (and landscape/fullscreen) mode. Both
  // platform calls are best-effort — iOS Safari has no orientation lock and
  // desktop can reject the request — and neither may trap the visitor:
  // the stage always closes, whatever the browser does with them.
  const leave = async () => {
    const released = await releaseViewportTraps();
    if (!released) setNotice(true);
    setOrientationNotice(false);
    setHelp(false); setActive(false);
  };
  // `active` is the expanded, viewport-owning state — the Experience equivalent
  // of the Arcade fullscreen stage, and the state the banner policy applies to.
  const showBannerRail = !(active && fullscreenBanner === 'hidden');
  return <div ref={stage} className="experience-stage" data-experience-stage={slug} data-immersive={active ? 'on' : 'off'} data-preview={!active && preview ? 'true' : undefined} data-experience-fullscreen-banner={fullscreenBanner} data-experience-landscape-lock={landscapeLock ? 'true' : undefined} data-immersive-chrome={corner ? 'corner-menu' : undefined} data-menu-open={corner && menuOpen ? 'true' : undefined} aria-label={title} role={active ? 'dialog' : 'region'} aria-modal={active ? true : undefined}>
    <div className="experience-stage__toolbar">
      <strong>{title}</strong>
      {corner && <button type="button" className="button experience-stage__menu-trigger" aria-expanded={menuOpen} aria-controls={actionsId} onClick={toggleMenu}>{t('experience.stage.menu')}</button>}
      <div id={actionsId} className="experience-stage__actions" hidden={corner && !menuOpen}>
        {!active ? <button ref={enter} aria-pressed={false} type="button" className="button experience-stage__play-cta" onClick={() => { setNotice(false); setOrientationNotice(false); setActive(true); }}>{t('experience.stage.enter')}</button>
          : <button ref={exit} aria-pressed={true} type="button" className="button button--secondary" onClick={() => void leave()}>{t('experience.stage.exit')}</button>}
        {active && <button type="button" className="button button--secondary experience-stage__orientation" aria-pressed={orientation === 'landscape'} title={t(orientation === 'landscape' ? 'experience.stage.portraitTitle' : 'experience.stage.landscapeTitle')} onClick={() => void toggleOrientation()}><span aria-hidden="true">📱 </span>{t(orientation === 'landscape' ? 'experience.stage.portrait' : 'experience.stage.landscape')}</button>}
        {active && supported && <button type="button" className="button button--secondary" aria-pressed={native} onClick={() => void toggleFullscreen()}>{t(native ? 'arcade.fullscreen.exit' : 'arcade.fullscreen.enter')}</button>}
        <button ref={helpButton} type="button" className="button button--secondary" aria-expanded={help} onClick={() => setHelp(value => !value)}>{t('experience.stage.help')}</button>
      </div>
    </div>
    {notice && <p className="experience-stage__notice" role="status">{t('experience.stage.unavailable')}</p>}
    {orientationNotice && <p className="experience-stage__notice" role="status">{t('experience.stage.orientationFallback')}</p>}
    {help && <div className="experience-stage__help" role="region" aria-label={t('experience.stage.help')}>
      <p>{t('experience.stage.instructions')}</p>
      <button className="button button--secondary" type="button" onClick={() => { setHelp(false); helpButton.current?.focus(); }}>{t('experience.stage.closeHelp')}</button>
    </div>}
    {!active && previewCard}
    <div className="experience-stage__surface" hidden={!active && !preview} data-preview={!active && preview ? 'true' : undefined} ref={node => { if (node) node.inert = !active; }} aria-hidden={!active}>{children}</div>
    {/* One persistent slot inside the native fullscreen target, never over play.
        An experience that declares `fullscreenBanner: 'hidden'` unmounts the rail
        while immersive (Solitaire's rule), so no creative stays mounted behind a
        hidden box. */}
    {showBannerRail && <div className="experience-stage__advertising" data-experience-banner-strip data-experience-banner-policy={fullscreenBanner}>
      <AdSlot slotId="experience-detail-after-interaction" />
    </div>}
  </div>;
}

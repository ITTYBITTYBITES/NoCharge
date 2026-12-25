import { AdSlot } from '../../components/AdSlot';
import { useEffect, useRef, useState, type PropsWithChildren, type ReactNode } from 'react';
import { useT } from '../../i18n/useT';
import { releaseLandscapeLock, requestLandscapeLock } from '../../lib/landscapeLock';
import './experienceStage.css';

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
}

/** Presentation only: never remounts the game or owns its saves/audio/ad lifecycle. */
export function ExperienceStage({ title, slug, preview = false, previewCard, fullscreenBanner = 'reserved', landscapeLock = false, children }: PropsWithChildren<ExperienceStageProps>) {
  const { t } = useT();
  const stage = useRef<HTMLDivElement>(null);
  const enter = useRef<HTMLButtonElement>(null);
  const exit = useRef<HTMLButtonElement>(null);
  const helpButton = useRef<HTMLButtonElement>(null);
  const [active, setActive] = useState(false);
  const [native, setNative] = useState(false);
  const [help, setHelp] = useState(false);
  const helpRef = useRef(false); helpRef.current = help;
  const [notice, setNotice] = useState(false);
  const [supported, setSupported] = useState(false);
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
  useEffect(() => {
    if (!active || !landscapeLock) return undefined;
    const attempt = () => { void requestLandscapeLock(); };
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
      window.removeEventListener('keydown', keydown, true);
      for (const sibling of siblings) sibling.element.inert = sibling.inert;
      document.documentElement.style.overflow = overflow;
      if (previous === undefined) delete document.documentElement.dataset.experienceImmersive;
      else document.documentElement.dataset.experienceImmersive = previous;
      window.scrollTo(x, y);
      window.dispatchEvent(new Event('resize'));
      enter.current?.focus({ preventScroll: true });
    };
  }, [active, slug]);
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
  // One-tap exit from immersive (and landscape/fullscreen) mode. Both
  // platform calls are best-effort — iOS Safari has no orientation lock and
  // desktop can reject the request — and neither may trap the visitor:
  // the stage always closes, whatever the browser does with them.
  const leave = async () => {
    try { await screen.orientation?.unlock?.(); } catch { /* best effort */ }
    if (document.fullscreenElement === stage.current) {
      try { await document.exitFullscreen(); } catch { setNotice(true); }
    }
    setHelp(false); setActive(false);
  };
  // `active` is the expanded, viewport-owning state — the Experience equivalent
  // of the Arcade fullscreen stage, and the state the banner policy applies to.
  const showBannerRail = !(active && fullscreenBanner === 'hidden');
  return <div ref={stage} className="experience-stage" data-experience-stage={slug} data-immersive={active ? 'on' : 'off'} data-preview={!active && preview ? 'true' : undefined} data-experience-fullscreen-banner={fullscreenBanner} data-experience-landscape-lock={landscapeLock ? 'true' : undefined} aria-label={title} role={active ? 'dialog' : 'region'} aria-modal={active ? true : undefined}>
    <div className="experience-stage__toolbar">
      <strong>{title}</strong>
      <div className="experience-stage__actions">
        {!active ? <button ref={enter} aria-pressed={false} type="button" className="button experience-stage__play-cta" onClick={() => { setNotice(false); setActive(true); }}>{t('experience.stage.enter')}</button>
          : <button ref={exit} aria-pressed={true} type="button" className="button button--secondary" onClick={() => void leave()}>{t('experience.stage.exit')}</button>}
        {active && supported && <button type="button" className="button button--secondary" aria-pressed={native} onClick={async () => {
          try {
            if (document.fullscreenElement === stage.current) await document.exitFullscreen();
            else await stage.current?.requestFullscreen();
            setNotice(false);
          } catch { setNotice(true); }
        }}>{t(native ? 'arcade.fullscreen.exit' : 'arcade.fullscreen.enter')}</button>}
        <button ref={helpButton} type="button" className="button button--secondary" aria-expanded={help} onClick={() => setHelp(value => !value)}>{t('experience.stage.help')}</button>
      </div>
    </div>
    {notice && <p className="experience-stage__notice" role="status">{t('experience.stage.unavailable')}</p>}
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

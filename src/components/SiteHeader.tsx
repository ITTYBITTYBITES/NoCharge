import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { NavLink } from 'react-router';
import { primaryNavigation } from '../siteNavigation';
import { useTheme } from '../theme/ThemeProvider';
import { useSeasonalTheme } from '../theme/SeasonalThemeProvider';
import type { SeasonalPreference } from '../theme/holidayCalendar';
import { useT } from '../i18n/useT';
import { Brand } from './Brand';
import { CloseIcon, DarkThemeIcon, LightThemeIcon, MenuIcon, SearchIcon, SystemThemeIcon } from './Icons';

const SearchDialog = lazy(() => import('./SearchDialog').then(({ SearchDialog: Dialog }) => ({ default: Dialog })));

function NavigationLinks({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useT();
  return <>
    {primaryNavigation.map((item) => (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.to === '/'}
        className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}
        onClick={onNavigate}
      >
        {t(item.labelKey)}
      </NavLink>
    ))}
  </>;
}

function ThemeControl() {
  const { ready, preference, setPreference } = useTheme();
  const { t } = useT();
  const label = t(`theme.option.${preference}`);
  const Icon = preference === 'system' ? SystemThemeIcon : preference === 'light' ? LightThemeIcon : DarkThemeIcon;

  return (
    <div className="theme-control" title={t('theme.title', { label })}>
      <Icon className="theme-control__icon" />
      <span className="theme-control__value" aria-hidden="true">{label}</span>
      <select
        disabled={!ready}
        aria-label={t('theme.label')}
        aria-describedby="theme-control-help"
        value={preference}
        onChange={(event) => setPreference(event.target.value as 'system' | 'light' | 'dark')}
      >
        <option value="system">{t('theme.option.system')}</option>
        <option value="light">{t('theme.option.light')}</option>
        <option value="dark">{t('theme.option.dark')}</option>
      </select>
      <span className="sr-only" id="theme-control-help">{t('theme.help')}</span>
    </div>
  );
}

function SeasonalControl() {
  const { ready, preference, activeEvent, isPreview, setPreference } = useSeasonalTheme();
  const { t } = useT();
  const label = activeEvent?.label ?? t(preference === 'auto' ? 'seasonal.value.auto' : 'seasonal.value.standard');
  const title = activeEvent
    ? t(isPreview ? 'seasonal.title.activePreview' : 'seasonal.title.active', { name: activeEvent.name })
    : t(preference === 'auto' ? 'seasonal.title.auto' : 'seasonal.title.standard');
  const description = activeEvent
    ? t('seasonal.description.active', { name: activeEvent.name })
    : t(preference === 'auto' ? 'seasonal.description.auto' : 'seasonal.description.standard');

  return (
    <div className="seasonal-control" title={title} data-active={activeEvent ? 'true' : 'false'}>
      <span className="seasonal-control__mark" aria-hidden="true" />
      <span className="seasonal-control__value" aria-hidden="true">{label}</span>
      <select
        disabled={!ready}
        aria-label={t('seasonal.label')}
        aria-describedby="seasonal-control-help seasonal-control-status"
        value={preference}
        onChange={(event) => setPreference(event.target.value as SeasonalPreference)}
      >
        <option value="auto">{t('seasonal.option.auto')}</option>
        <option value="standard">{t('seasonal.option.standard')}</option>
      </select>
      <span className="sr-only" id="seasonal-control-help">{t('seasonal.help')}</span>
      <span className="sr-only" id="seasonal-control-status" aria-live="polite">{description}</span>
    </div>
  );
}

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const { t } = useT();

  useEffect(() => {
    if (!menuOpen) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [menuOpen]);

  const closeMenu = () => {
    setMenuOpen(false);
    menuButtonRef.current?.focus();
  };

  return (
    <>
      <a className="skip-link" href="#main-content">{t('header.skipToContent')}</a>
      <header className="site-header">
        <div className="site-header__inner">
          <Brand />
          <nav className="primary-nav" aria-label={t('header.primaryNav')}>
            <NavigationLinks />
          </nav>
          <div className="site-header__actions">
            <button type="button" className="search-trigger" onClick={() => setSearchOpen(true)} aria-haspopup="dialog" aria-label={t('header.search.open')}>
              <SearchIcon /> <span>{t('header.search.label')}</span>
            </button>
            <SeasonalControl />
            <ThemeControl />
            <button
              ref={menuButtonRef}
              type="button"
              className="mobile-menu-toggle"
              aria-label={menuOpen ? t('header.menu.close') : t('header.menu.open')}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>
        <nav id="mobile-navigation" className="mobile-nav" aria-label={t('header.mobileNav')} hidden={!menuOpen}>
          <div className="mobile-nav__inner">
            <NavigationLinks onNavigate={closeMenu} />
            <p className="mobile-nav__note">{t('header.mobileNavNote')}</p>
          </div>
        </nav>
      </header>
      {searchOpen && (
        <Suspense fallback={null}>
          <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
        </Suspense>
      )}
    </>
  );
}

import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { stripLocalePrefix } from '../i18n/config';
import { footerExploreNavigation, footerNavigation } from '../siteNavigation';
import { useConsent } from '../theme/ConsentProvider';
import { useT } from '../i18n/useT';
import { Brand } from './Brand';
import { ArrowIcon } from './Icons';
import { LanguageSelector } from './LanguageSelector';

type FooterSocialLink = Readonly<{
  id: string;
  label: string;
  href: string;
  icon: ReactNode;
}>;

// Deliberately empty until a NoCharge-owned Facebook Page URL is verified.
const noChargeSocialLinks: readonly FooterSocialLink[] = [];

export function SiteFooter() {
  const { pathname } = useLocation();
  const routePath = stripLocalePrefix(pathname).basePath;
  const isExperienceRoute = /^\/experiences(?:\/|$)/u.test(routePath)
    || /^\/(?:privacy|terms)\/[^/]+\/$/u.test(routePath)
    || routePath === '/coos-joint-shop/';
  const socialLinks = isExperienceRoute ? [] : noChargeSocialLinks;
  const { mounted, analyticsAccepted, toggleAnalytics } = useConsent();
  const { t } = useT();

  return (
    <footer className="site-footer" data-experience-route={isExperienceRoute ? 'true' : undefined}>
      <div className="site-footer__top">
        <div className="site-footer__brand-block">
          <Brand footer />
          <p>{t('footer.description')}</p>
          <Link className="footer-note-link" to="/about/">{t('footer.aboutLink')} <ArrowIcon /></Link>
          <LanguageSelector />
        </div>
        <div className="site-footer__link-group">
          <h2>{t('footer.exploreHeading')}</h2>
          <ul>{footerExploreNavigation.map((link) => <li key={link.to}><Link to={link.to}>{t(link.labelKey)}</Link></li>)}</ul>
        </div>
        <div className="site-footer__link-group">
          <h2>NoCharge</h2>
          <ul>
            {footerNavigation.map((link) => <li key={link.to}><Link to={link.to}>{t(link.labelKey)}</Link></li>)}
            <li>
              <button
                type="button"
                role="switch"
                aria-checked={analyticsAccepted}
                className="footer-analytics-toggle"
                data-analytics-toggle="true"
                data-analytics-state={mounted ? (analyticsAccepted ? 'accepted' : 'declined') : 'pending'}
                onClick={toggleAnalytics}
              >
                <span>{t('footer.analyticsSettings')}</span>
                <span className="footer-analytics-toggle__status" aria-hidden="true">
                  {analyticsAccepted ? t('footer.analyticsOn') : t('footer.analyticsOff')}
                </span>
              </button>
            </li>
          </ul>
        </div>
        <div className="site-footer__closing">
          <span className="footer-sticker" aria-hidden="true">CURIOUS<br />BY NATURE</span>
          <p>{t('footer.closingLine1')}<br />{t('footer.closingLine2')}</p>
        </div>
      </div>
      {/* TODO: <PENDING_CANONICAL_URL> — Add a NoCharge Facebook Page link here only after its canonical URL is verified. */}
      {socialLinks.length > 0 && (
        <nav className="site-footer__social" aria-label="NoCharge social links">
          {socialLinks.map((link) => (
            <a key={link.id} className="site-footer__social-link" href={link.href} target="_blank" rel="noopener noreferrer" aria-label={link.label}>
              {link.icon}
            </a>
          ))}
        </nav>
      )}
      <div className="site-footer__bottom">
        <span>{t('footer.copyright')}</span>
        <span>{t('footer.tagline')}</span>
        <a href="#top" className="back-to-top">{t('footer.backToTop')} <span aria-hidden="true">↑</span></a>
      </div>
    </footer>
  );
}

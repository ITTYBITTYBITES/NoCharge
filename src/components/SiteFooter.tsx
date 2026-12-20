import { Link } from 'react-router';
import { footerExploreNavigation, footerNavigation } from '../siteNavigation';
import { useConsent } from '../theme/ConsentProvider';
import { useT } from '../i18n/useT';
import { Brand } from './Brand';
import { ArrowIcon } from './Icons';
import { LanguageSelector } from './LanguageSelector';

export function SiteFooter() {
  const { mounted, analyticsAccepted, toggleAnalytics } = useConsent();
  const { t } = useT();

  return (
    <footer className="site-footer">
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
      <div className="site-footer__bottom">
        <span>{t('footer.copyright')}</span>
        <span>{t('footer.tagline')}</span>
        <a href="#top" className="back-to-top">{t('footer.backToTop')} <span aria-hidden="true">↑</span></a>
      </div>
    </footer>
  );
}

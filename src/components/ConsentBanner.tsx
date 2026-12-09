import { Link } from 'react-router';
import { useConsent } from '../theme/ConsentProvider';
import { useT } from '../i18n/useT';

export function ConsentBanner() {
  const { mounted, bannerVisible, acceptAnalytics, declineAnalytics } = useConsent();
  const { t } = useT();

  if (!mounted || !bannerVisible) return null;

  return (
    <aside
      className="consent-banner"
      role="region"
      aria-labelledby="consent-banner-title"
      data-consent-banner="true"
    >
      <div className="consent-banner__copy">
        <p className="consent-banner__title" id="consent-banner-title">{t('consent.title')}</p>
        <p className="consent-banner__text">
          {t('consent.text', { settings: t('footer.analyticsSettings') })}{' '}
          <Link className="consent-banner__link" to="/privacy/">{t('consent.privacyLink')}</Link>
        </p>
      </div>
      <div className="consent-banner__actions">
        <button
          type="button"
          className="button button--secondary consent-banner__button"
          data-consent-action="decline"
          onClick={declineAnalytics}
        >
          {t('consent.decline')}
        </button>
        <button
          type="button"
          className="button button--secondary consent-banner__button"
          data-consent-action="accept"
          onClick={acceptAnalytics}
        >
          {t('consent.accept')}
        </button>
      </div>
    </aside>
  );
}

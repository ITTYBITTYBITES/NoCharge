import { Link } from 'react-router';
import { useConsent } from '../theme/ConsentProvider';

export function ConsentBanner() {
  const { mounted, bannerVisible, acceptAnalytics, declineAnalytics } = useConsent();

  if (!mounted || !bannerVisible) return null;

  return (
    <aside
      className="consent-banner"
      role="region"
      aria-labelledby="consent-banner-title"
      data-consent-banner="true"
    >
      <div className="consent-banner__copy">
        <p className="consent-banner__title" id="consent-banner-title">Analytics preference</p>
        <p className="consent-banner__text">
          Anonymous analytics helps improve the games and tools on NoCharge. Banners are served separately by Adsterra in sandboxed frames, and you can change your analytics choice anytime in Analytics Settings.{' '}
          <Link className="consent-banner__link" to="/privacy/">Privacy Policy</Link>
        </p>
      </div>
      <div className="consent-banner__actions">
        <button
          type="button"
          className="button button--secondary consent-banner__button"
          data-consent-action="decline"
          onClick={declineAnalytics}
        >
          Decline
        </button>
        <button
          type="button"
          className="button button--secondary consent-banner__button"
          data-consent-action="accept"
          onClick={acceptAnalytics}
        >
          Accept
        </button>
      </div>
    </aside>
  );
}

import { CoosJointMerchLink } from '../components/CoosJointMerchLink';
import { AppLegalLinks } from '../components/AppLegalLinks';
import { ClickToLoadYouTubeTrailer } from '../components/ClickToLoadYouTubeTrailer';
import { ExperienceMicroSiteFooter } from '../components/ExperienceMicroSiteFooter';
import { getAppLegalRecord } from '../content/appLegalPolicies';
import { getExperienceTheme } from '../content/experienceThemes';
import type { ShowcaseExperienceItem } from '../content/schemas';

export function ExperienceShowcase({ entry }: { entry: ShowcaseExperienceItem }) {
  const documentation = entry.documentation;
  const prefix = `showcase-${entry.slug}`;
  const legalRecord = getAppLegalRecord(entry.appLegalSlug);
  const legalIsDraft = legalRecord?.status === 'publisher-draft';
  const theme = getExperienceTheme(entry.slug);
  const personality = theme?.personality ?? 'speakeasy';
  const eyebrows = theme?.sectionEyebrows ?? {
    intro: 'Official release destinations',
    overview: 'Context',
    features: 'At a glance',
    availability: 'Official destinations',
    faq: 'Helpful details',
  };

  const faqPrefix = personality === 'casefile'
    ? (index: number) => `Q-0${index + 1}`
    : personality === 'journal'
      ? (index: number) => `Note 0${index + 1}`
      : (index: number) => `0${index + 1}`;

  return (
    <div
      className={`experience-showcase experience-showcase--${entry.slug} experience-showcase--${personality}`}
      data-experience-showcase={entry.slug}
      data-experience-personality={personality}
      data-static-experience="true"
      data-nocharge-demo="absent"
      data-h5-candidate={entry.h5GamesAdsCandidate ? 'true' : undefined}
      data-h5-candidate-status={entry.h5GamesAdsCandidate ? 'deferred' : undefined}
    >
      <section
        className={`experience-showcase__intro experience-showcase__intro--${personality}`}
        aria-labelledby={`${prefix}-release-title`}
      >
        <div className="experience-showcase__intro-copy">
          <p className="eyebrow">{eyebrows.intro}</p>
          <h2 id={`${prefix}-release-title`}>{`What is ${entry.title}?`}</h2>
          <p className="experience-showcase__direct-answer">{documentation.directAnswer ?? entry.summary}</p>
          <div className="experience-platform-links" aria-label="Official Android and browser prototype destinations">
          {entry.googlePlayUrl && (
            <a className="button button--primary" href={entry.googlePlayUrl} target="_blank" rel="noopener noreferrer" data-google-play-link={entry.slug}>
              Google Play app listing <span aria-hidden="true">↗</span>
            </a>
          )}
          {entry.itchIoUrl && (
            <a className="button button--secondary" href={entry.itchIoUrl} target="_blank" rel="noopener noreferrer" data-itchio-link={entry.slug}>
              Separate itch.io browser prototype <span aria-hidden="true">↗</span>
            </a>
          )}
          {entry.facebookUrl && (
            <a className="button button--secondary experience-showcase__facebook-link" href={entry.facebookUrl} target="_blank" rel="noopener noreferrer" data-facebook-link={entry.slug}>
              <span>Follow Coo&apos;s Joint on Facebook</span>
              <span className="experience-showcase__facebook-url">{entry.facebookUrl}</span>
              <span aria-hidden="true">↗</span>
            </a>
          )}
          </div>
          <p>The external browser prototype is a separate build. Features and saves do not transfer to the Android app.</p>
          {entry.slug === 'coosjoint' && (
            <a className="experience-showcase__cta" href="/experiences/coosjoint/theater/" data-theater-cta="coosjoint">
              <span className="experience-showcase__cta-copy">
                <strong>Explore Coo&apos;s Joint Theater</strong>
                <span>Watch the animated shorts — 5:00 AM, Parkside, Closing Time and Seasonal Specials.</span>
              </span>
              <span className="experience-showcase__cta-arrow" aria-hidden="true">→</span>
            </a>
          )}
          {entry.slug === 'coosjoint' && <CoosJointMerchLink illustrated />}
          <p className="experience-showcase__showcase-note">Official release showcase on NoCharge with verified Android and itch.io links, legal policies, and a click-to-load trailer.</p>
          {entry.appLegalSlug && <AppLegalLinks appSlug={entry.appLegalSlug} draft={legalIsDraft} />}
        </div>

        {entry.youtubeTrailers?.length ? (
          <div className={`experience-showcase__stage experience-showcase__stage--${personality}`}>
            {theme?.trailerStageEyebrow && (
              <div className="experience-showcase__stage-bar">
                <span className="experience-showcase__stage-label">{theme.trailerStageEyebrow}</span>
                {theme.trailerStageHeading && (
                  <span className="experience-showcase__stage-sub">{theme.trailerStageHeading}</span>
                )}
              </div>
            )}
            {entry.youtubeTrailers.map((trailer) => (
              <ClickToLoadYouTubeTrailer
                key={trailer.videoId}
                title={trailer.title}
                videoId={trailer.videoId}
                experienceSlug={entry.slug}
                eyebrowLabel={theme?.trailerStageEyebrow}
                noteLabel={theme?.trailerNote}
              />
            ))}
          </div>
        ) : theme?.fieldLedger ? (
          <aside className="experience-showcase__field-ledger" aria-label="Prototype field dispatch summary">
            <p className="experience-showcase__field-ledger-title">Field Dispatch Record</p>
            <dl className="experience-showcase__field-ledger-list">
              {theme.fieldLedger.map((item) => (
                <div key={item.label} className="experience-showcase__field-ledger-row">
                  <dt>{item.label}</dt>
                  <dd>{item.value}</dd>
                </div>
              ))}
            </dl>
          </aside>
        ) : null}
      </section>

      <section className="experience-showcase__section experience-showcase__overview" aria-labelledby={`${prefix}-overview-title`}>
        <p className="eyebrow">{eyebrows.overview}</p>
        <h2 id={`${prefix}-overview-title`}>Overview</h2>
        <div className="experience-showcase__prose">
          {documentation.overview.map((paragraph, index) => <p key={`overview-${index}`}>{paragraph}</p>)}
        </div>
      </section>

      <section className="experience-showcase__section experience-showcase__features" aria-labelledby={`${prefix}-features-title`}>
        <p className="eyebrow">{eyebrows.features}</p>
        <h2 id={`${prefix}-features-title`}>What the publisher describes</h2>
        <div className={`experience-showcase__feature-board experience-showcase__feature-board--${personality}`}>
          {theme?.featureBoardLabel && (
            <p className="experience-showcase__board-header">{theme.featureBoardLabel}</p>
          )}
          <ul className="experience-showcase__feature-list">
            {documentation.keyFeatures.map((feature, index) => {
              const itemPrefix = theme?.featureItemPrefixes?.[index] ?? `0${index + 1}`;
              return (
                <li key={`feature-${index}`} className="experience-showcase__feature-item">
                  <span className="experience-showcase__feature-tag">{itemPrefix}</span>
                  <span className="experience-showcase__feature-text">{feature}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="experience-showcase__section experience-showcase__availability" aria-labelledby={`${prefix}-availability-title`}>
        <p className="eyebrow">{eyebrows.availability}</p>
        <h2 id={`${prefix}-availability-title`}>Platform &amp; Availability</h2>
        <div className="experience-showcase__prose">
          {documentation.platformAndAvailability.map((paragraph, index) => <p key={`platform-${index}`}>{paragraph}</p>)}
        </div>

      </section>

      <section className="experience-showcase__section experience-showcase__faq-section" aria-labelledby={`${prefix}-faq-title`}>
        <p className="eyebrow">{eyebrows.faq}</p>
        <h2 id={`${prefix}-faq-title`}>FAQ</h2>
        <dl className="experience-showcase__faq">
          {documentation.faq.map((item, index) => (
            <div key={`faq-${index}`} className="experience-showcase__faq-card">
              <dt>
                <span className="experience-showcase__faq-index">{faqPrefix(index)}</span>
                <h3>{item.question}</h3>
              </dt>
              <dd><p>{item.answer}</p></dd>
            </div>
          ))}
        </dl>
      </section>

      {entry.slug === 'coosjoint' && <CoosJointMerchLink />}
      <ExperienceMicroSiteFooter slug={entry.slug} appName={entry.title} />
    </div>
  );
}

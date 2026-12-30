import { arcadePlayMode } from '../content/arcadeDiscovery';
import { ShareControl } from '../components/ShareControl';
import { availabilityLabel } from '../content/experienceAvailability';
import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { AdSlot } from '../components/AdSlot';
import { ArcadeGameStage, ArcadeInlineBanner } from '../modules/arcade/ArcadeGameStage';
import { ArcadeFullscreenScope } from '../modules/arcade/GameFullscreen';
import { AdaptiveIcon } from '../components/AdaptiveIcon';
import { H5_GAMES_ADS_ENABLED, h5GamesAdsAdapter } from '../integrations/advertising';
import { trackToolEmbedLoad } from '../integrations/analytics';
import { useConsent } from '../theme/ConsentProvider';
import { Breadcrumbs } from '../components/Primitives';
import { ContentCard } from '../components/ContentCard';
import { getContentPath, getSectionDefinition } from '../content/sections';
import { getSectionEntries } from '../content/catalogCache';
import { getRelatedManifestEntries } from '../content/manifest';
import type { PublishedCatalogEntry } from '../content/schemas';
import { InteractiveModuleSlot } from '../modules/InteractiveModuleSlot';
import { getExperienceTheme } from '../content/experienceThemes';
import { foldAsciiCase } from '../lib/localePinning';
import { useT } from '../i18n/useT';
import { ExperienceMiniSite } from './ExperienceMiniSite';
import { ExperienceShowcase } from './ExperienceShowcase';
import { PrintableSheetPage } from './PrintableSheetPage';
import { ExperienceMicroSiteFooter } from '../components/ExperienceMicroSiteFooter';

function anchorFor(heading: string): string {
  return foldAsciiCase(heading.normalize('NFD').replace(/\p{Diacritic}/gu, '')).replace(/[^a-z0-9]+/gu, '-').replace(/^-|-$/gu, '');
}

/**
 * Two in-content breaks for long guides, both between finished sections. The
 * late break only appears when at least two sections separate it from the mid
 * break, so short guides never stack banners.
 */
function guideAdBreakIndexes(sectionCount: number): { mid: number; late: number | null } {
  const mid = Math.floor(sectionCount / 2) - 1;
  const late = Math.floor((sectionCount * 4) / 5) - 1;
  return { mid, late: sectionCount >= 6 && late >= mid + 2 ? late : null };
}

function wordCount(entry: Extract<PublishedCatalogEntry, { kind: 'guide' }>): number {
  return entry.sections.flatMap((section) => [...section.paragraphs, ...(section.steps ?? [])])
    .join(' ')
    .trim()
    .split(/\s+/u)
    .filter(Boolean)
    .length;
}

function ToolEmbedAnalytics({ slug }: { slug: string }) {
  const { analyticsAccepted } = useConsent();
  useEffect(() => {
    if (analyticsAccepted) trackToolEmbedLoad(slug);
  }, [analyticsAccepted, slug]);
  return null;
}

function EmbedInstructions({ slug, title }: { slug: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const { t } = useT();
  const embedUrl = `https://nocharge.net/tools/${slug}/embed/`;
  const snippet = `<iframe src="${embedUrl}" title="${title}" width="100%" height="640" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" style="border:0;max-width:100%;"></iframe>`;

  async function copySnippet() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="tool-embed-instructions" aria-labelledby="tool-embed-title" data-tool-embed-instructions>
      <div>
        <p className="eyebrow">{t('tool.embed.eyebrow')}</p>
        <h2 id="tool-embed-title">{t('tool.embed.title')}</h2>
        <p>{t('tool.embed.body')}</p>
      </div>
      <pre className="tool-embed-instructions__code"><code>{snippet}</code></pre>
      <button className="button button--primary" type="button" onClick={() => void copySnippet()}>{copied ? t('tool.embed.copied') : t('tool.embed.copy')}</button>
      <p className="tool-embed-instructions__hint" aria-live="polite">{copied ? t('tool.embed.copiedHint') : t('tool.embed.hint')}</p>
    </section>
  );
}

export function DetailPageTemplate({ entry, embed = false }: { entry: PublishedCatalogEntry; embed?: boolean }) {
  const section = getSectionDefinition(entry.section);
  const related = getRelatedManifestEntries(entry, entry.kind === 'tool' && entry.slug === 'sudoku-helper' ? 6 : 3);
  const published = new Date(`${entry.publishedAt}T12:00:00Z`);
  const updated = new Date(`${entry.updatedAt}T12:00:00Z`);
  const isArcadeGame = entry.kind === 'arcade';
  const experienceTheme = entry.kind === 'experience' ? getExperienceTheme(entry.slug) : undefined;
  const guideAdBreaks = entry.kind === 'guide' ? guideAdBreakIndexes(entry.sections.length) : { mid: -1, late: null };

  useEffect(() => {
    if (!isArcadeGame) return;
    void h5GamesAdsAdapter.init({
      contentId: entry.id,
      contentType: 'game',
      published: entry.status === 'published',
      h5AdsEligible: true,
    });
  }, [entry.id, entry.status, isArcadeGame]);

  if (entry.kind === 'printable') return <PrintableSheetPage entry={entry} />;

  if (embed && entry.kind === 'tool') {
    return (
      <article className="tool-embed-page" data-tool-embed-view data-tool-slug={entry.slug} aria-label={entry.title}>
        <ToolEmbedAnalytics slug={entry.slug} />
        <InteractiveModuleSlot moduleId={entry.moduleId} moduleLoader={entry.moduleLoader} title={entry.title} analyticsToolName={entry.slug} />
        <a className="tool-embed-watermark" href={`https://nocharge.net/tools/${entry.slug}/`} target="_blank" rel="noopener">Powered by NoCharge</a>
      </article>
    );
  }

  return (
    <article
      className={`page-container detail-page detail-page--${entry.section}`}
      data-experience-page={entry.kind === 'experience' ? entry.presentation ?? 'interactive-demo' : undefined}
      data-static-experience-route={entry.kind === 'experience' && (entry.presentation === 'editorial-mini-site' || entry.presentation === 'showcase') ? entry.slug : undefined}
      data-experience-theme={experienceTheme?.slug}
      data-experience-personality={experienceTheme?.personality}
      data-h5-candidate={entry.kind === 'experience' && entry.h5GamesAdsCandidate ? 'true' : undefined}
      data-h5-candidate-status={entry.kind === 'experience' && entry.h5GamesAdsCandidate ? 'deferred' : undefined}
    >
      {entry.kind === 'tool' && <ToolEmbedAnalytics slug={entry.slug} />}
      <Breadcrumbs items={[{ label: section.title, href: section.path }, { label: entry.title }]} />
      <header className="detail-header">
        {experienceTheme && (
          <div className="experience-hero-stamp">
            <span className="experience-hero-stamp__code">{experienceTheme.headerStamp}</span>
            <span className="experience-hero-stamp__motif">{experienceTheme.motifBadge}</span>
          </div>
        )}
        <div className="detail-header__eyebrow">
          {experienceTheme ? (
            <>
              <span>{experienceTheme.publisher}</span>
              <span aria-hidden="true">·</span>
              <span>{experienceTheme.mastheadBadge}</span>
              <span aria-hidden="true">·</span>
              <span>{entry.category}</span>
            </>
          ) : (
            <>
              <span>{section.title}</span>
              <span aria-hidden="true">·</span>
              <span>{entry.category}</span>
            </>
          )}
        </div>
        <div className="detail-header__title-row">
          {entry.assetIconId && <AdaptiveIcon iconId={entry.assetIconId} size={52} className="detail-header__title-icon" />}
          <h1>{entry.title}</h1>
        </div>
        <p className="detail-header__summary">{entry.summary}</p>
        {entry.kind === 'experience' && <div className="experience-availability" data-experience-availability>
          {entry.presentation !== 'interactive-demo' && <span className="experience-platform-badge">{availabilityLabel(entry)}</span>}
          {entry.presentation === 'interactive-demo' && <a className="button button--primary" href="#instructions-title">Play Here</a>}
          {entry.presentation === 'editorial-mini-site' && <><a className="button button--primary" href={`#${entry.slug}-overview-title`}>Read Product Overview</a><p>Review the product workflow and platform notes below; this page is not an interactive app demo.</p></>}
        </div>}
        {entry.kind === 'tool' && <p>For people working with {foldAsciiCase(entry.category)}, including educators, creators, and site owners. This free tool runs client-side in your browser: no signup or file upload is required.</p>}
        <div className="detail-header__metadata">
          {entry.kind === 'guide' && <span>By NoCharge</span>}
          <span>Published <time dateTime={entry.publishedAt}>{published.toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'UTC' })}</time></span>
          <span>Updated <time dateTime={entry.updatedAt}>{updated.toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'UTC' })}</time></span>
          {entry.kind === 'guide' && <span>{Math.max(1, Math.ceil(wordCount(entry) / 210))} min read</span>}
        </div>
        {(entry.kind === 'arcade' || entry.kind === 'experience' || entry.slug === 'game-night-kit') && <ShareControl title={entry.title} text={entry.summary} url={`https://nocharge.net${getContentPath(entry)}`} image="https://nocharge.net/og-nocharge.png" pinterest={entry.kind === 'experience'} />}
        <div className="detail-tags" aria-label="Content tags">
          {entry.tags.map((tag) => <span key={tag}>{tag}</span>)}
        </div>
      </header>

      {entry.kind === 'guide' ? (
        <>
        <div className="guide-layout">
          <nav className="guide-toc" aria-label="On this page">
            <h2>On this page</h2>
            <ol>{entry.sections.map((sectionItem) => <li key={sectionItem.heading}><a href={`#${anchorFor(sectionItem.heading)}`}>{sectionItem.heading}</a></li>)}{entry.faq?.length ? <li><a href="#guide-faq">Frequently asked questions</a></li> : null}</ol>
          </nav>
          <div className="guide-article-body">
            {entry.sections.map((sectionItem, index) => (
              <Fragment key={sectionItem.heading}>
                <section id={anchorFor(sectionItem.heading)}>
                  <h2>{sectionItem.heading}</h2>
                  {sectionItem.paragraphs.map((paragraph, paragraphIndex) => <p key={`${sectionItem.heading}-${paragraphIndex}`}>{paragraph}</p>)}
                  {sectionItem.links && <ul>{sectionItem.links.map(link => <li key={link.label}><a href={link.path}>{link.label}</a></li>)}</ul>}
                  {sectionItem.table && <div className="guide-table-wrap"><table><caption>{sectionItem.table.caption}</caption><thead><tr>{sectionItem.table.headers.map((header) => <th key={header} scope="col">{header}</th>)}</tr></thead><tbody>{sectionItem.table.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => cellIndex === 0 ? <th scope="row" key={cellIndex}>{cell}</th> : <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody></table></div>}
                  {sectionItem.steps && <ol>{sectionItem.steps.map((step, stepIndex) => <li key={`${sectionItem.heading}-step-${stepIndex}`}>{step}</li>)}</ol>}
                </section>
                {index === guideAdBreaks.mid && <AdSlot slotId="guides-detail-mid-editorial" />}
                {index === guideAdBreaks.late && <AdSlot slotId="guides-detail-late-editorial" />}
              </Fragment>
            ))}
            {entry.faq?.length ? (
              <section id="guide-faq" aria-labelledby="guide-faq-title">
                <h2 id="guide-faq-title">Frequently asked questions</h2>
                <dl className="guide-faq">
                  {entry.faq.map((item) => (
                    <div key={item.question}>
                      <dt>{item.question}</dt>
                      <dd>{item.answer}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}
          </div>
        </div>
        <AdSlot slotId="guides-detail-footer" />
        </>
      ) : entry.kind === 'experience' && entry.presentation === 'showcase' ? (
        <ExperienceShowcase entry={entry} />
      ) : entry.kind === 'experience' && entry.presentation === 'editorial-mini-site' ? (
        <ExperienceMiniSite entry={entry} />
      ) : (
        <>
          {entry.kind === 'experience' && entry.documentation.directAnswer && (
            <section className="experience-direct-answer" aria-labelledby="experience-direct-answer-title">
              <p className="eyebrow">Direct answer</p>
              <h2 id="experience-direct-answer-title">{`What is ${entry.title}?`}</h2>
              <p>{entry.documentation.directAnswer}</p>
            </section>
          )}
          <section className="detail-instructions" aria-labelledby="instructions-title">
            <div>
              <p className="eyebrow">How it works</p>
              <h2 id="instructions-title">Try it in your browser.</h2>
              <p>{entry.instructions}</p>
            </div>
            <ul aria-label="Controls and instructions">{entry.controls.map((control) => <li key={control}>{control}</li>)}</ul>
          </section>
          {entry.kind === 'arcade' ? (
            <>
              <div
                className="arcade-game-ad-layout"
                data-h5-game-id={entry.id}
                data-h5-adapter-status={H5_GAMES_ADS_ENABLED ? 'active' : 'inactive'}
                data-h5-runtime-contract={entry.runtimeContract}
                data-h5-breakpoint-hooks={entry.h5Breakpoints.join(' ')}
                data-arcade-fullscreen-banner={entry.fullscreenBanner ?? 'reserved'}
              >
                <ArcadeFullscreenScope>
                  <ArcadeGameStage gameId={entry.id} title={entry.title} orientation={entry.orientation} passAndPlay={arcadePlayMode(entry) === '2-Player Pass & Play'}>
                    <InteractiveModuleSlot
                      moduleId={entry.moduleId}
                      moduleLoader={entry.moduleLoader}
                      title={entry.title}
                      arcadeRuntime={{ contentId: entry.id, allowedBreakpoints: entry.h5Breakpoints }}
                    />
                  </ArcadeGameStage>
                  {/* One banner per game page. In normal reading it sits below
                      the stage with a clear tap buffer; while the expanded
                      (theater) stage is active this same wrapper becomes the
                      pinned bottom strip, so no second creative is ever stacked
                      underneath it. A game that declares
                      `fullscreenBanner: 'hidden'` unmounts the strip entirely
                      instead: Solitaire plays in fullscreen without a bottom
                      banner while every other game keeps its strip. */}
                  <ArcadeInlineBanner hiddenInFullscreen={entry.fullscreenBanner === 'hidden'}>
                    <AdSlot slotId="arcade-gameplay-leaderboard" />
                  </ArcadeInlineBanner>
                </ArcadeFullscreenScope>
              </div>
              <div className="arcade-documentation" aria-label={`${entry.title} complete game guide`}>
                <section id="arcade-how-to-play" aria-labelledby="arcade-how-to-play-title">
                  <p className="eyebrow">How to play</p>
                  <h2 id="arcade-how-to-play-title">How to Play</h2>
                  {entry.documentation.howToPlay.map((paragraph, index) => <p key={`how-to-play-${index}`}>{paragraph}</p>)}
                </section>
                <section id="arcade-controls" aria-labelledby="arcade-controls-title">
                  <p className="eyebrow">Input and access</p>
                  <h2 id="arcade-controls-title">Controls</h2>
                  <ul>{entry.documentation.controls.map((control, index) => <li key={`control-${index}`}>{control}</li>)}</ul>
                </section>
                <section id="arcade-rules-scoring" aria-labelledby="arcade-rules-scoring-title">
                  <p className="eyebrow">A complete round</p>
                  <h2 id="arcade-rules-scoring-title">Rules &amp; Scoring</h2>
                  {entry.documentation.rulesAndScoring.map((paragraph, index) => <p key={`rules-${index}`}>{paragraph}</p>)}
                </section>
                <section id="arcade-tips" aria-labelledby="arcade-tips-title">
                  <p className="eyebrow">A steadier start</p>
                  <h2 id="arcade-tips-title">Tips</h2>
                  <ul>{entry.documentation.tips.map((tip, index) => <li key={`tip-${index}`}>{tip}</li>)}</ul>
                </section>
              </div>
            </>
          ) : (
            <>
              {entry.kind === 'experience' && entry.slug === 'barn-road-chronicles' ? (
                <InteractiveModuleSlot
                  moduleId={entry.moduleId}
                  moduleLoader={entry.moduleLoader}
                  title={entry.title}
                  arcadeRuntime={{ contentId: entry.id, allowedBreakpoints: [] }}
                />
              ) : (
                <InteractiveModuleSlot
                  moduleId={entry.moduleId}
                  moduleLoader={entry.moduleLoader}
                  title={entry.title}
                  analyticsToolName={entry.kind === 'tool' ? entry.slug : undefined}
                />
              )}
              {entry.kind === 'tool' && <EmbedInstructions slug={entry.slug} title={entry.title} />}
              {entry.kind === 'experience' && (
                <div className="experience-documentation" aria-label={`${entry.title} experience documentation`}>
                  <section className="experience-documentation__section" aria-labelledby="experience-overview-title">
                    <p className="eyebrow">What this is</p>
                    <h2 id="experience-overview-title">Overview</h2>
                    {entry.documentation.overview.map((paragraph, index) => <p key={`experience-overview-${index}`}>{paragraph}</p>)}
                  </section>
                  <section className="experience-documentation__section" aria-labelledby="experience-features-title">
                    <p className="eyebrow">At a glance</p>
                    <h2 id="experience-features-title">Key Features</h2>
                    <ul>{entry.documentation.keyFeatures.map((feature, index) => <li key={`experience-feature-${index}`}>{feature}</li>)}</ul>
                  </section>
                  <section className="experience-documentation__section" aria-labelledby="experience-demo-works-title">
                    <p className="eyebrow">{entry.slug === 'barn-road-chronicles' ? 'Inside Act I' : 'Inside the preview'}</p>
                    <h2 id="experience-demo-works-title">{entry.slug === 'barn-road-chronicles' ? 'How Act I Works' : 'How the Demo Works'}</h2>
                    {entry.documentation.howDemoWorks.map((paragraph, index) => <p key={`experience-demo-${index}`}>{paragraph}</p>)}
                  </section>
                  <section className="experience-documentation__section" aria-labelledby="experience-platform-title">
                    <p className="eyebrow">Where it runs</p>
                    <h2 id="experience-platform-title">Platform &amp; Availability</h2>
                    {entry.documentation.platformAndAvailability.map((paragraph, index) => <p key={`experience-platform-${index}`}>{paragraph}</p>)}
                    {(entry.googlePlayUrl || entry.itchIoUrl) && (
                      <div className="experience-platform-links" aria-label="Official product and game destinations">
                        {entry.googlePlayUrl && (
                          <a className="button button--primary" href={entry.googlePlayUrl} target="_blank" rel="noopener noreferrer" data-google-play-link={entry.slug}>
                            Google Play <span aria-hidden="true">↗</span>
                          </a>
                        )}
                        {entry.itchIoUrl && (
                          <a className="button button--secondary" href={entry.itchIoUrl} target="_blank" rel="noopener noreferrer" data-itchio-link={entry.slug}>
                            {entry.slug === 'barn-road-chronicles' ? 'Optional creator-hosted itch.io listing' : 'itch.io browser prototype'} <span aria-hidden="true">↗</span>
                          </a>
                        )}
                      </div>
                    )}
                  </section>
                  <section className="experience-documentation__section" aria-labelledby="experience-faq-title">
                    <p className="eyebrow">Helpful details</p>
                    <h2 id="experience-faq-title">FAQ</h2>
                    <dl className="experience-documentation__faq">
                      {entry.documentation.faq.map((item, index) => (
                        <div key={`experience-faq-${index}`}>
                          <dt><h3>{item.question}</h3></dt>
                          <dd><p>{item.answer}</p></dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                </div>
              )}
              {entry.kind === 'tool' && (
                <div className="tool-documentation" aria-label={`${entry.title} documentation`}>
                  <section aria-labelledby="tool-how-it-works">
                    <h2 id="tool-how-it-works">How It Works</h2>
                    {entry.howItWorks.map((paragraph, index) => <p key={`how-${index}`}>{paragraph}</p>)}
                  </section>
                  <AdSlot slotId="tools-detail-mid-documentation" />
                  <section aria-labelledby="tool-worked-example">
                    <h2 id="tool-worked-example">Worked Example</h2>
                    <p>{entry.workedExample.scenario}</p>
                    {entry.workedExample.input && <pre className="tool-documentation__input"><code>{entry.workedExample.input}</code></pre>}
                    <ol>{entry.workedExample.steps.map((step, index) => <li key={`example-step-${index}`}>{step}</li>)}</ol>
                    <p><strong>Result:</strong> {entry.workedExample.result}</p>
                  </section>
                  <section aria-labelledby="tool-common-pitfalls-faq">
                    <h2 id="tool-common-pitfalls-faq">Common Pitfalls / FAQ</h2>
                    <h3>Common pitfalls</h3>
                    <ul>{entry.pitfalls.map((pitfall, index) => <li key={`pitfall-${index}`}>{pitfall}</li>)}</ul>
                    <h3>Frequently asked questions</h3>
                    <dl className="tool-documentation__faq">
                      {entry.faq.map((item, index) => (
                        <div key={`faq-${index}`}>
                          <dt><h4>{item.question}</h4></dt>
                          <dd><p>{item.answer}</p></dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                </div>
              )}
              {entry.kind === 'tool' && <AdSlot slotId="tools-detail-post-documentation" />}
              {entry.kind === 'experience' && !['barn-road-chronicles', 'shattered-foil', 'yearglass-sanctuary'].includes(entry.slug) && <AdSlot slotId="experience-detail-after-interaction" />}
              {entry.kind === 'experience' && entry.slug === 'barn-road-chronicles' && (
                <ExperienceMicroSiteFooter slug={entry.slug} appName={entry.title} />
              )}
            </>
          )}
        </>
      )}

      {entry.kind === 'tool' && (() => {
        const siblings = getSectionEntries('tools').filter((candidate) => candidate.category === entry.category && candidate.id !== entry.id);
        return siblings.length > 0 ? <section className="related-content" aria-labelledby="related-category-title"><h2 id="related-category-title">More {entry.category} tools</h2><div className="catalog-grid catalog-grid--related">{siblings.map((sibling) => <ContentCard key={sibling.id} entry={sibling} compact />)}</div></section> : null;
      })()}
      {related.length > 0 && (
        <section
          className="related-content"
          aria-labelledby="related-content-title"
          data-companion-resource-slot={entry.kind === 'experience' && entry.presentation === 'editorial-mini-site' ? entry.slug : undefined}
        >
          <div className="related-content__heading">
            <div>
              <p className="eyebrow">Keep exploring</p>
              <h2 id="related-content-title">
                {related.some((candidate) => candidate.kind === 'printable')
                  ? 'Related Printables, Guides & Tools'
                  : entry.kind === 'guide' && related.some((candidate) => candidate.kind === 'experience')
                    ? 'Related Experiences, Guides & Tools'
                    : entry.kind === 'arcade' || entry.kind === 'tool' || entry.kind === 'guide'
                      ? 'Related Guides & Tools'
                      : entry.kind === 'experience' && entry.presentation === 'editorial-mini-site'
                        ? 'Companion Guides & Tools'
                        : entry.kind === 'experience' ? 'Related Guides, Experiences & Tools' : 'Related published entries'}
              </h2>
            </div>
            <Link to={section.path}>Browse {section.title} <span aria-hidden="true">→</span></Link>
          </div>
          {entry.kind === 'arcade' && <p className="related-content__intro">{entry.documentation.relatedIntro}</p>}
          {entry.kind === 'experience' && entry.presentation === 'editorial-mini-site' && (
            <p className="related-content__intro" data-companion-resource-intro>
              These published NoCharge resources connect the product overview to practical browser tools and guides. Add future companion articles or references here as they are reviewed and published.
            </p>
          )}
          <div className="catalog-grid catalog-grid--related">
            {related.map((relatedEntry) => <ContentCard key={relatedEntry.id} entry={relatedEntry} compact />)}
          </div>
        </section>
      )}
      <p className="detail-back-link"><Link to={section.path}>← Back to {section.title}</Link></p>
    </article>
  );
}

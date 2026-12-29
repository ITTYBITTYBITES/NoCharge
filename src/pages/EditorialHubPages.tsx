import { useMemo, useState } from 'react';
import articlesHub from '../content/articlesHub.json';
import setupHub from '../content/setupHub.json';
import { ArticleAdPortals } from '../components/ArticleAdPortals';
import { injectHubAdAnchor } from '../lib/articleAdSlots';
import { AUTHORED_SECTION_HREFS, sanitizeBreadcrumbMarkup } from '../lib/breadcrumbs';
import { Link } from 'react-router';
import { articleCatalogEntries } from '../content/articleContent';

export function ArticlesHubPage() {
  const featuredArticles = articleCatalogEntries.filter((article) => article.featured);
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const html = useMemo(
    () => sanitizeBreadcrumbMarkup(injectHubAdAnchor(articlesHub.articleHtml, 'articles-hub-top'), {
      sectionHrefs: AUTHORED_SECTION_HREFS,
    }),
    [],
  );
  return (
    <div className="editorial-hub-route editorial-hub-route--articles" data-articles-hub>
      <div
        ref={setContainer}
        className="editorial-hub-route__content"
        dangerouslySetInnerHTML={{ __html: html }}
      />
      <ArticleAdPortals container={container} revision="articles-hub" />
      {featuredArticles.length > 0 && (
        <nav aria-label="Featured articles" style={{ maxWidth: '72rem', margin: '0 auto', padding: '0 1.5rem 3rem' }}>
          <h2>Featured articles</h2>
          <ul>
            {featuredArticles.map((article) => (
              <li key={article.slug}>
                <Link to={article.path}>{article.title}</Link>
                {' — '}
                {article.description}
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}

export function QuietSetupHubPage() {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  // The Quiet Setup hub is authored as one HTML blob like the Articles hub, so
  // the banner is written into a reserved anchor and hydrated afterwards.
  const html = useMemo(
    () => sanitizeBreadcrumbMarkup(injectHubAdAnchor(setupHub.articleHtml, 'setup-hub-top'), {
      sectionHrefs: AUTHORED_SECTION_HREFS,
    }),
    [],
  );
  return (
    <div className="editorial-hub-route editorial-hub-route--setup" data-quiet-setup-hub>
      <div
        ref={setContainer}
        className="editorial-hub-route__content"
        dangerouslySetInnerHTML={{ __html: html }}
      />
      <ArticleAdPortals container={container} revision="setup-hub" />
    </div>
  );
}

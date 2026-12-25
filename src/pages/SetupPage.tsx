import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { loadSetupArticle, type SetupArticleContent } from '../content/setupContent';
import { ArticleAdPortals } from '../components/ArticleAdPortals';
import { injectInlineAdAnchors } from '../lib/articleAdSlots';
import { AUTHORED_SECTION_HREFS, sanitizeBreadcrumbMarkup } from '../lib/breadcrumbs';
import { NotFoundPage } from './NotFoundPage';

export function QuietSetupArticle({ article }: { article: SetupArticleContent }) {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  // One reserved in-content banner: the injector picks the second top-level
  // `<h2>` boundary, so the intro and its actions stay ad-free. The anchor owns
  // the height in the prerendered HTML, which keeps the reading column CLS-free.
  const html = useMemo(
    () => sanitizeBreadcrumbMarkup(
      injectInlineAdAnchors(article.articleHtml, ['setup-detail-inline']),
      { currentLabel: article.title, sectionHrefs: AUTHORED_SECTION_HREFS },
    ),
    [article.articleHtml, article.title],
  );
  return (
    <div className="setup-route" data-quiet-setup-page={article.slug}>
      <div
        ref={setContainer}
        className="setup-route__content"
        dangerouslySetInnerHTML={{ __html: html }}
      />
      <ArticleAdPortals container={container} revision={article.slug} />
    </div>
  );
}

export function SetupPageRoute() {
  const { slug } = useParams();
  const [loaded, setLoaded] = useState<{ slug: string; article: SetupArticleContent | null } | null>(null);

  useEffect(() => {
    if (!slug) return undefined;
    let active = true;
    void loadSetupArticle(slug).then((article) => {
      if (active) setLoaded({ slug, article });
    }).catch(() => {
      if (active) setLoaded({ slug, article: null });
    });
    return () => { active = false; };
  }, [slug]);

  if (!slug) return <NotFoundPage />;
  if (loaded?.slug !== slug) {
    return (
      <div className="setup-route setup-route--loading" role="status" aria-live="polite">
        Loading Quiet Setup article…
      </div>
    );
  }
  if (!loaded.article) return <NotFoundPage />;
  return <QuietSetupArticle article={loaded.article} />;
}

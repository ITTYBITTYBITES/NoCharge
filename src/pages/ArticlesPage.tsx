import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router';
import type { ArticleContent } from '../content/articleContent';
import { loadArticle } from '../content/articleContent';
import { ArticleAdPortals } from '../components/ArticleAdPortals';
import { injectInlineAdAnchors } from '../lib/articleAdSlots';
import { AUTHORED_SECTION_HREFS, sanitizeBreadcrumbMarkup } from '../lib/breadcrumbs';
import { withRankedRelatedArticles } from '../lib/articleRelated';
import { NotFoundPage } from './NotFoundPage';

export function ArticlePage({ article }: { article: ArticleContent }) {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const html = useMemo(
    () => sanitizeBreadcrumbMarkup(
      withRankedRelatedArticles(article, injectInlineAdAnchors(article.articleHtml, ['articles-detail-inline', 'articles-detail-late-inline'])),
      { currentLabel: article.title, sectionHrefs: AUTHORED_SECTION_HREFS },
    ),
    [article],
  );
  return (
    <div className="editorial-article-route" data-article-page={article.slug}>
      <div
        ref={setContainer}
        className="editorial-article-route__content"
        dangerouslySetInnerHTML={{ __html: html }}
      />
      <ArticleAdPortals container={container} revision={article.slug} />
    </div>
  );
}

export function ArticlePageRoute() {
  const { slug } = useParams();
  const [loaded, setLoaded] = useState<{ slug: string; article: ArticleContent | null } | null>(null);

  useEffect(() => {
    if (!slug) return undefined;
    let active = true;
    void loadArticle(slug).then((article) => {
      if (active) setLoaded({ slug, article });
    }).catch(() => {
      if (active) setLoaded({ slug, article: null });
    });
    return () => { active = false; };
  }, [slug]);

  if (!slug) return <NotFoundPage />;
  if (loaded?.slug !== slug) {
    return (
      <div className="editorial-article-route editorial-article-route--loading" role="status" aria-live="polite">
        Loading article…
      </div>
    );
  }
  if (!loaded.article) return <NotFoundPage />;
  return <ArticlePage article={loaded.article} />;
}

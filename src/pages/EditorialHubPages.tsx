import { useMemo, useState } from 'react';
import articlesHub from '../content/articlesHub.json';
import setupHub from '../content/setupHub.json';
import { ArticleAdPortals } from '../components/ArticleAdPortals';
import { injectHubAdAnchor } from '../lib/articleAdSlots';

export function ArticlesHubPage() {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const html = useMemo(() => injectHubAdAnchor(articlesHub.articleHtml, 'articles-hub-top'), []);
  return (
    <div className="editorial-hub-route editorial-hub-route--articles" data-articles-hub>
      <div
        ref={setContainer}
        className="editorial-hub-route__content"
        dangerouslySetInnerHTML={{ __html: html }}
      />
      <ArticleAdPortals container={container} revision="articles-hub" />
    </div>
  );
}

export function QuietSetupHubPage() {
  return (
    <div className="editorial-hub-route editorial-hub-route--setup" data-quiet-setup-hub>
      <div className="editorial-hub-route__content" dangerouslySetInnerHTML={{ __html: setupHub.articleHtml }} />
    </div>
  );
}

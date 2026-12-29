import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ContentCard } from '../components/ContentCard';
import { PageIntro } from '../components/Primitives';
import { getFeaturedManifestEntries } from '../content/manifest';
import { searchSite, suggestSearches } from '../search';
import { useT } from '../i18n/useT';

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const featured = getFeaturedManifestEntries();
  const results = searchSite(query);
  const { t, tn } = useT();

  useEffect(() => {
    setQuery(searchParams.get('q') ?? '');
  }, [searchParams]);

  const suggestions = query.trim() && results.length === 0 ? suggestSearches(query) : [];
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Live results already reflect the query; dismiss the mobile keyboard
    // instead of letting the submit gesture jump the page.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    const normalized = query.trim();
    setSearchParams(normalized ? { q: normalized } : {}, { replace: false });
  };

  return (
    <div className="page-container destination-page search-page">
      <PageIntro
        eyebrow="Search the published library"
        title="Find your next good click."
        lead="Search titles, summaries, sections, categories, and tags. The index is built locally from published registry entries only."
        breadcrumb={[{ label: 'Search' }]}
        status={false}
      />
      <section className="search-page__body" aria-labelledby="search-page-title">
        <form className="search-page__form" role="search" onSubmit={submit}>
          <label htmlFor="site-search-input">{t('search.formLabel')}</label>
          <div className="search-field search-page__field">
            <input
              id="site-search-input"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('search.placeholder')}
              autoComplete="off"
            />
            <button className="button button--primary" type="submit">{t('search.submit')}</button>
          </div>
        </form>
        {query.trim() ? (
          <>
            <div className="search-page__heading">
              <p className="eyebrow">{t('search.results.eyebrow')}</p>
              <h2 id="search-page-title">{tn('search.results.heading', results.length, { query: query.trim() })}</h2>
            </div>
            {results.length > 0 ? (
              <div className="catalog-grid">
                {results.map((result) => <SearchResultCard key={result.id} title={result.title} excerpt={result.excerpt} href={result.href} section={result.section} category={result.category} />)}
              </div>
            ) : (
              <>
                <p className="search-page__empty" role="status">{t('search.empty')}</p>
                {suggestions.length > 0 && (
                  <div className="search-suggestions" role="status">
                    <p>Did you mean…?</p>
                    <ul>{suggestions.map((suggestion) => <li key={suggestion.id}><Link to={suggestion.href}>{suggestion.title}</Link></li>)}</ul>
                  </div>
                )}
              </>
            )}
          </>
        ) : (
          <>
            <div className="search-page__heading">
              <p className="eyebrow">{t('search.featured.eyebrow')}</p>
              <h2 id="search-page-title">{t('search.featured.title')}</h2>
            </div>
            <div className="catalog-grid">
              {featured.map((entry) => <ContentCard key={entry.id} entry={entry} />)}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function SearchResultCard({ title, excerpt, href, section, category }: { title: string; excerpt: string; href: string; section: string; category: string }) {
  return (
    <article className="catalog-card">
      <div className="catalog-card__meta"><span>{section}</span><span aria-hidden="true">·</span><span>{category}</span></div>
      <h3><Link to={href}>{title}</Link></h3>
      <p>{excerpt}</p>
    </article>
  );
}

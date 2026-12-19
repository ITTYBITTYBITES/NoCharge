import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import { ContentCard } from './ContentCard';
import { ArcadeGamePreview } from './ArcadeGamePreview';
import type { PublishedCatalogEntry } from '../content/schemas';

/** Test-only helper: renders one catalog card inside a server-safe router. */
export function renderCatalogCard(entry: PublishedCatalogEntry): string {
  return renderToStaticMarkup(<StaticRouter location="/arcade/"><ContentCard entry={entry} /></StaticRouter>);
}

/** Test-only helper: renders the preview component for an arbitrary slug. */
export function renderPreview(slug: string): string {
  return renderToStaticMarkup(<ArcadeGamePreview slug={slug} />);
}

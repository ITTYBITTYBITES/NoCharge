import { useParams } from 'react-router';
import { getSectionEntries } from '../content/catalogCache';
import { SectionLandingTemplate } from '../templates/SectionLandingTemplate';
import { NotFoundPage } from './NotFoundPage';
import { resolveCategory } from '../content/discoveryTaxonomy';

export function ArcadeCategoryRoute() {
  const { slug } = useParams();
  const category = resolveCategory(slug ?? '', getSectionEntries('arcade').map(entry => entry.category));
  if (!category) return <NotFoundPage />;
  return <SectionLandingTemplate section="arcade" initialCategory={category} />;
}

import { useParams } from 'react-router';
import { getPublishedBySection } from '../content/registry';
import { SectionLandingTemplate } from '../templates/SectionLandingTemplate';
import { NotFoundPage } from './NotFoundPage';
import { resolveCategory } from '../content/discoveryTaxonomy';

export function ArcadeCategoryRoute() {
  const { slug } = useParams();
  const category = resolveCategory(slug ?? '', getPublishedBySection('arcade').map(entry => entry.category));
  if (!category) return <NotFoundPage />;
  return <SectionLandingTemplate section="arcade" initialCategory={category} />;
}

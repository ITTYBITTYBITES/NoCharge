import { useParams } from 'react-router';
import { getPublishedBySlug } from '../content/registry';
import type { ContentSection } from '../content/schemas';
import { DetailPageTemplate } from '../templates/DetailPageTemplate';
import { NotFoundPage } from './NotFoundPage';

export function ContentPageRoute({ section, embed = false }: { section: ContentSection; embed?: boolean }) {
  const { slug } = useParams();
  const entry = getPublishedBySlug(section, slug ?? '');
  if (!entry) return <NotFoundPage />;
  if (embed && entry.kind !== 'tool') return <NotFoundPage />;
  return <DetailPageTemplate entry={entry} embed={embed} />;
}

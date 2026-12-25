import { useEffect } from 'react';
import { recordRecentPlay } from '../lib/recentPlay';
import { useParams } from 'react-router';
import { getSectionEntryBySlug } from '../content/catalogCache';
import type { ContentSection } from '../content/schemas';
import { DetailPageTemplate } from '../templates/DetailPageTemplate';
import { NotFoundPage } from './NotFoundPage';

export function ContentPageRoute({ section, embed = false }: { section: ContentSection; embed?: boolean }) {
  const { slug } = useParams();
  const entry = getSectionEntryBySlug(section, slug ?? '');
  useEffect(() => { if (entry?.kind === 'experience') recordRecentPlay(entry.id); }, [entry?.id]);
  if (!entry) return <NotFoundPage />;
  if (embed && entry.kind !== 'tool') return <NotFoundPage />;
  return <DetailPageTemplate entry={entry} embed={embed} />;
}

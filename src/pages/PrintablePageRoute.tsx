import { useParams } from 'react-router';
import { getPublishedBySlug } from '../content/registry';
import { PrintableSheetPage } from '../templates/PrintableSheetPage';
import { NotFoundPage } from './NotFoundPage';

export function PrintablePageRoute() {
  const { slug } = useParams();
  const entry = getPublishedBySlug('printables', slug ?? '');
  if (!entry || entry.kind !== 'printable') return <NotFoundPage />;
  return <PrintableSheetPage entry={entry} />;
}

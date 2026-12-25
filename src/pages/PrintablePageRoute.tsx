import { useParams } from 'react-router';
import { getSectionEntryBySlug } from '../content/catalogCache';
import { PrintableSheetPage } from '../templates/PrintableSheetPage';
import { NotFoundPage } from './NotFoundPage';

export function PrintablePageRoute() {
  const { slug } = useParams();
  const entry = getSectionEntryBySlug('printables', slug ?? '');
  if (!entry || entry.kind !== 'printable') return <NotFoundPage />;
  return <PrintableSheetPage entry={entry} />;
}

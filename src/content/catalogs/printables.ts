import type { PrintableItem } from '../schemas';
import { printableEntries } from '../printables';

/** printables.ts assembles the teacher sheet batches; re-exported for catalog symmetry. */
export const printablesCatalog: readonly PrintableItem[] = printableEntries;

import type { ToolItem } from '../schemas';
import { toolEntries } from '../toolEntries';
import { phase3bToolEntries } from '../phase3b-tools';
import { newToolEntries } from '../new-tools';

/** Tool sections keep their authored batch order within the catalog. */
export const toolsCatalog: readonly ToolItem[] = [
  ...toolEntries,
  ...phase3bToolEntries,
  ...newToolEntries,
];

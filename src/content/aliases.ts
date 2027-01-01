import { CONTENT_SECTIONS } from './sections';
import type { ContentSection } from './schemas';

/**
 * One-hop permanent aliases for published detail records.
 *
 * A published record has exactly one canonical route (`/<section>/<slug>/`). An
 * alias exists only for a previously shared address that should keep working;
 * it always resolves to a live, indexable canonical page, never to another
 * alias. The prerenderer emits an HTML document at every alias path that
 * redirects on the first frame and points `rel="canonical"` at the record, so
 * static hosting without an SPA fallback still serves 200 instead of a 404.
 *
 * Rules enforced by `scripts/content-registry-test.mjs`:
 * - the canonical side must be a published record in this registry;
 * - no alias may equal a canonical route or another alias;
 * - aliases are never emitted in the sitemap and never carry indexable SEO.
 */
export interface ContentAlias {
  /** Section that owns the canonical record. */
  readonly section: ContentSection;
  /** Full path of the canonical published record. */
  readonly canonicalSlug: string;
  /** Full path of the legacy/shared address, trailing slash included. */
  readonly aliasPath: string;
  /** Short note describing why the alias exists. */
  readonly reason: string;
}

export const contentAliases: readonly ContentAlias[] = [
  {
    section: 'tools',
    canonicalSlug: 'tournament-bracket',
    aliasPath: '/tools/tournament-bracket-generator/',
    reason: 'The tool title is "Team & Tournament Bracket Generator"; this is the spelling most outside links use.',
  },
  {
    section: 'tools',
    canonicalSlug: 'tournament-bracket',
    aliasPath: '/tools/team-tournament-bracket-generator/',
    reason: 'Full-title variant of the canonical Team & Tournament Bracket Generator slug.',
  },
  {
    section: 'arcade',
    canonicalSlug: 'sudoku-9x9',
    aliasPath: '/arcade/mini-sudoku/',
    reason: 'PR 3 consolidation: Mini Sudoku 6×6 is now a mode of the canonical Sudoku page (9×9 Classic / 6×6 Mini).',
  },
  {
    section: 'arcade',
    canonicalSlug: 'klondike',
    aliasPath: '/arcade/freecell/',
    reason: 'PR 3 consolidation: FreeCell is now a mode of the canonical Solitaire page (Klondike / FreeCell).',
  },
  {
    section: 'arcade',
    canonicalSlug: 'pattern-pairs',
    aliasPath: '/arcade/memory-match/',
    reason: 'PR 3 consolidation: Memory Match is now a mode of the canonical Memory page (Pattern Pairs / Memory Match).',
  },
];

function sectionPath(section: ContentSection): string {
  const definition = CONTENT_SECTIONS.find((candidate) => candidate.id === section);
  if (!definition) throw new Error(`Unknown content section for alias: ${section}`);
  return definition.path;
}

/** Canonical path a published detail record lives at. */
export function canonicalDetailPath(alias: ContentAlias): string {
  return `${sectionPath(alias.section)}${alias.canonicalSlug}/`;
}

/** Absolute in-site path (base-aware) a visitor should be sent to. */
export function getContentAliasTarget(alias: ContentAlias): string {
  return canonicalDetailPath(alias);
}

export function normalizeAliasPath(pathname: string): string {
  const pathOnly = pathname.split(/[?#]/, 1)[0] || '/';
  if (pathOnly === '/') return '/';
  return `/${pathOnly.split('/').filter(Boolean).join('/')}/`;
}

/** Returns the alias record for a path, or undefined when the path is not aliased. */
export function getContentAlias(pathname: string): ContentAlias | undefined {
  const route = normalizeAliasPath(pathname);
  return contentAliases.find((alias) => alias.aliasPath === route);
}

/** Route id used by the client router and the prerenderer for an alias document. */
export const CONTENT_ALIAS_ROUTE_ID = 'contentAlias' as const;

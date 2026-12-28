import { isPaperActivity } from './paperActivities';
import { readSudokuDifficulty } from '../lib/printableDifficulty';
import { PRINTABLE_DIFFICULTIES, PRINTABLE_LAYOUT_VARIANTS } from './schemas';
import { plannedPrintableLeaves } from './printableTaxonomy';
import { arcadeCatalog } from './catalogs/arcade';
import { experienceCatalog } from './catalogs/experiences';
import { toolsCatalog } from './catalogs/tools';
import { guidesCatalog } from './catalogs/guides';
import { printablesCatalog } from './catalogs/printables';
import type {
  ArcadeItem,
  CatalogEntry,
  ContentSection,
  ContentStatus,
  ExperienceItem,
  GuideArticle,
  PrintableItem,
  PublishedCatalogEntry,
  ToolItem,
} from './schemas';
import { CONTENT_SECTIONS } from './sections';
import { foldAsciiCase } from '../lib/localePinning';
import {
  getFacetsOfCardEntries,
  getFeaturedCardEntries,
  getRelatedCardEntries,
  type ContentFacets,
} from './cardSelectors';

export type {
  ArcadeBreakEvent,
  ArcadeBreakPoint,
  ArcadeDocumentation,
  ArcadeGameOutcome,
  ArcadeGameRuntime,
  ArcadeItem,
  ArcadePauseReason,
  ArcadeRuntimeContractVersion,
  CatalogEntry,
  ContentSection,
  ContentStatus,
  ExperienceItem,
  GuideArticle,
  GuideSection,
  PrintableItem,
  InteractiveModuleId,
  InteractiveModuleLoader,
  PublishedCatalogEntry,
  SEOFields,
  SectionDefinition,
  ToolItem,
} from './schemas';

const COO_JOINT_FACEBOOK_URL = 'https://www.facebook.com/p/Coos-Joint-Idle-Coffee-Syndicate-61596369614569/';

export { CONTENT_SECTIONS } from './sections';
import { getContentPath } from './sections';

export const contentRegistry: readonly CatalogEntry[] = [
  ...arcadeCatalog,
  ...experienceCatalog,
  ...toolsCatalog,
  ...guidesCatalog,
  ...printablesCatalog,
];

export interface RegistryIssue {
  code: 'duplicate-id' | 'duplicate-slug' | 'duplicate-seo-title' | 'duplicate-seo-description'
    | 'invalid-status' | 'invalid-slug' | 'invalid-field' | 'invalid-date' | 'invalid-section'
    | 'invalid-kind' | 'invalid-content' | 'invalid-related-link' | 'placeholder-content'
    | 'tool-word-count' | 'guide-word-count' | 'arcade-word-count' | 'experience-word-count';
  message: string;
  entryId?: string;
  slug?: string;
}

const VALID_STATUSES = new Set<ContentStatus>(['draft', 'published', 'archived']);
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TOOL_MIN_WORDS = 400;
const GUIDE_MIN_WORDS = 800;
const EXPERIENCE_MIN_WORDS = 300;
const PLACEHOLDER_PATTERNS = [
  /\blorem\s+ipsum\b/iu,
  /\b(?:todo|tbd)\b/iu,
  /\bcoming\s+soon\b/iu,
  /\bunder\s+construction\b/iu,
  /\bplaceholder\s+(?:text|content|copy)\b/iu,
  /\b(?:your|insert)\s+(?:text|content|copy|name)\s+here\b/iu,
  /\bto\s+be\s+written\b/iu,
  /\b(?:replace\s+me|fill\s+this\s+in|add\s+content\s+here)\b/iu,
] as const;
const SECTION_KIND: Readonly<Record<ContentSection, CatalogEntry['kind']>> = {
  arcade: 'arcade',
  experiences: 'experience',
  tools: 'tool',
  guides: 'guide',
  printables: 'printable',
};

function isRealDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);
  return date.getUTCFullYear() === year && date.getUTCMonth() + 1 === month && date.getUTCDate() === day;
}

function nonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidProductWebsiteUrl(value: unknown, expectedSlug?: string): value is string {
  if (!nonEmptyString(value)) return false;
  try {
    const url = new URL(value);
    const expectedPath = expectedSlug ? `/experiences/${expectedSlug}/` : null;
    return url.protocol === 'https:'
      && url.hostname === 'nocharge.net'
      && url.port === ''
      && /^\/experiences\/[a-z0-9]+(?:-[a-z0-9]+)*\/$/.test(url.pathname)
      && (expectedPath === null || url.pathname === expectedPath)
      && url.search === ''
      && url.hash === ''
      && !url.username
      && !url.password;
  } catch {
    return false;
  }
}

function isValidGooglePlayUrl(value: unknown): value is string {
  if (!nonEmptyString(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:'
      && url.hostname === 'play.google.com'
      && url.port === ''
      && url.pathname === '/store/apps/details'
      && /^[A-Za-z0-9_.]+$/u.test(url.searchParams.get('id') ?? '')
      && !url.hash;
  } catch {
    return false;
  }
}

function isValidItchIoUrl(value: unknown): value is string {
  if (!nonEmptyString(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:'
      && url.hostname === 'ittybittybites.itch.io'
      && url.port === ''
      && ['/coos-joint-idle-coffee-syndicate', '/2-second-witness', '/barn-road-chronicles-act-1/'].includes(url.pathname)
      && url.search === ''
      && url.hash === ''
      && !url.username
      && !url.password;
  } catch {
    return false;
  }
}

function isValidCooJointFacebookUrl(value: unknown): value is string {
  return value === COO_JOINT_FACEBOOK_URL;
}

function collectProse(entry: CatalogEntry): string[] {
  const prose = [typeof entry.summary === 'string' ? entry.summary : ''];
  if (entry.kind === 'tool') {
    if (typeof entry.instructions === 'string') prose.push(entry.instructions);
    if (Array.isArray(entry.controls)) prose.push(...entry.controls.filter((item): item is string => typeof item === 'string'));
    if (Array.isArray(entry.howItWorks)) prose.push(...entry.howItWorks.filter((item): item is string => typeof item === 'string'));
    if (entry.workedExample && typeof entry.workedExample === 'object') {
      const example = entry.workedExample;
      if (typeof example.scenario === 'string') prose.push(example.scenario);
      if (typeof example.input === 'string') prose.push(example.input);
      if (Array.isArray(example.steps)) prose.push(...example.steps.filter((item): item is string => typeof item === 'string'));
      if (typeof example.result === 'string') prose.push(example.result);
    }
    if (Array.isArray(entry.pitfalls)) prose.push(...entry.pitfalls.filter((item): item is string => typeof item === 'string'));
    if (Array.isArray(entry.faq)) {
      for (const item of entry.faq) {
        if (!item || typeof item !== 'object') continue;
        if (typeof item.question === 'string') prose.push(item.question);
        if (typeof item.answer === 'string') prose.push(item.answer);
      }
    }
  } else if (entry.kind === 'arcade') {
    const documentation = entry.documentation;
    if (typeof entry.instructions === 'string') prose.push(entry.instructions);
    if (Array.isArray(entry.controls)) prose.push(...entry.controls.filter((item): item is string => typeof item === 'string'));
    if (documentation && typeof documentation === 'object') {
      for (const section of [documentation.howToPlay, documentation.controls, documentation.rulesAndScoring, documentation.tips]) {
        if (Array.isArray(section)) prose.push(...section.filter((item): item is string => typeof item === 'string'));
      }
      if (typeof documentation.relatedIntro === 'string') prose.push(documentation.relatedIntro);
    }
  } else if (entry.kind === 'experience') {
    if (typeof entry.instructions === 'string') prose.push(entry.instructions);
    if (Array.isArray(entry.controls)) prose.push(...entry.controls.filter((item): item is string => typeof item === 'string'));
    const documentation = entry.documentation;
    if (documentation && typeof documentation === 'object') {
      if (typeof documentation.directAnswer === 'string') prose.push(documentation.directAnswer);
      for (const section of [documentation.overview, documentation.keyFeatures, documentation.howDemoWorks, documentation.platformAndAvailability, documentation.evaluationQuestions]) {
        if (Array.isArray(section)) prose.push(...section.filter((item): item is string => typeof item === 'string'));
      }
      if (Array.isArray(documentation.workflows)) {
        for (const workflow of documentation.workflows) {
          if (!workflow || typeof workflow !== 'object') continue;
          if (typeof workflow.title === 'string') prose.push(workflow.title);
          if (typeof workflow.summary === 'string') prose.push(workflow.summary);
          if (Array.isArray(workflow.steps)) prose.push(...workflow.steps.filter((item: unknown): item is string => typeof item === 'string'));
        }
      }
      if (Array.isArray(documentation.useCases)) {
        for (const useCase of documentation.useCases) {
          if (!useCase || typeof useCase !== 'object') continue;
          if (typeof useCase.title === 'string') prose.push(useCase.title);
          if (typeof useCase.description === 'string') prose.push(useCase.description);
        }
      }
      if (Array.isArray(documentation.artwork)) {
        for (const artwork of documentation.artwork) {
          if (!artwork || typeof artwork !== 'object') continue;
          if (typeof artwork.alt === 'string') prose.push(artwork.alt);
          if (typeof artwork.caption === 'string') prose.push(artwork.caption);
        }
      }
      if (Array.isArray(documentation.faq)) {
        for (const item of documentation.faq) {
          if (!item || typeof item !== 'object') continue;
          if (typeof item.question === 'string') prose.push(item.question);
          if (typeof item.answer === 'string') prose.push(item.answer);
        }
      }
    }
  } else if (entry.kind === 'guide' && Array.isArray(entry.sections)) {
    for (const section of entry.sections) {
      if (!section || typeof section !== 'object') continue;
      if (Array.isArray(section.paragraphs)) prose.push(...section.paragraphs.filter((item: unknown): item is string => typeof item === 'string'));
      if (Array.isArray(section.steps)) prose.push(...section.steps.filter((item: unknown): item is string => typeof item === 'string'));
    }
  } else if (entry.kind === 'printable') {
    prose.push(entry.instructions, entry.category, entry.sheetType, ...entry.paperSizes);
  }
  return prose;
}

/** Counts prose once per distinct normalized sentence, so duplicated filler cannot satisfy a publication gate. */
export function countUniqueProseWords(prose: readonly string[]): number {
  const seenSentences = new Set<string>();
  let count = 0;
  for (const block of prose) {
    if (!nonEmptyString(block)) continue;
    const sentences = block.match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/gu) ?? [block];
    for (const sentence of sentences) {
      const normalized = foldAsciiCase(sentence.normalize('NFKC'))
        .replace(/[’‘]/gu, "'")
        .replace(/[^\p{Letter}\p{Number}']+/gu, ' ')
        .trim();
      if (!normalized || seenSentences.has(normalized)) continue;
      seenSentences.add(normalized);
      count += normalized.match(/[\p{Letter}\p{Number}]+(?:'[\p{Letter}\p{Number}]+)*/gu)?.length ?? 0;
    }
  }
  return count;
}

function collectPublicText(entry: CatalogEntry): string[] {
  const text = [entry.title, entry.summary, entry.seo?.title, entry.seo?.description];
  if (entry.kind === 'tool') {
    text.push(entry.instructions, ...(Array.isArray(entry.controls) ? entry.controls : []));
    if (Array.isArray(entry.howItWorks)) text.push(...entry.howItWorks);
    if (entry.workedExample && typeof entry.workedExample === 'object') {
      text.push(entry.workedExample.scenario, entry.workedExample.input ?? '', entry.workedExample.result);
      if (Array.isArray(entry.workedExample.steps)) text.push(...entry.workedExample.steps);
    }
    if (Array.isArray(entry.pitfalls)) text.push(...entry.pitfalls);
    if (Array.isArray(entry.faq)) {
      for (const item of entry.faq) {
        if (item && typeof item === 'object') text.push(item.question, item.answer);
      }
    }
  } else if (entry.kind === 'arcade') {
    text.push(entry.instructions, ...(Array.isArray(entry.controls) ? entry.controls : []));
    const documentation = entry.documentation;
    if (documentation && typeof documentation === 'object') {
      text.push(documentation.relatedIntro);
      for (const section of [documentation.howToPlay, documentation.controls, documentation.rulesAndScoring, documentation.tips]) {
        if (Array.isArray(section)) text.push(...section);
      }
    }
  } else if (entry.kind === 'experience') {
    text.push(entry.instructions ?? '', ...(Array.isArray(entry.controls) ? entry.controls : []));
    const documentation = entry.documentation;
    if (documentation && typeof documentation === 'object') {
      text.push(documentation.directAnswer ?? '');
      for (const section of [documentation.overview, documentation.keyFeatures, documentation.howDemoWorks, documentation.platformAndAvailability, documentation.evaluationQuestions]) {
        if (Array.isArray(section)) text.push(...section);
      }
      if (Array.isArray(documentation.workflows)) {
        for (const workflow of documentation.workflows) {
          if (workflow && typeof workflow === 'object') text.push(workflow.title, workflow.summary, ...(Array.isArray(workflow.steps) ? workflow.steps : []));
        }
      }
      if (Array.isArray(documentation.useCases)) {
        for (const useCase of documentation.useCases) {
          if (useCase && typeof useCase === 'object') text.push(useCase.title, useCase.description);
        }
      }
      if (Array.isArray(documentation.artwork)) {
        for (const artwork of documentation.artwork) {
          if (artwork && typeof artwork === 'object') text.push(artwork.alt, artwork.caption);
        }
      }
      if (Array.isArray(documentation.faq)) {
        for (const item of documentation.faq) {
          if (item && typeof item === 'object') text.push(item.question, item.answer);
        }
      }
    }
  } else if (entry.kind === 'guide' && Array.isArray(entry.sections)) {
    for (const section of entry.sections) {
      if (!section || typeof section !== 'object') continue;
      text.push(section.heading);
      if (Array.isArray(section.paragraphs)) text.push(...section.paragraphs);
      if (Array.isArray(section.steps)) text.push(...section.steps);
    }
  } else if (entry.kind === 'printable') {
    text.push(entry.instructions, entry.sheetType, entry.orientation, ...entry.paperSizes, ...(entry.sheetData?.prompts ?? []), ...(entry.sheetData?.answers ?? []), entry.sheetData?.passage ?? '', entry.sheetData?.example ?? '');
  }
  return text.filter((value): value is string => typeof value === 'string');
}

/** Sudoku printables must ship a complete, valid answer key whose digits match every given. Standard boxes cover 4×4, 6×6 and 9×9; an authored region map replaces the boxes for jigsaw sheets. */
export function sudokuPuzzleIssue(printable: PrintableItem): string | undefined {
  const grid = printable.sheetData?.grid;
  const answers = printable.sheetData?.answers;
  const regions = printable.sheetData?.regions;
  if (!grid || !answers?.length) return 'sudoku printables require an authored grid and answer key.';
  const size = grid.length;
  if (grid.some(row => row.length !== size)) return 'sudoku grids must be square.';
  const boxShape = size === 4 ? [2, 2] : size === 6 ? [2, 3] : size === 9 ? [3, 3] : undefined;
  if (!regions && !boxShape) return 'sudoku grids must be 4×4, 6×6 or 9×9.';
  if (regions && (regions.length !== size || regions.some(row => row.length !== size))) return 'sudoku region maps must match the grid size.';
  const solution = answers.join(' / ').split(' / ').map(row => row.trim().split(/\s+/));
  const digits = Array.from({ length: size }, (_, i) => String(i + 1)).join();
  const isFull = (cells: string[]) => cells.length === size && [...cells].sort().join() === digits;
  if (solution.length !== size || solution.some(row => !isFull(row))) return 'sudoku answer key must be a complete grid of digits 1 to N.';
  const columns = Array.from({ length: size }, (_, c) => solution.map(row => row[c]));
  if (columns.some(column => !isFull(column))) return 'sudoku answer key columns must each contain every digit once.';
  if (regions) {
    const labels = [...new Set(regions.flat())];
    for (const label of labels) {
      const cells = solution.flatMap((row, r) => row.filter((_, c) => regions[r][c] === label));
      if (!isFull(cells)) return 'sudoku answer key regions must each contain every digit once.';
    }
  } else {
    const [boxRows, boxCols] = boxShape!;
    for (let r = 0; r < size; r += boxRows) for (let c = 0; c < size; c += boxCols) {
      const box = solution.slice(r, r + boxRows).flatMap(row => row.slice(c, c + boxCols));
      if (!isFull(box)) return 'sudoku answer key boxes must each contain every digit once.';
    }
  }
  if (grid.some((row, r) => row.some((value, c) => value !== '' && value !== solution[r][c]))) return 'sudoku givens must match the answer key.';
  return undefined;
}

function validateOne(entry: CatalogEntry, index: number): RegistryIssue[] {
  const issues: RegistryIssue[] = [];
  const candidate = entry !== null && typeof entry === 'object'
    ? entry as CatalogEntry & { status: string; section: string; kind: string }
    : {} as CatalogEntry & { status: string; section: string; kind: string };
  const issue = (code: RegistryIssue['code'], message: string) => issues.push({
    code,
    message,
    entryId: nonEmptyString(candidate.id) ? candidate.id : `row-${index + 1}`,
    ...(nonEmptyString(candidate.slug) ? { slug: candidate.slug } : {}),
  });

  if (!nonEmptyString(candidate.id)) issue('invalid-field', 'id must be a non-empty string.');
  if (!nonEmptyString(candidate.slug) || !SLUG_PATTERN.test(candidate.slug)) issue('invalid-slug', 'slug must use lowercase letters, digits, and single hyphens.');
  if (!VALID_STATUSES.has(candidate.status as ContentStatus)) issue('invalid-status', `status must be draft, published, or archived (received ${String(candidate.status)}).`);
  if (!nonEmptyString(candidate.title)) issue('invalid-field', 'title is required.');
  if (!nonEmptyString(candidate.summary) || candidate.summary.trim().length < 24) issue('invalid-field', 'summary must contain at least 24 characters.');
  if (!CONTENT_SECTIONS.some((section) => section.id === candidate.section)) issue('invalid-section', `unknown section ${String(candidate.section)}.`);
  if (CONTENT_SECTIONS.some((section) => section.id === candidate.section) && SECTION_KIND[candidate.section as ContentSection] !== candidate.kind) {
    issue('invalid-kind', `kind ${candidate.kind} does not match section ${candidate.section}.`);
  }
  if (!nonEmptyString(candidate.category)) issue('invalid-field', 'category is required.');
  if (!Array.isArray(candidate.tags) || candidate.tags.length === 0 || candidate.tags.some((tag) => !nonEmptyString(tag))) {
    issue('invalid-field', 'tags must contain at least one non-empty string.');
  } else {
    const normalizedTags = candidate.tags.map((tag) => foldAsciiCase(tag.trim()));
    if (new Set(normalizedTags).size !== normalizedTags.length) issue('invalid-field', 'tags must not contain duplicates.');
  }
  if (typeof candidate.featured !== 'boolean') issue('invalid-field', 'featured must be an explicit boolean.');
  if (!nonEmptyString(candidate.publishedAt) || !isRealDate(candidate.publishedAt)) issue('invalid-date', 'publishedAt must be a valid YYYY-MM-DD date.');
  if (!nonEmptyString(candidate.updatedAt) || !isRealDate(candidate.updatedAt)) issue('invalid-date', 'updatedAt must be a valid YYYY-MM-DD date.');
  if (nonEmptyString(candidate.publishedAt) && nonEmptyString(candidate.updatedAt)
    && isRealDate(candidate.publishedAt) && isRealDate(candidate.updatedAt)
    && candidate.updatedAt < candidate.publishedAt) issue('invalid-date', 'updatedAt must not be earlier than publishedAt.');
  if (!candidate.seo || !nonEmptyString(candidate.seo.title) || !nonEmptyString(candidate.seo.description)) {
    issue('invalid-field', 'seo.title and seo.description are required.');
  }

  if (candidate.relatedSlugs !== undefined) {
    if (!Array.isArray(candidate.relatedSlugs) || candidate.relatedSlugs.some((slug: unknown) => !nonEmptyString(slug) || !SLUG_PATTERN.test(slug))) {
      issue('invalid-related-link', 'relatedSlugs must be an array of valid lowercase content slugs.');
    } else if (new Set(candidate.relatedSlugs.map((slug) => foldAsciiCase(slug))).size !== candidate.relatedSlugs.length) {
      issue('invalid-related-link', 'relatedSlugs must not contain duplicates.');
    }
  }

  const editorialExperience = candidate.kind === 'experience'
    && (candidate as ExperienceItem).presentation === 'editorial-mini-site';
  const showcaseExperience = candidate.kind === 'experience'
    && (candidate as ExperienceItem).presentation === 'showcase';
  if (candidate.kind === 'arcade' || candidate.kind === 'experience' || candidate.kind === 'tool') {
    const interactive = candidate as ArcadeItem | ExperienceItem | ToolItem;
    if (!editorialExperience && !showcaseExperience) {
      if (!nonEmptyString(interactive.moduleId)) issue('invalid-content', 'interactive entries require a moduleId.');
      if (typeof interactive.moduleLoader !== 'function') issue('invalid-content', 'interactive entries require a lazy module loader.');
      if (!nonEmptyString(interactive.instructions) || interactive.instructions.trim().length < 40) issue('invalid-content', 'interactive entries require substantive instructions.');
      if (!Array.isArray(interactive.controls) || interactive.controls.length === 0 || interactive.controls.some((control) => !nonEmptyString(control))) {
        issue('invalid-content', 'interactive entries require a non-empty controls list.');
      }
    }
    if (candidate.kind === 'arcade' && candidate.status === 'published') {
      const arcade = candidate as ArcadeItem;
      const documentation = arcade.documentation;
      if (arcade.orientation !== undefined && arcade.orientation !== 'portrait' && arcade.orientation !== 'landscape') {
        issue('invalid-content', 'Arcade orientation must be portrait or landscape.');
      }
      if (arcade.runtimeContract !== 'nocharge-arcade-v1') {
        issue('invalid-content', 'published Arcade games require the nocharge-arcade-v1 runtime contract.');
      }
      if (!Array.isArray(arcade.h5Breakpoints) || arcade.h5Breakpoints.length === 0
        || arcade.h5Breakpoints.some((point) => point !== 'round-end' && point !== 'game-over')
        || new Set(arcade.h5Breakpoints).size !== arcade.h5Breakpoints.length) {
        issue('invalid-content', 'published Arcade games require unique, natural round-end or game-over H5 breakpoints.');
      }
      const editorialSections = [
        ['How to Play', documentation?.howToPlay],
        ['Controls', documentation?.controls],
        ['Rules & Scoring', documentation?.rulesAndScoring],
        ['Tips', documentation?.tips],
      ] as const;
      for (const [name, paragraphs] of editorialSections) {
        if (!Array.isArray(paragraphs) || paragraphs.length < 3
          || paragraphs.some((paragraph) => !nonEmptyString(paragraph) || paragraph.trim().length < 80)) {
          issue('invalid-content', `published Arcade games require at least three substantive ${name} items.`);
        }
      }
      if (!documentation || !nonEmptyString(documentation.relatedIntro) || documentation.relatedIntro.trim().length < 80) {
        issue('invalid-content', 'published Arcade games require an authored Related Guides & Tools introduction.');
      }
      if (!Array.isArray(arcade.relatedSlugs) || arcade.relatedSlugs.length === 0) {
        issue('invalid-related-link', 'published Arcade games require related published guides or tools.');
      }
      const words = countUniqueProseWords(collectProse(arcade));
      if (words < 400) issue('arcade-word-count', `published Arcade game has ${words} unique explanatory words; at least 400 are required.`);
    }
    if (candidate.kind === 'tool' && candidate.status === 'published') {
      const tool = candidate as ToolItem;
      if (!Array.isArray(tool.howItWorks) || tool.howItWorks.length < 2
        || tool.howItWorks.some((paragraph) => !nonEmptyString(paragraph) || paragraph.trim().length < 80)) {
        issue('invalid-content', 'published tools require at least two substantive howItWorks paragraphs.');
      }
      const example = tool.workedExample;
      if (!example || typeof example !== 'object' || !nonEmptyString(example.scenario)
        || !Array.isArray(example.steps) || example.steps.length < 2 || example.steps.some((step) => !nonEmptyString(step))
        || !nonEmptyString(example.result)) {
        issue('invalid-content', 'published tools require a complete workedExample with a scenario, steps, and result.');
      }
      if (!Array.isArray(tool.pitfalls) || tool.pitfalls.length === 0 || tool.pitfalls.some((pitfall) => !nonEmptyString(pitfall))) {
        issue('invalid-content', 'published tools require at least one substantive common pitfall.');
      }
      if (!Array.isArray(tool.faq) || tool.faq.length === 0 || tool.faq.some((item) => !item || !nonEmptyString(item.question) || !nonEmptyString(item.answer))) {
        issue('invalid-content', 'published tools require FAQ entries with a question and answer.');
      }
      if (!Array.isArray(tool.relatedSlugs) || tool.relatedSlugs.length === 0) {
        issue('invalid-related-link', 'published tools require at least one related guide or tool.');
      }
      const words = countUniqueProseWords(collectProse(tool));
      if (words < TOOL_MIN_WORDS) issue('tool-word-count', `published tool has ${words} unique explanatory words; at least ${TOOL_MIN_WORDS} are required.`);
    }
    if (candidate.kind === 'experience' && candidate.status === 'published') {
      const experience = candidate as ExperienceItem;
      const documentation = experience.documentation;
      const editorial = experience.presentation === 'editorial-mini-site';
      const showcase = experience.presentation === 'showcase';
      if (experience.presentation !== undefined && experience.presentation !== 'editorial-mini-site'
        && experience.presentation !== 'interactive-demo' && experience.presentation !== 'showcase') {
        issue('invalid-content', 'Experience presentation must be interactive-demo, showcase, or editorial-mini-site.');
      }
      const sections = [
        ['Overview', documentation?.overview, 2, 80],
        ['Key Features', documentation?.keyFeatures, 3, 40],
        ...(!editorial && !showcase ? [['How the Demo Works', documentation?.howDemoWorks, 2, 80] as const] : []),
        ['Platform & Availability', documentation?.platformAndAvailability, 2, 80],
      ] as const;
      for (const [name, items, minimumCount, minimumLength] of sections) {
        if (!Array.isArray(items) || items.length < minimumCount
          || items.some((item) => !nonEmptyString(item) || item.trim().length < minimumLength)) {
          issue('invalid-content', `published experiences require at least ${minimumCount} substantive ${name} items.`);
        }
      }
      if (editorial) {
        if (!nonEmptyString(documentation?.directAnswer) || documentation.directAnswer.trim().length < 80) {
          issue('invalid-content', 'editorial Experience pages require a substantive direct-answer block.');
        }
        if (!Array.isArray(documentation?.workflows) || documentation.workflows.length < 2
          || documentation.workflows.some((workflow) => !workflow || !nonEmptyString(workflow.title)
            || !nonEmptyString(workflow.summary) || workflow.summary.trim().length < 60
            || !Array.isArray(workflow.steps) || workflow.steps.length < 3
            || workflow.steps.some((step: unknown) => !nonEmptyString(step)))) {
          issue('invalid-content', 'editorial Experience pages require at least two substantive workflows with three steps each.');
        }
        if (!Array.isArray(documentation?.useCases) || documentation.useCases.length < 3
          || documentation.useCases.some((useCase) => !useCase || !nonEmptyString(useCase.title)
            || !nonEmptyString(useCase.description) || useCase.description.trim().length < 50)) {
          issue('invalid-content', 'editorial Experience pages require at least three substantive use cases.');
        }
        if (!Array.isArray(documentation?.evaluationQuestions) || documentation.evaluationQuestions.length < 3
          || documentation.evaluationQuestions.some((question) => !nonEmptyString(question) || question.trim().length < 35)) {
          issue('invalid-content', 'editorial Experience pages require at least three product-evaluation questions.');
        }
        if (!isValidProductWebsiteUrl(experience.productWebsiteUrl, experience.slug)) {
          issue('invalid-content', 'editorial Experience pages require a canonical HTTPS NoCharge experience URL.');
        }
        if (experience.googlePlayUrl !== undefined || experience.itchIoUrl !== undefined) {
          issue('invalid-content', 'editorial Experience pages cannot link to app stores or third-party projects.');
        }
        if (experience.appLegalSlug !== experience.slug || experience.appLegalSlug !== 'profivue' && experience.appLegalSlug !== 'rideside') {
          issue('invalid-content', 'editorial Android app overviews require their matching app-specific legal route.');
        }
        if (!Array.isArray(documentation?.artwork) || documentation.artwork.length < 1
          || documentation.artwork.some((artwork) => !artwork || !nonEmptyString(artwork.manifestAssetId)
            || !nonEmptyString(artwork.runtimeManifestAssetId) || !nonEmptyString(artwork.src)
            || !Number.isInteger(artwork.width) || artwork.width < 1
            || !Number.isInteger(artwork.height) || artwork.height < 1
            || !nonEmptyString(artwork.alt) || artwork.alt.trim().length < 50
            || !nonEmptyString(artwork.caption) || artwork.caption.trim().length < 30)) {
          issue('invalid-content', 'editorial Experience pages require locally registered artwork with dimensions, descriptive alt text, and captions.');
        }
      }
      if (showcase) {
        if (experience.moduleId || experience.moduleLoader || experience.instructions || experience.controls) {
          issue('invalid-content', 'Static showcase Experiences cannot declare an interactive module, instructions, or controls.');
        }
        if (!nonEmptyString(documentation?.directAnswer) || documentation.directAnswer.trim().length < 80) {
          issue('invalid-content', 'Static showcase Experiences require a substantive direct-answer entity definition.');
        }
        const approvedTrailerId = experience.slug === 'coosjoint' ? 'bNMkbd4iv-g'
          : experience.slug === 'twosecondwitness' ? 'tOFySpe6yt0' : undefined;
        if (approvedTrailerId && (!Array.isArray(experience.youtubeTrailers) || experience.youtubeTrailers.length !== 1
          || experience.youtubeTrailers[0]?.videoId !== approvedTrailerId
          || !nonEmptyString(experience.youtubeTrailers[0]?.title))) {
          issue('invalid-content', 'Coo’s Joint and The 2-Second Witness require only their approved click-to-load official trailer.');
        }
        if (!approvedTrailerId && experience.youtubeTrailers !== undefined) {
          issue('invalid-content', 'Only Coo’s Joint and The 2-Second Witness may publish a YouTube trailer.');
        }
        if (experience.slug !== 'barn-road-chronicles'
          && (experience.appLegalSlug !== experience.slug || !isValidGooglePlayUrl(experience.googlePlayUrl))) {
          issue('invalid-content', 'Android app showcases require their matching app-specific legal route and a verified Google Play URL.');
        }
      }
      if (experience.slug === 'barn-road-chronicles'
        && (experience.presentation !== 'interactive-demo'
          || experience.moduleId !== 'barn-road-chronicles'
          || !experience.h5GamesAdsCandidate
          || !isValidItchIoUrl(experience.itchIoUrl)
          || experience.googlePlayUrl !== undefined
          || experience.productWebsiteUrl !== undefined
          || experience.appLegalSlug !== undefined
          || experience.facebookUrl !== undefined
          || experience.youtubeTrailers !== undefined)) {
        issue('invalid-content', 'Barn Road Chronicles must publish its local HTML5 game, verified optional itch.io listing, no app-store destinations, and only a deferred H5 Games Ads candidate.');
      }
      if (!documentation || !Array.isArray(documentation.faq) || documentation.faq.length < 3
        || documentation.faq.some((item) => !item || !nonEmptyString(item.question) || item.question.trim().length < 15
          || !nonEmptyString(item.answer) || item.answer.trim().length < 60)) {
        issue('invalid-content', 'published experiences require at least three substantive FAQ answers.');
      }
      if (!Array.isArray(experience.relatedSlugs) || experience.relatedSlugs.length === 0) {
        issue('invalid-related-link', 'published experiences require related published entries.');
      }
      if (experience.productWebsiteUrl !== undefined && !isValidProductWebsiteUrl(experience.productWebsiteUrl, experience.slug)) {
        issue('invalid-content', 'experience productWebsiteUrl must be the canonical HTTPS NoCharge experience URL.');
      }
      if (experience.googlePlayUrl !== undefined && !isValidGooglePlayUrl(experience.googlePlayUrl)) {
        issue('invalid-content', 'experience googlePlayUrl must be a direct verified Google Play app-details URL.');
      }
      if (experience.itchIoUrl !== undefined && !isValidItchIoUrl(experience.itchIoUrl)) {
        issue('invalid-content', 'experience itchIoUrl must be a verified project page on the ITTYBITTYBITES creator host.');
      }
      if (experience.slug === 'coosjoint') {
        if (!isValidCooJointFacebookUrl(experience.facebookUrl)) {
          issue('invalid-content', 'Coo’s Joint requires its verified direct Facebook profile URL.');
        }
      } else if (experience.facebookUrl !== undefined) {
        issue('invalid-content', 'Only Coo’s Joint may publish its verified direct Facebook profile URL.');
      }
      const words = countUniqueProseWords(collectProse(experience));
      if (words < EXPERIENCE_MIN_WORDS) issue('experience-word-count', `published experience has ${words} unique explanatory words; at least ${EXPERIENCE_MIN_WORDS} are required.`);
    }
  } else if (candidate.kind === 'guide') {
    const guide = candidate as GuideArticle;
    if (candidate.status === 'published' && (!Array.isArray(guide.sections) || guide.sections.length < 4)) {
      issue('invalid-content', 'published guides require at least four structured sections.');
    }
    if (!Array.isArray(guide.sections)) {
      if (candidate.status === 'published') issue('invalid-content', 'published guides require structured sections.');
    } else {
      const headings = new Set<string>();
      for (const sectionValue of guide.sections as readonly unknown[]) {
        if (!sectionValue || typeof sectionValue !== 'object') {
          if (candidate.status === 'published') issue('invalid-content', 'guide sections must be objects with a heading and substantive paragraphs.');
          continue;
        }
        const section = sectionValue as { heading?: unknown; paragraphs?: unknown; steps?: unknown; links?: unknown };
        const heading = nonEmptyString(section.heading) ? section.heading : 'Untitled';
        const normalizedHeading = foldAsciiCase(heading.trim());
        if (candidate.status === 'published') {
          if (!nonEmptyString(section.heading) || !Array.isArray(section.paragraphs) || section.paragraphs.length === 0
            || section.paragraphs.some((paragraph: unknown) => !nonEmptyString(paragraph) || paragraph.trim().length < 80)) {
            issue('invalid-content', `guide section “${heading}” requires a heading and substantive paragraphs.`);
          }
          if (headings.has(normalizedHeading)) issue('invalid-content', `guide heading “${heading}” is duplicated.`);
          headings.add(normalizedHeading);
          if (section.links !== undefined && (!Array.isArray(section.links) || section.links.some((link: unknown) => !link || typeof link !== 'object' || !('label' in link) || !nonEmptyString(link.label) || !('path' in link) || typeof link.path !== 'string' || !/^\/(?!\/)[a-z0-9/-]+\/$/.test(link.path)))) issue('invalid-content', 'Guide links require a label and an internal canonical path.');
          if (section.steps !== undefined && (!Array.isArray(section.steps) || section.steps.some((step: unknown) => !nonEmptyString(step)))) {
            issue('invalid-content', `guide section “${heading}” has an invalid steps list.`);
          }
        }
      }
    }
    if (candidate.status === 'published') {
      if (!Array.isArray(guide.relatedSlugs) || guide.relatedSlugs.length === 0) {
        issue('invalid-related-link', 'published guides require at least one related guide or tool.');
      }
      const words = countUniqueProseWords(collectProse(guide));
      if (words < GUIDE_MIN_WORDS) issue('guide-word-count', `published guide has ${words} unique explanatory words; at least ${GUIDE_MIN_WORDS} are required.`);
    }
  } else if (candidate.kind === 'printable') {
    const printable = candidate as PrintableItem;
    if (candidate.status === 'published') {
      if (!['sudoku', 'nonogram', 'word-search', 'math-practice', 'reading-log', 'mini-sudoku', 'maze', 'color-by-number', 'level-design', 'dots-and-boxes', 'battleship', 'ultimate-tic-tac-toe', 'tic-tac-toe', 'hangman', 'scorecard', 'cryptogram', 'worksheet'].includes(printable.sheetType)) {
        issue('invalid-content', 'published printables require a registered sheet type.');
      }
      if (!Array.isArray(printable.paperSizes) || !printable.paperSizes.includes('letter') || !printable.paperSizes.includes('a4')
        || printable.paperSizes.some((size) => size !== 'letter' && size !== 'a4')
        || new Set(printable.paperSizes).size !== printable.paperSizes.length) {
        issue('invalid-content', 'published printables must support both US Letter and A4 paper sizes.');
      }
      if (printable.orientation !== 'portrait') issue('invalid-content', 'published printables require a supported portrait layout.');
      if (printable.sheetType === 'worksheet' && !printable.sheetData) issue('invalid-content', 'worksheets require authored data.');
      if (printable.leafId !== undefined && !plannedPrintableLeaves.some(leaf => leaf.id === printable.leafId)) issue('invalid-content', 'unknown published printable leaf ID.');
      if (printable.sheetType === 'sudoku' || printable.sheetType === 'mini-sudoku') {
        const puzzleIssue = sudokuPuzzleIssue(printable);
        if (puzzleIssue) issue('invalid-content', puzzleIssue);
      }
      if (printable.sheetData) {
        const { prompts, grid, answers, passage, example, responseLines, vocabulary, clockModel, fractionModel, logicGroups, activity, layout, difficulty } = printable.sheetData;
        if (activity !== undefined && !isPaperActivity(activity)) issue('invalid-content', 'invalid authored paper activity layout.');
        if (layout !== undefined && !PRINTABLE_LAYOUT_VARIANTS.includes(layout)) issue('invalid-content', 'authored sheet layouts must name a registered layout variant.');
        if (difficulty !== undefined) {
          if (!PRINTABLE_DIFFICULTIES.includes(difficulty)) issue('invalid-content', 'authored puzzle difficulty must name a registered tier.');
          // A tier is a claim about the puzzle, so it is recomputed from the grid
          // rather than trusted: a mislabelled sheet fails publication.
          const reading = readSudokuDifficulty(grid, printable.sheetData?.regions);
          if (!reading) issue('invalid-content', 'a difficulty tier requires an authored sudoku grid.');
          else if (reading.difficulty !== difficulty) issue('invalid-content', `authored difficulty ${difficulty} does not match the grid reading ${reading.difficulty}.`);
        }
        if (logicGroups !== undefined && (!Array.isArray(logicGroups) || logicGroups.length !== 3
          || logicGroups.some(group => !group || !nonEmptyString(group.label) || !Array.isArray(group.members)
            || ![3, 4, 5].includes(group.members.length) || group.members.length !== logicGroups[0]?.members?.length
            || group.members.some((member: unknown) => !nonEmptyString(member)) || new Set(group.members).size !== group.members.length)
          || new Set(logicGroups.map(group => group.label)).size !== 3)) {
          issue('invalid-content', 'logic grids require three uniquely labeled groups of three, four or five distinct members.');
        }
        if (passage !== undefined && !nonEmptyString(passage)) issue('invalid-content', 'worksheet passage must be non-empty.');
        if (example !== undefined && !nonEmptyString(example)) issue('invalid-content', 'worksheet example must be non-empty.');
        if (vocabulary !== undefined && (!Array.isArray(vocabulary) || !vocabulary.length || vocabulary.some(v => !v || !nonEmptyString(v.term) || !nonEmptyString(v.definition)))) issue('invalid-content', 'worksheet vocabulary requires non-empty terms and definitions.');
        if (clockModel !== undefined && (!clockModel || !Number.isInteger(clockModel.hour) || clockModel.hour < 1 || clockModel.hour > 12 || !Number.isInteger(clockModel.minute) || clockModel.minute < 0 || clockModel.minute > 59 || !nonEmptyString(clockModel.explanation))) issue('invalid-content', 'clock models require valid hour/minute values and an explanation.');
        if (fractionModel !== undefined && (!fractionModel || !Number.isInteger(fractionModel.denominator) || fractionModel.denominator < 2 || fractionModel.denominator > 12 || !Number.isInteger(fractionModel.numerator) || fractionModel.numerator < 0 || fractionModel.numerator > fractionModel.denominator || !nonEmptyString(fractionModel.explanation))) issue('invalid-content', 'fraction models require a supported proper fraction and explanation.');
        if (responseLines !== undefined && (!Number.isInteger(responseLines) || responseLines < 1 || responseLines > 4)) issue('invalid-content', 'response lines must be between 1 and 4.');
        if (!Array.isArray(prompts) || prompts.length < 2 || prompts.some((prompt) => !nonEmptyString(prompt))) {
          issue('invalid-content', 'authored printable sheets require at least two non-empty prompts.');
        }
        if (grid && (!Array.isArray(grid) || !grid.length || grid.some((row) => !Array.isArray(row) || row.length !== grid[0].length || row.some((cell) => typeof cell !== 'string')))) {
          issue('invalid-content', 'authored printable grids must be non-empty rectangular string arrays.');
        }
        if (printable.answerKeyAvailable !== Boolean(answers?.length) || answers?.some((answer) => !nonEmptyString(answer))) {
          issue('invalid-content', 'authored printable answer availability must match its non-empty answers.');
        }
      }
      if (typeof printable.answerKeyAvailable !== 'boolean') issue('invalid-content', 'published printables must explicitly declare answer-key availability.');
      if (!nonEmptyString(printable.instructions) || printable.instructions.trim().length < 80) {
        issue('invalid-content', 'published printables require substantive on-page instructions.');
      }
      if (!Array.isArray(printable.relatedSlugs) || printable.relatedSlugs.length === 0) {
        issue('invalid-related-link', 'published printables require at least one related Arcade game, guide, or tool.');
      }
    }
  } else {
    issue('invalid-kind', `unknown content kind ${String((candidate as { kind?: unknown }).kind)}.`);
  }

  if (candidate.status === 'published') {
    const matched = collectPublicText(candidate as CatalogEntry).find((value) => PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(value)));
    if (matched) issue('placeholder-content', 'published content contains a placeholder phrase.');
  }

  return issues;
}

export function validateContentRegistry(entries: readonly CatalogEntry[]): RegistryIssue[] {
  const issues = entries.flatMap(validateOne);
  const ids = new Map<string, CatalogEntry>();
  const slugs = new Map<string, CatalogEntry>();
  const publishedSeoTitles = new Map<string, CatalogEntry>();
  const publishedSeoDescriptions = new Map<string, CatalogEntry>();
  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') continue;
    const normalizedId = nonEmptyString(entry.id) ? foldAsciiCase(entry.id.trim()) : '';
    const normalizedSlug = nonEmptyString(entry.slug) ? foldAsciiCase(entry.slug.trim()) : '';
    if (normalizedId && ids.has(normalizedId)) {
      issues.push({ code: 'duplicate-id', message: `duplicate content id “${entry.id}”.`, entryId: entry.id, slug: entry.slug });
    } else if (normalizedId) ids.set(normalizedId, entry);
    if (normalizedSlug && slugs.has(normalizedSlug)) {
      issues.push({ code: 'duplicate-slug', message: `duplicate slug “${entry.slug}”; slugs must be globally unique.`, entryId: entry.id, slug: entry.slug });
    } else if (normalizedSlug) slugs.set(normalizedSlug, entry);

    if (entry.status !== 'published' || !entry.seo) continue;
    const normalizedTitle = nonEmptyString(entry.seo.title)
      ? foldAsciiCase(entry.seo.title.normalize('NFKC').replace(/\s+/gu, ' ').trim())
      : '';
    const normalizedDescription = nonEmptyString(entry.seo.description)
      ? foldAsciiCase(entry.seo.description.normalize('NFKC').replace(/\s+/gu, ' ').trim())
      : '';
    if (normalizedTitle && publishedSeoTitles.has(normalizedTitle)) {
      issues.push({ code: 'duplicate-seo-title', message: `duplicate published SEO title “${entry.seo.title}”.`, entryId: entry.id, slug: entry.slug });
    } else if (normalizedTitle) publishedSeoTitles.set(normalizedTitle, entry);
    if (normalizedDescription && publishedSeoDescriptions.has(normalizedDescription)) {
      issues.push({ code: 'duplicate-seo-description', message: `duplicate published SEO description for “${entry.slug}”.`, entryId: entry.id, slug: entry.slug });
    } else if (normalizedDescription) publishedSeoDescriptions.set(normalizedDescription, entry);
  }

  for (const entry of entries) {
    if (!entry || typeof entry !== 'object' || !Array.isArray(entry.relatedSlugs)) continue;
    for (const relatedSlug of entry.relatedSlugs) {
      if (!nonEmptyString(relatedSlug)) continue;
      const target = slugs.get(foldAsciiCase(relatedSlug.trim()));
      if (!target) {
        issues.push({ code: 'invalid-related-link', message: `related slug “${relatedSlug}” does not resolve to a registry entry.`, entryId: entry.id, slug: entry.slug });
        continue;
      }
      if (entry.status === 'published' && target.status !== 'published') {
        issues.push({ code: 'invalid-related-link', message: `published entry “${entry.slug}” cannot link to unpublished content “${relatedSlug}”.`, entryId: entry.id, slug: entry.slug });
      }
      if (entry.status === 'published' && (entry.kind === 'tool' || entry.kind === 'guide' || entry.kind === 'arcade' || entry.kind === 'printable')) {
        const supportedRelatedKind = target.kind === 'tool'
          || target.kind === 'guide'
          || entry.kind === 'tool' && target.kind === 'printable'
          || entry.kind === 'guide' && (target.kind === 'printable' || target.kind === 'experience')
          || entry.kind === 'printable' && (target.kind === 'arcade' || target.kind === 'printable');
        if (!supportedRelatedKind) {
          const allowed = entry.kind === 'printable' ? 'published Arcade games, tools, guides, or printables' : entry.kind === 'guide' ? 'published tools, guides, printables, or Experiences' : entry.kind === 'tool' ? 'published tools, guides, or printables' : 'published tools or guides';
          issues.push({ code: 'invalid-related-link', message: `published ${entry.kind} “${entry.slug}” may relate only to ${allowed}.`, entryId: entry.id, slug: entry.slug });
        }
      }
      if (nonEmptyString(entry.slug) && foldAsciiCase(entry.slug) === foldAsciiCase(relatedSlug.trim())) {
        issues.push({ code: 'invalid-related-link', message: `entry “${entry.slug}” cannot link to itself.`, entryId: entry.id, slug: entry.slug });
      }
    }
  }
  return issues;
}

export function assertValidContentRegistry(entries: readonly CatalogEntry[] = contentRegistry): void {
  const issues = validateContentRegistry(entries);
  if (issues.length > 0) {
    throw new Error(`Invalid NoCharge content registry:\n${issues.map((item) => `- ${item.code}: ${item.message}`).join('\n')}`);
  }
}

assertValidContentRegistry(contentRegistry);

export function getPublishedEntries(entries: readonly CatalogEntry[] = contentRegistry): PublishedCatalogEntry[] {
  // Fail closed at selector boundaries as well as module initialization: a caller
  // cannot accidentally turn an invalid published record into a public route.
  // The default array is already validated at module scope, so revalidating it on
  // every selector call would only repeat O(n) work during prerender.
  if (entries !== contentRegistry) assertValidContentRegistry(entries);
  return entries.filter((entry): entry is PublishedCatalogEntry => entry.status === 'published');
}

export function getPublishedBySection(section: ContentSection, entries: readonly CatalogEntry[] = contentRegistry): PublishedCatalogEntry[] {
  return getPublishedEntries(entries).filter((entry) => entry.section === section);
}

export function getPublishedBySlug(
  section: ContentSection,
  slug: string,
  entries: readonly CatalogEntry[] = contentRegistry,
): PublishedCatalogEntry | undefined {
  const normalizedSlug = foldAsciiCase(slug.trim());
  return getPublishedBySection(section, entries).find((entry) => entry.slug === normalizedSlug);
}

export function getFeaturedEntries(
  section?: ContentSection,
  entries: readonly CatalogEntry[] = contentRegistry,
): PublishedCatalogEntry[] {
  return getFeaturedCardEntries(getPublishedEntries(entries), section);
}

export function getRelatedEntries(
  entry: PublishedCatalogEntry,
  limit = 3,
  entries: readonly CatalogEntry[] = contentRegistry,
): PublishedCatalogEntry[] {
  return getRelatedCardEntries(getPublishedEntries(entries), entry, limit);
}

export type { ContentFacets } from './cardSelectors';

export function getFacets(entries: readonly CatalogEntry[] = contentRegistry, section?: ContentSection): ContentFacets {
  return getFacetsOfCardEntries(getPublishedEntries(entries), section);
}

export { getContentPath, getSectionDefinition } from './sections';

export function getPublishedContentRoutePaths(entries: readonly CatalogEntry[] = contentRegistry): string[] {
  return getPublishedEntries(entries).map(getContentPath);
}

export const publishedContent = getPublishedEntries();
export const contentRouteCounts = {
  arcade: getPublishedBySection('arcade').length,
  experiences: getPublishedBySection('experiences').length,
  tools: getPublishedBySection('tools').length,
  guides: getPublishedBySection('guides').length,
  printables: getPublishedBySection('printables').length,
} as const;

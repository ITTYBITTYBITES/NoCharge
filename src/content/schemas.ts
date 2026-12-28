import type { PaperActivity } from './paperActivities';
import type { ComponentType } from 'react';
import type { AssetIconId } from '../assets/iconIds';

export type ContentStatus = 'draft' | 'published' | 'archived';

export type ContentSection = 'arcade' | 'experiences' | 'tools' | 'guides' | 'printables';

export type InteractiveModuleId =
  | 'mancala' | 'slitherlink' | 'warehouse-push' | 'pipe-connect'
  | 'pattern-pairs'
  | 'sum-sprint'
  | 'simon'
  | 'lights-out'
  | 'last-token'
  | 'hangman'
  | 'tic-tac-toe'
  | 'four-in-a-row'
  | 'twenty-forty-eight'
  | 'word-loom'
  | 'beacon-lattice'
  | 'checkers'
  | 'color-flip'
  | 'dots-and-boxes'
  | 'freecell'
  | 'gomoku'
  | 'klondike'
  | 'memory-match'
  | 'minesweeper'
  | 'mini-sudoku'
  | 'nine-mens-morris'
  | 'nonogram'
  | 'pass-the-picture'
  | 'reversi'
  | 'sudoku-9x9'
  | 'tile-garden'
  | 'word-search'
  | 'word-tile-rush'
  | 'draft-game'
  | 'coos-joint-coffee-idle'
  | 'two-second-witness'
  | 'shattered-foil' | 'yearglass-sanctuary'
  | 'barn-road-chronicles'
  | 'visual-timer' | 'tournament-bracket' | 'dice-roller' | 'tap-metronome' | 'screen-calculator'
  | 'word-counter'
  | 'json-workbench'
  | 'contrast-checker'
  | 'discovery-wheel'
  | 'game-finder'
  | 'session-planner'
  | 'random-activity'
  | 'ambient-mixer'
  | 'singing-bowl-engine'
  | 'reduced-motion-tester'
  | 'touch-target-checker'
  | 'storage-inspector'
  | 'zoom-visualizer'
  | 'nonogram-clue-calculator'
  | 'solitaire-comparator'
  | 'sudoku-helper'
  | 'focus-order-demo'
  | 'word-scoring';

export type InteractiveModuleLoader = () => Promise<{ default: ComponentType }>;

export interface SEOFields {
  title: string;
  description: string;
}

export interface CatalogEntryBase<S extends ContentSection, K extends string> {
  id: string;
  slug: string;
  status: ContentStatus;
  title: string;
  summary: string;
  section: S;
  kind: K;
  category: string;
  tags: readonly string[];
  featured: boolean;
  publishedAt: string;
  updatedAt: string;
  seo: SEOFields;
  /** Explicit, registry-resolved links; drafts may point to other drafts. */
  relatedSlugs?: readonly string[];
  /** Optional, manifest-backed inline icon; game entries must not receive tool artwork. */
  assetIconId?: AssetIconId | null;
}

export type ArcadeRuntimeContractVersion = 'nocharge-arcade-v1';
export type ArcadeBreakPoint = 'round-end' | 'game-over';
export type ArcadePauseReason = 'hidden' | 'blur' | 'ad-break';
export type ArcadeGameOutcome = 'win' | 'loss' | 'draw';

export interface ArcadeBreakEvent {
  outcome: ArcadeGameOutcome;
  /** One-based round/sequence number shown to the player. */
  round: number;
}

/** Every Arcade runtime exposes lifecycle actions and explicit natural break callbacks. */
export interface ArcadeGameRuntime {
  init(): void;
  start(): void;
  pause(reason: ArcadePauseReason): void;
  resume(): void;
  destroy(): void;
  onRoundEnd(event: ArcadeBreakEvent): Promise<void>;
  onGameOver(event: ArcadeBreakEvent): Promise<void>;
}

export interface ArcadeDocumentation {
  howToPlay: readonly string[];
  controls: readonly string[];
  rulesAndScoring: readonly string[];
  tips: readonly string[];
  relatedIntro: string;
}

export interface ArcadeItem extends CatalogEntryBase<'arcade', 'arcade'> {
  /** Layout preference; omitted means portrait. This does not lock device rotation. */
  orientation?: 'portrait' | 'landscape';
  moduleId:
    | 'mancala' | 'slitherlink' | 'warehouse-push' | 'pipe-connect'
    | 'pattern-pairs' | 'sum-sprint' | 'simon'
    | 'lights-out' | 'last-token' | 'hangman' | 'tic-tac-toe'
    | 'four-in-a-row' | 'twenty-forty-eight' | 'word-loom'
    | 'beacon-lattice' | 'checkers' | 'color-flip' | 'dots-and-boxes' | 'freecell'
    | 'gomoku' | 'klondike' | 'memory-match' | 'minesweeper' | 'mini-sudoku'
    | 'nine-mens-morris' | 'nonogram' | 'pass-the-picture' | 'reversi' | 'sudoku-9x9'
    | 'tile-garden' | 'word-search' | 'word-tile-rush' | 'draft-game';
  moduleLoader: InteractiveModuleLoader;
  /** Explicit lifecycle contract required by all published Arcade modules. */
  runtimeContract: ArcadeRuntimeContractVersion;
  /** Only these natural end states may request the dormant H5 adapter. */
  h5Breakpoints: readonly ArcadeBreakPoint[];
  /**
   * Below-stage banner policy in the expanded viewport mode. Omitted keeps the
   * reserved strip every game has today; `hidden` unmounts the strip for that
   * game only, leaving its normal on-page slot untouched.
   */
  fullscreenBanner?: 'reserved' | 'hidden';
  instructions: string;
  controls: readonly string[];
  documentation: ArcadeDocumentation;
  /** Published Arcade entries link only to relevant, published Tools or Guides. */
  relatedSlugs: readonly string[];
}

export interface ExperienceFAQ {
  question: string;
  answer: string;
}

export interface ExperienceTrailer {
  title: string;
  videoId: string;
}

export interface ExperienceWorkflow {
  title: string;
  summary: string;
  steps: readonly string[];
}

export interface ExperienceUseCase {
  title: string;
  description: string;
}

export interface ExperienceArtwork {
  manifestAssetId: string;
  runtimeManifestAssetId: string;
  /** Path below the Vite public base, mirrored from the manifest-listed local derivative. */
  src: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
}

export interface ExperienceDocumentation {
  overview: readonly string[];
  keyFeatures: readonly string[];
  /** Present only for locally authored interactive Experiences. */
  howDemoWorks?: readonly string[];
  /** Editorial workflows used by static product mini-sites. */
  directAnswer?: string;
  workflows?: readonly ExperienceWorkflow[];
  useCases?: readonly ExperienceUseCase[];
  evaluationQuestions?: readonly string[];
  artwork?: readonly ExperienceArtwork[];
  platformAndAvailability: readonly string[];
  faq: readonly ExperienceFAQ[];
}

export type ExperienceAppLegalSlug = 'coosjoint' | 'twosecondwitness' | 'profivue' | 'rideside';

interface ExperienceItemBase extends CatalogEntryBase<'experiences', 'experience'> {
  relatedSlugs: readonly string[];
  /** Alternate names and common unpunctuated search variants for structured data. */
  alternateNames?: readonly string[];
  /** Canonical application page URL on NoCharge; legacy subdomains consolidate here. */
  productWebsiteUrl?: string;
  /** Only populated when the owner supplies a verified official Google Play URL. */
  googlePlayUrl?: string;
  /** Verified creator-owned itch.io project page, when one is published. */
  itchIoUrl?: string;
  /** Verified direct social profile URL; currently limited to Coo's Joint's Facebook profile. */
  facebookUrl?: string;
  /** An approved YouTube video ID, loaded only after an explicit play gesture. */
  youtubeTrailers?: readonly ExperienceTrailer[];
  /** App-specific legal route slug for an actual Android app; draft status is shown separately. */
  appLegalSlug?: ExperienceAppLegalSlug;
  /** A future candidate marker only; it never enables or initializes advertising. */
  h5GamesAdsCandidate?: boolean;
}

export interface InteractiveExperienceItem extends ExperienceItemBase {
  /** Omitted on legacy records; these remain interactive by default. */
  presentation?: 'interactive-demo';
  moduleId:
    | 'coos-joint-coffee-idle'
    | 'two-second-witness'
    | 'shattered-foil' | 'yearglass-sanctuary'
  | 'barn-road-chronicles';
  moduleLoader: InteractiveModuleLoader;
  instructions: string;
  controls: readonly string[];
  documentation: ExperienceDocumentation & { howDemoWorks: readonly string[] };
}

export interface ShowcaseExperienceItem extends ExperienceItemBase {
  presentation: 'showcase';
  moduleId?: never;
  moduleLoader?: never;
  instructions?: never;
  controls?: never;
  documentation: ExperienceDocumentation & {
    directAnswer: string;
    howDemoWorks?: never;
    workflows?: never;
    useCases?: never;
    evaluationQuestions?: never;
    artwork?: never;
  };
}

export interface EditorialExperienceItem extends ExperienceItemBase {
  presentation: 'editorial-mini-site';
  appLegalSlug: 'profivue' | 'rideside';
  moduleId?: never;
  moduleLoader?: never;
  instructions?: never;
  controls?: never;
  productWebsiteUrl: string;
  googlePlayUrl?: never;
  itchIoUrl?: never;
  documentation: ExperienceDocumentation & {
    directAnswer: string;
    howDemoWorks?: never;
    workflows: readonly ExperienceWorkflow[];
    useCases: readonly ExperienceUseCase[];
    evaluationQuestions: readonly string[];
    artwork: readonly ExperienceArtwork[];
  };
}

export type ExperienceItem = InteractiveExperienceItem | ShowcaseExperienceItem | EditorialExperienceItem;

export interface ToolFAQ {
  question: string;
  answer: string;
}

export interface ToolWorkedExample {
  scenario: string;
  input?: string;
  steps: readonly string[];
  result: string;
}

export interface ToolItem extends CatalogEntryBase<'tools', 'tool'> {
  moduleId:
    | 'visual-timer' | 'tournament-bracket' | 'dice-roller' | 'tap-metronome' | 'screen-calculator'
    | 'word-counter' | 'json-workbench' | 'contrast-checker'
    | 'discovery-wheel' | 'game-finder' | 'session-planner' | 'random-activity'
    | 'ambient-mixer' | 'singing-bowl-engine' | 'reduced-motion-tester' | 'touch-target-checker'
    | 'storage-inspector' | 'zoom-visualizer' | 'nonogram-clue-calculator'
    | 'solitaire-comparator' | 'sudoku-helper' | 'focus-order-demo' | 'word-scoring';
  moduleLoader: InteractiveModuleLoader;
  instructions: string;
  controls: readonly string[];
  howItWorks: readonly string[];
  workedExample: ToolWorkedExample;
  pitfalls: readonly string[];
  faq: readonly ToolFAQ[];
  relatedSlugs: readonly string[];
}

export interface GuideSection {
  heading: string;
  links?: readonly { label: string; path: string }[];
  table?: { caption: string; headers: readonly string[]; rows: readonly (readonly string[])[] };
  paragraphs: readonly string[];
  steps?: readonly string[];
}

export interface GuideFAQ {
  question: string;
  answer: string;
}

export interface GuideArticle extends CatalogEntryBase<'guides', 'guide'> {
  sections: readonly GuideSection[];
  relatedSlugs: readonly string[];
  /** Optional short FAQ; rendered on the page and mirrored as FAQPage JSON-LD. */
  faq?: readonly GuideFAQ[];
}

export type PrintableSheetType =
  | 'worksheet'
  | 'sudoku'
  | 'nonogram'
  | 'word-search'
  | 'math-practice'
  | 'reading-log'
  | 'mini-sudoku'
  | 'maze'
  | 'color-by-number'
  | 'level-design'
  | 'dots-and-boxes'
  | 'battleship'
  | 'ultimate-tic-tac-toe'
  | 'tic-tac-toe'
  | 'hangman'
  | 'scorecard'
  | 'cryptogram';
export type PrintablePaperSize = 'letter' | 'a4';

/**
 * Authored sheet layout variants. Sheets declare a variant instead of adding a
 * bespoke renderer branch, so a future batch (slots 21+ and post-20 runs) can
 * reuse an existing grid or add one enum member with its CSS.
 */
export type PrintableLayoutVariant =
  | 'matrix'
  | 'timeline'
  | 'itinerary'
  | 'table'
  | 'agenda'
  | 'checklist'
  | 'ledger'
  | 'inventory';

export const PRINTABLE_LAYOUT_VARIANTS: readonly PrintableLayoutVariant[] = [
  'matrix', 'timeline', 'itinerary', 'table', 'agenda', 'checklist', 'ledger', 'inventory',
];

/**
 * Difficulty tiers for authored pencil puzzles. The tier is derived from the
 * puzzle data (see `lib/printableDifficulty.ts`), never typed in by hand, so a
 * later batch cannot label two comparable puzzles differently.
 */
export type PrintableDifficulty = 'starter' | 'steady' | 'considered';

export const PRINTABLE_DIFFICULTIES: readonly PrintableDifficulty[] = ['starter', 'steady', 'considered'];

/** A published, local HTML/SVG sheet with no server-side generation or storage. */
/** Authored blocks for the Game Level Design worksheet family (rendered by LevelDesignWorksheet). */
export type LevelDesignPhase = 'Concept' | 'Blockout' | 'Encounter and puzzle' | 'Polish and playtest';
export type LevelDesignGridStyle = 'square' | 'dot' | 'isometric' | 'graph';
export type LevelDesignBlock =
  | { kind: 'grid'; title: string; hint: string; style: LevelDesignGridStyle; cols: number; rows: number; legend?: readonly { symbol: string; label: string }[] }
  | { kind: 'table'; title: string; hint: string; columns: readonly string[]; rows: readonly string[] }
  | { kind: 'checklist'; title: string; hint: string; items: readonly string[]; columns: 1 | 2 }
  | { kind: 'curve'; title: string; hint: string; xLabel: string; yLabel: string; beats: readonly string[] }
  | { kind: 'frames'; title: string; hint: string; captions: readonly string[] }
  | { kind: 'nodes'; title: string; hint: string; labels: readonly string[] }
  | { kind: 'ruler'; title: string; hint: string; units: string; ticks: number };
export interface LevelDesignSpec {
  phase: LevelDesignPhase;
  blocks: readonly LevelDesignBlock[];
  tips: readonly string[];
}

export interface PrintableItem extends CatalogEntryBase<'printables', 'printable'> {
  /** Stable primary topic ID, independent of collection labels and canonical URLs. */
  leafId?: string;
  /** Optional authored activity data; legacy sheets retain their original renderer. */
  sheetData?: {
    activity?: PaperActivity;
    prompts: readonly string[];
    /** Optional shared layout variant for the authored activity grid. */
    layout?: PrintableLayoutVariant;
    /** Data-derived tier label for pencil puzzles; verified against the grid. */
    difficulty?: PrintableDifficulty;
    /** Optional irregular sudoku regions (letters per cell); absent means the standard box layout. */
    regions?: readonly (readonly string[])[];
    passage?: string;
    example?: string;
    vocabulary?: readonly { term: string; definition: string }[];
    fractionModel?: { numerator: number; denominator: number; explanation: string };
    clockModel?: { hour: number; minute: number; explanation: string };
    /** Three finite categories for pencil deduction matrices. */
    logicGroups?: readonly { label: string; members: readonly string[] }[];
    responseLines?: number;
    grid?: readonly (readonly string[])[];
    answers?: readonly string[];
    /** Structured design worksheet; overrides the generic grid/prompt rendering when present. */
    levelDesign?: LevelDesignSpec;
  };
  sheetType: PrintableSheetType;
  paperSizes: readonly PrintablePaperSize[];
  orientation: 'portrait';
  answerKeyAvailable: boolean;
  instructions: string;
  relatedSlugs: readonly string[];
}

/**
 * The light projection of a catalog entry used by cards, search, facets and
 * related-item resolution. `PublishedCatalogEntry` is always assignable to
 * this; the committed build-time manifest carries the same shape, so the
 * homepage, search and navigation never need full sheet bodies or game
 * payloads.
 */
export type ExperiencePresentation = 'interactive-demo' | 'showcase' | 'editorial-mini-site';

export interface ContentCardEntry {
  readonly id: string;
  readonly kind: CatalogEntry['kind'];
  readonly section: ContentSection;
  readonly category: string;
  readonly tags: readonly string[];
  readonly featured: boolean;
  readonly title: string;
  readonly slug: string;
  readonly summary: string;
  readonly publishedAt: string;
  readonly updatedAt: string;
  readonly assetIconId?: AssetIconId | null;
  readonly presentation?: ExperiencePresentation | null;
  readonly googlePlayUrl?: string | null;
}

/** Manifest record: the card projection (dates included) shared by search and sitemaps. */
export type CatalogManifestEntry = ContentCardEntry;

export type CatalogEntry = ArcadeItem | ExperienceItem | ToolItem | GuideArticle | PrintableItem;
export type PublishedCatalogEntry = CatalogEntry & Readonly<{ status: 'published' }>;
export type PublishedPrintableItem = Extract<PublishedCatalogEntry, { kind: 'printable' }>;

export interface SectionDefinition {
  id: ContentSection;
  title: string;
  eyebrow: string;
  description: string;
  path: string;
  icon: 'arcade' | 'apps' | 'tools' | 'guides' | 'printables';
  /** Approved Batch 01 asset used only in the matching section heading; null renders a structural fallback. */
  assetIconId?: AssetIconId | null;
}

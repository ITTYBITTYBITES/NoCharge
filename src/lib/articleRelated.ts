import { articleCatalogEntries, type ArticleSummary } from '../content/articleContent';
import { compareForDisplay } from './localePinning';

/**
 * "Keep reading" ranking for article pages. The Articles library is separate
 * from Guides and Quiet Setup, so candidates come only from the Articles
 * catalog. Contextual matches rank first — shared tags, exact category,
 * matching category head, a referenced article slug, and overlap between the
 * games linked from the source article and the candidate's own game — and
 * broader platform explainers are used only to fill the rail when fewer than
 * three contextual matches exist.
 */

export interface RelatedArticleSelection {
  readonly articles: readonly ArticleSummary[];
  /** Number of contextual matches available before any platform fill. */
  readonly contextualCount: number;
  readonly heading: string;
}

const TOKEN_STOPWORDS = new Set([
  'about', 'after', 'again', 'being', 'browser', 'current', 'does', 'from', 'game', 'games',
  'have', 'into', 'more', 'nocharge', 'only', 'over', 'same', 'that', 'their', 'there',
  'these', 'this', 'those', 'under', 'when', 'where', 'which', 'while', 'with', 'without',
  'would', 'you', 'your',
]);

function normalizeTag(tag: string): string {
  return tag.normalize('NFKC').toLowerCase().replace(/[’‘]/gu, "'").replace(/[-_]+/gu, ' ').replace(/\s+/gu, ' ').trim();
}

function categoryHead(category: string): string {
  return category.split('·')[0]?.trim() ?? category;
}

/** Arcade slug a game-specific category refers to, when it refers to one. */
function gameSlugForCategory(category: string): string | undefined {
  const head = categoryHead(category);
  if (head.toLowerCase().startsWith('platform')) return undefined;
  const slug = head
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[×]/gu, 'x')
    .replace(/[’‘]/gu, "'")
    .replace(/[^a-z0-9]+/gu, ' ')
    .trim()
    .replace(/\s+/gu, ' ')
    .replace(/\s+\d+x\d+$/u, '')
    .replace(/\s+solitaire$/u, '')
    .replace(/ /gu, '-');
  return slug || undefined;
}

function arcadeSlugsInHtml(html: string): Set<string> {
  return new Set([...html.matchAll(/href="\/arcade\/([a-z0-9-]+)\/"/gu)].map((match) => match[1]).filter(Boolean));
}

function tokenSet(text: string): Set<string> {
  return new Set(
    (text.toLowerCase().match(/[a-z][a-z'-]{3,}/gu) ?? [])
      .map((token) => token.replace(/^-+|-+$/gu, ''))
      .filter((token) => token.length >= 5 && !TOKEN_STOPWORDS.has(token)),
  );
}

interface ScoredArticle {
  readonly article: ArticleSummary;
  readonly score: number;
  readonly contextual: boolean;
}

function scoreCandidate(source: ArticleSummary, candidate: ArticleSummary, sourceArcadeSlugs: ReadonlySet<string>, sourceHtml: string): ScoredArticle {
  let score = 0;
  let contextual = false;

  // Detail-page article JSON predates catalog tags; the catalog entry for the
  // same slug is the source of truth for tags/title used in scoring.
  const catalogSource = articleCatalogEntries.find((entry) => entry.slug === source.slug) ?? source;
  const sourceTags = new Set((catalogSource.tags ?? source.tags ?? []).map(normalizeTag));
  const sharedTags = (candidate.tags ?? []).map(normalizeTag).filter((tag) => tag && sourceTags.has(tag));
  score += sharedTags.length * 4;
  if (sharedTags.length > 0) contextual = true;

  if (candidate.category === source.category) {
    score += 6;
    contextual = true;
  } else if (categoryHead(candidate.category) === categoryHead(source.category)) {
    score += 3;
    contextual = true;
  }

  const candidateGameSlug = gameSlugForCategory(candidate.category);
  if (candidateGameSlug && sourceArcadeSlugs.has(candidateGameSlug)) {
    score += 8;
    contextual = true;
  }

  if (sourceHtml.includes(`/articles/${candidate.slug}/`)) {
    score += 8;
    contextual = true;
  }

  const sourceTokens = tokenSet(`${catalogSource.title} ${catalogSource.description} ${catalogSource.category}`);
  const candidateTokens = tokenSet(`${candidate.title} ${candidate.description} ${candidate.category}`);
  let overlap = 0;
  for (const token of candidateTokens) if (sourceTokens.has(token)) overlap += 1;
  score += Math.min(overlap, 3);

  if (candidate.featured) score += 0.5;
  return { article: candidate, score, contextual };
}

function compareScored(left: ScoredArticle, right: ScoredArticle): number {
  if (right.score !== left.score) return right.score - left.score;
  if (right.article.updatedAt !== left.article.updatedAt) return right.article.updatedAt < left.article.updatedAt ? -1 : 1;
  return compareForDisplay(left.article.title, right.article.title);
}

export function getRelatedArticles(source: ArticleSummary, sourceHtml = '', limit = 3): RelatedArticleSelection {
  const sourceArcadeSlugs = arcadeSlugsInHtml(sourceHtml);
  const scored = articleCatalogEntries
    .filter((candidate) => candidate.slug !== source.slug)
    .map((candidate) => scoreCandidate(source, candidate, sourceArcadeSlugs, sourceHtml));

  const contextual = scored.filter((entry) => entry.contextual).sort(compareScored);
  const platformFill = scored
    .filter((entry) => !entry.contextual && categoryHead(entry.article.category).toLowerCase().startsWith('platform'))
    .sort(compareScored);
  const rest = scored.filter((entry) => !entry.contextual && !categoryHead(entry.article.category).toLowerCase().startsWith('platform')).sort(compareScored);

  const picked: ArticleSummary[] = [];
  for (const entry of [...contextual, ...platformFill, ...rest]) {
    if (picked.length >= limit) break;
    if (!picked.some((article) => article.slug === entry.article.slug)) picked.push(entry.article);
  }

  const sourceHead = categoryHead(source.category);
  const heading = contextual.length === 0 || sourceHead.toLowerCase().startsWith('platform') || sourceHead.toLowerCase().startsWith('first-party')
    ? 'More platform explainers'
    : `More ${source.category} notes`;
  return { articles: picked, contextualCount: contextual.length, heading };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/gu, '&amp;')
    .replace(/</gu, '&lt;')
    .replace(/>/gu, '&gt;')
    .replace(/"/gu, '&quot;');
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day || month < 1 || month > 12) return isoDate;
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

const GAME_ACCENTS = ['#60a5fa', '#12b66a', '#f59e0b'] as const;

function accentFor(article: ArticleSummary, index: number): string {
  if (categoryHead(article.category).toLowerCase().startsWith('platform')) return '#2dd4bf';
  return GAME_ACCENTS[index % GAME_ACCENTS.length];
}

function cardHtml(article: ArticleSummary, index: number): string {
  const topics = (article.tags ?? []).slice(0, 3)
    .map((tag) => `<li>${escapeHtml(tag.charAt(0).toUpperCase() + tag.slice(1))}</li>`)
    .join('');
  return `<article class="article-card" style="--article-accent:${accentFor(article, index)}">`
    + `<p class="article-card__game">${escapeHtml(article.category)}</p>`
    + `<h3><a href="${escapeHtml(article.path)}">${escapeHtml(article.title)}</a></h3>`
    + `<p class="article-card__description">${escapeHtml(article.description)}</p>`
    + (topics ? `<ul aria-label="Topics" class="article-card__topics">${topics}</ul>` : '')
    + `<footer><time datetime="${escapeHtml(article.publishedAt)}">${formatDate(article.publishedAt)}</time></footer></article>`;
}

/**
 * Replaces the baked-in "Keep reading" rail with the ranked selection. Pages
 * without a related rail (the registry facts page) are returned unchanged.
 */
export function withRankedRelatedArticles(article: ArticleSummary, articleHtml: string): string {
  if (!articleHtml.includes('article-related__grid')) return articleHtml;
  const selection = getRelatedArticles(article, articleHtml);
  if (selection.articles.length === 0) return articleHtml;
  const cards = selection.articles.map((candidate, index) => cardHtml(candidate, index)).join('');
  return articleHtml
    .replace(/(<h2 id="article-related-heading">)(.*?)(<\/h2>)/u, (_match, open: string, _text: string, close: string) => `${open}${escapeHtml(selection.heading)}${close}`)
    .replace(/(<div class="article-related__grid">).*?(<\/div>\s*<\/section>)/su, `$1${cards}$2`);
}

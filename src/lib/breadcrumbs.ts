/**
 * One breadcrumb trail for every surface: the visible `<nav class="breadcrumbs">`,
 * the JSON-LD `BreadcrumbList`, and the authored HTML blobs that ship a baked-in
 * crumb list. All three run through the same sanitizer so a null route, an empty
 * label or a duplicated segment can never reach the DOM or the structured data.
 */
export interface BreadcrumbSegment {
  label?: string | null;
  href?: string | null;
}

export interface BreadcrumbListItem {
  '@type': 'ListItem';
  position: number;
  name: string;
  item: string;
}

export interface BreadcrumbListSchema {
  '@type': 'BreadcrumbList';
  itemListElement: BreadcrumbListItem[];
}

const PATH_PREFIX = /^\//u;

/** Collapses repeated slashes and refuses anything that is not a site path. */
export function normalizeBreadcrumbHref(href: unknown): string | undefined {
  if (typeof href !== 'string') return undefined;
  const trimmed = href.trim();
  if (!trimmed || !PATH_PREFIX.test(trimmed)) return undefined;
  const collapsed = trimmed.replace(/\/{2,}/gu, '/');
  return collapsed === '/' ? '/' : collapsed.replace(/\/+$/u, '/');
}

/** Trims, collapses inner whitespace, and drops a label that says nothing. */
export function normalizeBreadcrumbLabel(label: unknown): string | undefined {
  if (typeof label !== 'string') return undefined;
  const trimmed = label.replace(/\s+/gu, ' ').trim();
  return trimmed || undefined;
}

const sameLabel = (left: string, right: string) => left.toLocaleLowerCase('en-US') === right.toLocaleLowerCase('en-US');

/**
 * Produces the final trail.
 *
 * - The home segment is prepended once when `includeHome` is set, and a supplied
 *   home duplicate (`Home`, `/`) is removed rather than repeated.
 * - Labels and hrefs are normalized; an unusable href is dropped but the label
 *   is kept, because a crumb without a target is still a readable position.
 * - Consecutive duplicates (same label, or the same label as the current page
 *   title passed as `currentLabel`) collapse to one.
 * - The last segment never carries an href, so exactly one item owns
 *   `aria-current="page"` and the JSON-LD ends at the canonical URL. A trail that
 *   is only Home keeps its link, because that crumb is navigation, not position.
 */
export function sanitizeBreadcrumbTrail(
  items: readonly (BreadcrumbSegment | null | undefined)[] | null | undefined,
  options: { includeHome?: boolean; homeLabel?: string; currentLabel?: string | null } = {},
): BreadcrumbSegment[] {
  const { includeHome = true, homeLabel = 'Home', currentLabel } = options;
  const trail: BreadcrumbSegment[] = [];
  const current = normalizeBreadcrumbLabel(currentLabel);
  if (includeHome) trail.push({ label: normalizeBreadcrumbLabel(homeLabel) ?? 'Home', href: '/' });
  for (const item of items ?? []) {
    if (!item) continue;
    const label = normalizeBreadcrumbLabel(item.label);
    if (!label) continue;
    const previous = trail.at(-1);
    if (previous && sameLabel(previous.label ?? '', label)) continue;
    // A crumb that repeats the page title the trail already ends at is noise.
    if (current && sameLabel(current, label) && trail.length > 1 && sameLabel(trail.at(-1)?.label ?? '', label)) continue;
    trail.push({ label, href: normalizeBreadcrumbHref(item.href) });
  }
  if (!trail.length) return [];
  // A trail of nothing but Home is navigation, not a position, so it keeps its
  // link; every longer trail ends on the page itself.
  if (trail.length === 1) return trail;
  const last = trail[trail.length - 1]!;
  trail[trail.length - 1] = { label: last.label, href: undefined };
  return trail;
}

/**
 * JSON-LD twin of the rendered trail. Positions are re-derived after sanitizing,
 * so they always run 1..n with no gaps, and the final item points at the page's
 * own canonical URL even though the DOM crumb is plain text.
 */
export function breadcrumbListSchema(
  items: readonly (BreadcrumbSegment | null | undefined)[] | null | undefined,
  options: { includeHome?: boolean; homeLabel?: string; canonical: string; siteUrl: string; currentLabel?: string | null },
): BreadcrumbListSchema | undefined {
  const trail = sanitizeBreadcrumbTrail(items, options);
  if (!trail.length) return undefined;
  const absolute = (href: string | null | undefined, isLast: boolean) => {
    if (isLast) return options.canonical;
    if (!href) return options.canonical;
    return new URL(href, options.siteUrl).toString();
  };
  return {
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((segment, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: segment.label ?? '',
      item: absolute(segment.href, index === trail.length - 1),
    })),
  };
}

const BREADCRUMB_NAV = /<nav\b[^>]*class="[^"]*\bbreadcrumbs\b[^"]*"[^>]*>[\s\S]*?<\/nav>/u;
const BREADCRUMB_LIST = /(<ol\b[^>]*>)([\s\S]*?)(<\/ol>)/u;
const BREADCRUMB_ITEM = /<li\b[^>]*>[\s\S]*?<\/li>/gu;
const LINK_TARGET = /href="([^"]*)"/u;
const ANCHOR = /<a\b[^>]*>([\s\S]*?)<\/a>/u;
const TAGS = /<[^>]+>/gu;
const SEPARATOR = /<span\b[^>]*\bbreadcrumbs__separator\b[^>]*>[\s\S]*?<\/span>/gu;
const SEPARATOR_ONLY = /^[/›»>|\s]+$/u;
const ARIA_CURRENT = /aria-current="page"/u;
const ENTITIES: Record<string, string> = { '&nbsp;': ' ', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&#x27;': "'" };

/**
 * Authored crumbs carry decorative `/` separator spans that duplicate the CSS
 * `li + li::before` slash, so they render as `//`. They are removed here, and any
 * item that was nothing but a separator disappears with them.
 */
const plainText = (fragment: string) => fragment
  .replace(SEPARATOR, ' ')
  .replace(TAGS, '')
  .replace(/&(?:nbsp|amp|lt|gt|quot|#39|#x27);/gu, (entity) => ENTITIES[entity] ?? entity)
  .replace(/\s+/gu, ' ')
  .trim();

function renderCrumb(segment: BreadcrumbSegment, isLast: boolean): string {
  const label = escapeMarkup(segment.label ?? '');
  // Exactly one item owns aria-current="page": the last one. A middle crumb with
  // no authored link stays plain text rather than claiming to be the page.
  if (isLast) return `<li><span aria-current="page">${label}</span></li>`;
  return segment.href
    ? `<li><a href="${escapeMarkup(segment.href)}">${label}</a></li>`
    : `<li><span>${label}</span></li>`;
}

const escapeMarkup = (value: string) => value
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

/**
 * Rewrites an authored `<nav class="breadcrumbs">` list with the sanitized trail.
 * Authored HTML blobs (Articles, the Articles hub, Quiet Setup) bypass React, so
 * this is the only place where their baked-in crumbs get the same guarantees.
 * Markup outside the crumb list is returned untouched.
 */
export function sanitizeBreadcrumbMarkup(
  html: string,
  options: { currentLabel?: string | null; sectionHrefs?: Record<string, string> } = {},
): string {
  const nav = BREADCRUMB_NAV.exec(html);
  if (!nav) return html;
  const list = BREADCRUMB_LIST.exec(nav[0]);
  if (!list) return html;
  const items = list[2].match(BREADCRUMB_ITEM) ?? [];
  const segments: BreadcrumbSegment[] = items.map((item) => {
    const anchor = ANCHOR.exec(item);
    const text = plainText(anchor ? anchor[1]! : item);
    const label = SEPARATOR_ONLY.test(text) ? undefined : text;
    const authored = anchor ? LINK_TARGET.exec(anchor[0])?.[1] : undefined;
    // Authored blobs leave the section crumb as bare text. A supplied label→path
    // map restores the link the JSON-LD already claims, without editing 250 files.
    const fromMap = label && options.sectionHrefs
      ? Object.entries(options.sectionHrefs).find(([key]) => sameLabel(key, label))?.[1]
      : undefined;
    return { label, href: authored ?? fromMap };
  });
  const includeHome = segments.length > 0 && sameLabel(segments[0]!.label ?? '', 'Home');
  const trail = sanitizeBreadcrumbTrail(segments, { includeHome, currentLabel: options.currentLabel });
  if (!trail.length) return html;
  const rebuilt = `${list[1]}${trail.map((segment, index) => renderCrumb(segment, index === trail.length - 1)).join('')}${list[3]}`;
  const original = list[0];
  const sanitizedNav = nav[0].replace(original, rebuilt);
  return html.slice(0, nav.index) + sanitizedNav + html.slice(nav.index + nav[0].length);
}

/** True when a crumb list is already exactly what the sanitizer would render. */
export function breadcrumbMarkupIsClean(
  html: string,
  options: { currentLabel?: string | null; sectionHrefs?: Record<string, string> } = {},
): boolean {
  return sanitizeBreadcrumbMarkup(html, options) === html;
}

/**
 * Section labels the authored HTML blobs render as plain text. The sanitizer
 * turns them back into links so the visible trail matches the BreadcrumbList
 * JSON-LD, which already points at these paths.
 */
export const AUTHORED_SECTION_HREFS: Record<string, string> = {
  'Articles': '/articles/',
  'Quiet Setup': '/setup/',
};

export const ARIA_CURRENT_PAGE = ARIA_CURRENT;

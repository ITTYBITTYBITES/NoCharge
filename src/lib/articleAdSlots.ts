import type { AdSlotId } from '../integrations/advertising';

/**
 * Editorial articles and the articles hub are authored as one HTML blob, so
 * ad slots cannot be placed with JSX. Instead this module inserts deterministic
 * placeholder elements next to finished blocks (never inside a sentence, a
 * callout, or a checklist), and `ArticleAdPortals` mounts the real AdSlot into
 * each placeholder after hydration. The placeholders reserve their height in
 * the server-rendered HTML, so mounting the creative never shifts the page.
 */
const ANCHOR_SELECTOR = 'data-article-ad-anchor';

export function articleAdAnchorAttribute(): string {
  return ANCHOR_SELECTOR;
}

function anchorMarkup(slotId: AdSlotId): string {
  return `<div class="article-ad-anchor" ${ANCHOR_SELECTOR}="${slotId}"></div>`;
}

/** Inserts the hub banner right after the hero header, before the browse sections. */
export function injectHubAdAnchor(html: string, slotId: AdSlotId): string {
  const marker = anchorMarkup(slotId);
  const headerEnd = html.indexOf('</header>');
  if (headerEnd !== -1) {
    const insertAt = headerEnd + '</header>'.length;
    return `${html.slice(0, insertAt)}${marker}${html.slice(insertAt)}`;
  }
  const firstSection = html.indexOf('<section');
  if (firstSection !== -1) return `${html.slice(0, firstSection)}${marker}${html.slice(firstSection)}`;
  return `${marker}${html}`;
}

const VOID_ELEMENTS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

/**
 * Finds the `<h2>` boundaries that are direct children of the authored prose
 * block. Nested headings (inside a panel, checklist, or aside) are skipped so a
 * banner can never land inside a boxed element or a narrow callout column.
 */
function proseHeadingOffsets(html: string): number[] {
  // Authored guides wrap their reading column in `.article-prose`; the Quiet
  // Setup library uses `.setup-prose`. Both use the same depth-0 `<h2>` boundary
  // rule, so one scanner serves both templates.
  const proseOpen = /<div[^>]*class="[^"]*\b(?:article|setup)-prose\b[^"]*"[^>]*>/u.exec(html);
  const articleOpen = proseOpen ?? /<article\b[^>]*>/u.exec(html);
  if (!articleOpen) return [];
  const start = articleOpen.index + articleOpen[0].length;
  const offsets: number[] = [];
  const tagPattern = /<(\/)?([a-zA-Z][\w-]*)([^>]*)>/gu;
  tagPattern.lastIndex = start;
  let depth = 0;
  let match: RegExpExecArray | null;
  while ((match = tagPattern.exec(html)) !== null) {
    const [, closing, rawName, rest] = match;
    const name = rawName.toLowerCase();
    if (closing) {
      depth -= 1;
      if (depth < 0) break;
      continue;
    }
    if ((name === 'h2' || name === 'H2') && depth === 0) offsets.push(match.index);
    const selfClosing = /\/\s*$/u.test(rest) || VOID_ELEMENTS.has(name);
    if (!selfClosing) depth += 1;
  }
  return offsets;
}

/**
 * Chooses one or two top-level `<h2>` boundaries for in-content banners.
 * The first heading is skipped so no ad ever appears directly below the article
 * intro, its actions, or its disclosure callout.
 */
export function inlineAdHeadingIndexes(headingCount: number): number[] {
  if (headingCount < 2) return [];
  const candidates = Array.from({ length: headingCount - 1 }, (_, index) => index + 1);
  if (headingCount < 5) return [candidates[Math.floor(candidates.length / 2)]];
  const first = candidates[Math.floor(candidates.length / 3)];
  const second = candidates[Math.floor((candidates.length * 2) / 3)];
  return second >= first + 2 ? [first, second] : [first];
}

export function injectInlineAdAnchors(html: string, slotIds: readonly AdSlotId[]): string {
  const offsets = proseHeadingOffsets(html);
  const indexes = inlineAdHeadingIndexes(offsets.length).slice(0, slotIds.length);
  if (indexes.length === 0) return html;
  const insertions = indexes
    .map((headingIndex, slotIndex) => ({ at: offsets[headingIndex], markup: anchorMarkup(slotIds[slotIndex]) }))
    .sort((a, b) => b.at - a.at);
  let output = html;
  for (const insertion of insertions) {
    output = `${output.slice(0, insertion.at)}${insertion.markup}${output.slice(insertion.at)}`;
  }
  return output;
}

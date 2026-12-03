/**
 * ITTYBITTYBITES application websites listed by the NoCharge Experiences
 * directory. This data is separate from Experience detail pages, editorial
 * overviews, and the independent Shop destination.
 */
export const EXPERIENCE_PRODUCT_CATEGORIES = [
  'Games & Interactive Releases',
  'Practical Utilities',
] as const;

export type ExperienceProductCategory = (typeof EXPERIENCE_PRODUCT_CATEGORIES)[number];
export type ExperienceProductStatus = 'draft' | 'published' | 'archived';

export interface ExperienceProduct {
  id: string;
  slug: string;
  name: string;
  category: ExperienceProductCategory;
  /** Canonical NoCharge detail path; legacy *.nocharge.net subdomains consolidate here. */
  canonicalPath: string;
  /** Retired experience subdomains documented for 301 consolidation only. */
  retiredSubdomains: readonly string[];
  /** Visible release/platform badge, kept separate from the route category. */
  platform: string;
  summary: string;
  status: ExperienceProductStatus;
}

export const experienceProducts: readonly ExperienceProduct[] = [
  {
    id: 'ittybittybites-product-coosjoint',
    slug: 'coosjoint',
    name: "Coo's Joint: Coffee Idle",
    category: 'Games & Interactive Releases',
    canonicalPath: '/experiences/coosjoint/',
    retiredSubdomains: ['coosjoint.nocharge.net', 'coos.nocharge.net'],
    platform: 'Android · itch.io prototype',
    summary: "Cozy-noir Android idle clicker and café progression game (also searched as Coos Joint or Coo's Joint: Idle Coffee). Intended for adults 18+; explore official links and trailer.",
    status: 'published',
  },
  {
    id: 'ittybittybites-product-twosecondwitness',
    slug: 'twosecondwitness',
    name: 'The 2-Second Witness',
    category: 'Games & Interactive Releases',
    canonicalPath: '/experiences/twosecondwitness/',
    retiredSubdomains: ['twosecondwitness.nocharge.net', 'witness.nocharge.net'],
    platform: 'Android · itch.io project',
    summary: 'Fast-paced observation, visual memory, and reflex challenge game for Android (also searched as Two Second Witness or 2 Second Witness), with a separate itch.io HTML5 project.',
    status: 'published',
  },
  {
    id: 'ittybittybites-product-profivue',
    slug: 'profivue',
    name: 'ProfiVue',
    category: 'Practical Utilities',
    canonicalPath: '/experiences/profivue/',
    retiredSubdomains: ['profivue.nocharge.net'],
    platform: 'Android · reseller utility',
    summary: 'Reseller profit and marketplace fee calculator for Android (also searched as Profi Vue) to compare estimated net profit, ROI, margin, break-even price, and tax reserve.',
    status: 'published',
  },
  {
    id: 'ittybittybites-product-rideside',
    slug: 'rideside',
    name: 'RideSide',
    category: 'Practical Utilities',
    canonicalPath: '/experiences/rideside/',
    retiredSubdomains: ['rideside.nocharge.net'],
    platform: 'Android · boat & PWC logbook',
    summary: 'Boat, personal watercraft (PWC), and jet ski checklist app for Android (also searched as Ride Side / RideSide: Checklist) with craft specifications and trip notes.',
    status: 'published',
  },
] as const satisfies readonly ExperienceProduct[];

function isSafeExperienceCanonicalPath(slug: string, canonicalPath: string): boolean {
  try {
    const url = new URL(canonicalPath, 'https://nocharge.net');
    return url.origin === 'https://nocharge.net'
      && url.pathname === `/experiences/${slug}/`
      && url.search === ''
      && url.hash === ''
      && !url.href.includes('square');
  } catch {
    return false;
  }
}

export function validateExperienceProducts(products: readonly ExperienceProduct[] = experienceProducts): string[] {
  const issues: string[] = [];
  const ids = new Set<string>();
  const slugs = new Set<string>();
  const canonicalPaths = new Set<string>();

  for (const product of products) {
    if (!product.id.trim() || ids.has(product.id)) issues.push(`duplicate or empty product ID: ${product.id}`);
    if (!product.slug.trim() || slugs.has(product.slug)) issues.push(`duplicate or empty product slug: ${product.slug}`);
    if (!product.canonicalPath.trim() || canonicalPaths.has(product.canonicalPath)) issues.push(`duplicate or empty canonical path: ${product.canonicalPath}`);
    if (!EXPERIENCE_PRODUCT_CATEGORIES.includes(product.category)) issues.push(`unknown category for ${product.id}`);
    if (!isSafeExperienceCanonicalPath(product.slug, product.canonicalPath)) issues.push(`unsafe or invalid canonical path for ${product.id}: ${product.canonicalPath}`);
    if (!Array.isArray(product.retiredSubdomains) || product.retiredSubdomains.length === 0
      || product.retiredSubdomains.some((host) => !host.endsWith('.nocharge.net') || host.includes('square'))) {
      issues.push(`invalid retiredSubdomains list for ${product.id}`);
    }
    if (!product.name.trim() || !product.summary.trim() || !product.platform.trim()) issues.push(`missing directory copy or platform badge for ${product.id}`);
    ids.add(product.id);
    slugs.add(product.slug);
    canonicalPaths.add(product.canonicalPath);
  }

  return issues;
}

export function assertValidExperienceProducts(products: readonly ExperienceProduct[] = experienceProducts): void {
  const issues = validateExperienceProducts(products);
  if (issues.length) throw new Error(`Invalid ITTYBITTYBITES product directory:\n${issues.map((issue) => `- ${issue}`).join('\n')}`);
}

assertValidExperienceProducts();

/** Fail closed for drafts/archived entries; future products can be added safely. */
export function getPublishedExperienceProducts(category?: ExperienceProductCategory): ExperienceProduct[] {
  assertValidExperienceProducts();
  return experienceProducts.filter((product) => product.status === 'published' && (!category || product.category === category));
}

export function getExperienceProductUrl(product: Pick<ExperienceProduct, 'canonicalPath'>): string {
  return new URL(product.canonicalPath, 'https://nocharge.net').toString();
}

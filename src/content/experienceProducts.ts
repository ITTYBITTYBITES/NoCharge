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
  /** Exact configured host; product sites are external app destinations, not stores. */
  hostname: string;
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
    hostname: 'coosjoint.nocharge.net',
    platform: 'Android · itch.io prototype',
    summary: 'A cozy-noir idle café with layered story progression. Intended for adults 18+; explore its official listings and trailer.',
    status: 'published',
  },
  {
    id: 'ittybittybites-product-twosecondwitness',
    slug: 'twosecondwitness',
    name: 'The 2-Second Witness',
    category: 'Games & Interactive Releases',
    hostname: 'twosecondwitness.nocharge.net',
    platform: 'Android · itch.io project',
    summary: 'Quick observation and reflex modes challenge visual recall, reverse sequences, odd-one-out choices, and patterns.',
    status: 'published',
  },
  {
    id: 'ittybittybites-product-profivue',
    slug: 'profivue',
    name: 'ProfiVue',
    category: 'Practical Utilities',
    hostname: 'profivue.nocharge.net',
    platform: 'Android · reseller utility',
    summary: 'Compare estimated net profit, ROI, margin, break-even, marketplace fees, tax reserve, and sourcing assumptions.',
    status: 'published',
  },
  {
    id: 'ittybittybites-product-rideside',
    slug: 'rideside',
    name: 'RideSide',
    category: 'Practical Utilities',
    hostname: 'rideside.nocharge.net',
    platform: 'Android · boat & PWC logbook',
    summary: 'Build riding checklists, keep craft specifications close, and organize reusable templates and trip notes.',
    status: 'published',
  },
] as const satisfies readonly ExperienceProduct[];

function isSafeExperienceProductHost(hostname: string): boolean {
  try {
    const url = new URL(`https://${hostname}/`);
    return url.protocol === 'https:'
      && url.hostname === hostname
      && url.port === ''
      && url.pathname === '/'
      && url.search === ''
      && url.hash === ''
      && url.hostname.endsWith('.nocharge.net')
      && !url.hostname.includes('square');
  } catch {
    return false;
  }
}

export function validateExperienceProducts(products: readonly ExperienceProduct[] = experienceProducts): string[] {
  const issues: string[] = [];
  const ids = new Set<string>();
  const slugs = new Set<string>();
  const hostnames = new Set<string>();

  for (const product of products) {
    if (!product.id.trim() || ids.has(product.id)) issues.push(`duplicate or empty product ID: ${product.id}`);
    if (!product.slug.trim() || slugs.has(product.slug)) issues.push(`duplicate or empty product slug: ${product.slug}`);
    if (!product.hostname.trim() || hostnames.has(product.hostname)) issues.push(`duplicate or empty product host: ${product.hostname}`);
    if (!EXPERIENCE_PRODUCT_CATEGORIES.includes(product.category)) issues.push(`unknown category for ${product.id}`);
    if (!isSafeExperienceProductHost(product.hostname)) issues.push(`unsafe or non-product host for ${product.id}: ${product.hostname}`);
    if (!product.name.trim() || !product.summary.trim() || !product.platform.trim()) issues.push(`missing directory copy or platform badge for ${product.id}`);
    ids.add(product.id);
    slugs.add(product.slug);
    hostnames.add(product.hostname);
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

export function getExperienceProductUrl(product: Pick<ExperienceProduct, 'hostname'>): string {
  return `https://${product.hostname}/`;
}

/** Page-level SEO record shared by the build prerender and client navigation. */
export interface PageSEO {
  title: string;
  description: string;
  robots: 'index,follow' | 'noindex,follow' | 'noindex,nofollow';
  canonical?: string;
  structuredData?: Record<string, unknown>;
  /** Absolute per-page social image (og:image and twitter:image); defaults to the site card. */
  ogImage?: string;
  ogImageAlt?: string;
  /** Set only for permanent one-hop alias documents; the prerenderer inlines it. */
  redirectTo?: string;
}

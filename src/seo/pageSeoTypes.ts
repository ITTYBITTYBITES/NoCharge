/** Page-level SEO record shared by the build prerender and client navigation. */
export interface PageSEO {
  title: string;
  description: string;
  robots: 'index,follow' | 'noindex,follow' | 'noindex,nofollow';
  canonical?: string;
  structuredData?: Record<string, unknown>;
  /** Set only for permanent one-hop alias documents; the prerenderer inlines it. */
  redirectTo?: string;
}

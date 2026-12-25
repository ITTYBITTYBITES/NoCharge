import { LOCALES } from '../i18n/config';
import { SITE_URL } from '../siteUrl';
import type { PageSEO } from './pageSeoTypes';

/** Interface-localized pages retain English body copy; make that scope explicit. */
export function localizedPageSEO(base: PageSEO, locale: string, basePath: string): PageSEO {
  const label = LOCALES.find(item => item.id === locale)?.label;
  if (!label || locale === 'en') return base;
  return {
    ...base,
    title: `${base.title} — ${label} interface`,
    description: `${label} interface; page content in English. ${base.description}`,
    canonical: new URL(`/${locale}${basePath === '/' ? '/' : basePath}`, SITE_URL).toString(),
  };
}

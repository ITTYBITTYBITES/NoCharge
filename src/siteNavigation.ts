/**
 * Navigation labels are stable per route. The English `label` stays the source
 * of truth for prerendered HTML, tests, and sitemaps; `labelKey` is the chrome
 * dictionary key the rendered components translate with `useT`. Keeping both
 * means a future locale never has to copy route data, and an English test can
 * keep asserting the same string.
 */
export interface NavigationItem {
  readonly label: string;
  readonly labelKey: string;
  readonly to: string;
}

export const primaryNavigation = [
  { label: 'Home', labelKey: 'nav.home', to: '/' },
  { label: 'Arcade', labelKey: 'nav.arcade', to: '/arcade/' },
  { label: 'App Experiences', labelKey: 'nav.experiences', to: '/experiences/' },
  { label: 'Tools', labelKey: 'nav.tools', to: '/tools/' },
  { label: 'Guides', labelKey: 'nav.guides', to: '/guides/' },
  { label: 'Printables', labelKey: 'nav.printables', to: '/printables/' },
  { label: 'Discover', labelKey: 'nav.discover', to: '/discover/' },
  { label: 'Color Studio', labelKey: 'nav.studio', to: '/studio/' },
] as const satisfies readonly NavigationItem[];

export const footerNavigation = [
  { label: 'About', labelKey: 'nav.about', to: '/about/' },
  { label: 'Articles', labelKey: 'nav.articles', to: '/articles/' },
  { label: 'Quiet Setup', labelKey: 'nav.setup', to: '/setup/' },
  { label: 'Contact', labelKey: 'nav.contact', to: '/contact/' },
  { label: 'Advertising Disclosure', labelKey: 'nav.advertising', to: '/advertising/' },
  { label: 'Privacy', labelKey: 'nav.privacy', to: '/privacy/' },
  { label: 'Terms', labelKey: 'nav.terms', to: '/terms/' },
] as const satisfies readonly NavigationItem[];

/** Footer "Explore" column shares the header's destination routes. */
export const footerExploreNavigation = [
  { label: 'Arcade', labelKey: 'nav.arcade', to: '/arcade/' },
  { label: 'App Experiences', labelKey: 'nav.experiences', to: '/experiences/' },
  { label: 'Tools', labelKey: 'nav.tools', to: '/tools/' },
  { label: 'Guides', labelKey: 'nav.guides', to: '/guides/' },
  { label: 'Printables', labelKey: 'nav.printables', to: '/printables/' },
  { label: 'Discover', labelKey: 'nav.discover', to: '/discover/' },
] as const satisfies readonly NavigationItem[];

import type { ContentSection, SectionDefinition } from './schemas';

export const CONTENT_SECTIONS: readonly SectionDefinition[] = [
  {
    id: 'arcade',
    title: 'Arcade',
    eyebrow: '01 / Play',
    description: 'Play free browser games without an account or download. Games start in the browser, and supported progress stays in local browser storage.',
    path: '/arcade/',
    icon: 'arcade',
    assetIconId: null,
  },
  {
    id: 'experiences',
    title: 'App Experiences',
    eyebrow: '02 / Try',
    description: 'Play Barn Road Chronicles: Act 1 locally, explore Coo\'s Joint: Coffee Idle and The 2-Second Witness, and review ProfiVue and RideSide utilities.',
    path: '/experiences/',
    icon: 'apps',
    assetIconId: null,
  },
  {
    id: 'tools',
    title: 'Tools',
    eyebrow: '03 / Make it useful',
    description: 'Use free client-side browser tools without a login or upload; inputs are processed in your browser.',
    path: '/tools/',
    icon: 'tools',
    assetIconId: 'tools-section',
  },
  {
    id: 'guides',
    title: 'Guides',
    eyebrow: '04 / Learn',
    description: 'Read free guides without an account, with practical steps for browser games, local tools, and printable activities.',
    path: '/guides/',
    icon: 'guides',
    assetIconId: 'guides-section',
  },
  {
    id: 'printables',
    title: 'Printables',
    eyebrow: '05 / Make it tangible',
    description: 'Screen-free logic and word puzzles, pixel art, maze and level-design grids, two-player games, scorecards, practice pages, and logs made locally for US Letter or A4 paper.',
    path: '/printables/',
    icon: 'printables',
    assetIconId: null,
  },
];

export function getSectionDefinition(section: ContentSection): SectionDefinition {
  const definition = CONTENT_SECTIONS.find((candidate) => candidate.id === section);
  if (!definition) throw new Error(`Unknown content section: ${section}`);
  return definition;
}

export function getContentPath(entry: { section: ContentSection; slug: string }): string {
  return `${getSectionDefinition(entry.section).path}${entry.slug}/`;
}

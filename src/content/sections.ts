import type { ContentSection, SectionDefinition } from './schemas';

export const CONTENT_SECTIONS: readonly SectionDefinition[] = [
  {
    id: 'arcade',
    title: 'Arcade',
    eyebrow: '01 / Play',
    description: 'Small, complete browser games for a thoughtful break: clear rules, no downloads, and a fresh round whenever you want one.',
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
    description: 'Practical browser utilities that do their work locally, show their results plainly, and leave you in control of your input.',
    path: '/tools/',
    icon: 'tools',
    assetIconId: 'tools-section',
  },
  {
    id: 'guides',
    title: 'Guides',
    eyebrow: '04 / Learn',
    description: 'Carefully structured, original articles with useful context, concrete steps, and references to help you act on what you learn.',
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

import type { GuideArticle } from '../schemas';
import { guideArticles } from '../guideArticles';
import { pillarGuides } from '../pillar-guides';
import { gameNightKit } from '../gameNightKit';
import { experienceGuides } from '../experience-guides';
import { resellerGuides } from '../reseller-guides';
import { barnRoadGuide } from '../barn-road-guide';
import { printableGuides } from '../printable-guides';
import { levelDesignGuides } from '../printable-level-design-guides';
import { cooperativeDiceNightGuide, tournamentNightGuide } from '../tabletop-kit-guides';
import { cryptogramNightGuide, wordLadderNightGuide } from '../words-language-kit-guides';
import { crosswordNightGuide, wordWorkshopNightGuide } from '../prompt8-kit-guides';

/** Guide sections keep their authored batch order within the catalog. */
export const guidesCatalog: readonly GuideArticle[] = [
  ...guideArticles,
  ...pillarGuides,
  gameNightKit,
  ...experienceGuides,
  ...resellerGuides,
  barnRoadGuide,
  ...printableGuides,
  ...levelDesignGuides,
  tournamentNightGuide,
  cooperativeDiceNightGuide,
  wordLadderNightGuide,
  cryptogramNightGuide,
  crosswordNightGuide,
  wordWorkshopNightGuide,
];

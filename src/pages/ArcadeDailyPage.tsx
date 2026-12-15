import { ShareControl } from '../components/ShareControl';
import { PageIntro } from '../components/Primitives';
import { ArcadeNavigation } from '../components/ArcadeNavigation';
import { ArcadeDaily } from '../components/ArcadeDaily';
export function ArcadeDailyPage() {
  return <div className="page-container"><PageIntro sectionKind="arcade" eyebrow="Arcade / Daily" title="Daily Arcade Challenges" lead="Two verified daily puzzle modes. Choose either game below; today’s spotlight is marked." status={false} /><ShareControl title="Daily Arcade Challenges" text="Play daily Word Loom and Nonogram challenges on NoCharge." url="https://nocharge.net/arcade/daily/" /><ArcadeNavigation current="daily" /><ArcadeDaily expanded /></div>;
}

import { PageIntro } from '../components/Primitives';
import { Link } from 'react-router';
import { ArcadeDaily } from '../components/ArcadeDaily';
export function ArcadeDailyPage() {
  return <div className="page-container"><PageIntro eyebrow="Arcade / Daily" title="Daily Arcade Challenges" lead="Two verified daily puzzle modes. Pick today’s spotlight or either daily game below." status={false} /><nav className="local-navigation" aria-label="Arcade progress"><Link to="/arcade/trophies/">Local Trophy Case</Link> · <Link to="/arcade/sync/">Sync progress</Link></nav><ArcadeDaily expanded /></div>;
}

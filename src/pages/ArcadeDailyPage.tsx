import { Link } from 'react-router';
import { ArcadeDaily } from '../components/ArcadeDaily';
export function ArcadeDailyPage() {
  return <div className="page-container"><header className="page-intro"><p className="eyebrow">Arcade / Daily</p><h1>Daily Arcade Challenges</h1><p>Two verified daily puzzle modes. Pick today’s spotlight or either daily game below.</p></header><nav aria-label="Arcade progress"><Link to="/arcade/trophies/">Local Trophy Case</Link> · <Link to="/arcade/sync/">Sync progress</Link></nav><ArcadeDaily expanded /></div>;
}

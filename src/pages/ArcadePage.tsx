import { Link } from 'react-router';
import { SectionLandingTemplate } from '../templates/SectionLandingTemplate';

export function ArcadePage() {
  return <><nav className="page-container local-navigation" aria-label="Arcade progress"><Link to="/arcade/trophies/">Local Trophy Case</Link> · <Link to="/arcade/sync/">Sync progress</Link></nav><SectionLandingTemplate section="arcade" /></>;
}

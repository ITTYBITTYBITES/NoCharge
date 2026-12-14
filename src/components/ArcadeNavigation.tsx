import { Link } from 'react-router';

/** Directory links, never save/resume actions. Omit the current destination. */
export function ArcadeNavigation({ current }: { current: 'arcade' | 'daily' | 'trophies' | 'sync' }) {
  const links = [
    { id: 'arcade', path: '/arcade/', label: 'Arcade' },
    { id: 'daily', path: '/arcade/daily/', label: 'Daily challenges' },
    { id: 'trophies', path: '/arcade/trophies/', label: 'Local Trophy Case' },
    { id: 'sync', path: '/arcade/sync/', label: 'Sync & backup' },
  ];
  return <nav className="local-navigation arcade-navigation" aria-label="Arcade progress">
    {links.filter(link => link.id !== current).map(link => <Link className="button button--secondary" key={link.id} to={link.path}>{link.label}</Link>)}
  </nav>;
}

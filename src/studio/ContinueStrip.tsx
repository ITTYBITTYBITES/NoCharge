import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  probeContinueTarget,
  type StudioContinueTarget,
} from './storage/studioStorageProbe';

/**
 * Inline Continue strip (docs/studio/architecture.md §4).
 *
 * Renders nothing until the client-side storage probe finds a save, so
 * prerendered HTML never contains it and visitors without saves never
 * see an empty strip. The link resumes the most recent (slug, rev) save.
 */
export function StudioContinueStrip() {
  const [target, setTarget] = useState<StudioContinueTarget | null>(null);

  useEffect(() => {
    let active = true;
    void probeContinueTarget().then((value) => {
      if (active) setTarget(value);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!target) return null;

  return (
    <section className="studio-continue" aria-label="Continue coloring">
      <div>
        <p className="studio-continue__label">Continue where you left off</p>
        <p className="studio-continue__meta">
          {target.title ? `${target.title} · ` : ''}saved on this device
        </p>
      </div>
      <Link className="studio-button" to={`/studio/color-studio/art/${target.slug}/`}>
        Continue
      </Link>
    </section>
  );
}

import { Link } from 'react-router';
import { StudioContinueStrip } from '../ContinueStrip';
import { artworkAssetUrl } from '../data/artworkManifest';
import {
  STUDIO_ARTWORKS,
  STUDIO_WEBREADY_COUNT,
} from '../data/studioHubIndex';

/** `/studio/` landing page (docs/studio/architecture.md §1). */
export function StudioHome() {
  const ready = STUDIO_ARTWORKS.filter((artwork) => artwork.webReady);
  const colorableCount = ready.length;
  return (
    <>
      <p className="studio-eyebrow">NoCharge Studio</p>
      <h1 className="studio-title" id="studio-home-title">
        A quiet desk for coloring in.
      </h1>
      <p className="studio-lead">
        Color Studio turns line-art sheets into calm, tap-friendly coloring
        pages that live entirely in your browser. No account, no uploads —
        your work stays on your device.
      </p>
      <StudioContinueStrip />
      {ready.length > 0 ? (
        <ul className="studio-preview-strip" aria-label="Sheets ready to color">
          {ready.map((artwork) => (
            <li key={artwork.slug}>
              <Link
                className="studio-preview-card"
                to={`/studio/color-studio/art/${artwork.slug}/`}
                aria-label={`${artwork.title}: color this sheet`}
              >
                <img
                  src={artworkAssetUrl(artwork.slug, 'outline.webp')}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
                <span className="studio-preview-card__label">{artwork.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      <p>
        <Link className="studio-button" to="/studio/color-studio/">
          Open Color Studio
        </Link>
      </p>
      <h2 className="studio-section-title">Where things stand</h2>
      <p className="studio-body-copy">
        {colorableCount === STUDIO_WEBREADY_COUNT && colorableCount === 0
          ? 'The first sheets are being prepared and checked before they reach the desk. Nothing is ready to color yet — this page will link straight to ready sheets as soon as they pass review.'
          : 'Ready sheets appear in Color Studio as soon as they pass review.'}
      </p>
      <p className="studio-body-copy">
        Your coloring saves stay on this device only — nothing is uploaded.
        To keep a paper copy, use Print sheet or the printable PDF export in
        the ⋯ menu on any sheet before you close the tab.
      </p>
      <p className="studio-body-copy">
        Prefer paper puzzles? The printables library is a separate shelf of
        puzzles, games, and worksheets made for printing at home — the
        coloring sheets above live only here in the Studio.
      </p>
      <p>
        <Link className="studio-button studio-button--quiet" to="/printables/">
          Browse printables
        </Link>
      </p>
    </>
  );
}

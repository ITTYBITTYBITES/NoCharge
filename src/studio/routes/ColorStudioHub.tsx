import { Link } from 'react-router';
import { StudioContinueStrip } from '../ContinueStrip';
import {
  STUDIO_ARTWORKS,
  studioArtworkPath,
} from '../data/studioHubIndex';

/**
 * `/studio/color-studio/` hub stub (docs/studio/architecture.md §2.5).
 *
 * Lists only `webReady` sheets. With none published yet it renders an
 * honest empty shelf; `printOnly` sheets never appear as colorable cards.
 */
export function ColorStudioHub() {
  const colorable = STUDIO_ARTWORKS.filter((artwork) => artwork.webReady);
  return (
    <>
      <p className="studio-eyebrow">Color Studio</p>
      <h1 className="studio-title" id="color-studio-title">
        Pick a sheet, settle in.
      </h1>
      <p className="studio-lead">
        Every sheet here is colored right in the browser and saved on this
        device. Finished pieces can be downloaded as a PDF or shared with a
        link.
      </p>
      <StudioContinueStrip />
      {colorable.length === 0 ? (
        <section className="studio-empty" aria-labelledby="color-studio-empty-title">
          <h2 className="studio-section-title" id="color-studio-empty-title" style={{ marginTop: 0 }}>
            The shelf is being prepared
          </h2>
          <p className="studio-body-copy">
            The first coloring sheets are still being segmented and checked
            sheet by sheet. When a sheet is ready, it will appear here with a
            preview you can open and color.
          </p>
          <p className="studio-body-copy">
            Until then, the printable versions of the same kinds of sheets are
            ready to print.
          </p>
          <p>
            <Link className="studio-button" to="/printables/">
              Browse printables
            </Link>
          </p>
        </section>
      ) : (
        <ul className="studio-card-grid">
          {colorable.map((artwork) => (
            <li className="studio-card" key={artwork.slug}>
              <h2 className="studio-card__title">{artwork.title}</h2>
              <p className="studio-card__meta">
                {artwork.regionCount} regions
                {artwork.hasSeams ? ' · includes seams' : ''}
              </p>
              <Link className="studio-button" to={studioArtworkPath(artwork.slug)}>
                Color this sheet
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

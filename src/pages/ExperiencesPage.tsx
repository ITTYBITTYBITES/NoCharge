import { Link } from 'react-router';
import { SectionLandingTemplate } from '../templates/SectionLandingTemplate';

// Entry point to the isolated Studio app. A plain text card with no ad slots, so the
// experiences hub stays ad-free where the approved placements require it.
function ColorStudioEntry() {
  return (
    <section className="section-spacing" aria-labelledby="color-studio-entry-title" data-experience-entry="color-studio">
      <h2 id="color-studio-entry-title">NoCharge Color Studio</h2>
      <p>
        Color line-art sheets right in your browser. Your saves stay on this device, with no account and no uploads,
        and finished sheets download as a printable PDF.
      </p>
      <p>
        <Link to="/studio/color-studio/">Open Color Studio</Link>
      </p>
    </section>
  );
}

export function ExperiencesPage() {
  return <SectionLandingTemplate section="experiences" afterIntro={<ColorStudioEntry />} />;
}

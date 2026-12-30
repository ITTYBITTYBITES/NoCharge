import { SectionLandingTemplate } from '../templates/SectionLandingTemplate';

// Crisp intro + quick-jump pills at the top of /experiences/. Color Studio is
// no longer listed here: it lives in the main navigation at /studio/ (the
// standalone Studio shell keeps its own routes, saves, and ad-free surface).
function ExperiencesIntro() {
  return (
    <section className="section-spacing exp-intro" aria-labelledby="exp-intro-title">
      <h2 id="exp-intro-title">Browser games or Android apps?</h2>
      <p>
        Play in your browser: three built-in HTML5 games run instantly on this site — no
        downloads, no account, and no purchases; banner ads appear outside the play area only.
        Prefer an app? Browse the Android-only releases below and open a detail page for modes,
        trailers, and official links.
      </p>
      <p className="exp-intro__pills" data-experience-jump-pills>
        <a className="exp-jump-pill" href="#play-in-browser">Play in Browser</a>
        <a className="exp-jump-pill" href="#android-apps">Android Apps</a>
      </p>
    </section>
  );
}

export function ExperiencesPage() {
  return <SectionLandingTemplate section="experiences" afterIntro={<ExperiencesIntro />} />;
}

import { Link } from 'react-router';
import { DestinationGlyph } from '../components/Icons';
import { PageIntro, SectionHeading } from '../components/Primitives';

const destinations = [
  { title: 'Arcade', path: '/arcade/', note: 'Solo puzzles, word and card games, and two-player Pass & Play on one device.', icon: 'arcade' as const },
  { title: 'App Experiences', path: '/experiences/', note: "Play Barn Road Chronicles: Act 1 locally, explore Coo's Joint: Coffee Idle and The 2-Second Witness, and review ProfiVue and RideSide utilities.", icon: 'apps' as const },
  { title: 'Tools', path: '/tools/', note: 'Practical browser utilities for writing, numbers, audio and checking interfaces.', icon: 'tools' as const },
  { title: 'Guides', path: '/guides/', note: 'Instructions, worked examples and practical explanations to use alongside the activities.', icon: 'guides' as const },
  { title: 'Printables', path: '/printables/', note: 'Puzzles, practice sheets, game boards and planners for US Letter or A4 paper.', icon: 'printables' as const },
  { title: 'Discover', path: '/discover/', note: 'Filter the complete published library across games, experiences, tools, guides, and printables.', icon: 'discover' as const },
];

export function AboutPage() {
  return (
    <div className="page-container destination-page about-page">
      <PageIntro eyebrow="About NoCharge" title="Useful tools and play, without the extra steps."
        lead="NoCharge offers free browser games, practical web tools, guides and printable sheets. Open an activity and use it directly in your browser, with no required signup or download."
        breadcrumb={[{ label: 'About' }]} status={false} />
      <section className="about-statement" aria-label="The NoCharge approach">
        <div className="about-statement__badge">NOCHARGE <span aria-hidden="true">✳</span></div>
        <p>NoCharge brings together browser games, interactive experiences, practical tools, and printable sheets—all easy to reach with clear instructions, accessible controls, and minimal setup. Accessibility is something we keep improving as the site grows, rather than treating it as a finished checkbox.</p>
      </section>
      <section className="section-spacing" aria-labelledby="about-destinations-title">
        <SectionHeading id="about-destinations-title" eyebrow="Available now" title="Six places to start." />
        <div className="about-plan-list">{destinations.map((item, index) => (
          <div className="about-plan" key={item.path}>
            <span className="about-plan__number">0{index + 1}</span>
            <span className="about-plan__icon"><DestinationGlyph kind={item.icon} /></span>
            <div><h3><Link to={item.path}>{item.title}</Link></h3><p>{item.note}</p></div>
          </div>
        ))}</div>
      </section>
      <section className="about-bottom section-spacing">
        <div><p className="eyebrow">What to expect</p><h2>Clear choices. Local activities.</h2></div>
        <div>
          <p>Games and tools run in your browser; saved progress varies by activity and is not a cloud account. Display advertising supports the website. See <Link to="/privacy/">Privacy</Link> for browser storage, optional analytics and third-party services.</p>
          <p><Link to="/experiences/">App Experiences</Link> also includes locally playable releases and separate Android showcases. External apps and shops have their own availability and terms; they are not required to use the free activities on NoCharge.</p>
          <Link to="/contact/" className="text-link">Report an accessibility barrier <span aria-hidden="true">→</span></Link>
        </div>
      </section>
    </div>
  );
}

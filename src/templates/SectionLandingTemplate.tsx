import { PassPlaySpotlight } from '../components/PassPlaySpotlight';
import { HolidayGuidesCard } from '../components/HolidayHighlights';
import { ArcadeNavigation } from '../components/ArcadeNavigation';
import { EXPERIENCE_AVAILABILITY, experienceAvailability } from '../content/experienceAvailability';
import { ArcadeDaily } from '../components/ArcadeDaily';
import { categoryLabel, categoryMatches, tagLabel, tagMatches, uniqueLabels } from '../content/discoveryTaxonomy';
import { DiscoveryTagOptions } from '../components/DiscoveryTagOptions';
import { useDirectoryQuery } from '../hooks/useDirectoryQuery';
import { resolveFacet } from '../content/directoryFilters';
import { arcadePlayMode } from '../content/arcadeDiscovery';
import { compareArcadeNewest } from '../content/arcadeDiscovery';
import { useMemo, type ReactNode } from 'react';
import { AdSlot } from '../components/AdSlot';
import type { AdSlotId } from '../integrations/advertising';
import { ContentCard } from '../components/ContentCard';
import { ExperienceProductDirectory, type StudioCategoryFilter } from '../components/ExperienceProductDirectory';
import { EmptyState, PageIntro, SectionHeading } from '../components/Primitives';
import { getSectionDefinition } from '../content/sections';
import { getSectionEntries } from '../content/catalogCache';
import type { ContentSection } from '../content/schemas';
import { getToolGroups, toolHubFaq } from '../content/toolDiscovery';
import { compareForDisplay, compareUpdatedAt, foldAsciiCase } from '../lib/localePinning';
import { useT } from '../i18n/useT';


type SortOrder = 'featured' | 'newest' | 'title';

const directoryAdSlots: Partial<Record<ContentSection, AdSlotId>> = {
  arcade: 'arcade-hub-footer',
  experiences: 'experiences-hub-footer',
  guides: 'guides-hub-footer',
};

const studioFilterOptions: readonly {
  id: StudioCategoryFilter;
  label: string;
  catalogCategory: string;
}[] = [
  { id: 'all', label: 'All', catalogCategory: 'all' },
  { id: 'games', label: 'Games', catalogCategory: 'Games & Interactive Releases' },
  { id: 'productivity', label: 'Practical Utilities', catalogCategory: 'Practical Utilities' }
];

const LATEST_GUIDE_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

/** Deterministic YYYY-MM-DD → "Dec 30, 2026" without Date/locale surprises between prerender and hydration. */
function formatLatestGuideDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-');
  const monthName = LATEST_GUIDE_MONTHS[Number(month) - 1];
  return monthName && year && day ? `${monthName} ${Number(day)}, ${year}` : isoDate;
}

export function SectionLandingTemplate({ section, initialCategory, afterIntro }: { section: ContentSection; initialCategory?: string; afterIntro?: ReactNode }) {
  const definition = getSectionDefinition(section);
  const { t, tn } = useT();
  const entries = getSectionEntries(section);
  const latestGuides = section === 'guides'
    ? entries
      .filter(entry => entry.kind === 'guide')
      .slice()
      .sort((left, right) => compareUpdatedAt(right.updatedAt, left.updatedAt) || compareForDisplay(left.title, right.title))
      .slice(0, 6)
    : [];
  const directoryAdSlot = directoryAdSlots[section];
  const categories = uniqueLabels(entries.map(entry => entry.category), categoryLabel);
  const tags = [...new Set(entries.flatMap((entry) => [...entry.tags]))].sort(compareForDisplay);
  const { params, update } = useDirectoryQuery();
  const defaultCategory = initialCategory ? categoryLabel(initialCategory) : 'all';
  const resolvedCategory = resolveFacet(params.get('category'), categories, 'category');
  const category = params.has('category') ? resolvedCategory : defaultCategory;
  const tag = resolveFacet(params.get('tag'), uniqueLabels(tags, tagLabel), 'tag');
  const availability = EXPERIENCE_AVAILABILITY.some(option => option.id === params.get('availability')) ? params.get('availability')! : 'all';
  const mode = section === 'arcade' && ['pass-and-play', 'single-player'].includes(params.get('mode') ?? '') ? params.get('mode')! : 'all';
  const defaultSort: SortOrder = section === 'arcade' ? 'newest' : 'featured';
  const sort = (['featured', 'newest', 'title'].includes(params.get('sort') ?? '') ? params.get('sort') : defaultSort) as SortOrder;
  const setCategory = (value: string) => update({ category: value === 'all' && initialCategory === undefined ? null : value });
  const setTag = (value: string) => update({ tag: value === 'all' ? null : value });
  const setAvailability = (value: string) => update({ availability: value === 'all' ? null : value });
  const setSort = (value: SortOrder) => update({ sort: value === defaultSort ? null : value });

  const studioFilter: StudioCategoryFilter = category === 'Games & Interactive Releases'
    ? 'games'
    : category === 'Practical Utilities'
      ? 'productivity'
      : 'all';

  const selectStudioFilter = (next: StudioCategoryFilter) => {
    const match = studioFilterOptions.find((option) => option.id === next);
    setCategory(match?.catalogCategory ?? 'all');
  };

  const visibleEntries = useMemo(() => entries
    .filter((entry) => categoryMatches(entry.category, category))
    .filter((entry) => tagMatches(entry.tags, tag))
    .filter(entry => mode === 'all' || (arcadePlayMode(entry) === '2-Player Pass & Play') === (mode === 'pass-and-play'))
    .filter(entry => availability === 'all' || entry.kind !== 'experience' || experienceAvailability(entry) === availability)
    .sort((left, right) => {
      if (sort === 'featured' && left.featured !== right.featured) return left.featured ? -1 : 1;
      if (sort === 'newest' && section === 'arcade') return compareArcadeNewest(left, right);
      if (sort === 'newest' && left.updatedAt !== right.updatedAt) return compareUpdatedAt(right.updatedAt, left.updatedAt);
      return compareForDisplay(left.title, right.title);
    }), [entries, category, tag, sort, section, availability, mode]);

  const resetFilters = () => update({ category: initialCategory ? 'all' : null, tag: null, availability: null, mode: null, sort: null });

  const introLead = section === 'experiences'
    ? 'Play Barn Road Chronicles: Act 1, Shattered Foil and Yearglass Sanctuary in your browser without an account; their saves stay local. Explore Android game showcases and product overviews separately.'
    : definition.description;

  const isExperiences = section === 'experiences';
  const gameCount = isExperiences ? entries.filter((entry) => entry.category === 'Games & Interactive Releases').length : 0;
  const utilityCount = isExperiences ? entries.filter((entry) => entry.category === 'Practical Utilities').length : 0;

  return (
    <div
      className={`page-container destination-page section-landing section-landing--${section}`}
      data-studio={isExperiences ? 'ittybittybites' : undefined}
    >
      {isExperiences ? (
        <div className="studio-hero">
          <PageIntro
            eyebrow={definition.eyebrow}
            title={definition.title}
            lead={introLead}
            breadcrumb={[{ label: definition.title }]}
            status={false}
            iconId={definition.assetIconId ?? null}
            sectionKind={definition.assetIconId ? undefined : definition.icon}
          />
          <div className="studio-hero__deck">
            <div className="studio-hero__identity">
              <p className="studio-hero__kicker">ITTYBITTYBITES STUDIO GALLERY</p>
              <p className="studio-hero__headline">An IttyBittyBites Experience</p>
              <p className="studio-hero__subcopy">
                Three locally interactive experiences, two Android game showcases, and two practical product overviews — each with clear platform notes and current destinations.
              </p>
            </div>
            <div className="studio-hero__controls">
              <div className="studio-hero__stats" aria-label="Studio catalog breakdown">
                <span className="studio-stat">{entries.length} Published Releases</span>
                <span className="studio-stat">{gameCount} Games</span>
                <span className="studio-stat">{utilityCount} Practical Utilities</span>
              </div>
              <div className="studio-filter-pills" role="group" aria-label="Filter IttyBittyBites showcase by category">
                {studioFilterOptions.map((option) => {
                  const active = studioFilter === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      className={`studio-filter-pill${active ? ' is-selected' : ''}`}
                      aria-pressed={active}
                      data-studio-filter={option.id}
                      onClick={() => selectStudioFilter(option.id)}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <PageIntro
          eyebrow={definition.eyebrow}
          title={definition.title}
          lead={introLead}
          breadcrumb={[{ label: definition.title }]}
          status={false}
          iconId={definition.assetIconId ?? null}
            sectionKind={definition.assetIconId ? undefined : definition.icon}
        />
      )}

      {section === 'tools' && initialCategory === undefined && <AdSlot slotId="tools-hub-top" />}
      {section === 'guides' && initialCategory === undefined && <AdSlot slotId="guides-hub-top" />}
      {afterIntro}
      {section === 'tools' && <nav aria-label="Jump to a tool category" className="tool-category-nav" data-tools-quick-jumps>
        {getToolGroups().map((group) => <a
          key={group.id}
          href={`/tools/?${new URLSearchParams({ category: group.category }).toString()}#directory-title`}
          aria-current={category === group.category ? 'page' : undefined}
        >{group.category}</a>)}
      </nav>}
      {section === 'arcade' && <ArcadeNavigation current="arcade" />}

      {isExperiences && <ExperienceProductDirectory activeFilter={studioFilter} availability={availability} tag={tag} />}

      {section === 'arcade' && initialCategory === undefined && <><PassPlaySpotlight /><ArcadeDaily /><p className="arcade-guide-link"><a className="text-link" href="/guides/game-night-kit/">Game Night Kit: Print → Set Up → Play → Score</a></p></>}

      {section === 'guides' && <HolidayGuidesCard />}

      {section === 'guides' && latestGuides.length > 0 && (
        <section className="latest-guides" aria-labelledby="latest-guides-title" data-latest-guides>
          <h2 id="latest-guides-title">Latest guides</h2>
          <ul className="latest-guides__list">
            {latestGuides.map((guide) => (
              <li key={guide.id}>
                <a href={`/guides/${guide.slug}/`}>{guide.title}</a>
                <span className="latest-guides__date">Updated <time dateTime={guide.updatedAt}>{formatLatestGuideDate(guide.updatedAt)}</time></span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(section === 'guides' || section === 'printables') && <p><a href="/guides/game-night-kit/">Plan a family-friendly Game Night: print, set up, play and score →</a></p>}

      <section className="catalog-directory" aria-labelledby="directory-title">
        <SectionHeading
          id="directory-title"
          eyebrow={isExperiences ? 'Apps, releases, and local play' : 'Published library'}
          title={isExperiences ? 'Explore the Experience library.' : `Browse ${foldAsciiCase(definition.title)}.`}
          aside={<span className="catalog-count">{tn('catalog.count.entries', entries.length)}</span>}
        >
          {isExperiences
            ? 'Browse all seven releases. Choose Play Here, Android App or Product Overview, then optionally narrow by category. Browser demos and Android releases are separate builds; no save transfer or feature parity is implied.'
            : section === 'arcade'
              ? <>Choose a category or tag: single player, timed, untimed, single session or local records. Pass &amp; Play means sharing one device. Local records keep best scores or completion marks, not a saved board. Try <a href="/arcade/pattern-pairs/">Pattern Pairs</a> for untimed solo play, <a href="/arcade/sum-sprint/">Sum Sprint</a> for a one-minute round, or <a href="/arcade/last-token/">Last Token</a> for two. <a href="/search/">Search all games and tools</a> by title or keyword.</>
              : 'Filter by category or tag, then choose how you want the directory ordered. Only published entries appear here.'}
        </SectionHeading>
        <noscript>Filtering requires JavaScript; all published links remain available below.</noscript>
        <div className="catalog-filters" aria-label={t('filters.groupLabel', { label: definition.title })}>
          <label>
            <span>{t('filters.category')}</span>
            <select aria-label={t('filters.byCategory')} value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="all">{t('filters.allCategories')}</option>
              {categories.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          {section === 'arcade' && <label><span>Play mode</span><select aria-label="Play mode" value={mode} onChange={event => update({ mode: event.target.value === 'all' ? null : event.target.value })}><option value="all">All modes</option><option value="single-player">Single player</option><option value="pass-and-play">Pass &amp; Play</option></select></label>}
          {isExperiences && <label><span>Availability</span>
            <select aria-label="Experience availability" value={availability} onChange={event => setAvailability(event.target.value)}>
              <option value="all">All Experiences</option>
              {EXPERIENCE_AVAILABILITY.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
            </select>
          </label>}
          <label>
            <span>{t('filters.tag')}</span>
            <select aria-label={t('filters.byTag')} value={tag} onChange={(event) => setTag(event.target.value)}>
              <option value="all">{t('filters.allTags')}</option>
              <DiscoveryTagOptions tags={tags} />
            </select>
          </label>
          <label>
            <span>{t('filters.sort')}</span>
            <select aria-label={t('filters.sortEntries')} value={sort} onChange={(event) => setSort(event.target.value as SortOrder)}>
              <option value="featured">{t('filters.sort.featured')}</option>
              <option value="newest">{t(section === 'arcade' ? 'filters.sort.newlyPublished' : 'filters.sort.newest')}</option>
              <option value="title">{t('filters.sort.title')}</option>
            </select>
          </label>
        </div>
        <p className="catalog-results-count" aria-live="polite">{tn('catalog.results.showingEntries', entries.length, { visible: visibleEntries.length, total: entries.length })}</p>
        {visibleEntries.length > 0 ? (
          <div className="catalog-grid">
            {visibleEntries.map((entry) => <ContentCard key={entry.id} entry={entry} compact={section === 'tools'} tagLimit={section === 'tools' ? 3 : undefined} />)}
          </div>
        ) : (
          <div className="catalog-empty-state">
            <EmptyState kind={isExperiences ? 'apps' : section} eyebrow="No matching entries" title="No published item matches those filters.">
              Clear one or both filters to see the complete published directory.
            </EmptyState>
            <button className="button button--secondary" type="button" onClick={resetFilters}>{t('filters.clear')}</button>
          </div>
        )}
      </section>

      {section === 'tools' && <section className="tool-discovery tool-embed-showcase section-spacing" aria-labelledby="tool-embed-showcase" data-tool-embed-showcase>
        <SectionHeading id="tool-embed-showcase" eyebrow="Made to share" title="Built to use free — or embed ad-free anywhere">Copy an iframe from any tool page. The embedded view keeps the utility and a Powered by NoCharge link, without ads or site navigation.</SectionHeading>
        <div className="tool-use-grid">
          <div><h3>Educators &amp; classrooms</h3><p>Add interactive utilities to Google Sites, Canvas or other LMS pages, and class blogs. Students need no accounts or installs, and there are no third-party ads inside the frame. Check your institution’s embedding settings.</p></div>
          <div><h3>Bloggers &amp; resource curators</h3><p>Make an article or resource roundup interactive with one iframe snippet. Paste it into a WordPress Custom HTML block or a supported Webflow, Ghost, or Squarespace code block, without a heavy plugin.</p></div>
          <div><h3>Creators, musicians &amp; indie site owners</h3><p>Add browser-local utilities to a portfolio, personal site, or a Notion or wiki page that supports embeds. The responsive frame includes a Powered by NoCharge attribution.</p></div>
        </div>
        <h3>Platform quick-start</h3>
        <ol>
          <li>Open a tool and copy its iframe snippet under “Embed this tool”.</li>
          <li><strong>WordPress:</strong> add a Custom HTML block and paste the snippet. <strong>Google Sites:</strong> choose Insert → Embed → Embed code and paste it.</li>
          <li><strong>Webflow / Squarespace:</strong> add an HTML embed or code block and paste the snippet. <strong>Standard HTML:</strong> paste it into the page body.</li>
          <li>Preview and publish. Width is 100% of its container; start at 640px high and increase as needed. Some platforms or account plans restrict custom iframe code.</li>
        </ol>
      </section>}
      {section === 'tools' && <section className="tool-discovery section-spacing" aria-labelledby="tool-hub-faq-title" data-tool-hub-faq>
        <h2 id="tool-hub-faq-title">Questions about free embeddable tools</h2>
        {toolHubFaq.map((item) => <div key={item.question}><h3>{item.question}</h3><p>{item.answer}</p></div>)}
        <p><a href="/privacy/">Read the privacy policy</a></p>
      </section>}
      {initialCategory === undefined && directoryAdSlot && <AdSlot slotId={directoryAdSlot} />}
    </div>
  );
}

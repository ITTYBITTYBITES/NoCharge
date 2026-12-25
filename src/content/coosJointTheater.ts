export interface TheaterEpisode {
  id: string;
  episodeNumber?: number;
  title: string;
  youtubeVideoId: string;
  posterImage: string;
  /** Verified channel publish date (`YYYY-MM-DD`); absent until the channel data is checked. */
  publishDate?: string;
  /** Verified ISO-8601 runtime from the channel record. */
  duration?: string;
  /**
   * The channel's own short description. `null` records that the channel
   * published none, which is different from "not checked yet" (`undefined`).
   */
  channelDescription?: string | null;
  synopsis: string;
  keyBeats: string[];
  tags: string[];
}
export interface TheaterSeries {
  id: string;
  slug: string;
  title: string;
  alternateNames: string[];
  status: 'ongoing' | 'seasonal' | 'archive';
  playlistId?: string;
  logline: string;
  summary: string;
  settingNotes: string;
  featuredCharacters: string[];
  episodes: TheaterEpisode[];
  catalogNote?: string;
}

const posterImage = (file: string) => `/images/coosjoint/theater/${file}.webp`;

/**
 * Verified `@CoosJoint` channel metadata for the eighteen shorts already mapped
 * on this page, keyed by YouTube video ID rather than by local slug so a retitle
 * cannot separate a record from its dates. Scene descriptions are still not
 * verified for most episodes, so no episode-level prose is invented here.
 *
 * Quirks recorded from the channel fetch:
 * - `eH9UyWRxDhM` (Midnight Delivery) published no short description at all.
 * - `VSkMBIo0HSs` (Leftover Roast) has a channel title missing its leading “C”;
 *   the local display title stays the readable copy.
 * - `MsNVcdi-aRs` (Last Call) is dated one day earlier than the rest of its arc.
 */
const CHANNEL_METADATA: Record<string, { uploadDate: string; duration: string; channelDescription?: string | null }> = {
  'eV-I_jgDRlg': { uploadDate: '2026-11-29', duration: 'PT24S' },
  '7-FCYQpK7hI': { uploadDate: '2026-11-29', duration: 'PT24S' },
  'aYEGwFocFsk': { uploadDate: '2026-11-29', duration: 'PT20S' },
  'D7huidKef5E': { uploadDate: '2026-11-29', duration: 'PT20S' },
  'CeY5Y9lRxAw': { uploadDate: '2026-11-29', duration: 'PT20S' },
  '-LOUI2_Ifb8': { uploadDate: '2026-11-29', duration: 'PT24S' },
  'opRSy94_vSc': { uploadDate: '2026-11-29', duration: 'PT20S' },
  'MsNVcdi-aRs': { uploadDate: '2026-11-28', duration: 'PT24S' },
  'eH9UyWRxDhM': { uploadDate: '2026-11-25', duration: 'PT24S', channelDescription: null },
  'm-U_bMPtzFw': { uploadDate: '2026-11-24', duration: 'PT24S' },
  'tQfj5i4JHP0': { uploadDate: '2026-11-24', duration: 'PT24S' },
  '1QRhzI8stSQ': { uploadDate: '2026-11-24', duration: 'PT24S' },
  'Q_CjHtNsenw': { uploadDate: '2026-11-22', duration: 'PT24S' },
  'VSkMBIo0HSs': { uploadDate: '2026-11-22', duration: 'PT24S' },
  'vO1QjuiZjkI': { uploadDate: '2026-11-22', duration: 'PT24S' },
  'z7PSXtRGNVI': { uploadDate: '2026-11-22', duration: 'PT24S' },
  'UAA_OxnJY9s': { uploadDate: '2026-11-22', duration: 'PT24S' },
  'xnqVCN3lkhQ': { uploadDate: '2026-11-22', duration: 'PT24S' },
};

/** Metadata for one verified short, or `undefined` for an unmapped video ID. */
export function getTheaterChannelMetadata(youtubeVideoId: string) {
  return CHANNEL_METADATA[youtubeVideoId];
}

// Channel shelf listings are the source for titles and IDs. Add verified episodes here;
// scene descriptions remain unverified beyond the episodes that carry one.
const episode = (
  id: string,
  title: string,
  youtubeVideoId: string,
  episodeNumber?: number,
  poster?: string,
): TheaterEpisode => {
  const metadata = CHANNEL_METADATA[youtubeVideoId];
  return {
    id, title, youtubeVideoId, episodeNumber,
    posterImage: poster ?? posterImage(id),
    ...(metadata ? {
      publishDate: metadata.uploadDate,
      duration: metadata.duration,
      ...(metadata.channelDescription === null ? { channelDescription: null } : {}),
    } : {}),
    synopsis: `The channel lists this animated short as “${title}”. A detailed scene synopsis is awaiting verification.`,
    keyBeats: [], tags: ['animated short', "Coo's Joint"],
  };
};
export const theaterSeries: TheaterSeries[] = [
  {
    id: 'pre-open', slug: '5-am-pre-open', title: "Coo's Joint: 5:00 AM — Pre-Open",
    alternateNames: ['Coos Joint: 5:00 AM — Pre-Open', 'Coos Joint 5 AM'], status: 'ongoing',
    logline: 'A pre-open arc in the Coo’s Joint animated universe.',
    summary: 'Five listed shorts follow the pre-open arc, from Wrong Key and 5:01 to Last Call, The Cold Kettle and The Empty Tip Jar.',
    settingNotes: 'The arc is identified by the channel as 5:00 AM — Pre-Open.', featuredCharacters: [],
    catalogNote: 'Character and scene details, dates, runtimes and the full playlist ID need verification.',
    episodes: [episode('wrong-key', 'Wrong Key', 'tQfj5i4JHP0', 1, posterImage('5-am-pre-open-wrong-key')), episode('501', '5:01', 'm-U_bMPtzFw', 2, posterImage('5-am-pre-open-501')), episode('last-call', 'Last Call', 'MsNVcdi-aRs', 3, posterImage('5-am-pre-open-last-call')), episode('cold-kettle', 'The Cold Kettle', '7-FCYQpK7hI', 4, posterImage('5-am-pre-open-cold-kettle')), episode('empty-tip-jar', 'The Empty Tip Jar', 'eV-I_jgDRlg', 5, posterImage('5-am-pre-open-empty-tip-jar'))],
  },
  {
    id: 'parkside', slug: 'parkside', title: "Coo's Joint: Coffee Idle — Parkside Bistro: First Light to Last Table",
    alternateNames: ['Coos Joint Parkside', 'Coos Joint First Light to Last Table'], status: 'ongoing',
    logline: 'A day at Parkside Bistro, from the terrace cart to the last table.',
    summary: 'The channel describes mornings with Pip Finch at the Terrace Cart and nights with Moss Owl at the Moonrise Pavilion. The five listed shorts move from the morning regular through a hand-off and a lost pen to the arc finale, Last Table.',
    settingNotes: 'Parkside Bistro includes the Terrace Cart and Moonrise Pavilion.', featuredCharacters: ['Pip Finch', 'Moss Owl'],
    catalogNote: 'Detailed scene summaries, dates, runtimes and the full playlist ID need verification.',
    episodes: [episode('regular', 'The 6:00 AM Regular', 'opRSy94_vSc', 1, posterImage('parkside-6-am-regular')), episode('unmovable-table', 'The Unmovable Table', '-LOUI2_Ifb8', 2, posterImage('parkside-unmovable-table')), { ...episode('handoff', 'The 5:15 AM Hand-Off', 'CeY5Y9lRxAw', 3, posterImage('parkside-5-15-am-hand-off')), synopsis: 'At 5:15 AM, Moss Owl hands the shift over to Pip Finch. The ledger is balanced, coffee is ready, and Moss has one rule: do not lose the pen.', keyBeats: ['Moss closes the night shift and passes the ledger to Pip.', 'Pip takes over the morning shift with the pen.'], tags: ['Parkside', 'Pip Finch', 'Moss Owl', 'animated short'] }, episode('pen', 'The Pen Comes Home', 'D7huidKef5E', 4, posterImage('parkside-pen-comes-home')), episode('last-table', 'Last Table', 'aYEGwFocFsk', 5, posterImage('parkside-last-table'))],
  },
  {
    id: 'closing-time', slug: 'closing-time', title: "Coo's Joint: Closing Time",
    alternateNames: ['Coos Joint Closing Time', 'Coos Joint Closing Time Episodes'], status: 'ongoing',
    logline: 'Closing time at Coo’s Joint, with Coo and Lefty.',
    summary: 'The channel describes Coo counting one mug while Lefty counts more, and a new tie in every episode. The listed shorts include a shady customer, a lever, a lost receipt and a midnight delivery.',
    settingNotes: 'The episodes are set around closing time at Coo’s Joint.', featuredCharacters: ['Coo', 'Lefty'],
    catalogNote: 'The playlist reports two unavailable videos; their IDs and details are not shown. Dates, runtimes and the full playlist ID need verification.',
    episodes: [episode('second-mug', 'The Second Mug', 'xnqVCN3lkhQ', 1, posterImage('closing-time-second-mug')), episode('shady-customer', 'The Shady Customer', 'UAA_OxnJY9s', 3, posterImage('closing-time-shady-customer')), episode('eight-businesses', 'Eight Businesses', 'z7PSXtRGNVI', 4, posterImage('closing-time-eight-businesses')), episode('lever', 'The Lever', 'vO1QjuiZjkI', 5, posterImage('closing-time-lever')), episode('lost-receipt', 'The Lost Receipt', '1QRhzI8stSQ', 6, posterImage('closing-time-lost-receipt')), episode('midnight-delivery', 'Midnight Delivery', 'eH9UyWRxDhM', 7, posterImage('closing-time-midnight-delivery'))],
  },
  {
    id: 'seasonal', slug: 'closing-time-seasonal-specials', title: "Coo's Joint: Closing Time — Seasonal Specials",
    alternateNames: ['Coos Joint Closing Time Seasonal Specials'], status: 'seasonal',
    logline: 'Holiday hours at Coo’s Joint.',
    summary: 'The channel describes seasonal ties, leftover roast and a pumpkin spice syndicate alongside the familiar mug and unpulled lever.',
    settingNotes: 'Seasonal specials revisit closing time at the joint.', featuredCharacters: [],
    catalogNote: 'Character and detailed scene descriptions, dates, runtimes and the full playlist ID need verification.',
    episodes: [episode('pumpkin-spice', 'Thanksgiving Special: Pumpkin Spice Syndicate', 'Q_CjHtNsenw', undefined, posterImage('seasonal-pumpkin-spice-syndicate')), episode('leftover-roast', 'Thanksgiving Special: Leftover Roast', 'VSkMBIo0HSs', undefined, posterImage('seasonal-leftover-roast'))],
  },
];

export const theaterFaq = [
  { question: "What is the Coo's Joint Animated Universe?", answer: "The Coo's Joint Animated Universe, also written Coos Joint, collects animated shorts connected to Coo's Joint: Coffee Idle by ITTYBITTYBITES, including 5:00 AM, Parkside and Closing Time." },
  { question: 'Where can I find the animated series?', answer: 'Browse the series sections on this theater page. Each episode loads its video only after you select play.' },
  { question: 'Are game trailers included in the theater?', answer: 'No. Game trailers remain on their respective experience pages; the theater focuses on animated episodes.' },
];

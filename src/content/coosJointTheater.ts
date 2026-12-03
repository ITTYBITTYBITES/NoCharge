export interface TheaterEpisode {
  id: string;
  episodeNumber?: number;
  title: string;
  youtubeVideoId: string;
  posterImage: string;
  publishDate?: string;
  duration?: string;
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

// Channel shelf listings are the source for titles and IDs. Add verified episodes here;
// publication dates, runtimes and detailed scene descriptions remain unverified.
const episode = (
  id: string,
  title: string,
  youtubeVideoId: string,
  episodeNumber?: number,
  poster?: string,
): TheaterEpisode => ({
  id, title, youtubeVideoId, episodeNumber,
  posterImage: poster ?? posterImage(id),
  synopsis: `The channel lists this animated short as “${title}”. A detailed scene synopsis is awaiting verification.`,
  keyBeats: [], tags: ['animated short', "Coo's Joint"],
});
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
    episodes: [episode('regular', 'The 6:00 AM Regular', 'opRSy94_vSc', 1, posterImage('parkside-6-am-regular')), episode('unmovable-table', 'The Unmovable Table', '-LOUI2_Ifb8', 2, posterImage('parkside-unmovable-table')), { ...episode('handoff', 'The 5:15 AM Hand-Off', 'CeY5Y9lRxAw', 3, posterImage('parkside-5-15-am-hand-off')), duration: 'PT20S', synopsis: 'At 5:15 AM, Moss Owl hands the shift over to Pip Finch. The ledger is balanced, coffee is ready, and Moss has one rule: do not lose the pen.', keyBeats: ['Moss closes the night shift and passes the ledger to Pip.', 'Pip takes over the morning shift with the pen.'], tags: ['Parkside', 'Pip Finch', 'Moss Owl', 'animated short'] }, episode('pen', 'The Pen Comes Home', 'D7huidKef5E', 4, posterImage('parkside-pen-comes-home')), episode('last-table', 'Last Table', 'aYEGwFocFsk', 5, posterImage('parkside-last-table'))],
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

import assert from 'node:assert/strict';
import { createServer } from 'vite';
const vite = await createServer({
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  logLevel: 'error',
});
try {
  const p = await vite.ssrLoadModule('/src/lib/arcadeProgression.ts');
  const t = await vite.ssrLoadModule('/src/lib/arcadeProgressTransport.ts');
  const r = await vite.ssrLoadModule('/src/lib/arcadeProgressRegistry.ts');
  const catalog = await vite.ssrLoadModule('/src/content/registry.ts');
  assert.deepEqual(
    r.PROGRESS_GAMES.map((g) => g.slug).sort(),
    catalog
      .getPublishedEntries()
      .filter((g) => g.section === 'arcade')
      .map((g) => g.slug)
      .sort(),
  );
  // PR 3 alias map: secondary slugs keep their legacy numeric IDs (never
  // recycled), leave PROGRESS_GAMES, and resolve to a canonical primary.
  const publishedSlugs = new Set(
    catalog.getPublishedEntries().filter((g) => g.section === 'arcade').map((g) => g.slug),
  );
  assert.equal(r.ALL_PROGRESS_GAME_RECORDS.length, 32, 'the append-only registry retains all 32 legacy rows');
  assert.deepEqual(
    Object.entries(r.PROGRESS_GAME_ALIASES).sort(),
    [['freecell', 'klondike'], ['memory-match', 'pattern-pairs'], ['mini-sudoku', 'sudoku-9x9']],
    'PR 3 alias map is exactly the three consolidations',
  );
  for (const [aliasSlug, canonicalSlug] of Object.entries(r.PROGRESS_GAME_ALIASES)) {
    assert.ok(!publishedSlugs.has(aliasSlug), `${aliasSlug} is no longer a published detail page`);
    assert.ok(publishedSlugs.has(canonicalSlug), `${canonicalSlug} remains the published canonical page`);
    assert.equal(r.progressGame(aliasSlug)?.slug, canonicalSlug, `${aliasSlug} resolves to ${canonicalSlug}`);
    const aliasRecord = r.ALL_PROGRESS_GAME_RECORDS.find((g) => g.slug === aliasSlug);
    const canonicalRecord = r.ALL_PROGRESS_GAME_RECORDS.find((g) => g.slug === canonicalSlug);
    assert.equal(aliasRecord.id, r.ALL_PROGRESS_GAME_RECORDS.indexOf(aliasRecord), `${aliasSlug} keeps its legacy ID ${aliasRecord.id}`);
    assert.ok(canonicalRecord.id !== aliasRecord.id, `${canonicalSlug} keeps its own legacy ID`);
  }
  // Migration folds alias tier/best/recent into the canonical record and is
  // idempotent: evaluating twice changes nothing the second time.
  const legacy = p.emptyProgress('2026-01-01');
  const aliasEntry = r.ALL_PROGRESS_GAME_RECORDS.find((g) => g.slug === 'mini-sudoku');
  const canonicalEntry = r.ALL_PROGRESS_GAME_RECORDS.find((g) => g.slug === 'sudoku-9x9');
  legacy.tiers[aliasEntry.id] = 3;
  legacy.bests[aliasEntry.id] = { score: 42 };
  legacy.recent[aliasEntry.id] = 12345;
  legacy.actors['aaaaaaaa-aaaaaaaa'] = {
    [aliasEntry.id]: { starts: [[1, 4]], sessions: [[1, 4]], wins: [[1, 2]] },
  };
  const migrated = p.evaluateProgress(legacy);
  assert.ok(migrated.tiers[canonicalEntry.id] >= 3, 'mini-sudoku tier folds into sudoku-9x9');
  assert.equal(migrated.bests[canonicalEntry.id]?.score, 42, 'mini-sudoku best folds into sudoku-9x9');
  assert.equal(migrated.recent[canonicalEntry.id], 12345, 'mini-sudoku recent stamp folds into sudoku-9x9');
  assert.equal(p.stats(migrated).sessions, 4, 'historical alias sessions still count in totals');
  const remigrated = p.evaluateProgress(migrated);
  assert.deepEqual(remigrated.tiers, migrated.tiers, 'alias migration is idempotent (tiers)');
  assert.deepEqual(remigrated.bests, migrated.bests, 'alias migration is idempotent (bests)');
  assert.equal(p.xp(remigrated), p.xp(migrated), 'alias migration is idempotent (xp)');
  const a = p.emptyProgress('2020-01-01');
  a.actors['aaaaaaaa-aaaaaaaa'] = {
    0: { starts: [[1, 20]], sessions: [[1, 20]], wins: [[1, 2]] },
  };
  a.bests[0] = { score: 20, milliseconds: 500 };
  a.daily = ['0:2020-01-01'];
  a.activityDays = ['2020-01-01', '2026-12-09'];
  const b = structuredClone(a);
  b.actors['bbbbbbbb-bbbbbbbb'] = {
    0: { starts: [[1, 5]], sessions: [[1, 5]], wins: [] },
  };
  b.bests[0] = { score: 10, milliseconds: 200 };
  b.daily.push('0:2020-01-02');
  const merged = p.mergeArcadeProgress(a, b);
  assert.equal(p.stats(merged).sessions, 25);
  assert.equal(merged.bests[0].score, 20);
  assert.equal(merged.bests[0].milliseconds, 200);
  assert.equal(merged.daily.length, 2);
  assert.equal(merged.tiers[0], 5); // Fast Pattern Pairs PB is now an optional skill route.
  assert.deepEqual(p.mergeArcadeProgress(merged, b), merged);
  assert.deepEqual(p.mergeArcadeProgress(a, b), p.mergeArcadeProgress(b, a));
  assert.equal(p.xp(p.mergeArcadeProgress(merged, merged)), p.xp(merged));
  assert.deepEqual(
    p.unionRanges(
      [
        [1, 3],
        [8, 9],
      ],
      [[3, 8]],
    ),
    [[1, 9]],
  );
  for (const n of [0, 1, 7, 200, 257, 1000]) {
    const tiers = Array.from({ length: n }, (_, i) => i % 6);
    assert.deepEqual(t.unpackTiers(t.packTiers(tiers), n), tiers);
  }
  assert.equal(t.packTiers(Array(200).fill(5)).length, 75);
  assert.deepEqual(
    t.unpackBadges(t.packBadges([0, 7, 8, 82, 1000])),
    [0, 7, 8, 82, 1000],
  );
  assert.throws(() => t.packTiers([6]));
  assert.throws(() => t.unpackTiers(new Uint8Array([7]), 1));
  for (const compress of [false, true]) {
    const decoded = await t.decodeArcadeProgress(
      await t.encodeArcadeProgress(merged, compress),
    );
    assert.deepEqual(p.mergeArcadeProgress(decoded, merged), merged);
  }
  await assert.rejects(t.decodeArcadeProgress('u!'));
  assert.throws(() => p.validateProgress({ ...a, version: 99 }));
  assert.throws(() => p.validateProgress({ ...a, firstSeen: 'bad' }));
  assert.throws(() => p.validateProgress({ ...a, tiers: { 0: 6 } }));
  const games = Array.from({ length: 250 }, (_, id) => ({
    ...r.PROGRESS_GAMES[0],
    id,
  }));
  const big = p.emptyProgress('2020-01-01');
  big.actors['aaaaaaaa-aaaaaaaa'] = Object.fromEntries(
    games.map((g) => [
      g.id,
      { starts: [[1, 250]], sessions: [[1, 250]], wins: [] },
    ]),
  );
  const evaluated = p.evaluateProgress(big, games);
  assert.equal(
    Object.values(evaluated.tiers).filter((t) => t === 5).length,
    250,
  );
  assert.ok(evaluated.badges.includes(6));
  assert.ok(evaluated.badges.includes(36));
  for (const n of [1, 7, 30, 100, 365, 730, 1000]) {
    const daily = p.emptyProgress('2020-01-01');
    daily.daily = Array.from(
      { length: n },
      (_, i) =>
        `0:${new Date(Date.UTC(2020, 0, i + 1)).toISOString().slice(0, 10)}`,
    );
    assert.ok(
      p
        .evaluateProgress(daily)
        .badges.includes(40 + [1, 7, 30, 100, 365, 730, 1000].indexOf(n)),
    );
  }
  assert.equal(p.arcadeRank(0).level, 1);
  assert.equal(p.arcadeRank(100).level, 2);
  assert.equal(p.arcadeRank(1e9).level, 100);
  assert.equal(
    new Set(p.RANK_XP.map((points) => p.arcadeRank(points).title)).size,
    100,
  );
  const data = new Map();
  const storage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
  globalThis.localStorage = storage;
  globalThis.window = Object.assign(new EventTarget(), {
    localStorage: storage,
  });
  try {
    assert.equal(p.beginArcadeSession('not-a-game'), null);
    for (const slug of ['barn-road-chronicles', 'shattered-foil', 'yearglass-sanctuary']) {
      assert.equal(p.beginArcadeSession(slug), null, `Experience ${slug} cannot start an Arcade trophy session`);
      assert.equal(p.recordArcadeSession({ gameId: slug, outcome: 'win', score: 999 }), false, `Experience ${slug} cannot earn Arcade XP or trophies`);
    }
    assert.equal(p.stats(p.readProgress()).sessions, 0);
    assert.equal(p.xp(p.readProgress()), 0);
    const token = p.beginArcadeSession('word-loom');
    assert.ok(token);
    assert.equal(p.stats(p.readProgress()).sessions, 0);
    assert.ok(
      p.recordArcadeSession(token, { win: true, score: 30, milliseconds: 400 }),
    );
    assert.ok(
      p.recordArcadeSession(token, { win: true, score: 20, milliseconds: 600 }),
    );
    assert.equal(p.stats(p.readProgress()).sessions, 1);
    assert.equal(p.stats(p.readProgress()).wins, 1);
    assert.equal(p.readProgress().bests[token.gameId].score, 30);
    assert.equal(p.readProgress().bests[token.gameId].milliseconds, 400);
    p.recordDailyCompletion('word-loom', '2026-12-09');
    p.recordDailyCompletion('word-loom', '2026-12-09');
    assert.equal(p.stats(p.readProgress()).daily, 1);
    data.set(
      'nocharge-arcade-daily-v1',
      JSON.stringify({ version: 1, completed: ['nonogram:2025-01-01'] }),
    );
    assert.equal(p.stats(p.readProgress()).daily, 2);
    const newToken = p.beginArcadeSession('word-loom');
    const report = {
      gameId: 'word-loom',
      session: newToken,
      outcome: 'win',
      score: 80,
      durationMs: 1200,
      mode: 'daily',
      difficulty: 'normal',
      daily: { date: '2026-12-08', challengeId: 'dated-puzzle' },
    };
    assert.ok(p.recordArcadeSession(report));
    assert.ok(
      p.recordArcadeSession({ ...report, score: 70, durationMs: 1800 }),
    );
    let updated = p.readProgress();
    const scope = `${newToken.gameId}:daily:normal`;
    assert.equal(updated.scopedBests[scope].score, 80);
    assert.equal(updated.scopedBests[scope].milliseconds, 1200);
    assert.equal(p.gameCounts(updated, newToken.gameId).sessions, 2);
    assert.ok(updated.badges.includes(0));
    assert.ok(updated.tiers[newToken.gameId] >= 1);
    assert.ok(p.xp(updated) > 0);
    assert.ok(
      JSON.parse(data.get('nocharge-arcade-daily-v1')).completed.includes(
        'word-loom:2026-12-08',
      ),
    );
    assert.ok(
      p.recordArcadeSession({ ...report, mode: 'practice', durationMs: 600 }),
    );
    assert.equal(p.readProgress().scopedBests[scope].milliseconds, 1200);
    const restored = await t.decodeArcadeProgress(
      await t.encodeArcadeProgress(updated),
    );
    assert.deepEqual(restored.scopedBests, updated.scopedBests);
    assert.deepEqual(
      p.mergeArcadeProgress(updated, restored).scopedBests,
      updated.scopedBests,
    );
    for (const malformed of [
      null,
      {},
      { gameId: 'barn-road-chronicles', session: newToken, outcome: 'win' },
      { ...report, durationMs: NaN },
      { ...report, score: Infinity },
      { ...report, outcome: 'bogus' },
      { ...report, mode: 'bad:scope' },
      { ...report, session: null },
    ])
      assert.equal(p.recordArcadeSession(malformed), false);
    assert.equal(p.recordDailyCompletion(null), false);
    assert.equal(
      p.recordDailyCompletion({
        gameId: 'barn-road-chronicles',
        date: '2026-12-09',
      }),
      false,
    );
    assert.ok(
      p.recordDailyCompletion({
        gameId: 'nonogram',
        date: '2026-12-07',
        challengeId: 'daily-grid',
      }),
    );
    data.set(p.PROGRESS_KEY, '{"version":99}');
    assert.equal(p.saveProgress(a), false);
    assert.equal(data.get(p.PROGRESS_KEY), '{"version":99}');
    storage.setItem = () => {
      throw Error('blocked');
    };
    data.delete(p.PROGRESS_KEY);
    assert.equal(p.saveProgress(a), false);
  } finally {
    delete globalThis.window;
    delete globalThis.localStorage;
  }
  console.log(
    'PASS progression rules, 100 ranks, cumulative dailies, 250-game scaling, bitpacking, codecs, conflict merges and duplicate sync',
  );
} finally {
  await vite.close();
}

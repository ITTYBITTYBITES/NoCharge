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
  const r = await vite.ssrLoadModule('/src/lib/arcadeProgressRegistry.ts');
  const t = await vite.ssrLoadModule('/src/lib/arcadeProgressTransport.ts');
  const d = await vite.ssrLoadModule('/src/lib/arcadeDaily.ts');
  const oldXp = (s) => {
    const n = p.stats(s);
    return (
      10 * n.sessions +
      5 * n.wins +
      25 * n.daily +
      100 * n.tiers +
      50 * n.badges
    );
  };
  const make = (id, n = 1, wins = n) => {
    const s = p.emptyProgress('2024-02-29');
    s.actors['aaaaaaaa-aaaaaaaa'] = {
      [id]: {
        starts: [[1, n]],
        sessions: [[1, n]],
        wins: wins ? [[1, wins]] : [],
      },
    };
    return s;
  };
  assert.equal(p.RANK_XP.length, 100);
  assert.equal(p.RANK_XP[9], 1300);
  assert.equal(p.RANK_XP[99], 186350);
  for (let i = 0; i < 100; i++) {
    const floor = p.RANK_XP[i];
    assert.ok(floor <= 100 * i * i, 'no legacy rank regression');
    assert.equal(p.arcadeRank(floor).level, i + 1);
    if (i > 1) {
      const cost = floor - p.RANK_XP[i - 1];
      const previous = p.RANK_XP[i - 1] - p.RANK_XP[i - 2];
      assert.ok(
        cost >= previous && cost - previous <= 60,
        'bounded per-rank cost ramp',
      );
    }
    if (i) {
      assert.ok(floor > p.RANK_XP[i - 1]);
      assert.equal(p.arcadeRank(floor - 1).level, i);
    }
    assert.ok(p.arcadeRank(100 * i * i).level >= i + 1);
  }
  for (let points = 0; points <= 1e6; points += 37) {
    const rank = p.arcadeRank(points);
    assert.ok(rank.progress >= 0 && rank.progress <= 1);
  }
  assert.equal(p.arcadeRank(0).progress, 0);
  assert.equal(p.arcadeRank(1e9).progress, 1);
  for (const g of r.PROGRESS_GAMES) {
    assert.deepEqual(g.mastery.thresholds, [1, 5, 15, 40, 100]);
    // No PB means completion-only: all games retain a reachable, non-skill route.
    for (const [i, n] of g.mastery.thresholds.entries()) {
      assert.equal(p.evaluateProgress(make(g.id, n)).tiers[g.id], i + 1);
      if (n > 1)
        assert.equal(p.evaluateProgress(make(g.id, n - 1)).tiers[g.id], i);
    }
    for (const rule of g.mastery.skill ?? []) {
      for (const [i, target] of rule.thresholds.entries()) {
        const state = make(g.id);
        const key = `${g.id}:${rule.mode ?? 'default'}:${rule.difficulty ?? 'default'}`;
        const scoped = !!(rule.mode || rule.difficulty);
        if (scoped) state.scopedBests = { [key]: { [rule.metric]: target } };
        else state.bests[g.id] = { [rule.metric]: target };
        assert.equal(
          p.evaluateProgress(state).tiers[g.id],
          i + 2,
          `${g.slug} ${key} benchmark ${target}`,
        );
        const miss = structuredClone(state);
        const record = scoped ? miss.scopedBests[key] : miss.bests[g.id];
        record[rule.metric] = target + (rule.metric === 'score' ? -1 : 1);
        assert.equal(p.evaluateProgress(miss).tiers[g.id], i + 1);
        if (rule.metric === 'milliseconds') {
          const loss = structuredClone(state);
          loss.actors['aaaaaaaa-aaaaaaaa'][g.id].wins = [];
          assert.equal(p.evaluateProgress(loss).tiers[g.id], 1);
        }
        const unplayed = structuredClone(state);
        unplayed.actors = {};
        assert.equal(p.evaluateProgress(unplayed).tiers[g.id], 0);
        if (scoped) {
          const wrong = make(g.id);
          wrong.scopedBests = {
            [`${g.id}:wrong:default`]: { [rule.metric]: target },
          };
          assert.equal(p.evaluateProgress(wrong).tiers[g.id], 1);
          const old = make(g.id);
          old.bests[g.id] = { [rule.metric]: target };
          assert.equal(p.evaluateProgress(old).tiers[g.id], 1);
        }
      }
    }
  }
  const stamp = (day, id = 60, first = '2024-02-29') => {
    const s = p.emptyProgress(first);
    s.activityDays = [day];
    return p.evaluateProgress(s).badges.includes(id);
  };
  for (let day = 1; day <= 7; day++) assert.ok(stamp(`2027-01-0${day}`));
  for (const day of ['2026-12-31', '2027-01-08']) assert.ok(!stamp(day));
  assert.equal(p.anniversaryDate('2024-02-29', 1), '2025-02-28');
  assert.equal(p.anniversaryDate('2024-02-29', 4), '2028-02-29');
  assert.ok(!stamp('2025-02-27', 50));
  assert.ok(stamp('2025-02-28', 50));
  assert.ok(stamp('2025-03-01', 50));
  // Direct 2-year and 3-year boundaries, plus leap-century behavior.
  assert.equal(p.anniversaryDate('2096-02-29', 4), '2100-02-28');
  assert.equal(p.anniversaryDate('2396-02-29', 4), '2400-02-29');
  assert.ok(!stamp('2026-02-27', 51));
  assert.ok(stamp('2026-02-28', 51));
  assert.ok(!stamp('2027-02-27', 52));
  assert.ok(stamp('2027-02-28', 52));
  const oldTZ = process.env.TZ;
  try {
    for (const [tz, instant, expected, earns] of [
      ['America/Los_Angeles', '2027-01-01T07:30:00Z', '2026-12-31', false],
      ['Pacific/Kiritimati', '2026-12-31T10:30:00Z', '2027-01-01', true],
      ['Pacific/Kiritimati', '2027-01-07T12:30:00Z', '2027-01-08', false],
    ]) {
      process.env.TZ = tz;
      assert.equal(d.dateKey(new Date(instant)), expected);
      assert.equal(stamp(d.dateKey(new Date(instant))), earns);
    }
  } finally {
    if (oldTZ === undefined) delete process.env.TZ;
    else process.env.TZ = oldTZ;
  }
  assert.equal(p.anniversaryDate('0004-02-29', 1), '0005-02-28');
  const oldIds = [
    [1, 40],
    [7, 41],
    [30, 42],
    [100, 43],
    [365, 44],
    [730, 45],
    [1000, 46],
  ];
  for (const [n, id] of oldIds)
    assert.ok(p.DAILY_MILESTONES.some(([a, b]) => a === n && b === id));
  assert.deepEqual(
    p.DAILY_MILESTONES.map(([n]) => n),
    [1, 3, 7, 14, 30, 60, 100, 180, 365, 500, 730, 1000],
  );
  assert.equal(
    new Set(p.BADGE_RULES.map((b) => b.id)).size,
    p.BADGE_RULES.length,
  );
  assert.equal(
    t.packBadges(p.BADGE_RULES.map((b) => b.id)).length,
    16,
    'no extra bitset bytes',
  );
  for (const [n, id] of p.DAILY_MILESTONES) {
    const s = p.emptyProgress('2020-01-01');
    s.daily = Array.from(
      { length: n },
      (_, i) =>
        `9:${new Date(Date.UTC(2020, 0, i * 2 + 1)).toISOString().slice(0, 10)}`,
    );
    assert.ok(
      p.evaluateProgress(s).badges.includes(id),
      'gaps do not reset milestones',
    );
    s.daily.pop();
    assert.ok(!p.evaluateProgress(s).badges.includes(id));
  }
  // Historical schema-1 snapshots: unknown badges and all saved tiers survive.
  const legacy = make(1, 15, 7);
  legacy.tiers = { 1: 4 };
  legacy.badges = [40, 41, 42, 999];
  legacy.pinned = [42];
  legacy.bests = { 1: { score: 4, milliseconds: 500000 } };
  const legacyJSON = JSON.stringify(legacy);
  const restored = p.validateProgress(JSON.parse(legacyJSON));
  assert.deepEqual(restored, legacy);
  const updated = p.evaluateProgress(restored);
  assert.ok(p.xp(updated) >= oldXp(legacy));
  assert.equal(updated.tiers[1], 4);
  for (const id of legacy.badges) assert.ok(updated.badges.includes(id));
  const oldLink =
    'u' +
    Buffer.from(
      JSON.stringify([
        1,
        legacy.firstSeen,
        legacy.lastSeen,
        [['aaaaaaaa-aaaaaaaa', [[1, [[1, 15]], [[1, 15]], [[1, 7]]]]]],
        2,
        Buffer.from(t.packTiers([0, 4])).toString('base64url'),
        Buffer.from(t.packBadges(legacy.badges)).toString('base64url'),
        [],
        [[1, 4, 500000]],
        [],
        [],
        [42],
      ]),
    ).toString('base64url');
  const decoded = await t.decodeArcadeProgress(oldLink);
  assert.deepEqual(decoded.badges, legacy.badges);
  assert.equal(decoded.tiers[1], 4);
  const merged = p.mergeArcadeProgress(updated, decoded);
  assert.ok(p.xp(merged) >= oldXp(legacy));
  assert.deepEqual(p.mergeArcadeProgress(merged, decoded), merged);
  for (const compressed of [false, true])
    assert.deepEqual(
      p.mergeArcadeProgress(
        merged,
        await t.decodeArcadeProgress(
          await t.encodeArcadeProgress(merged, compressed),
        ),
      ),
      merged,
    );
  const memory = new Map([[p.PROGRESS_KEY, legacyJSON]]);
  globalThis.localStorage = { getItem: (key) => memory.get(key) ?? null };
  globalThis.window = { localStorage: globalThis.localStorage };
  try {
    const loaded = p.readProgress();
    assert.equal(loaded.tiers[1], 4);
    assert.ok(p.xp(loaded) >= oldXp(legacy));
    assert.equal(
      memory.get(p.PROGRESS_KEY),
      legacyJSON,
      'reload upgrades in memory without destructive rewrite',
    );
  } finally {
    delete globalThis.window;
    delete globalThis.localStorage;
  }
  console.log(
    'PASS pacing: all rank/completion/skill boundaries, date windows and time zones, stable badge bits, old JSON/link loading and monotonic merges',
  );
} finally {
  await vite.close();
}

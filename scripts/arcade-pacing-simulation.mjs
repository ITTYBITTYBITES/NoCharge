/** Deterministic estimates, not telemetry or a promise of time-to-rank.
 * Daily solves are included in sessions, and only distinct game/date keys earn daily XP.
 * No assumed skill PBs: benchmarks can only make the new trajectory faster. */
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
  const profiles = [
    {
      name: 'Casual',
      arcadeRate: 5 / 14,
      dailyRate: 1 / 30,
      dailyGames: [9],
      breadth: 6,
      winRate: 0.7,
    },
    {
      name: 'Regular',
      arcadeRate: 9 / 7,
      dailyRate: 1,
      dailyGames: [9, 25],
      breadth: 12,
      winRate: 0.8,
    },
    {
      name: 'Multi-year completionist',
      arcadeRate: 6,
      dailyRate: 1,
      dailyGames: [9, 25],
      breadth: 32,
      winRate: 0.85,
    },
  ];
  const baselineGames = r.PROGRESS_GAMES.map((g) => ({
    ...g,
    mastery: { ...g.mastery, thresholds: [1, 5, 20, 75, 250], skill: [] },
  }));
  const oldIds = new Set([47, 48, 49, 55, 56]);
  const date = (day) =>
    new Date(Date.UTC(2027, 0, day)).toISOString().slice(0, 10);
  const table = [
    '| Profile | Rank | Before sessions / days | After sessions / days |',
    '|---|---:|---:|---:|',
  ];
  for (const profile of profiles) {
    const cache = new Map();
    function snapshot(day) {
      if (cache.has(day)) return cache.get(day);
      const state = p.emptyProgress('2027-01-01');
      state.lastSeen = date(day);
      const games = (state.actors['aaaaaaaa-aaaaaaaa'] = {});
      const totalArcade = Math.floor(day * profile.arcadeRate + 1e-8);
      const eligible = r.PROGRESS_GAMES.slice(0, profile.breadth).map(
        (g) => g.id,
      );
      for (let i = 0; i < eligible.length; i++) {
        const n =
          Math.floor(totalArcade / eligible.length) +
          (i < totalArcade % eligible.length ? 1 : 0);
        if (n)
          games[eligible[i]] = {
            starts: [[1, n]],
            sessions: [[1, n]],
            wins: Math.floor(n * profile.winRate)
              ? [[1, Math.floor(n * profile.winRate)]]
              : [],
          };
      }
      let previousDaily = 0;
      for (let d = 1; d <= day; d++) {
        const totalDaily = Math.floor(d * profile.dailyRate + 1e-8);
        const hasDaily = totalDaily > previousDaily;
        if (hasDaily)
          for (const id of profile.dailyGames)
            state.daily.push(`${id}:${date(d)}`);
        if (
          hasDaily ||
          Math.floor(d * profile.arcadeRate + 1e-8) >
            Math.floor((d - 1) * profile.arcadeRate + 1e-8)
        )
          state.activityDays.push(date(d));
        previousDaily = totalDaily;
      }
      for (const id of profile.dailyGames) {
        const old = games[id];
        const n = (old?.sessions[0][1] ?? 0) + previousDaily;
        if (n)
          games[id] = {
            starts: [[1, n]],
            sessions: [[1, n]],
            wins: [[1, (old?.wins[0]?.[1] ?? 0) + previousDaily]],
          };
      }
      const before = p.evaluateProgress(state, baselineGames);
      before.badges = before.badges.filter(
        (id) =>
          !oldIds.has(id) &&
          (id !== 60 ||
            state.activityDays.some((day) => day.endsWith('-01-01'))),
      );
      // Anniversary/New Year policies are equivalent for this Jan-1-start simulation.
      const result = {
        before: p.xp(before),
        after: p.xp(p.evaluateProgress(state)),
        sessions: p.stats(state).sessions,
      };
      cache.set(day, result);
      return result;
    }
    for (const rank of [10, 25, 50, 75, 100]) {
      const result = {};
      for (const policy of ['before', 'after']) {
        const target =
          policy === 'before' ? 100 * (rank - 1) ** 2 : p.RANK_XP[rank - 1];
        let hi = 1;
        while (snapshot(hi)[policy] < target) hi *= 2;
        let lo = 0;
        while (lo + 1 < hi) {
          const mid = Math.floor((lo + hi) / 2);
          if (snapshot(mid)[policy] >= target) hi = mid;
          else lo = mid;
        }
        result[policy] =
          `${snapshot(hi).sessions.toLocaleString('en-US')} / ${hi.toLocaleString('en-US')}`;
      }
      table.push(
        `| ${profile.name} | ${rank} | ${result.before} | ${result.after} |`,
      );
    }
    for (const day of [180, 365, 1095]) {
      const s = snapshot(day);
      console.error(
        `${profile.name} day ${day}: ${s.sessions} sessions, new rank ${p.arcadeRank(s.after).level}, ${s.after} XP`,
      );
    }
  }
  console.log(table.join('\n'));
} finally {
  await vite.close();
}

import { ArcadeNavigation } from '../components/ArcadeNavigation';
import { PageIntro } from '../components/Primitives';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import QRCode from 'qrcode';
import {
  BADGE_RULES,
  PROGRESS_EVENT,
  arcadeRank,
  gameCounts,
  mergeArcadeProgress,
  readProgress,
  saveProgress,
  stats,
  validateProgress,
  xp,
  type ArcadeProgress,
} from '../lib/arcadeProgression';
import { PROGRESS_GAMES } from '../lib/arcadeProgressRegistry';
import {
  canShowSyncQR,
  decodeArcadeProgress,
  encodeArcadeProgress,
  MAX_BACKUP_BYTES,
} from '../lib/arcadeProgressTransport';
function useProgress() {
  const [state, setState] = useState<ArcadeProgress | null>(null);
  useEffect(() => {
    const update = () => setState(readProgress());
    update();
    window.addEventListener(PROGRESS_EVENT, update);
    window.addEventListener('storage', update);
    return () => {
      window.removeEventListener(PROGRESS_EVENT, update);
      window.removeEventListener('storage', update);
    };
  }, []);
  return state;
}
function Intro({ sync = false }: { sync?: boolean }) {
  return (
    <div className="arcade-progress-intro">
      <PageIntro sectionKind="arcade" eyebrow="Arcade / Local progress" title={sync ? 'Sync Arcade Progress' : 'Local Trophy Case'}
        lead="Stored only in this browser. No account, public profile, money, credits or spending. Clearing browser storage removes progress; export a backup to keep it. Shared-device play belongs to this browser, not a person." status={false} />
      <p className="page-note">Trophies, ranks, badges and XP are earned only in the {PROGRESS_GAMES.length} Arcade browser games. App Experiences keep their own local saves and rewards and do not count toward Arcade trophies. Progress metadata does not transfer game boards, saved games, App Experiences or Android progress.</p>
      <ArcadeNavigation current={sync ? 'sync' : 'trophies'} />
    </div>
  );
}
export function ArcadeTrophyPage() {
  const state = useProgress();
  const [filter, setFilter] = useState('In Progress');
  const [message, setMessage] = useState('');
  if (!state)
    return (
      <div className="page-container arcade-progress-page">
        <Intro />
        <p>Loading local progress…</p>
      </div>
    );
  const rank = arcadeRank(xp(state));
  const totals = stats(state);
  return (
    <div className="page-container arcade-progress-page">
      <Intro />
      <section className="surface-panel" aria-labelledby="rank">
        <h2 id="rank">
          Level {rank.level}: {rank.title}
        </h2>
        <p>
          {xp(state).toLocaleString()} XP ·{' '}
          {rank.level === 100
            ? 'Highest rank'
            : `${rank.next - xp(state)} XP to next level`}
        </p>
        <progress aria-label="Rank progress" value={rank.progress} max={1} />
        <p>
          {totals.sessions} completed sessions · {totals.wins} wins ·{' '}
          {totals.played} games tried · {totals.dailyDays} daily dates ·{' '}
          {totals.badges} badges
        </p>
        <p>
          First seen: {state.firstSeen}. Daily milestones are cumulative, never
          streaks.
        </p>
      </section>
      <fieldset className="filter-pills">
        <legend>Show trophies</legend>
        {['In Progress', 'Unlocked', 'Game Mastery', 'Daily & Seasonal'].map(
          (f) => (
            <button
              className="category-chip"
              type="button"
              key={f}
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ),
        )}
      </fieldset>
      <p role="status">{message}</p>
      {state.pinned.length > 0 && (
        <section className="surface-panel">
          <h2>Pinned favorites</h2>
          <ul>
            {state.pinned.map((id) => (
              <li key={id}>
                {BADGE_RULES.find((b) => b.id === id)?.title ?? `Badge ${id}`}
              </li>
            ))}
          </ul>
        </section>
      )}
      {filter === 'Game Mastery' ? (
        <section className="surface-panel">
          <h2>Game Mastery</h2>
          <p>
            Session tiers: Bronze 1 · Silver 5 · Gold 15 · Platinum 40 ·
            Obsidian 100. Only finished sessions count; starting again does not
            finish a session. Optional score/time targets below can also earn
            higher tiers. Scores must be at least the target; successful solve
            times must be at most the target. Slower play still earns completion
            tiers. These are local personal marks, not verified competitive
            results.
          </p>
          <ul>
            {PROGRESS_GAMES.map((g) => (
              <li key={g.id}>
                <Link to={`/arcade/${g.slug}/`}>
                  {g.slug.replaceAll('-', ' ')}
                </Link>
                :{' '}
                {g.mastery.labels[(state.tiers[g.id] ?? 0) - 1] ??
                  'Not yet earned'}{' '}
                · {gameCounts(state, g.id).sessions} completed
                {state.bests[g.id]?.score !== undefined &&
                  ` · Best score ${state.bests[g.id].score}`}
                {state.bests[g.id]?.milliseconds !== undefined &&
                  ` · Best time ${(state.bests[g.id].milliseconds! / 1000).toFixed(1)} seconds`}
                {g.mastery.skill?.map((benchmark, index) => (
                  <p key={`target-${index}`}>
                    <small>
                      Skill targets ({benchmark.mode ?? 'default mode'}
                      {benchmark.difficulty ? ` / ${benchmark.difficulty}` : ''}
                      ):{' '}
                      {benchmark.thresholds
                        .map(
                          (target, i) =>
                            `${g.mastery.labels[i + 1]} ${benchmark.metric === 'score' ? `≥ ${target} points` : `≤ ${target / 1000}s`}`,
                        )
                        .join(' · ')}
                    </small>
                  </p>
                ))}
                {Object.entries(state.scopedBests ?? {})
                  .filter(([key]) => key.startsWith(`${g.id}:`))
                  .map(([key, best]) => (
                    <p key={key}>
                      {key.split(':').slice(1).join(' / ')}
                      {best.score !== undefined
                        ? ` · Best score ${best.score}`
                        : ''}
                      {best.milliseconds !== undefined
                        ? ` · Best time ${(best.milliseconds / 1000).toFixed(1)} seconds`
                        : ''}
                    </p>
                  ))}
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section className="surface-panel">
          <h2>{filter}</h2>
          <ul>
            {BADGE_RULES.filter((b) =>
              filter === 'Unlocked'
                ? state.badges.includes(b.id)
                : filter === 'Daily & Seasonal'
                  ? b.group !== 'breadth'
                  : !state.badges.includes(b.id),
            ).map((b) => (
              <li key={b.id}>
                <h3>
                  {b.title} {state.badges.includes(b.id) ? '— Unlocked' : ''}
                </h3>
                <p>{b.criteria}</p>
                {state.badges.includes(b.id) && (
                  <button
                    className="button button--primary"
                    type="button"
                    aria-pressed={state.pinned.includes(b.id)}
                    onClick={() => {
                      const pinned = state.pinned.includes(b.id)
                        ? state.pinned.filter((id) => id !== b.id)
                        : [...state.pinned, b.id];
                      if (pinned.length > 12) {
                        setMessage('Pin up to 12 favorites.');
                        return;
                      }
                      setMessage(
                        saveProgress({ ...state, pinned })
                          ? 'Favorites saved locally.'
                          : 'Storage unavailable; favorites were not saved.',
                      );
                    }}
                  >
                    {state.pinned.includes(b.id) ? 'Unpin' : 'Pin favorite'}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
export function ArcadeSyncPage() {
  const state = useProgress();
  const { hash } = useLocation();
  const [pending, setPending] = useState<ArcadeProgress | null>(null);
  const [input, setInput] = useState('');
  const [link, setLink] = useState('');
  const [qr, setQr] = useState('');
  const [message, setMessage] = useState('');
  async function preview(value: string) {
    try {
      if (value.length > MAX_BACKUP_BYTES) throw Error('Backup too large.');
      const trimmed = value.trim();
      const imported = trimmed.startsWith('{')
        ? validateProgress(JSON.parse(trimmed))
        : await decodeArcadeProgress(
            trimmed.includes('#sync=')
              ? trimmed.split('#sync=')[1]
              : trimmed.replace(/^#sync=/, ''),
          );
      setPending(imported);
      setMessage('Backup validated. Review below; nothing has been imported.');
    } catch (e) {
      setPending(null);
      setMessage(e instanceof Error ? e.message : 'Invalid backup.');
    }
  }
  useEffect(() => {
    if (hash.startsWith('#sync=')) void preview(hash.slice(6));
  }, [hash]);
  const combined =
    state && pending ? mergeArcadeProgress(state, pending) : null;
  return (
    <div className="page-container arcade-progress-page">
      <Intro sync />
      <p>
        Sync links contain private progress data in the URL fragment. Anyone
        with a link or QR can read that snapshot. Share only with a device you
        trust. This page does not send progress to a server.
      </p>
      <p role="status">{message}</p>
      <section className="surface-panel">
        <h2>Export this browser</h2>
        <button
          className="button button--primary"
          type="button"
          disabled={!state}
          onClick={async () => {
            try {
              const payload = await encodeArcadeProgress(readProgress());
              const url = `${window.location.origin}/arcade/sync/#sync=${payload}`;
              setLink(url);
              setQr(
                canShowSyncQR(url)
                  ? await QRCode.toDataURL(url, { width: 320, margin: 4 })
                  : '',
              );
              setMessage(
                'Snapshot ready. Changes made later need a fresh export.',
              );
            } catch {
              setMessage('Unable to create sync link. Try JSON export.');
            }
          }}
        >
          Create sync link & QR
        </button>
        {link && (
          <>
            <label className="form-field">
              Private sync link
              <textarea className="form-control" readOnly value={link} rows={3} />
            </label>
            <button
              className="button button--secondary"
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(link).then(
                  () => setMessage('Link copied.'),
                  () =>
                    setMessage(
                      'Clipboard unavailable. Select and copy the link above.',
                    ),
                );
              }}
            >
              Copy link
            </button>
            {qr ? (
              <img
                src={qr}
                width={320}
                height={320}
                alt="Private Arcade progress sync QR code"
              />
            ) : (
              <p>
                QR hidden: link exceeds about 1,000 characters. Copy the link or
                use JSON instead.
              </p>
            )}
          </>
        )}
        <button
          className="button button--secondary"
          type="button"
          disabled={!state}
          onClick={() => {
            const url = URL.createObjectURL(
              new Blob([JSON.stringify(readProgress(), null, 2)], {
                type: 'application/json',
              }),
            );
            const a = document.createElement('a');
            a.href = url;
            a.download = 'nocharge-arcade-progress.json';
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}
        >
          Download JSON backup
        </button>
      </section>
      <section className="surface-panel">
        <h2>Preview an import</h2>
        <label className="form-field">
          Sync link, payload or JSON
          <textarea
            className="form-control"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={4}
          />
        </label>
        <button
          className="button button--primary"
          type="button"
          onClick={() => void preview(input)}
        >
          Preview backup
        </button>
        <label className="form-field">
          Or choose a JSON backup
          <input
            className="form-control"
            type="file"
            accept="application/json,.json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              if (file.size > MAX_BACKUP_BYTES) {
                setMessage('Backup too large.');
                return;
              }
              await preview(await file.text());
            }}
          />
        </label>
      </section>
      {pending && combined && state && (
        <section className="surface-panel" aria-labelledby="review">
          <h2 id="review">Confirm smart merge</h2>
          <p>
            Completed sessions: {stats(state).sessions} →{' '}
            {stats(combined).sessions}. Badges: {state.badges.length} →{' '}
            {combined.badges.length}. Daily dates: {stats(state).dailyDays} →{' '}
            {stats(combined).dailyDays}. XP: {xp(state)} → {xp(combined)}.
          </p>
          <p>
            Highest tiers, badge and daily unions, higher scores, faster times
            and earliest first-seen date are kept. Importing the same snapshot
            again adds no duplicate sessions. Your pins stay local. This does
            not verify scores or other players’ identities.
          </p>
          <button
            className="button button--primary"
            type="button"
            onClick={() => {
              if (saveProgress(mergeArcadeProgress(readProgress(), pending))) {
                setPending(null);
                setMessage('Progress merged and saved locally.');
                window.history.replaceState(null, '', window.location.pathname);
              } else setMessage('Storage unavailable. Nothing was saved.');
            }}
          >
            Confirm merge into this browser
          </button>
          <button
            className="button button--secondary"
            type="button"
            onClick={() => {
              setPending(null);
              setMessage('Import cancelled.');
            }}
          >
            Cancel import
          </button>
        </section>
      )}
    </div>
  );
}

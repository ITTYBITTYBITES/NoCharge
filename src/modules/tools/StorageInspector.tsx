import { useState } from 'react';
import './Phase3BTools.css';
import { compareForDisplay } from '../../lib/localePinning';
import { useT } from '../../i18n/useT';

/**
 * Read-only local-storage key inspector.
 *
 * Phase 1 localization kept this tool client-only on purpose: it builds status
 * sentences from live scan counts, so the copy has to be translated at runtime.
 * The module still never calls a value-reading, write, or delete operation.
 */
export default function StorageInspector() {
  const { t, tn } = useT();
  const [keys, setKeys] = useState<string[] | null>(null);
  const [statusKey, setStatusKey] = useState<'ready' | 'complete' | 'denied' | 'cleared'>('ready');
  const [foundCount, setFoundCount] = useState(0);

  const scan = () => {
    try {
      const storage = window.localStorage;
      const found: string[] = [];
      for (let index = 0; index < storage.length; index += 1) {
        const key = storage.key(index);
        if (key?.startsWith('nocharge:') && key !== 'nocharge:consent') found.push(key);
      }
      found.sort(compareForDisplay);
      setKeys(found);
      setFoundCount(found.length);
      setStatusKey('complete');
    } catch {
      setKeys(null);
      setStatusKey('denied');
    }
  };

  const status = statusKey === 'complete'
    ? tn('tool.storage.status.complete', foundCount)
    : t(`tool.storage.status.${statusKey}`);

  return (
    <div className="interactive-module phase3b-tool">
      <p className="phase3b-tool__intro">{t('tool.storage.intro', { prefix: 'nocharge:' })}</p>
      <div className="phase3b-tool__actions">
        <button className="button button--primary" type="button" onClick={scan}>{t('tool.storage.scan')}</button>
        <button className="button button--secondary" type="button" onClick={() => { setKeys(null); setStatusKey('cleared'); }} disabled={keys === null}>{t('tool.storage.clear')}</button>
      </div>
      <p className="phase3b-tool__status" role="status" aria-live="polite">{status}</p>
      {keys !== null && <section className="phase3b-tool__results" aria-label={t('tool.storage.resultsLabel')}>
        <h3>{t('tool.storage.resultsHeading')}</h3>
        {keys.length === 0
          ? <p className="phase3b-tool__note">{t('tool.storage.empty')}</p>
          : <ul>{keys.map((key) => <li className="phase3b-tool__card" key={key}><code>{key}</code><p>{t('tool.storage.valueNotAccessed')}</p></li>)}</ul>}
      </section>}
      <p className="phase3b-tool__note">{t('tool.storage.limits')}</p>
    </div>
  );
}

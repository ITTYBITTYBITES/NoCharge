import { useEffect, useState } from 'react';
import { UNLOCK_EVENT } from '../lib/arcadeProgression';
/** Static polite notice: no focus stealing, animation or play interruption. */
export function ArcadeProgressToast() {
  const [message, setMessage] = useState('');
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const notify = (event: Event) => {
      clearTimeout(timer);
      setMessage(
        `Arcade progress: ${(event as CustomEvent<string[]>).detail.join(' · ')}`,
      );
      timer = setTimeout(() => setMessage(''), 8000);
    };
    window.addEventListener(UNLOCK_EVENT, notify);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(UNLOCK_EVENT, notify);
    };
  }, []);
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="arcade-progress-notice"
    >
      {message}
    </div>
  );
}

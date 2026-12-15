import { useState } from 'react';

/** Local controls only: external services are opened solely by an explicit click. */
export function ShareControl({ title, text, url, image, pinterest = false }: {
  title: string; text: string; url: string; image?: string; pinterest?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const params = (values: Record<string, string>) => new URLSearchParams(values).toString();
  const links = [
    ...(pinterest && image ? [{ name: 'Pinterest', href: `https://pinterest.com/pin/create/button/?${params({ url, media: image, description: text })}` }] : []),
    { name: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?${params({ u: url })}` },
    { name: 'X', href: `https://twitter.com/intent/tweet?${params({ text, url })}` },
    { name: 'Reddit', href: `https://www.reddit.com/submit?${params({ url, title })}` },
  ];
  async function share() {
    setMessage('');
    if (typeof navigator.share === 'function') {
      try { await navigator.share({ title, text, url }); return; }
      catch (error) { if (error instanceof Error && error.name === 'AbortError') return; }
    }
    setOpen(value => !value);
  }
  async function copy() {
    try { await navigator.clipboard.writeText(url); setMessage('Copied'); }
    catch { setMessage('Copy unavailable. Select the link below to copy it.'); }
  }
  return <div className="share-control" onKeyDown={event => { if (event.key === 'Escape') { setOpen(false); (event.currentTarget.querySelector('button') as HTMLButtonElement | null)?.focus(); } }}>
    <button type="button" className="button button--secondary" aria-expanded={open} aria-controls={`share-${encodeURIComponent(url)}`} onClick={() => void share()}>Share</button>
    {open && <div className="share-control__panel" id={`share-${encodeURIComponent(url)}`} role="group" aria-label={`Share ${title}`}>
      <button type="button" className="button button--secondary" onClick={() => void copy()}>{message === 'Copied' ? 'Copied' : 'Copy Link'}</button>
      {links.map(link => <a className="button button--secondary" key={link.name} href={link.href} target="_blank" rel="noopener noreferrer">{link.name}<span className="sr-only"> (opens in a new tab)</span></a>)}
      <label className="share-control__url">Link <input readOnly value={url} onFocus={event => event.currentTarget.select()} /></label>
      <span aria-live="polite">{message}</span>
    </div>}
  </div>;
}

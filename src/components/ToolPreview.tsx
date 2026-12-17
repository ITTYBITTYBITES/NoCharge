export type ToolPreviewKind = 'contrast' | 'audio' | 'screen' | 'json' | 'writing';

/** Illustrative, non-interactive snippets; the actual tools open on their own pages. */
export function ToolPreview({ kind }: { kind: ToolPreviewKind }) {
  return <div className={`home-tool__preview home-tool__preview--${kind}`} aria-hidden="true">
    {kind === 'contrast' && <div className="home-tool__snippet home-tool__contrast"><span>Aa</span><strong>21:1</strong><small>Contrast ratio</small></div>}
    {kind === 'audio' && <div className="home-tool__snippet home-tool__audio"><small>Ambient mixer</small><span>Meadow air</span><i /><i /><i /></div>}
    {kind === 'screen' && <div className="home-tool__snippet home-tool__screen"><span>16 : 9</span><small>1920 × 1080</small></div>}
    {kind === 'json' && <div className="home-tool__snippet home-tool__json"><code>{'{'}<br />&nbsp; "ready": true<br />{'}'}</code><small>Valid JSON</small></div>}
    {kind === 'writing' && <div className="home-tool__snippet home-tool__writing"><small>Sample text</small><strong>128 <span>words</span></strong><span>742 characters</span><small>Counted locally</small></div>}
  </div>;
}

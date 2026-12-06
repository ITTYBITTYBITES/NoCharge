import { useState } from 'react';
export default function ScreenCalculator() {
  const [ratio, setRatio] = useState('16:9'); const [rw, setRw] = useState(16); const [rh, setRh] = useState(9);
  const [width, setWidth] = useState(1920); const [height, setHeight] = useState(1080); const [diagonal, setDiagonal] = useState(24);
  const valid = width > 0 && height > 0 && diagonal > 0 && rw > 0 && rh > 0;
  return <div className="interactive-module new-tool">
    <label>Frame ratio <select value={ratio} onChange={e => { const v = e.target.value; setRatio(v); if (v !== 'custom') { const [a,b] = v.split(':').map(Number); setRw(a); setRh(b); } }}><option>16:9</option><option>9:16</option><option>4:3</option><option>21:9</option><option value="custom">Custom</option></select></label>
    <label>Ratio width <input type="number" min="1" max="10000" value={rw} onChange={e => { setRatio('custom'); setRw(Number(e.target.value)); }} /></label>
    <label>Ratio height <input type="number" min="1" max="10000" value={rh} onChange={e => { setRatio('custom'); setRh(Number(e.target.value)); }} /></label>
    <label>Pixel width <input type="number" min="1" max="100000" value={width} onChange={e => setWidth(Number(e.target.value))} /></label>
    <label>Pixel height <input type="number" min="1" max="100000" value={height} onChange={e => setHeight(Number(e.target.value))} /></label>
    <label>Screen diagonal (inches) <input type="number" min="0.1" max="1000" step="0.1" value={diagonal} onChange={e => setDiagonal(Number(e.target.value))} /></label>
    {valid ? <div aria-live="polite"><p>At {width}px wide, the selected ratio gives <strong>{Math.round(width * rh / rw)}px high</strong>. At {height}px high, it gives <strong>{Math.round(height * rw / rh)}px wide</strong>.</p><p>Resolution {width} × {height} at {diagonal} inches: <strong>{(Math.hypot(width, height) / diagonal).toFixed(1)} PPI</strong>.</p><div className="screen-preview" aria-label="Frame comparison"><div style={{ aspectRatio: `${rw} / ${rh}` }}>Selected ratio</div><div style={{ aspectRatio: `${width} / ${height}` }}>Pixel dimensions</div></div></div> : <p role="alert">Enter positive dimensions and diagonal.</p>}
    <p>PPI uses the physical diagonal and native pixel dimensions; it is not printer DPI or CSS pixels. Results round to the nearest pixel.</p>
  </div>;
}

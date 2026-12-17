import type { CSSProperties } from 'react';
import { printableActivityPreview } from '../content/printableTopicPresentation';
import type { PublishedPrintableItem } from '../content/schemas';

/**
 * A small, non-interactive excerpt of the authored sheet. It is HTML/CSS only;
 * it is never a bitmap or a substitute for opening the printable itself.
 */
export function PrintableSheetPreview({ entry, compact = false }: { entry: PublishedPrintableItem; compact?: boolean }) {
  const data = entry.sheetData;
  const groups = data?.logicGroups;
  const grid = data?.grid;
  const gridColumns = grid?.[0]?.length ?? 4;
  const gridStyle = gridColumns === 4 ? undefined : { '--preview-columns': gridColumns } as CSSProperties;
  const previewClass = `home-printable__preview${compact ? ' home-printable__preview--catalog' : ''}`;

  return <div className={previewClass} aria-hidden="true" data-sheet-preview={compact ? 'catalog' : undefined}>
    <div className="home-printable__paper">
      <div className="home-printable__paper-kicker">NOCHARGE · PRINTABLE</div>
      <div className="home-printable__paper-title">{entry.title}</div>
      <div className="home-printable__paper-rule" />
      {grid ? <div className="home-printable__sudoku" style={gridStyle}>{grid.flatMap((row, y) => row.map((cell, x) => <span key={`${y}-${x}`}>{cell}</span>))}</div>
        : groups && groups.length > 1 ? <>
          <p className="home-printable__clue">{data?.prompts[0]}</p>
          <table className="home-printable__logic"><tbody>
            <tr><th />{groups[1].members.map(member => <th key={member}>{member}</th>)}</tr>
            {groups[0].members.map(member => <tr key={member}><th>{member}</th>{groups[1].members.map(other => <td key={other} />)}</tr>)}
          </tbody></table>
        </> : data?.prompts.length ? <ol className="home-printable__prompts">{data.prompts.slice(0, 3).map(prompt => <li key={prompt}>{prompt}<span /></li>)}</ol>
          : <p className="home-printable__clue">{printableActivityPreview(entry)}</p>}
    </div>
  </div>;
}

import { progressLabels } from './toolCatalogFacts';
export function GameProgressFilter({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <label className="phase3b-tool__field">Progress
    <select aria-label="Progress" value={value} onChange={event => onChange(event.target.value)}>
      <option value="any">Any progress behavior</option>
      {Object.entries(progressLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select>
  </label>;
}

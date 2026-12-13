import { groupedTags } from '../content/discoveryTaxonomy';

/** Native optgroups preserve one keyboard-friendly select and unique values. */
export function DiscoveryTagOptions({ tags }: { tags: readonly string[] }) {
  return <>{groupedTags(tags).map(group => <optgroup key={group.label} label={group.label}>
    {group.tags.map(tag => <option key={tag} value={tag}>{tag}</option>)}
  </optgroup>)}</>;
}

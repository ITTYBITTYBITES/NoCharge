import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AdSlot } from './AdSlot';
import type { AdSlotId } from '../integrations/advertising';
import { articleAdAnchorAttribute } from '../lib/articleAdSlots';

type Anchor = Readonly<{ node: HTMLElement; slotId: AdSlotId }>;

/**
 * Mounts the reserved ad slot into each placeholder that `injectInlineAdAnchors`
 * or `injectHubAdAnchor` wrote into the authored article HTML. The placeholder
 * already owns the reserved height, so hydration and creative mount are CLS-free.
 */
export function ArticleAdPortals({ container, revision }: { container: HTMLElement | null; revision: string }) {
  const [anchors, setAnchors] = useState<readonly Anchor[]>([]);

  useEffect(() => {
    if (!container) {
      setAnchors([]);
      return;
    }
    const attribute = articleAdAnchorAttribute();
    const nodes = Array.from(container.querySelectorAll<HTMLElement>(`[${attribute}]`));
    setAnchors(nodes.flatMap((node) => {
      const slotId = node.getAttribute(attribute);
      return slotId ? [{ node, slotId: slotId as AdSlotId }] : [];
    }));
  }, [container, revision]);

  return <>{anchors.map(({ node, slotId }) => createPortal(<AdSlot slotId={slotId} />, node, slotId))}</>;
}

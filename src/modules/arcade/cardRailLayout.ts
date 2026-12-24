/**
 * Authored card-rail order for solitaire-style games.
 *
 * The rail is the row above the tableau that holds the stock, the waste and the
 * four suit foundations. Klondike reads left to right as foundations → waste →
 * stock so the draw pile sits under the player's right hand on a phone in
 * landscape and at the far right on a desktop. The order is data, not a branch:
 * a future card game either declares its own order or takes the stock-first
 * default, and the renderer keeps one implementation.
 */
export type CardRailSlotId = 'foundations' | 'waste' | 'stock';

export const DEFAULT_CARD_RAIL_ORDER: readonly CardRailSlotId[] = ['stock', 'waste', 'foundations'];

const CARD_RAIL_ORDERS: Readonly<Record<string, readonly CardRailSlotId[]>> = {
  klondike: ['foundations', 'waste', 'stock'],
};

export function cardRailOrder(game: string): readonly CardRailSlotId[] {
  return CARD_RAIL_ORDERS[game] ?? DEFAULT_CARD_RAIL_ORDER;
}

/** Stable identifier for the rendered rail, used by the browser checks. */
export function cardRailName(game: string): string {
  const order = cardRailOrder(game);
  return order[0] === 'foundations' ? 'foundations-left' : order[0] === 'stock' ? 'stock-left' : 'custom';
}

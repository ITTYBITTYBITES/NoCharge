/**
 * In-memory undo/redo for Studio fills (docs/studio/contracts.md §3.2
 * layer stack feeds this; PR #3 engine).
 *
 * Fills live in a Map<regionId, colorIndex> where unfilled regions are
 * absent (colorIndex 0 is never stored). One user action — a single
 * tap, "Fill all seams", or a reset — is ONE history entry holding all
 * of its region changes, so batch actions undo as a single step.
 * Pure module: no DOM — unit-testable in Node.
 */

export interface RegionFillChange {
  readonly regionId: number;
  readonly before: number;
  readonly after: number;
}

export interface HistoryEntry {
  readonly label: string;
  readonly changes: readonly RegionFillChange[];
}

export interface RequestedChange {
  readonly regionId: number;
  /** colorIndex to set; 0 erases (removes the entry). */
  readonly after: number;
}

const DEFAULT_LIMIT = 120;

function setFill(fills: Map<number, number>, regionId: number, colorIndex: number): void {
  if (colorIndex === 0) fills.delete(regionId);
  else fills.set(regionId, colorIndex);
}

export class FillHistory {
  private readonly undoStack: HistoryEntry[] = [];

  private readonly redoStack: HistoryEntry[] = [];

  private readonly limit: number;

  constructor(limit: number = DEFAULT_LIMIT) {
    this.limit = limit;
  }

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  get undoDepth(): number {
    return this.undoStack.length;
  }

  peekUndoLabel(): string | null {
    const top = this.undoStack[this.undoStack.length - 1];
    return top ? top.label : null;
  }

  /**
   * Apply one action to `fills`. No-op changes (before === after) are
   * dropped; an action with no effective changes records nothing and
   * returns false.
   */
  apply(
    fills: Map<number, number>,
    label: string,
    requested: readonly RequestedChange[],
  ): boolean {
    const changes: RegionFillChange[] = [];
    for (const { regionId, after } of requested) {
      const before = fills.get(regionId) ?? 0;
      if (before !== after) changes.push({ regionId, before, after });
    }
    if (changes.length === 0) return false;
    for (const change of changes) setFill(fills, change.regionId, change.after);
    this.undoStack.push({ label, changes });
    if (this.undoStack.length > this.limit) this.undoStack.shift();
    this.redoStack.length = 0;
    return true;
  }

  undo(fills: Map<number, number>): string | null {
    const entry = this.undoStack.pop();
    if (!entry) return null;
    for (const change of entry.changes) setFill(fills, change.regionId, change.before);
    this.redoStack.push(entry);
    return entry.label;
  }

  redo(fills: Map<number, number>): string | null {
    const entry = this.redoStack.pop();
    if (!entry) return null;
    for (const change of entry.changes) setFill(fills, change.regionId, change.after);
    this.undoStack.push(entry);
    return entry.label;
  }

  clear(): void {
    this.undoStack.length = 0;
    this.redoStack.length = 0;
  }
}

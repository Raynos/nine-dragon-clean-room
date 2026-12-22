// What has been said, kept between visits: the last 200 lines, each of which can be heard again.
import type { Said } from './talk';

export const KEEP = 200;
const KEY = 'nine-dragon.both-hands.said';

export class Log {
  readonly lines: Said[];
  constructor(private readonly shelf: Pick<Storage, 'getItem' | 'setItem'> | null = null) { this.lines = read(shelf); }
  add(said: Said): void {
    this.lines.push(said);
    if (this.lines.length > KEEP) this.lines.splice(0, this.lines.length - KEEP);
  }
  keep(): void { try { this.shelf?.setItem(KEY, JSON.stringify(this.lines)); } catch { /* then only for this visit */ } }
}

function read(shelf: Pick<Storage, 'getItem'> | null): Said[] {
  try {
    const kept: unknown = JSON.parse(shelf?.getItem(KEY) ?? '[]');
    if (!Array.isArray(kept)) return [];
    return kept.filter((s): s is Said => !!s && ['talk', 'who', 'text', 'voice'].every((k) => typeof s[k] === 'string')).slice(-KEEP);
  } catch { return []; }
}

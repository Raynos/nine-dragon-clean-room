import { readFileSync } from 'node:fs';
import type { Shelf } from '../../../src/zone/saves';
import { City, Visit } from '../../../src/zone/visit';

/** Simulate `apart("one")` over the same saved values as the browser checks. */
export class SaveShelf implements Shelf {
  readonly entries = new Map<string, string>();
  writesLeft = Infinity;
  constructor(fixture?: string) {
    if (!fixture) return;
    const name = fixture.startsWith('old-') ? './' : '../../../tools/saves/';
    const { kept } = JSON.parse(readFileSync(new URL(name + fixture + '.json', import.meta.url), 'utf8'));
    for (const [key, value] of Object.entries(kept)) {
      if (key.startsWith('test-one.')) this.setItem(key.slice(9), typeof value === 'string' ? value : JSON.stringify(value));
    }
  }
  getItem(key: string): string | null { return this.entries.get(key) ?? null; }
  setItem(key: string, value: string): void {
    if (this.writesLeft-- <= 0) throw new Error('shelf full');
    this.entries.set(key, value);
  }
  removeItem(key: string): void { this.entries.delete(key); }
  /** An abrupt page close keeps everything up to this write, before disposing the test rig. */
  copy(): SaveShelf {
    const back = new SaveShelf();
    for (const [k, v] of this.entries) back.entries.set(k, v);
    return back;
  }
  visit(slot = '1'): Visit { return new Visit(new City(this), this, slot); }
}

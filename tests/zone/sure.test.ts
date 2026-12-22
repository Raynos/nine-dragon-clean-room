import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HeroFile, type Shelf } from '../../src/zone/saves';
import { PARTS } from '../../src/zone/all-parts';
import person from '../../src/zone/parts/person';
import { MARK, Sure, type Row, type Vault } from '../../src/zone/sure';

/** a plain store as browsers have it: what it was told last is not on the disk yet */
class Late implements Shelf {
  now = new Map<string, string>(); disk = new Map<string, string>();
  getItem(k: string): string | null { return this.now.get(k) ?? null; }
  setItem(k: string, v: string): void { this.now.set(k, v); }
  removeItem(k: string): void { this.now.delete(k); }
  settle(): void { this.disk = new Map(this.now); }
  /** the whole browser is gone, and opened again */
  killed(): this { this.now = new Map(this.disk); return this; }
}
class Safe implements Vault {
  rows = new Map<string, Row>(); goes = 0;
  all(): Promise<Row[]> { return Promise.resolve([...this.rows.values()]); }
  put(rows: readonly Row[]): Promise<void> { this.goes++; for (const r of rows) this.rows.set(r.key, r); return Promise.resolve(); }
}
const soon = (): Promise<void> => new Promise((r) => setTimeout(r, 5));
/** he has a level, it is on the disk; then he has one more, and the browser is killed */
async function lost(vault: Vault | null): Promise<number> {
  const plain = new Late(), a = new HeroFile(new Sure(plain, vault), '1', PARTS);
  a.hero.get(person).level = 4; a.keep(); await soon(); plain.settle();
  a.hero.get(person).level = 5; a.keep(); await soon(); plain.killed();
  const shelf = new Sure(plain, vault); await shelf.caughtUp();
  return new HeroFile(shelf, '1', PARTS).hero.get(person).level;
}
describe('a save that is on the disk', () => {
  it('the last thing he did is there after the browser was killed; with the plain store alone it is not', async () => {
    expect(await lost(null)).toBe(4);
    expect(await lost(new Safe())).toBe(5);
  });
  it('a hero and his city go in one go, and what is thrown away stays away', async () => {
    const plain = new Late(), vault = new Safe(), shelf = new Sure(plain, vault), file = new HeroFile(shelf, '1', PARTS);
    file.keep(); await soon(); expect(vault.goes).toBe(1); plain.settle();
    file.forget(); await soon(); plain.killed();
    const again = new Sure(plain, vault); await again.caughtUp(); expect(new HeroFile(again, '1', PARTS).isNew).toBe(true);
  });
  it('what the plain store has is never written over by something older', async () => {
    const plain = new Late(), vault = new Safe(), shelf = new Sure(plain, vault);
    shelf.setItem('a', 'old'); await soon(); vault.put = () => Promise.reject(new Error('full'));
    shelf.setItem('a', 'new'); await soon();
    expect(await new Sure(plain, vault).caughtUp()).toBe(0); expect(plain.getItem('a')).toBe('new'); expect(Number(plain.getItem(MARK))).toBeGreaterThan(0);
  });
  it('a second store that never answers holds nobody up', async () => {
    expect(await new Sure(new Late(), { all: () => new Promise(() => {}), put: () => Promise.resolve() }).caughtUp(20)).toBe(0);
  });
  it('nobody goes round it: browser() is the one way to the plain store, and it waits first', () => {
    // (settings and the log of a talk are no saves; the last is the old game's)
    const may = ['src/zone/saves.ts', 'src/ui/settings.ts', 'pages/talk/page.ts', 'src/game/save.ts'];
    const round = (files: Record<string, string>): string[] => Object.entries(files).filter(([f, text]) => !may.includes(f) && /\blocalStorage\b/.test(text)).map(([f]) => f);
    expect(round({ 'pages/bad/page.ts': 'new Visit(new City(localStorage), localStorage)', 'src/zone/saves.ts': 'globalThis.localStorage' })).toEqual(['pages/bad/page.ts']);
    const files = ['src', 'pages'].flatMap((d) => readdirSync(d, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts')).map((f) => `${d}/${f}`));
    expect(round(Object.fromEntries(files.map((f) => [f, readFileSync(f, 'utf8')])))).toEqual([]);
  });
});

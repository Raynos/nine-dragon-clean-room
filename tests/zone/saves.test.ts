import { describe, expect, it } from 'vitest';
import { PARTS } from '../../src/zone/all-parts';
import { Book } from '../../src/zone/book';
import { Clock, DAWN_OF_IT, DAY, whereabouts, type Round } from '../../src/zone/clock';
import { bag, CityFile, HeroFile, type Part, type Shelf } from '../../src/zone/saves';
import { CAMP_BACK, City, Visit } from '../../src/zone/visit';
import { readStory, newStory } from '../../src/zone/quests';
import { SHUTTER } from './shutter';
import { Stage } from './stage';

export class Box implements Shelf {
  readonly in = new Map<string, string>();
  /** breaks after this many writes */
  left = Infinity;
  getItem(k: string): string | null { return this.in.get(k) ?? null; }
  setItem(k: string, v: string): void { if (this.left-- <= 0) throw new Error('full'); this.in.set(k, v); }
  removeItem(k: string): void { this.in.delete(k); }
}
const book = new Book([SHUTTER]);
const parts = PARTS.map((p) => (p.id === 'story' ? { ...p, fresh: newStory, read: (raw: unknown) => readStory(raw, book) } : p));
const come = (city: City, shelf: Shelf, slot: string): Visit => new Visit(city, shelf, slot, parts, book);
/** plays the shutter to one ending, in that hero's city */
function choose(v: Visit, option: string): void {
  const s = new Stage(book); s.level = 2;
  const f = s.facts();
  v.tick(f); v.quests.start('test-shutter');
  v.quests.did('test-shutter', 'hear'); s.at = 'ledge'; v.tick(s.facts());
  v.quests.choose('test-shutter', 'say', option); s.at = 'nowhere'; v.tick(s.facts());
}

describe('two heroes in one city', () => {
  it('load into it from two saves: one time and one set of camps, two stories and two streets', () => {
    const shelf = new Box();
    { const city = new City(shelf, 'x', parts), a = come(city, shelf, '1'), b = come(city, shelf, '2');
      city.tick(500); choose(a, 'nail'); choose(b, 'leave'); a.beatCamp('toll-stair');
      expect([a.keep(), b.keep()]).toEqual(['kept', 'kept']); }
    const city = new City(shelf, 'x', parts), a = come(city, shelf, '1'), b = come(city, shelf, '2');
    expect(city.clock.now).toBe(500);
    expect(a.hour).toBe(b.hour);
    expect(city.campBack('toll-stair')).toBe(CAMP_BACK);
    expect([a.won.camps, b.won.camps]).toEqual([['toll-stair'], []]);
    expect(a.streets.at('yard')).toEqual(['quiet', 'shutter-nailed']);
    expect(b.streets.at('yard')).toEqual(['shutter-loose', 'widow-at-window']);
    city.tick(CAMP_BACK);
    expect(city.campBack('toll-stair')).toBe(0);
  });
  it('write from two pages, and neither loses what the other did', () => {
    const shelf = new Box(), one = new City(shelf, 'x', parts), two = new City(shelf, 'x', parts);
    one.tick(100); one.beat('north'); one.file.keep();
    two.tick(40); two.beat('south'); two.file.keep();
    one.file.sync();
    for (const c of [one, two, new City(shelf, 'x', parts)]) {
      expect(c.clock.now).toBe(100);
      expect(c.campBack('north')).toBeGreaterThan(0);
      expect(c.campBack('south')).toBeGreaterThan(0);
    }
    expect(one.clock.seed).toBe(two.clock.seed);
  });
  it('a mission holds the hour for its own hero only', () => {
    const shelf = new Box(), city = new City(shelf, 'x', parts), a = come(city, shelf, '1'), b = come(city, shelf, '2');
    a.holdHour(21); city.tick(DAY / 4);
    expect(a.hour).toBe(21);
    expect(b.hour).toBeCloseTo(0.5);
    a.keep();
    expect(come(city, shelf, '1').hour).toBe(21);
  });
});

describe('the clock', () => {
  const at = (hour: number, seed = 3, day = 1): Clock => { return new Clock({ t: (day + (hour - DAWN_OF_IT) / 24) * DAY, seed }); };
  it('goes round once a day, and never back', () => {
    const c = at(9);
    expect(c.hour()).toBeCloseTo(9); expect(c.day()).toBe(1);
    c.tick(-50); expect(c.hour()).toBeCloseTo(9);
    c.tick(DAY); expect(c.hour()).toBeCloseTo(9); expect(c.day()).toBe(2);
    expect(at(23).between(22, 3)).toBe(true); expect(at(2).between(22, 3)).toBe(true); expect(at(12).between(22, 3)).toBe(false);
  });
  it('says where a rare is, alike for everybody, on some days and not on others', () => {
    const r: Round = { id: 'conductor', from: 17, to: 20, days: 5, at: ['car-1', 'car-2', 'car-3'] };
    const days = Array.from({ length: 200 }, (_, d) => whereabouts(r, at(17.1, 3, d)));
    expect(days).toEqual(Array.from({ length: 200 }, (_, d) => whereabouts(r, at(19.5, 3, d))));
    const out = days.filter((x) => x);
    expect(out.length).toBeGreaterThan(75); expect(out.length).toBeLessThan(125);
    expect(new Set(out).size).toBe(3);
    expect(whereabouts(r, at(12))).toBe(null);
    const late: Round = { ...r, from: 22, to: 3 };
    for (let d = 1; d < 40; d++) expect(whereabouts(late, at(2, 3, d + 1)), 'one night is one round').toBe(whereabouts(late, at(23, 3, d)));
  });
  it('a rare that somebody has had is away for everybody', () => {
    const city = new City(new Box(), 'x', parts), r: Round = { id: 'eel', from: 0, to: 24, at: ['hall'] };
    expect(city.rare(r)).toBe('hall');
    city.takeRare('eel');
    expect(city.rare(r)).toBe(null);
    city.tick(2 * DAY);
    expect(city.rare(r)).toBe('hall');
  });
});

describe('a save that is hurt', () => {
  const purse: Part<{ coins: number }> = { id: 'purse', of: 'hero', fresh: () => ({ coins: 0 }), read: (x) => ({ coins: Number(bag(x).coins) || 0 }) };
  const door: Part<{ open: number }> = { id: 'door', of: 'mine', fresh: () => ({ open: 0 }), read: (x) => ({ open: Number(bag(x).open) || 0 }) };
  const two = [purse, door];
  it('cut off at any write leaves a hero and a city that belong together', () => {
    for (let n = 0; n <= 4; n++) {
      const shelf = new Box(), f = new HeroFile(shelf, '1', two);
      for (const k of [1, 2]) { f.hero.get(purse).coins = k; f.mine.get(door).open = k; expect(f.keep()).toBe('kept'); }
      f.hero.get(purse).coins = 3; f.mine.get(door).open = 3;
      shelf.left = n;
      expect(f.keep()).toBe(n < 4 ? 'full' : 'kept');
      const back = new HeroFile(shelf, '1', two);
      expect(back.hero.get(purse).coins, `cut off after ${n}`).toBe(back.mine.get(door).open);
      expect(back.hero.get(purse).coins).toBe(n < 4 ? 2 : 3);
      // and it goes on from there
      shelf.left = Infinity; back.hero.get(purse).coins = 9; back.mine.get(door).open = 9; back.keep();
      expect(new HeroFile(shelf, '1', two).mine.get(door).open).toBe(9);
    }
  });
  it('torn in one file falls back on the pair before it', () => {
    const shelf = new Box(), f = new HeroFile(shelf, '1', two);
    for (const k of [1, 2]) { f.hero.get(purse).coins = k; f.mine.get(door).open = k; f.keep(); }
    shelf.in.set('both-hands.hero.1', '{"v":1,"tu');
    const back = new HeroFile(shelf, '1', two);
    expect([back.hero.get(purse).coins, back.mine.get(door).open]).toEqual([1, 1]);
  });
  it('from a later build is never written over', () => {
    const shelf = new Box(), later = JSON.stringify({ v: 99, turn: 4, parts: {} });
    shelf.in.set('both-hands.hero.1', later); shelf.in.set('both-hands.city.1', later);
    expect(new HeroFile(shelf, '1', two).keep()).toBe('newer');
    expect(new CityFile(shelf, '1', two).keep()).toBe('newer');
    expect(shelf.in.get('both-hands.hero.1')).toBe(later); expect(shelf.in.get('both-hands.city.1')).toBe(later);
  });
  it('keeps the part of a system this build does not have', () => {
    const shelf = new Box(), f = new HeroFile(shelf, '1', two);
    f.hero.get(purse).coins = 7; f.keep();
    new HeroFile(shelf, '1', [door]).keep();
    expect(new HeroFile(shelf, '1', two).hero.get(purse).coins).toBe(7);
  });
  it('nonsense in any part reads as something that can be played', () => {
    for (const p of PARTS) for (const x of [null, 3, 'x', [], {}, { t: 'x', seed: -4, beaten: 5, held: NaN, on: [], camps: [1, 'a', 'a'] }]) expect(() => JSON.stringify(p.read(x))).not.toThrow();
  });
});

it('no two parts share a name, and the city can always be joined', () => {
  expect(new Set(PARTS.map((p) => p.id)).size).toBe(PARTS.length);
  for (const p of PARTS) if (p.of === 'city') expect(p.merge, p.id).toBeTypeOf('function');
});

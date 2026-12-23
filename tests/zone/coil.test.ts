import { describe, expect, it } from 'vitest';
import { Ember, HOUR, QUITS, READS, left } from '../../src/zone/coil/ember';
import coil from '../../src/zone/open/coil';
import { City, Visit } from '../../src/zone/visit';

const DT = 1 / 60;
describe('the incense coil', () => {
  it('is offered where a place has the two spots, over a real save, and nowhere else', () => {
    const word = (marks: object): string[] => { const all: { word: string }[] = [], visit = new Visit(new City(null), null); void coil.begin({ game: { marks }, visit, ground: {}, place: 'x', clock: visit.city.clock, marks() {}, offers(o: { word: string }[]) { all.push(...o); } } as never); return all.map((q) => q.word); }, at = { x: 0, y: 0, z: 0 };
    expect(word({ coil: { at, facing: 0 }, 'coil-hook': { at, facing: 0 } })).toEqual(['Light a coil and hang it up']); expect(word({ coil: { at, facing: 0 } })).toEqual([]);
  });
  it('burns for whoever keeps it red, in 3 to 12 s', () => { const e = new Ember(); let t = 0; while (!e.done && t < 60) { e.tick(DT, e.wise()); t += DT; } expect(e.done).toBe(true); expect(e.flared).toBe(0); expect(t).toBeGreaterThan(3); expect(t).toBeLessThan(12); });
  it('does not catch for one who never lets go, or never holds it there', () => { for (const near of [true, false]) { const e = new Ember(); for (let t = 0; t < 20; t += DT) e.tick(DT, near); expect(e.done).toBe(false); } });
  it('is put down by whoever lets it be, with a word before it, and never while he waits for it to cool', () => {
    const e = new Ember(), rest = (s: number): void => { for (let t = 0; t < s; t += DT) e.tick(DT, false); }; rest(READS - 0.1); expect(e.leaves).toBe(false); expect(e.soon).toBe(true); rest(0.2); expect(e.leaves).toBe(true);
    e.tick(DT, true); expect(e.leaves).toBe(false); expect(e.soon).toBe(false); while (e.heat < 0.98) e.tick(DT, true); let cold = 0; while (e.heat > 0) { e.tick(DT, false); cold += DT; } expect(cold).toBeLessThan(QUITS); expect(e.leaves).toBe(false); rest(QUITS - cold + 0.1); expect(e.leaves).toBe(true);
    const wise = new Ember(); while (!wise.done) { wise.tick(DT, wise.wise()); expect(wise.leaves).toBe(false); }
  });
  it('burns an hour of real time, and is gone after it', () => { expect(left(undefined, 5)).toBe(0); expect(left(1000, 1000)).toBe(1); expect(left(1000, 1000 + HOUR / 2)).toBeCloseTo(0.5); expect(left(1000, 1000 + HOUR * 2)).toBe(0); expect(left(5000, 1000)).toBe(0); });
});

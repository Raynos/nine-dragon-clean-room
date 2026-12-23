import { describe, expect, it } from 'vitest';
import radio, { slide } from '../../src/zone/open/radio';
import { DIAL, Tuning } from '../../src/zone/radio/tuning';
import { City, Visit } from '../../src/zone/visit';

const DT = 1 / 60, seeds = Array.from({ length: 200 }, (_, i) => `x/${i}`);
describe('the radio', () => {
  it('is offered where a place has the two spots, over a real save', () => {
    const visit = new Visit(new City(null), null), offers: { word: string }[] = [], at = { x: 0, y: 0, z: 0 }, marks = { radio: { at, facing: 0 }, 'radio-set': { at, facing: 0 } };
    radio.begin({ game: { marks }, visit, ground: {}, place: 'x', clock: visit.city.clock, marks() {}, offers(all: { word: string }[]) { offers.push(...all); } } as never); expect(offers.map((o) => o.word)).toEqual(['Tune the radio']);
  });
  it('hides three stations apart from each other, and begins between them', () => {
    for (const s of seeds) { const q = new Tuning(s), at = q.stations.map((x) => x.base).sort((a, b) => a - b); expect(at[0]).toBeGreaterThanOrEqual(DIAL.ends); expect(at[2]).toBeLessThanOrEqual(1 - DIAL.ends); expect(Math.min(at[1]! - at[0]!, at[2]! - at[1]!)).toBeGreaterThanOrEqual(DIAL.apart); expect(q.signal).toBeLessThan(.02); }
  });
  it('is found by whoever follows the station, in 6 to 40 s', () => {
    for (const s of seeds) { const q = new Tuning(s); let t = 0, n = 0; while (!q.done && t < 60) { if (q.tick(DT, q.wise())) n++; t += DT; } expect(n, s).toBe(3); expect(t, s).toBeGreaterThan(6); expect(t, s).toBeLessThan(40); }
  });
  it('is turned by a finger that slides on the picture, and by no other', () => {
    const glass = new EventTarget(), s = slide(glass), says = (n: string, x: number, id = 1, pointerType = 'touch'): void => { glass.dispatchEvent(Object.assign(new Event(n), { pointerId: id, clientX: x, pointerType })); };
    says('pointerdown', 200, 5, 'mouse'); says('pointermove', 300, 5, 'mouse'); expect(s.turn()).toBe(0); says('pointerdown', 200); expect(s.turn()).toBe(0); says('pointermove', 240); expect(s.turn()).toBe(.5); says('pointermove', 0, 2); expect(s.turn()).toBe(.5);
    says('pointermove', 20); expect(s.turn()).toBe(-1); says('pointerup', 20); expect(s.turn()).toBe(0); says('pointerdown', 100); s.stop(); says('pointermove', 200); expect(s.turn()).toBe(0);
  });
  it('gives nothing to one who only holds the knob, and never leaves the dial', () => {
    for (const s of seeds.slice(0, 40)) for (const turn of [-1, 1]) { const q = new Tuning(s); for (let t = 0; t < 12; t += DT) { q.tick(DT, turn); expect(q.at).toBeGreaterThan(0); expect(q.at).toBeLessThan(1); } expect(q.found, s).toBe(0); }
  });
});

// The rooms' four lamps, lent to what a story puts up outside (src/zone/city/lent.ts).
import { expect, it } from 'vitest';
import { SPARE } from '../../src/zone/city/indoors';
import { Lent, type Lends } from '../../src/zone/city/lent';

const FIRST = 40, eye = { x: 0, y: 200, z: 0 };
const told = () => { const at = new Map<number, number[]>(), tint = new Map<number, number[]>(), free = new Map<number, boolean>(), light = { fill: { value: 0 }, carry: (i: number, ...p: number[]) => { at.set(i, p); }, near: { shade: (i: number, m: Float32Array | null) => { free.set(i, !!m); }, tint: (i: number, ...c: number[]) => { tint.set(i, c); } } }; return { at, tint, free, light: light as unknown as Parameters<Lent['draw']>[1] & { fill: { value: number } } }; };
const wall: Lends[] = [0, 3, 6, 9, 20, 23].map((up) => ({ at: [1, 200 + up, 2], colour: [1, .7, .4], power: 10 }));

it('burns the four nearest to the eye, and others as one climbs', () => {
  const l = new Lent(), t = told(); l.draw(eye, t.light, FIRST, false); expect(t.at.size, 'nothing is lent: nothing is touched').toBe(0);
  l.lamps = wall; l.draw(eye, t.light, FIRST, false); expect([...t.at.keys()]).toEqual([40, 41, 42, 43]); expect([...t.at.values()].map((p) => p[1])).toEqual([200, 203, 206, 209]); expect([...t.free.values()]).toEqual([true, true, true, true]);
  l.draw({ ...eye, y: 222 }, t.light, FIRST, false); expect([...t.at.values()].map((p) => p[1])).toContain(223);
});
it('is weaker by day, leaves the lamps to a room, and puts them away when it is gone', () => {
  const l = new Lent(), t = told(); l.lamps = wall; l.draw(eye, t.light, FIRST, false); const evening = t.tint.get(40)![0]!; t.light.fill.value = 1; l.draw(eye, t.light, FIRST, false); expect(t.tint.get(40)![0]).toBeLessThan(evening / 2);
  t.at.clear(); l.draw(eye, t.light, FIRST, true); expect(t.at.size).toBe(0);
  l.lamps = null; l.draw(eye, t.light, FIRST, false); expect(t.at.get(41)).toEqual([...SPARE[1]!.at]); expect(t.free.get(41)).toBe(false); t.at.clear(); l.draw(eye, t.light, FIRST, false); expect(t.at.size).toBe(0);
});

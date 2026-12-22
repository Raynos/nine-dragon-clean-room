// K28: the railway's line: three crossings of 404 m, a turn inside the rock behind each wall that leans its own way, and
// three to four minutes in all.
import { describe, expect, it } from 'vitest';
import { about, downhill, GAP, lasts, LINE, powered } from '../../src/rides/line';

const deg = (r: number) => (r * 180) / Math.PI;
describe('with power, over the valley three times', () => {
  const c = powered(3), over = c.stretches.filter((x) => x.crossing);
  it('crosses the valley three times, as long and as straight as the skeleton has it', () => {
    for (const n of [1, 2, 3]) {
      const mine = over.filter((x) => x.crossing === n), from = Math.min(...mine.map((x) => x.from)), to = Math.max(...mine.map((x) => x.to));
      expect(to - from).toBe(404);
      const way = mine[0].way!; expect(way).toBe(n === 2 ? 1 : -1);
      for (let s = from; s <= to; s += 20) { const p = c.points[s]; expect(Math.abs(p.z)).toBeLessThan(1e-6); expect(p.y).toBeCloseTo(LINE.high, 6); expect(p.x).toBeCloseTo((way < 0 ? LINE.east : LINE.west) + way * (s - from), 6); }
    }
  });
  it('has no step and no kink in it: a metre is a metre, and never turns more than the bend', () => {
    for (const line of [c, downhill()]) for (let i = 2; i < line.points.length; i++) {
      const [a, b, d] = [line.points[i - 2], line.points[i - 1], line.points[i]], l = Math.hypot(d.x - b.x, d.y - b.y, d.z - b.z);
      const turn = Math.atan2(d.x - b.x, d.z - b.z) - Math.atan2(b.x - a.x, b.z - a.z), by = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));
      if (Math.abs(l - 1) > 0.5 || by > 1.2 / LINE.bend) throw new Error(`${line.power ? 'powered' : 'downhill'}, metre ${i}: ${l.toFixed(3)} m long, turns ${deg(by).toFixed(2)} degrees`);
    }
  });
  it('leans one way in the west bend and the other way in the east, ten degrees at least, and not at all over the valley', () => {
    const lean = (id: string) => { const x = c.stretches.find((y) => y.id === id)!; let lo = 0, hi = 0; for (let s = x.from; s < x.to; s++) { lo = Math.min(lo, c.bank(s)); hi = Math.max(hi, c.bank(s)); } return [deg(lo), deg(hi)]; };
    const west = lean('the west bend'), east = lean('the east bend');
    expect(west[1]).toBeGreaterThan(10); expect(west[1]).toBeLessThan(14); expect(west[0]).toBe(0);
    expect(east[0]).toBeLessThan(-10); expect(east[0]).toBeGreaterThan(-14); expect(east[1]).toBe(0);
    for (const x of over) expect(lean(x.id)).toEqual([0, 0]);
  });
  it('has the rock a hand\'s breadth from the low side in a bend, and further off on the other', () => {
    for (const [id, low, high] of [['the west bend', 'right', 'left'], ['the east bend', 'left', 'right']] as const) {
      const x = c.stretches.find((y) => y.id === id)!, a = about(c, x.from + (x.to - x.from) * 0.6);
      expect(a[low]).toBeCloseTo(GAP.low, 2); expect(a[high]).toBe(GAP.rock);
    }
  });
  it('lasts three to four minutes', () => { expect(lasts(c)).toBeGreaterThan(180); expect(lasts(c)).toBeLessThan(240); });
  it('passes under a beam every three seconds, on each of the three', () => {
    for (const n of [1, 2, 3]) expect(c.beams.filter((b) => over.some((x) => x.crossing === n && b.s >= x.from && b.s <= x.to)).length).toBe(6);
    for (const b of c.beams) expect(c.points[Math.round(b.s)].x).toBeCloseTo(b.x, 0);
  });
});
describe('downhill', () => {
  const c = downhill();
  it('goes over once, falls from the shed\'s door to the gate, and never climbs', () => {
    expect(c.stretches.filter((x) => x.crossing).every((x) => x.crossing === 1)).toBe(true);
    for (let i = 1; i < c.points.length; i++) expect(c.points[i].y).toBeLessThanOrEqual(c.points[i - 1].y + 1e-9);
    expect(c.points[0].y - c.points[Math.round(c.end)].y).toBeGreaterThan(40);
  });
});

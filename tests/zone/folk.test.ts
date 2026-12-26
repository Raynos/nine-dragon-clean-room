// The people of the city's bare floors (src/zone/folk): who they are comes from the place alone, and nobody is there twice, on a stall's counter or on another's feet
import { expect, it } from 'vitest';
import { folk } from '../../src/zone/folk/folk';
import { opens, planOf } from '../../src/zone/people';
import { Crowd } from '../../src/town/crowd';
import { cityIs } from '../../src/zone/city/now';
import { drawn } from '../../src/zone/open/people';
import type { Live } from '../../src/crowd/view';

const all = folk();
it('lists the same people each time', () => {
  expect(folk()).toEqual(all); expect(all.stands.length).toBeGreaterThan(200); expect(() => planOf(all, 'folk')).not.toThrow();
 
});
it('puts nobody into somebody else', () => {
  const near = all.stands.flatMap((a, i) => all.stands.slice(i + 1).filter((b) => Math.abs(a.at.y - b.at.y) < 1 && Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z) < 0.45).map((b) => `${a.id} and ${b.id}`)); expect(near).toEqual([]);
});
it('lets walkers in at a door, where nobody sees them, and only there', () => {
  const { plan, own } = planOf(folk(undefined, true), 'folk'); let doors = 0; for (const r of plan.residents) { const o = own.get(r.id)!; o.at.forEach((h, i) => { if (h.inside) { doors++; expect(r.stops[i]!.secs).toBeGreaterThan(5); } }); expect(o.way.inside).toBeUndefined(); } expect(doors).toBeGreaterThan(20);
});
it('knows no door and no shop of the fronts before they stand', () => {
  const { own } = planOf(folk(undefined, false), 'folk'); expect([...own.values()].some((o) => o.at.some((h) => h.inside))).toBe(false);
  const row = { spots: [[0, 0, 0, 0, 2, 100, 100, 1]], lines: [] } as const; expect(folk(row, true).stands.some((s) => s.at.z > 1.3)).toBe(true); expect(folk(row, false).stands.every((s) => s.at.z < 0.5)).toBe(true);
});
it('turns a keeper and the buyers to each other', () => {
  const { stands } = folk({ spots: [[0, 0, 0, 0, 2, 100, 36, 0]], lines: [] }), keeper = stands.find((s) => s.role === 'vendor')!; expect(keeper.at.z).toBeLessThan(-0.6); for (const s of stands) if (s !== keeper) { expect(s.at.z).toBeGreaterThan(0.7); expect(Math.cos(s.facing)).toBeLessThan(-0.8); }
});
it('carries an umbrella shut in the dry and puts it up where the rain falls', () => {
  const { own } = planOf(all, 'folk'), hands = [...own.values()].flatMap((o) => [o.way, ...o.at]); expect(hands.some((h) => h.holds.includes('umbrella'))).toBe(false);
  const shut = hands.find((h) => h.holds.includes('furled'))!; expect(opens(shut, () => false)).toBe(shut); expect(opens(shut, () => true).holds).toEqual(['umbrella']); const bag = hands.find((h) => h.holds.includes('bag'))!; expect(opens(bag, () => true)).toBe(bag);
});
it('touches no block of the city that is out of the picture, and misses nobody who is in it', () => {
  const crowd = new Crowd(); crowd.add(planOf(all, 'folk').plan); let asked = 0; const listed = crowd.people;
  for (const [x, z] of [[-19, 31], [33, -8], [14, 142]] as const) {
    const eye = { x, y: 131.7, z }, sees = (a: number, _b: number, c: number, r: number): boolean => { asked++; return a - x + (c - z) - r * Math.SQRT2 < -20; }, ids = [...crowd.dozing(eye, 60, sees)].map((a) => a.who.id), wanted = [...crowd.dozing(eye, 60)].filter((a) => sees(a.pos.x, a.pos.y, a.pos.z, 0)).map((a) => a.who.id);
    expect(new Set(ids).size).toBe(ids.length); expect(wanted.filter((id) => !ids.includes(id))).toEqual([]);
  }
  asked = 0; expect([...crowd.dozing({ x: 0, y: 130, z: 0 }, 260, () => { asked++; return false; })]).toEqual([]); expect(asked).toBeLessThan(listed / 3);
});

it('picks them anew only when the lens has turned or moved, and nobody comes into the picture late', () => {
  const crowd = new Crowd(); crowd.add(planOf(all, 'folk').plan); let asked = 0, picked = 0; const T = 0.9, U = 0.45, lens = (turn: number, x: number): number[] => { const c = Math.cos(turn), s = Math.sin(turn); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x, 131.7, 31, 1]; };
  for (let i = 0; i < 80; i++) {
    const m = lens(i * 0.017, -19 + i * 0.12), eye = { x: m[12]!, y: 131.7, z: 31 }, sees = (x: number, y: number, z: number, r: number): boolean => {
      asked++; const a = x - eye.x, b = z - eye.z, fore = -(a * m[8]! + b * m[10]!), side = Math.abs(a * m[0]! + b * m[2]!), up = Math.abs(y - eye.y); return fore > -r && side - fore * T <= r * Math.hypot(1, T) && up - fore * U <= r * Math.hypot(1, U);
    };
    asked = 0; const got = new Set([...crowd.dozing(eye, 260, sees, { at: m, zoom: 1 })].map((a) => a.who.id)); if (asked) picked++;
    const other = new Crowd(); other.add(planOf(all, 'folk').plan); for (const a of i % 8 ? [] : other.dozing(eye, 260)) if (sees(a.pos.x, a.pos.y, a.pos.z, 0)) expect(got.has(a.who.id), `${a.who.id} at ${i}`).toBe(true);
  }
  expect(picked).toBeGreaterThan(10); expect(picked).toBeLessThan(45);
  const m = lens(1, 0), eye = { x: 0, y: 131.7, z: 31 }, yes = (): boolean => { asked++; return true; }, go = (zoom: number): number => { asked = 0; for (const _ of crowd.dozing(eye, 260, yes, { at: m, zoom })); return asked; }; go(1); expect(go(1), 'a lens that stands still').toBe(0); expect(go(2), 'zoomed in').toBeGreaterThan(0);
});

it('draws nobody on a phone but those who are awake', () => {
  const awake = [{ who: { id: 'near' } }] as unknown as Live[]; let asked = 0; const asleep = (): Live[] => { asked++; return [{ who: { id: 'far' } }] as unknown as Live[]; }, ids = (phone: boolean): string[] => {
    cityIs({} as never, { where: () => null, round: async () => {}, stands: () => true, phone, indoors() {}, power: () => false, weather: { now: 0, dry: () => false, begins() {} } }); return [...drawn(awake, asleep)].map((a) => a.who.id);
  };
  try { expect(ids(true)).toEqual(['near']); expect(asked, 'the sleepers are not even gone through').toBe(0); expect(ids(false)).toEqual(['near', 'far']); } finally { cityIs(null); }
});
it('every place and every way says how much lamplight it gets, and enough of them are in it', async () => {
  const d = (await import('../../src/zone/folk/878defec.json')).default as unknown as { spots: unknown[]; lines: unknown[]; lit: { spots: number[]; lines: number[] } };
  expect([d.lit.spots.length, d.lit.lines.length]).toEqual([d.spots.length, d.lines.length]); for (const v of [...d.lit.spots, ...d.lit.lines]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100); }
  expect(d.lit.spots.filter((v) => v >= 50).length).toBeGreaterThan(d.spots.length * .4);
});

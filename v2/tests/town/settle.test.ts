// People out of a place's own list of who is where (spots.ts), on a floor with nothing on it.
import { describe, expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import type { Nav } from '../../src/foes/nav';
import { Crowd, type Live, type World } from '../../src/town/crowd';
import { lineOf, settle } from '../../src/town/settle';
import type { LifeSpot, PlaceLife } from '../../src/town/spots';

const DT = 1 / 60, flat: Nav = { nearest: (p) => (p.y > 2 ? null : { ...p, y: 0 }), path: (_, to) => [{ ...to }] as ReturnType<Nav['path']>, lineClear: () => true };
const s = (id: string, x: number, z: number, doing: LifeSpot['doing'], more: Partial<LifeSpot> = {}): LifeSpot => ({ id: `yard/${id}`, at: [x, 0, z], facing: 0, doing, ...more });
const life: PlaceLife = {
  place: 'yard',
  spots: [
    s('lion', 0, 0, 'lion', { group: 'lion' }), s('drum', 5.4, 0, 'drum', { group: 'lion', always: true, facing: -Math.PI / 2 }), s('clap', -5.5, 0, 'watch', { group: 'lion' }), s('kid', 0, 5.5, 'watch', { group: 'lion', who: 'child' }),
    s('cook', 14, 12, 'cook', { group: 'cook', always: true, dry: true }), s('buy', 14, 14, 'buy', { group: 'cook' }), s('buy-2', -14, 14, 'buy'), s('bow', 0, -18, 'bow'),
    s('table-a', 10, -10, 'sit', { on: 'stool', group: 'table' }), s('table-b', 11, -10, 'sit', { on: 'bench', seat: 0.5, group: 'table' }), s('rail', 8, 20, 'lean', { who: 'old man' }), { ...s('high', 20, 20, 'lean'), at: [20, 4, 20] },
  ],
  ways: [
    { id: 'yard/kids', who: 'children', loop: true, people: 3, points: [[8, 0, 8], [-8, 0, 8], [-8, 0, -8], [8, 0, -8]] }, { id: 'yard/chase', who: 'thief and guard', loop: true, people: 2, points: [[16, 0, 8], [-16, 0, 8], [-16, 0, -14], [16, 0, -14]] },
    { id: 'yard/walk', who: 'strollers', loop: true, people: 4, points: [[18, 0, 10], [-18, 0, 10], [-18, 0, -16], [18, 0, -16]] }, { id: 'yard/carry', who: 'porters', loop: false, people: 2, points: [[-30, 0, 24], [0, 0, 24], [30, 2, 24]] },
  ],
};
const plan = settle(life, flat), who = (id: string) => plan.residents.find((r) => r.id === `yard/${id}`)!;
const w: World = { hero: { x: 60, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, rain: 0, danger: [], keep: [], ready: () => true, feel: (a) => a.y };
const watch = (secs: number, each: (a: Live, t: number) => void, world = { ...w, hero: { x: 0, y: 0, z: 30 } }): Crowd => {
  const c = new Crowd(); c.add(plan);
  for (let t = 0; t < secs; t += DT) { c.tick(DT, world); if (t > 2) for (const a of c.awake) each(a, t); }
  return c;
};

describe('a place that says who is where', () => {
  it('everybody it names is there, the same ones every time, and those it leaves open are somebody', () => {
    expect(settle(life, flat)).toEqual(plan);
    for (const x of life.spots) if (!['lion', 'buy', 'bow'].includes(x.doing)) expect(who(x.id.slice(5)), x.id).toBeTruthy();
    expect([who('kid').kind, who('kid').voice, who('rail').voice, who('drum').stops[0].spot.job]).toEqual(['child', null, 'tiles', 'drum']);
    expect(new Set(plan.residents.map((r) => r.id)).size).toBe(plan.residents.length);
    expect(plan.lion).toMatchObject({ x: 0, z: 0 });
    expect(plan.things.map((t) => t.kind).sort()).toEqual(['drum', 'stool']);
    expect(plan.sounds.length).toBe(2);
  });
  it('who works stays at it; the others go to two more places and come back; a balcony is nobody’s way', () => {
    for (const id of ['cook', 'drum', 'rail', 'high']) expect(who(id).walks.length, id).toBe(0);
    expect(who('high').stops[0].spot.y).toBe(4);
    for (const id of ['clap', 'table-a', 'table-b', 'kid']) expect(who(id).stops.length, id).toBe(3);
  });
  it('nobody is kept at home by a place with no way back from it', () => {
    const trap = life.spots.find((x) => x.id === 'yard/buy-2')!.at, oneWay: Nav = { ...flat, path: (from, to) => (Math.hypot(from.x - trap[0], from.z - trap[2]) < 1 ? null : flat.path(from, to)) };
    for (const r of settle(life, oneWay).residents) if (['clap', 'table-a', 'table-b', 'kid'].some((id) => r.id === `yard/${id}`)) { expect(r.stops.length, r.id).toBe(3); expect(r.stops.some(({ spot }) => spot.x === trap[0] && spot.z === trap[2]), r.id).toBe(false); }
  });
  it('nobody goes through the lion’s ground', () => {
    for (const r of plan.residents) for (const k of r.walks) for (let i = 0; i < k.pts.length; i += 4) if (!/kids/.test(r.id)) expect(Math.hypot(k.pts[i], k.pts[i + 2]), r.id).toBeGreaterThan(3.99);
  });
  it('a way is walked near its line: never 0.9 m off it, with no jump where it begins again', () => {
    for (const way of life.ways) for (const right of [0, 0.35]) {
      const { pts, length } = lineOf(way, right), ends = way.loop ? [...way.points, way.points[0]] : way.points;
      for (let i = 0; i < pts.length; i += 4) {
        const off = Math.min(...ends.slice(1).map((b, k) => { const a = ends[k], x = b[0] - a[0], z = b[2] - a[2], t = Math.min(1, Math.max(0, ((pts[i] - a[0]) * x + (pts[i + 2] - a[2]) * z) / (x * x + z * z))); return Math.hypot(pts[i] - a[0] - x * t, pts[i + 2] - a[2] - z * t); }));
        expect(off, way.id).toBeLessThan(0.9);
      }
      const n = pts.length - 4;
      if (way.loop) expect(Math.hypot(pts[0] - pts[n], pts[2] - pts[n + 2])).toBeLessThan(0.01);
      expect(length).toBeGreaterThan(30);
    }
  });
  it('children and the guard never stop running, one behind the other, and nobody leaps', () => {
    const was = new Map<string, Vec>(), still = new Set<string>();
    watch(40, (a) => {
      const p = was.get(a.who.id);
      if (p) expect(Math.hypot(a.pos.x - p.x, a.pos.z - p.z), a.who.id).toBeLessThan(0.35);
      if (a.who.role === 'runner' && a.doing !== 'run') still.add(a.who.id);
      was.set(a.who.id, { ...a.pos });
    });
    expect([...still]).toEqual([]);
    const kids = [0, 1, 2].map((i) => was.get(`yard/kids-${i}`)!);
    expect(Math.hypot(kids[0].x - kids[1].x, kids[0].z - kids[1].z)).toBeGreaterThan(1.2);
    expect(Math.hypot(kids[0].x - kids[1].x, kids[0].z - kids[1].z)).toBeLessThan(3.2);
  });
  it('strollers and porters are spread along their way and stop on it; porters carry', () => {
    const seen = new Map<string, Set<string>>(), jobs = new Set<string | null>();
    watch(150, (a) => { if (/walk|carry/.test(a.who.id)) { if (!seen.has(a.who.id)) seen.set(a.who.id, new Set()); seen.get(a.who.id)!.add(a.doing); if (a.who.role === 'porter' && a.doing === 'walk') jobs.add(a.job); } });
    expect(seen.size).toBe(6);
    for (const [id, d] of seen) expect([...d].sort(), id).toEqual(['stand', 'walk']);
    expect([...jobs]).toEqual(['carry']);
  });
});

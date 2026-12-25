// B8b: routes in tiles give the same answers as one whole grid, over the seams between tiles, with tiles missing, after something
// has fallen, and for trips further than any tile that is in. On the engine study's ten stacked streets.
import { beforeAll, describe, expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { cellOf, type CellId } from '../../src/core/space';
import { feel } from '../../src/ground/feel';
import { FlatNav } from '../../src/ground/flat-nav';
import { grounds } from '../../src/page/grounds/levels';
import { bakeColumn, bakeWays, type Baked } from '../../src/ways/bake';
import { cellsRound, gatesOf, Trips, type Gate } from '../../src/ways/gates';
import { TileNav } from '../../src/ways/nav';
import { packTile, unpackTile } from '../../src/ways/tiles';

let phys: Physics, whole: FlatNav, baked: Baked;
const level = (n: number) => 60 + n * 8, v = (x: number, y: number, z: number): Vec => ({ x, y, z });
const full = (): TileNav => { const nav = new TileNav(); for (const [id, t] of baked.tiles) nav.put(id, unpackTile(packTile(t))); for (const [id, g] of baked.gates) nav.gates(id, g); return nav; };
const long = (a: Vec, way: readonly Vec[]): number => { let l = 0; for (const p of way) { l += Math.hypot(p.x - a.x, p.y - a.y, p.z - a.z); a = p; } return l; };
beforeAll(async () => {
  phys = await Physics.create(); const built = await grounds[0].make(); new Place(phys, built.geo);
  whole = new FlatNav(feel(phys, { min: v(-36, 40, -36), max: v(36, 150, 36) }, 'all', []));
  const ids = new Set<CellId>(); for (const x of [-20, 20]) for (const z of [-20, 20]) for (let y = 50; y < 150; y += 20) ids.add(cellOf(x, y, z));
  baked = bakeWays(phys, [...ids]);
}, 120000);

describe('routes in tiles', () => {
  it('has every floor the whole grid has, and no more', () => {
    const nav = full(); expect(nav.loaded.length).toBeGreaterThanOrEqual(8);
    // (pieces of a few floors that lead nowhere are left out: tops of posts)
    expect(nav.floors).toBeLessThanOrEqual(whole.size); expect(nav.floors).toBeGreaterThan(whole.size * 0.99);
  });

  it('goes the same way as the whole grid, over seams on every side and up the stairs', () => {
    const nav = full(); let seed = 5; const rnd = (n: number) => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) * n; };
    let went = 0, none = 0;
    for (let i = 0; i < 60; i++) {
      const a = whole.nearest(v(rnd(60) - 30, level(Math.floor(rnd(10))), rnd(60) - 30), 3), b = whole.nearest(v(rnd(60) - 30, a ? a.y + Math.floor(rnd(3)) * 8 : 60, rnd(60) - 30), 3); if (!a || !b) continue;
      const one = whole.path(a, b, Infinity), two = nav.path(a, b, Infinity);
      expect(!!two, `${JSON.stringify(a)} to ${JSON.stringify(b)}`).toBe(!!one); if (!one || !two) { none++; continue; }
      went++; expect(Math.abs(long(a, two) - long(a, one))).toBeLessThan(0.05 * long(a, one) + 1.5);
      expect(nav.lineClear(a, b)).toBe(whole.lineClear(a, b));
    }
    expect(went).toBeGreaterThan(30); expect(none).toBeLessThan(went);
  });

  it('a tile that is not in is no ground, and coming in it joins up with no work on its neighbours', () => {
    const nav = full(), a = v(-20, level(3), 8), b = v(20, level(3), 8), id = cellOf(20, level(3), 8), there = nav.path(a, b); expect(there).not.toBeNull();
    nav.drop(id); expect(nav.nearest(b)).toBeNull(); expect(nav.path(a, b)).toBeNull();
    nav.put(id, baked.tiles.get(id)!); expect(nav.path(a, b)).toEqual(there);
  });

  it('a long search a little at a time ends the same, and begins again when the ground changes under it', () => {
    const nav = full(), a = v(-28, level(1), 28), b = v(28, level(1), -28), whole_ = nav.path(a, b); let got: unknown, n = 0;
    nav.ask(a, b, (w) => { got = w; }); while (got === undefined) { nav.work(100); n++; } expect(got).toEqual(whole_); expect(n).toBeGreaterThan(3);
    got = undefined; nav.ask(a, b, (w) => { got = w; }); nav.work(100); nav.drop(cellOf(b.x, b.y, b.z)); nav.path(a, v(0, level(1), 28)); while (got === undefined) nav.work(100); expect(got).toBeNull(); expect(nav.waiting).toBe(0);
  });

  it('what is shut stays shut when its tile has been away, and opens again', () => {
    const nav = full(), p = v(0, level(1), 28), id = cellOf(p.x, p.y, p.z), box = [v(-3, level(1) - 1, 25), v(3, level(1) + .2, 31)] as const; expect(nav.nearest(p, .6)).not.toBeNull();
    nav.close(...box, 'x'); expect(nav.nearest(p, .6)).toBeNull(); nav.drop(id); nav.put(id, baked.tiles.get(id)!); expect(nav.nearest(p, .6)).toBeNull(); nav.open('x'); expect(nav.nearest(p, .6)).not.toBeNull();
  });

  it('opens one of many tile by tile, and is then as if that one had never been shut', () => {
    let s = 11; const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647, all = Array.from({ length: 24 }, (_, i) => { const x = r() * 60 - 30, z = r() * 60 - 30, y = 50 + r() * 80, core = i % 3 ? undefined : (px: number, _y: number, pz: number): boolean => Math.hypot(px - x, pz - z) < 2; return { min: v(x - 1 - r() * 9, y - 3, z - 1 - r() * 9), max: v(x + 1 + r() * 9, y + 9, z + 1 + r() * 9), by: `g${i % 4}`, core }; });
    const shuts = (nav: TileNav): string => nav.loaded.map((id) => { const n = nav.tile(id)!.cm.length; return Array.from({ length: n }, (_, f) => (nav.shut(nav.code(id, f)) ? 2 : nav.narrow(nav.code(id, f)) ? 1 : 0)).join(''); }).join('|'), nav = full(), never = full(), none = shuts(full());
    for (const c of all) nav.close(c.min, c.max, c.by, undefined, c.core); for (const c of all) if (c.by !== 'g1') never.close(c.min, c.max, c.by, undefined, c.core);
    const before = shuts(nav); nav.open('g1'); expect(shuts(nav)).toBe(shuts(never)); expect(shuts(nav)).not.toBe(before); for (const by of ['g0', 'g2', 'g3']) nav.open(by); expect(shuts(nav)).toBe(none);
  });
  it('what was shut before the wider floors came is shut in them too, and opens in both', () => {
    const nav = full(), p = v(9, level(3), 14), id = cellOf(p.x, p.y, p.z), far = (): Vec | null => nav.far!.nearest(p, .6);
    nav.close(v(8, level(3) - .5, 13), v(10, level(3) + .5, 15), 'x'); nav.widens().put(id, baked.tiles.get(id)!); expect(far()).toBeNull(); nav.open('x'); expect(far()).not.toBeNull();
  });
  it('what has fallen is shut at once, he goes round it, and the tile felt anew takes its place', async () => {
    const nav = full(), a = v(-20, level(3), 14), b = v(20, level(3), 14), straight = long(a, nav.path(a, b)!);
    // a strip across the street falls, all but its far end
    expect(nav.close(v(8, level(3) - 0.5, -10), v(10, level(3) + 0.5, 33))).toBeGreaterThan(200);
    const round = nav.path(a, b, Infinity)!; expect(long(a, round)).toBeGreaterThan(straight + 10);
    for (const p of round) expect(p.x > 8 && p.x < 10 && p.z > -10 && Math.abs(p.y - level(3)) < 0.5).toBe(false);
    // the worker's half: feel that column again with the strip gone, and hand the tiles over
    const next = await Physics.create(), built = await grounds[0].make(); built.geo.solids = built.geo.solids.filter((s) => !(Math.abs(s.y + s.hy - level(3)) < 0.01 && !s.rot && s.x > 8 && s.x < 10)); new Place(next, built.geo);
    const id = cellOf(9, level(3), 14), [i, j, k] = id.split(',').map(Number), t = bakeColumn(next, i, k, j, j).get(id)!; expect(t.cm.length).toBeLessThan(baked.tiles.get(id)!.cm.length);
    nav.put(id, t); for (const c of cellsRound(id)) if (nav.tile(c)) nav.gates(c, gatesOf(nav, c));
    expect(nav.path(v(-20, level(5), 14), v(20, level(5), 14))).not.toBeNull();
    expect(nav.nearest(v(9, level(3), 14), 0.6)).toBeNull();
  });
});

describe('trips', () => {
  it('are planned from the bottom street to the top one, over ground that is not in, and can be walked leg by leg', () => {
    const nav = full(), a = v(10, level(0), 10), b = v(10, level(9), 10), key = nav.pieceAt(b)!;
    // only the tiles round him stay in
    const near = new Set(cellsRound(cellOf(a.x, a.y, a.z)).filter((c) => c.split(',')[1] === cellOf(a.x, a.y, a.z).split(',')[1])); for (const id of nav.loaded) if (!near.has(id)) nav.drop(id);
    expect(nav.pieceAt(b)).toBeNull(); expect(nav.path(a, b)).toBeNull();
    const legs = nav.trip(a, b, key)!; expect(legs.at(-1)!.at).toEqual(b);
    const again = full(); let at = a, m = 0; for (const l of legs) { const w = again.path(at, l.at, Infinity); expect(w, JSON.stringify(l)).not.toBeNull(); m += long(at, w!); at = l.then ?? l.at; }
    // not much further than the best way there is
    expect(m).toBeLessThan(long(a, again.path(a, b, Infinity)!) * 1.25);
  });
  it('takes a lift where there is one, and the stairs again when it has stopped', () => {
    const nav = full(), a = v(10, level(0), 10), b = v(10, level(9), 10), walk = nav.trip(a, b)!;
    expect(nav.trips.addRide({ id: 'lift', from: v(12, level(0), 12), to: v(12, level(9), 12), cost: 20 }, (p) => nav.pieceAt(p))).toBe(true);
    const ride = nav.trip(a, b)!; expect(ride.map((l) => l.by).filter(Boolean)).toEqual(['lift']); expect(ride.length).toBeLessThan(walk.length);
    nav.trips.dropRide('lift'); expect(nav.trip(a, b)).toEqual(walk);
  });
  it('goes round on foot, however much shorter the leap is, when it is asked to; and says so when only the leap is left', () => {
    const t = new Trips(), id = '4,4,4' as CellId, there = '4,4,5' as CellId, a = v(0, 9, 0), b = v(0, 9, 20), gate = (o: Partial<Gate>): Gate => ({ a: v(0, 9, 5), from: 0, cell: there, b: v(0, 9, 6), to: 0, cost: 1, ...o });
    const leap = gate({ b: v(0, 0, 6), cost: 11, drop: true }), round = gate({ a: v(80, 9, 5), b: v(80, 9, 6) }); t.set(id, { out: [leap, round] });
    expect(t.plan(a, `${id}/0`, b, `${there}/0`)![0]).toEqual({ at: leap.a, then: leap.b, by: 'drop' }); expect(t.plan(a, `${id}/0`, b, `${there}/0`, true)![0]).toEqual({ at: round.b });
    t.set(id, { out: [leap] }); expect(t.plan(a, `${id}/0`, b, `${there}/0`, true)).toBeNull(); expect(t.plan(a, `${id}/0`, b, `${there}/0`)).not.toBeNull();
  });
  it('says so when there is no way', () => { const nav = full(); for (const id of nav.loaded) nav.gates(id, null); expect(nav.trip(v(10, level(0), 10), v(10, level(9), 10))).toBeNull(); });
});

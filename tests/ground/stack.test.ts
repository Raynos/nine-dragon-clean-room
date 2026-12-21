import { describe, expect, it } from 'vitest';
import { atlasOf } from '../../src/ui/atlas';
import { StackCity } from '../../src/ground/stack';
import { DISTRICTS, FLOORS, ORDER, POINTS, SQUARE_Y, floorNear, onFloor, role } from '../../src/ground/atlas';
import { vec } from '../../src/ground/city';
import { bakeGround } from '../../src/ground/bake';
import { FlatNav, pack, unpack } from '../../src/ground/flat-nav';
import { PLATFORMS, stackRail } from '../../src/ground/stack-rail';
import { Physics } from '../../src/core/physics';
import { Ride } from '../../src/core/rides';

describe('the walked stack', () => {
  const city = new StackCity();
  it('fits a three-car train to four actual platforms and opens onto the walkable side', async () => {
    const phys = await Physics.create(), ride = new Ride(phys, stackRail());
    expect(ride.cars).toHaveLength(3);
    expect(ride.spec.stops).toHaveLength(4);
    expect(PLATFORMS.map((s) => s.door)).toEqual([0, 1, 0, 0]);
    for (const p of PLATFORMS) {
      expect(city.streetAt(vec(p.wait))).toBe(DISTRICTS[p.district].id + '/' + p.floor.id);
    }
  });
  it('uses the street for fresh saves and renders its floor exactly once', () => {
    expect(city.geo.spawn).toEqual({ x: -104, y: SQUARE_Y, z: -28.5 });
    expect(city.spot('dragon-gate-square:way-in')).toEqual(city.geo.spawn);
    const floor = city.drawBuilds()[0];
    expect(floor.id).toBe('covered-road');
    expect(floor.parts).toHaveLength(1);
    const b = floor.parts[0];
    expect(b.y + b.hy).toBeCloseTo(SQUARE_Y);
    expect(city.drawBuilds().flatMap((d) => d.parts).filter((p) => p.x === b.x && p.z === b.z && p.y === b.y && p.hx === b.hx)).toHaveLength(1);
  });
  it('chooses the right height, including stairs which run backwards', () => {
    for (const f of FLOORS) {
      const [a, b] = f.y;
      for (const t of [0.2, 0.5, 0.8]) {
        const p = vec(onFloor(f, t, t));
        expect(p.y).toBeCloseTo(a + (b - a) * t);
        expect(floorNear(p, 0.1)).not.toBeNull();
      }
    }
    for (const d of ORDER) expect(city.places.find((p) => p.id === DISTRICTS[d].id)).toBeDefined();
    expect(city.streetAt({ x: -88, z: -31, y: SQUARE_Y })).toBe('dragon-gate-square/S1');
    expect(city.streetAt({ x: -88, z: -31, y: SQUARE_Y + 14 })).toBe('dragon-gate-square/S-c');
  });
  it('can load all named destinations from the actual shipped navigation format', async () => {
    const floors = unpack(pack(await bakeGround(city))), nav = new FlatNav(floors);
    // The seating bay on the north wall keeps the passenger lane, both
    // side entrances and the turn up to the platforms open. The cabinet
    // must block a body even before the high-detail model arrives.
    const deck = (x: number, z: number) => ({x, y: SQUARE_Y+5, z});
    expect(nav.lineClear(deck(33,36.5), deck(53,36.5))).toBe(true);
    for (const x of [36,45,53]) expect(nav.lineClear(deck(x,36.5),deck(x,33.74)), String(x)).toBe(true);
    expect(nav.lineClear(deck(40.6,36.5), deck(40.6,34.67))).toBe(false);
    const atlas = atlasOf(city, floors);
    expect(atlas.wards).toHaveLength(31);
    expect(new Set(atlas.wards.map(w => w.id)).size).toBe(31);
    expect(atlas.wards.filter(w => w.open).map(w => w.id)).toEqual(city.places.map(p => p.id));
    expect(atlas.wards.slice(0,6).map(w => w.at)).toEqual(city.places.map(p => p.spawn.at));
    expect(atlas.wards.find(w => w.id === 'pear-garden')).toMatchObject({
      open:false, first:6, last:7, box:{min:[120,140,25], max:[220,182,115]},
    });
    for (const w of atlas.wards.slice(6)) {
      expect(w.open).toBe(false);
      expect(w.at.every((v,i) => v >= w.box.min[i] && v <= w.box.max[i])).toBe(true);
    }
    expect(atlas.stops.map((s) => s.at)).toEqual(PLATFORMS.map((p) => p.at));
    expect(new Set(atlas.pieces.map((p) => p.zone))).toEqual(new Set([0, 1, 2, 3, 4, 5]));
    for (const a of POINTS) {
      expect(city.spot(role(a)), a.id).toEqual(vec(a.at));
      expect(nav.nearest(vec(a.at), 0.8), a.id).not.toBeNull();
    }
    const path = nav.path(city.geo.spawn, city.spot('dragon-gate-square:qiao'));
    expect(path).not.toBeNull();
    const fails: string[] = [];
    for (const a of POINTS) {
      const at = vec(a.at), home = vec(city.places[ORDER.indexOf(a.district)].spawn.at);
      if (!nav.path(home, at, 300000)) fails.push('to ' + a.id);
      if (!nav.path(at, home, 300000)) fails.push('from ' + a.id);
    }
    expect(fails).toEqual([]);

    const start = city.geo.spawn, second = city.spot('through-tower-station:dispatch');
    const long = city.spot('dragon-vein:ma'), local = city.spot('dragon-gate-square:qiao');
    const pilot = nav.path(second, long, 300_000);
    expect(pilot).not.toBeNull();
    const first = nav.path(start, long, Infinity);
    expect(first?.at(-1)).toEqual(nav.nearest(long));
    expect(nav.path(start, local, 1)).toBeNull();
    const replanned = nav.path(second, long, Infinity)!;
    expect(replanned.at(-1)).toEqual(nav.nearest(long));
    let previous = nav.nearest(second)!;
    for (const point of replanned) {
      if (!point.drop) expect(nav.lineClear(previous, point), JSON.stringify([previous, point])).toBe(true);
      previous = point;
    }
    expect(nav.path(second, long, 300_000)).toEqual(pilot);
    expect(nav.path(start, local, Infinity)?.at(-1)).toEqual(nav.nearest(local));
    expect(nav.path(start, long, Infinity)).toEqual(first);
  });
});

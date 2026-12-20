import { describe, expect, it } from 'vitest';
import { StackCity } from '../../src/ground/stack';
import { DISTRICTS, FLOORS, ORDER, POINTS, SQUARE_Y, floorNear, onFloor, role } from '../../src/ground/atlas';
import { vec } from '../../src/ground/city';
import { bakeGround } from '../../src/ground/bake';
import { FlatNav, pack, unpack } from '../../src/ground/flat-nav';

describe('the walked stack', () => {
  const city = new StackCity();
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
    const nav = new FlatNav(unpack(pack(await bakeGround(city))));
    for (const a of POINTS) {
      expect(city.spot(role(a)), a.id).toEqual(vec(a.at));
      expect(nav.nearest(vec(a.at), 0.8), a.id).not.toBeNull();
    }
    const path = nav.path(city.geo.spawn, city.spot('dragon-gate-square:qiao'));
    expect(path).not.toBeNull();
  });
});

import { describe, it, expect } from 'vitest';
import { StackCity } from '../../src/ground/stack';
import { footprints, pavingContacts } from '../../src/look/footprints';
import { Paving } from '../../src/look/paving';
import type { PlaceInput, PlacePart } from '../../src/look/place';

function slab(y: number, x: number, z: number, width = 9): PlacePart {
  return { shade: 'floor', x, y: y - .25, z, hx: width, hy: .25, hz: width };
}
const levels: PlaceInput[] = [{ parts: [
  slab(250, 0, 0), slab(206, 0, 0), slab(190, 3, -6), slab(190, -4, 5, .8),
  { ...slab(206, 0, 0), x: 1.4, shade: 'post', y: 207, hx: .2, hy: 1, hz: .21 },
  { ...slab(250, 0, 0), shade: 'wall', y: 251, hx: .16, hy: 1 },
  { ...slab(190, 0, 0), ghost: true },
] }];

describe('one mirror across the stack', () => {
  it('selects the exact slab, changes the contact page at the same moment and holds through a jump', () => {
    const field = pavingContacts(levels, 250, [206, 190])!;
    const paving = new Paving(levels, 250, field);
    const initial = field.origin.clone();
    const check = (y: number, expected: number) => {
      expect(paving.follow({ x: 0, y, z: 0 })).toBe(expected);
      const { start, count } = paving.geometry.drawRange;
      expect(count).toBe(6);
      expect(field.origin).toEqual(field.pages!.get(expected)!.origin);
      expect(field.scale).toEqual(field.pages!.get(expected)!.scale);
      const pos = paving.geometry.getAttribute('position');
      for (let i = start; i < start + count; i++) {
        const k = paving.geometry.index!.array[i];
        expect(pos.getY(k)).toBeCloseTo(expected + .03);
      }
    };
    check(250.82, 250);
    check(207, 206);
    check(211, 206);
    check(197.6, 206);
    check(196.5, 190);
    check(198.5, 190);
    check(199.5, 206);
    check(250, 250);
    expect(field.origin).toEqual(initial);
    expect(paving.follow({ x: 300, y: 190, z: 0 })).toBe(250);
  });

  it('never puts the Square wall shadow beneath the pump or projects the lower post onto the road', () => {
    const field = pavingContacts(levels, 250, [206,190])!;
    for (const y of [250,206,190]) {
      const page = field.pages!.get(y)!, single = footprints(levels, y)!;
      const read = (x: number, z: number, frame: typeof page, pixels: typeof field.map.image) => {
        const a = Math.floor((x - frame.origin.x) * frame.scale.x * pixels.width);
        const b = Math.floor((z - frame.origin.y) * frame.scale.y * pixels.height);
        return pixels.data![a + b * pixels.width];
      };
      for (const x of [.031, 1.412, 4.09]) {
        const value = read(x, .022, page, field.map.image);
        expect(value).toEqual(read(x, .022, single, single.map.image));
        expect(value > 0).toBe(y === 250 && x < .1 || y === 206 && x === 1.412);
      }
    }
  });

  it('covers the real Warm Row, Pipe Works and Gauge Yard while the phone keeps its existing field', () => {
    const builds = new StackCity().drawBuilds();
    const field = pavingContacts(builds, 250, [206, 190])!;
    const paving = new Paving(builds, 250, field);
    expect(field.map.image.height).toBeLessThanOrEqual(4096);
    expect(paving.follow({ x: -67, y: 206.8, z: 10 })).toBe(206);
    expect(paving.follow({ x: -29, y: 206.8, z: 30 })).toBe(206);
    expect(paving.follow({ x: 46, y: 190.8, z: 52 })).toBe(190);
    expect(paving.follow({ x: -104, y: 250.8, z: -28 })).toBe(250);
    const single = new Paving(builds, 250, pavingContacts(builds, 250, []));
    expect(single.follow({ x: 46, y: 190.8, z: 52 })).toBe(250);
  });
});

import { expect, test } from 'vitest';
import * as THREE from 'three/webgpu';
import { ShadeInTurns } from '../../src/draw/shade-turns';
import { Day } from '../../pages/city/day';
import { Stale } from '../../src/zone/city/stale';
import { Dress } from '../../src/zone/city/dress';

test.each([false, true])('the plain city sun uses the district shadow ranges, also when its second map is missing (%s)', district => {
  const day = new Day(), own = district ? new Day() : null, ranges: number[][] = [];
  const counts = Uint32Array.from({ length: 128 }, () => 72);
  const tile = {
    order: { levels: [{ from: 0, start: 0, counts }, { from: 24, start: 108, counts }] },
    stretch: [0, 108], d: 4, out: false,
    part: (start: number, count: number) => ranges.push([start, count]),
  };
  const street = { card: {}, thin: [tile], whole: [], lones: [] };
  const dress = Object.assign(Object.create(Dress.prototype) as object, {
    air: { hours: { shade: own?.shade ?? null } }, all: new Map([['stalls', street]]),
  }) as unknown as Dress;
  dress.casts(day.shade);
  if (own) expect(own.shade.around).toBe(day.shade.around);
  day.shade.around!(true); day.shade.around!(false);
  tile.out = true;
  day.shade.around!(true); day.shade.around!(false);
  expect(ranges).toEqual([[108, 72], [0, 108], [108, 72], [0, 0]]);
});

test("the two directional maps share the city's depth material and keep separate cameras", () => {
  const day = new THREE.DirectionalLight(), district = new THREE.DirectionalLight();
  const city = new ShadeInTurns(day), street = new ShadeInTurns(district);
  const dress = Object.assign(Object.create(Dress.prototype) as object, {
    air: { hours: { shade: street } },
  }) as unknown as Dress;
  dress.casts(city);
  expect(day.shadow).not.toBe(district.shadow);
  expect(day.shadow.camera).not.toBe(district.shadow.camera);
  const material = city.getShadowMaterial();
  expect(street.getShadowMaterial()).toBe(material);
  let releases = 0;
  material.addEventListener('dispose', () => { releases++; });
  street.dispose();
  expect(releases).toBe(0);
  city.dispose();
  expect(releases).toBe(1);
});

test.each([false, true])('new walls refresh an enabled map while the player is still (district map %s)', district => {
  const day = new THREE.DirectionalLight(), street = new THREE.DirectionalLight();
  const city = new ShadeInTurns(day), shade = district ? new ShadeInTurns(street) : null;
  day.castShadow = true;
  street.castShadow = district;
  // A disabled district map is never drawn and can stay marked forever.
  street.shadow.needsUpdate = !district;
  let count = 16;
  const dress = Object.assign(Object.create(Dress.prototype) as object, {
    air: { hours: { sun: street, hour: { sun: [1, 1, 1] }, shade } },
    city: { cells: () => count },
    stale: new Stale(),
  }) as unknown as Dress;
  dress.casts(city);
  const active = district ? street : day, other = district ? day : street;
  active.shadow.needsUpdate = true;
  dress['refreshShadow'](0);
  active.shadow.needsUpdate = false;
  count++;
  dress['refreshShadow'](.1);
  expect(active.shadow.needsUpdate).toBe(false);
  dress['refreshShadow'](1.2);
  expect(active.shadow.needsUpdate).toBe(true);
  expect(other.shadow.needsUpdate).toBe(!district);
  active.shadow.needsUpdate = false;
  dress['refreshShadow'](1.2);
  expect(active.shadow.needsUpdate).toBe(false);
  // During streaming several more cells can arrive between two maps.
  count++;
  dress['refreshShadow'](1.3);
  expect(active.shadow.needsUpdate).toBe(district);
  if (!district) {
    count++;
    dress['refreshShadow'](.5);
    dress['refreshShadow'](.25);
    expect(active.shadow.needsUpdate).toBe(false);
    dress['refreshShadow'](.5);
    expect(active.shadow.needsUpdate).toBe(true);
  }
  shade?.dispose();
  city.dispose();
});

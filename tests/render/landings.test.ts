import { expect, it } from 'vitest';
import * as T from 'three/webgpu';
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { unpackProp, type Site } from '../../src/cityscape/foundry';
import { ALTAR, STOOL } from '../../src/cityscape/landings';
import { DRAIN, DRIP_TIME, TAP, runnel } from '../../src/cityscape/standpipe';
import { TOWER } from '../../src/places/stack/steps';

function box(name: string, [x,y,z,yaw,scale=1]: Site) {
  const zip = readFileSync(new URL('../../src/cityscape/foundry/steps-' + name + '.ndp', import.meta.url));
  const { geometry } = unpackProp(Uint8Array.from(gunzipSync(zip)).buffer);
  geometry.scale(scale,scale,scale).rotateY(yaw).translate(x,y,z);
  geometry.computeBoundingBox();
  const b = geometry.boundingBox!;
  geometry.dispose();
  return b;
}

it('fits the stool under the two red drawers and keeps the apron facing the street', () => {
  const b = box('seat',STOOL);
  expect(b.min.y).toBeCloseTo(.03);
  expect(b.max.y).toBeLessThan(.593);
  expect(Math.max(-85.94-b.min.x,b.max.x+85.94)).toBeLessThan(.896);
  expect(b.min.z).toBeGreaterThan(87);
  expect(Math.cos(STOOL[3])).toBeLessThan(-.9);
});

it('keeps both altar legs on one landing between the stair flights', () => {
  const b = box('altar',ALTAR);
  expect(b.min.y).toBeCloseTo(-4.5);
  expect(b.min.x).toBeGreaterThan(-50);
  expect(b.max.x).toBeLessThan(-42);
  expect(b.min.z).toBeGreaterThan(83);
  expect(b.max.z).toBeLessThan(83.917-.251);
});

it('keeps the outlet on the water tower and the accelerating stream over the drain', () => {
  const b = box('spout',TAP);
  const [x,z] = TOWER[2];
  expect(b.min.x).toBeGreaterThan(x-.1595);
  expect(b.max.x).toBeLessThan(x+.1595);
  expect(b.min.z).toBeLessThan(z+.145);
  expect(b.min.y).toBeGreaterThan(-20+.781);
  const [start,mid,end] = [0,.5,1].map(f => runnel(f*DRIP_TIME,new T.Vector3()));
  expect(b.containsPoint(start)).toBe(true);
  expect(start.y-mid.y).toBeLessThan(mid.y-end.y);
  expect(end.x).toBeCloseTo(x,6);
  expect(end.z).toBeCloseTo(DRAIN,6);
  expect(end.y).toBeCloseTo(-20+.019,6);
});

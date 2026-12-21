import { it, expect } from 'vitest';
import * as T from 'three/webgpu';
import { AwningDrain, drop, GRATE, TROUGH } from '../../src/cityscape/awning-drain';
import { Geo } from '../../src/look/geo';
import { BEAT, FALL, OUTLET, PavingWater } from '../../src/look/runoff';
import { COVERED_ROAD, shopApron } from '../../src/look/street-plan';
import { SQUARE_Y } from '../../src/ground/atlas';

it('discharges under the awning strainer onto a real paving joint leading to the grate', () => {
  const { x, y, z, run, floor } = OUTLET;
  const shop = COVERED_ROAD.shops.find(s => s.id === 'noodles')!;
  expect(Math.abs(z-(shop.wall+shopApron(shop.id)))).toBeLessThan(.19);
  expect(Math.abs(TROUGH[0]-shop.x)+.73).toBeLessThan(shop.width/2);
  expect(TROUGH[0]+.54).toBeCloseTo(x,6);
  expect(TROUGH[2]).toBe(z);
  expect(drop(0)).toBe(y);
  expect(drop(BEAT)).toBeCloseTo(y-(y-floor)/4,6);
  expect(drop(FALL)).toBeCloseTo(floor,6);
  expect(z/.6).toBeCloseTo(Math.round(z/.6),6);
  expect(GRATE[2]).toBe(z);
  expect(GRATE[0]-x).toBeCloseTo(run,6);
  expect(GRATE[1]+.053-floor).toBeCloseTo(.021,6);
});

it('uses one near shower draw and the same impact clock as the reflected light', () => {
  const room = new T.Group(), water = new PavingWater();
  const drain = new AwningDrain(room,new T.MeshBasicMaterial(),new Geo(),[],8);
  const drops = room.getObjectByName('Under the strainer') as T.InstancedMesh;
  const here = { ...OUTLET };
  drain.update(here,0,0,water);
  expect(drops.visible).toBe(false);
  drain.update(here,BEAT*2.5,1,water);
  expect(drops.visible).toBe(true);
  expect(drops.count).toBeGreaterThan(2);
  expect(water.gutter.x).toBe(1);
  expect(water.gutter.y).toBeCloseTo(.5,6);
  const m = new T.Matrix4();
  drops.getMatrixAt(0,m);
  expect(m.elements[13]).toBeCloseTo(drop(BEAT*.5),5);
  drain.update({ ...here, y: 15 },BEAT*3,1,water);
  expect(drops.visible).toBe(false);
});

it('records a real transition under the moving boot, including its level, then settles while still', () => {
  const water = new PavingWater(), sole = .067;
  const feet = {
    L: { x: 7, y: SQUARE_Y+sole, z: 3, planted: true },
    R: { x: 9, y: SQUARE_Y+sole+8, z: 4, planted: false },
  };
  const tick = (t: number, active = true) => water.step(t,feet,sole,active);
  tick(0);
  expect(water.boot.w).toBe(1);
  feet.R.planted = true;
  tick(.13);
  expect(water.boot.toArray()).toEqual([9,SQUARE_Y+8,4,0]);
  tick(.29);
  expect(water.boot.w).toBeGreaterThan(0);
  tick(.45,false);
  expect(water.boot.w).toBeLessThan(1);
  tick(.63,false);
  tick(.65);
  expect(water.boot.w).toBe(1);
  feet.L.planted = false;
  tick(.73);
  feet.L.planted = true;
  tick(.87);
  expect(water.boot.toArray()).toEqual([7,SQUARE_Y,3,0]);
  tick(4);
  expect(water.boot.w).toBe(1);
  tick(0);
  expect(water.boot.w).toBe(1);
});

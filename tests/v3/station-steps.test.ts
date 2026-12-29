import { existsSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { film, loadCity, type Scene } from '../../tools/v3/edges-city';
import { Walk, at, type Point } from '../../tools/v3/edges-walk';
import { all } from '../zone/follows';

const lines = [11.5,12,12.5];
const entry = (z: number): Point[] => [[186.87,250.13,z],[191.72,251.43,z]];

test.each(lines)('East Cliff front steps at z=%s avoid the luggage yard in both directions',z=>{
  for (const [a,b] of [entry(z),entry(z).reverse()]) {
    const path = all.path(at(a!),at(b!),2500,true);
    expect(path?.length).toBeGreaterThan(0);
    for(const q of path!) {
      expect(Math.abs(q.z-z)).toBeLessThan(.76);
      expect(q.x).toBeLessThan(192.5);
      expect(q.drop).toBeFalsy();
    }
  }
});

describe.runIf(existsSync(film))('the actual steps below East Cliff station',()=>{
  let scene: Scene;
  beforeAll(async()=>{scene=await (await loadCity())({x:190,y:250.12,z:12},33);},90000);
  afterAll(()=>scene?.place.phys.world.free());

  function follow(path: Point[]) {
    const walk=new Walk(scene,at(path[0]!),false);
    try {
      walk.stand();
      for(const point of path.slice(1)) expect(walk.go(point,.15,5),point.join(',')).toBe(true);
      expect(walk.safe && walk.h.grounded).toBe(true);
    } finally { walk.end(); }
  }

  test.each(lines)('walk up and down the granite at z=%s',z=>{
    follow(entry(z));
    follow(entry(z).reverse());
  });

  test('the shadow points around the column to the porters’ stair',()=>{
    const way: Point[]=[[182.094,250.17,13.488],[187.8,250.25,11.7],[189.89,251.4,12.02],
      [191.34,251.4,12.32],[192.3,251.4,12.887],[194.686,251.4,12.92],
      [195.86,251.4,11.85],[197.3,251.4,11.96]];
    follow(way);
    follow(way.reverse());
  });

  const launch: Point[]=[[187.3,250.06,23.2],[183,250.17,22.1],[185.54,250.17,23.83]];
  for (const point of launch) test('a real hook from '+point.join(',')+' reaches the punch, lookout and find',()=>{
    const walk=new Walk(scene,at(point),false);
    try {
      walk.stand();
      expect(walk.line('city/188.6_260.93_19.7')).toBe(true);
      walk.stand(81);
      expect(walk.h.grounded).toBe(true);
      expect(walk.pos.y).toBeCloseTo(259.6,1);
      for(const p of [[187.76,259.62,18.73],[188.2,259.62,16.4],[188.4,259.62,10]] as const)
        expect(walk.go(p,.18,5)).toBe(true);
      expect(walk.safe).toBe(true);
    } finally { walk.end(); }
  });
});

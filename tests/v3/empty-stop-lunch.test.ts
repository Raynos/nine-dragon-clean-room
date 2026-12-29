import { Matrix4, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { lunchHours, onTheLine } from '../../src/districts/kitchen-line/empty-stop-clock';
import { KitchenRail } from '../../src/districts/kitchen-line/empty-stop-rail';
import { movers } from '../../src/districts/lunch-line/moving';
import { LINE, Y } from '../../src/districts/lunch-line/where';

test('a train tips the full carriers in advance, stopped trains and empty night runs leave them level', () => {
  const hero={}, rail=new KitchenRail(), train=rail.attend(hero);
  let h=12;
  const old=lunchHours(hero,()=>0), current=lunchHours(hero,()=>h);
  old();
  const wind=()=>onTheLine(hero,LINE.x);
  try {
    expect(wind()).toBe(0);
    rail.put(5);
    expect(rail.x(0)).toBeLessThan(LINE.x);
    expect(wind()).toBeGreaterThan(0);
    const active=wind();
    expect(onTheLine({},LINE.x)).toBe(0);
    h=21.75;
    expect(wind()).toBeCloseTo(active/2);
    h=23;
    expect(wind()).toBe(0);
    h=4;
    expect(wind()).toBe(0);
    h=8;
    expect(wind()).toBe(active);
    rail.put(0);
    rail.signal('call');
    for(let i=0;i<2400 && !rail.open;i++) rail.step(1/60);
    expect(rail.open).toBeGreaterThan(0);
    expect(wind()).toBe(0);
    rail.step(24);
    expect(wind()).toBeGreaterThan(0);
    current();
    expect(wind()).toBe(0);
  } finally { current(); train.stop(); }
});

test('all 24 hooks keep their cable positions and the tilted loads miss the pulley on both runs', () => {
  let pressure=0;
  const normal=movers(), loaded=movers(()=>pressure);
  expect(loaded.length).toBe(5);
  expect(loaded.map(q=>q.shape.triangles)).toEqual(normal.map(q=>q.shape.triangles));
  const a=new Matrix4(), b=new Matrix4(), v=new Vector3();
  for(const [i,q] of loaded.entries()) {
    const g=q.shape.build();
    try {
      const points=g.getAttribute('position');
      for(pressure of [1,0,-1]) for(const t of [0,.51,1.46,3.5,9.99,17,28.43]) {
        normal[i]!.at(t,a);
        q.at(t,b);
        if(i>=3 || !pressure) {
          expect(a.equals(b)).toBe(true);
          continue;
        }
        expect(b.elements[1]).toBeLessThan(-.07);
        for(let k=0;k<8;k++) {
          const z=-k*3*LINE.every;
          expect(v.set(0,0,z).applyMatrix4(a).distanceTo(new Vector3(0,0,z).applyMatrix4(b))).toBeLessThan(1e-6);
        }
        let low=Infinity, inward=-Infinity;
        for(let j=0;j<points.count;j++) {
          v.fromBufferAttribute(points,j).applyMatrix4(b);
          low=Math.min(low,v.y-Y);
          // The clamp that actually goes over the pulley is above the food.
          if(v.y<Y+LINE.up-.30) inward=Math.max(inward,v.x-LINE.x);
        }
        expect(low).toBeGreaterThan(2.9);
        expect(inward).toBeLessThan(-.11);
      }
    } finally { g.dispose(); }
  }
});

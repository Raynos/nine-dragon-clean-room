import { Box3, Ray, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { Paving } from '../../src/look/paving';
import { CoveredWalls } from '../../src/look/covered-walls';
import { COVERED_ROAD, STREET_DOORS } from '../../src/look/street-plan';
import { SQUARE_Y as Y } from '../../src/ground/atlas';

function target(x: number,y: number,z: number,r = .15) {
  return new Box3(new Vector3(x-r,Y+y-r,z-r),new Vector3(x+r,Y+y+r,z+r));
}

it('leaves the shops, doorways, train bore and the stair landing open', () => {
  const screen = new CoveredWalls(Y);
  for (const { x0,x1,z } of STREET_DOORS) {
    const x = (x0+x1)*.5, sign = z < -28 ? -1 : 1;
    const eye = { x,y:Y+1.5,z:-28.5 };
    expect(screen.view(eye,.1)!.hidden(target(x,1.5,z+sign*13))).toBe(false);
    expect(screen.hidden(target(x,1.5,z+sign*13,3))).toBe(false);
  }
  const noodle = { x:-104, y:Y+1.5, z:-28.5 };
  const front = screen.view(noodle,.1)!;
  expect(front.hidden(target(-104,1.5,-34.2))).toBe(false);
  expect(front.hidden(target(-104,1.5,-42))).toBe(true);
  expect(front.hidden(target(-104,1.5,-37,1.8))).toBe(false);
  expect(screen.view({ x:-82,y:Y+11.5,z:-28.5 },.1)!.hidden(target(-82,11.5,-46))).toBe(false);
  expect(screen.view({ x:-96,y:Y+5,z:-28.5 },.1)!.hidden(target(-96,5,-34))).toBe(false);
  expect(screen.view({ ...noodle, y:Y+24 },.1)).toBeUndefined();
  expect(screen.hidden(target(-104,1.5,-42))).toBe(false);
});

// Independently cast rays against the actual opaque boxes cut by the road
// builder. The same wall must intercept all corners before the target.
it('can justify each rejected box with one physical wall from either end of the street', () => {
  const solids = COVERED_ROAD.boxes.filter(p => ['wall','shop','deck','soffit'].includes(p.kind)).map(p =>
    new Box3(new Vector3(p.x-p.hx,Y+p.y-p.hy,p.z-p.hz),new Vector3(p.x+p.hx,Y+p.y+p.hy,p.z+p.hz)));
  const wall = new CoveredWalls(Y), ray = new Ray(), hit = new Vector3();
  let total = 0;
  for (const [x,y,z] of [[-106,1.6,-29],[-55,1.7,-26],[-98,5,-26],[-91,9.2,-31],[-82,12,-28]]) {
    const eye = ray.origin.set(x,Y+y,z);
    wall.view(eye,.1);
    for (let k=1;k<620;k++) {
      const block = target(x+47*Math.sin(k*1.17),y+16*Math.sin(k*7.53),z+33*Math.cos(k*9.17),.26+(k%6)*.65);
      if (!wall.hidden(block)) continue;
      total++;
      const covered = solids.some(solid => {
        for (let i=0;i<8;i++) {
          const v = ray.direction.set((i&1?block.min:block.max).x,(i&2?block.min:block.max).y,(i&4?block.min:block.max).z).sub(eye);
          const distance = v.length();
          v.normalize();
          if (!ray.intersectBox(solid,hit) || eye.distanceTo(hit)>=distance) return false;
        }
        return true;
      });
      expect(covered).toBe(true);
    }
  }
  expect(total).toBeGreaterThan(200);
});

it('only hides lower fixtures through panels in the rendered paving, leaving the gap clear', () => {
  const paving = new Paving([{ parts: [-82,-61].map(x => ({
    x,y:Y-.2,z:-28.5,hx:8,hy:.2,hz:4.5, shade:'floor' as const,
  })) }],Y);
  const screen = new CoveredWalls(Y,paving.panels);
  const eye = { x:-82, y:Y+1.63, z:-28.5 };
  screen.view(eye,.1);
  expect(screen.hidden(target(0,-24,-18))).toBe(true);
  expect(screen.hidden(target(-68,0,-28.5))).toBe(false);
  screen.view({ ...eye,x:-71.5 },.1);
  expect(screen.hidden(target(-71.5,-24,-28.5))).toBe(false);
  screen.view({ ...eye,y:Y+.12 },.1);
  expect(screen.hidden(target(0,-24,-28.5))).toBe(false);
});

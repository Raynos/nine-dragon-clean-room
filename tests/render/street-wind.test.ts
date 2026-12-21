import { BufferAttribute } from 'three/webgpu';
import { expect, it } from 'vitest';
import { awningDrop } from '../../src/core/canvas-roof';
import { BLUE_TOWEL as T, COVERED_ROAD, shopApron } from '../../src/look/street-plan';
import { breeze, streetWind } from '../../src/look/street-wind';

it('carries one gust from the laundry to the window and leaves a quiet interval', () => {
  const first = (x:number) => {
    for(let i=0;i<180;i++) if (breeze(i/10,x)>.5) return i/10;
    throw Error('no gust');
  };
  expect(first(T.x)-first(-103.4)).toBeCloseTo(1.6,1);
  for (let x=-110;x<-55;x++) for (const t of [13,14,15,16,17]) expect(breeze(t,x)).toBe(0);
});

it.each([true,false])('moves only the hanging fabric and restores the exact pose in a lull (phone %s)', phone=>{
  const s=COVERED_ROAD.shops.find(s=>s.id==='mei')!;
  const y=250+s.y+3.16+awningDrop(0,1), z=s.wall+shopApron(s.id)+.036;
  const row=[T.x,250+T.y-.635,T.z];
  const a=new Float32Array([
    -12,0,0,
    T.x,250+T.y+.696,T.z,...row,...row,
    s.x,y,z-.016, s.x,y-.16,z, s.x,y-.16,z-.17,
    12,0,0,
  ]);
  const attr=new BufferAttribute(a,3);
  const update=streetWind(attr,1,[{end:3},{end:6,shop:s}],250,phone);
  const rest=a.slice(), eye={x:-96,y:256,z:-28};
  update(5,{...eye,x:60});
  expect(a).toEqual(rest);
  update(5,eye);
  expect(a.slice(0,6)).toEqual(rest.slice(0,6));
  expect(a.slice(6,9)).toEqual(a.slice(9,12));
  expect(a[6]).toBeGreaterThan(rest[6]+.065);
  expect(a[7]).toBeGreaterThan(rest[7]);
  expect(a.slice(12,15)).toEqual(rest.slice(12,15));
  expect(a[17]).toBeGreaterThan(z+.015);
  expect(Math.hypot(a[17]-z,a[16]-y)).toBeCloseTo(.16,4);
  expect(a.slice(18)).toEqual(rest.slice(18));
  expect(attr.updateRanges).toEqual([{start:3,count:18}]);
  update(15,eye);
  expect(a).toEqual(rest);
  const version=attr.version;
  update(16,eye);
  expect(attr.version).toBe(version);
});

import { expect, test } from 'vitest';
import { line } from '../../src/rides/city-train';
import { OPENING } from '../../src/districts/kite-lift/where';
import { on } from '../../src/districts/station-road/things';
import { zone } from '../../src/districts/station-road/zone';
import { bell, ties } from '../../src/zone/neighbourhood/station-road/pinwheel';

test('each post carries the wheel up to the break, none over the Kite Lift opening',()=>{
  expect(ties).toHaveLength(9);
  for(const [i,q] of ties.entries()){
    expect(Math.abs(q.at[2]-OPENING[0])).toBeGreaterThan(OPENING[1]+.19);
    expect(i?ties[i-1]!.at[2]-q.at[2]:0).toBeLessThan(5.5);
  }
});

test('the rail passes the whole sweep of the patrol with room for a thumb error',()=>{
  const patrol=zone.camps.find(q=>q.id==='station-road.patrol')!;
  const {by,notices}=patrol.walks!;
  const gap=(x:number,z:number)=>{
    let nearest=Infinity;
    for(const {at} of patrol.bands[0]!){
      const dx=x-at.x,dz=z-at.z;
      const t=Math.min(1,Math.max(0,(dx*by.x+dz*by.z)/(by.x*by.x+by.z*by.z)));
      nearest=Math.min(nearest,Math.hypot(dx-t*by.x,dz-t*by.z));
    }
    return nearest-notices;
  };
  expect(gap(194.3,50.9)).toBeLessThan(0); // original shortcut triggered a fight
  let closest=Infinity;
  const path=[25,16,7,.2].map(a=>on(a,-2.9).at);
  for(let i=1;i<path.length;i++){
    const [x,,z]=path[i-1]!,[u,,v]=path[i]!;
    for(let j=0;j<=120;j++)closest=Math.min(closest,gap(x+(u-x)*j/120,z+(v-z)*j/120));
  }
  expect(closest).toBeGreaterThan(.25);
});

test('the two wheels answer in sequence by day, never during the 6:10',()=>{
  const previous={...line};
  try{
    line.taken=line.wanted=false;
    expect(bell(1.4,9)).toBeCloseTo(1);
    expect(bell(1.4,9,1.9)).toBe(0);
    expect(bell(1.4+29,9)).toBeCloseTo(1);
    expect(bell(1.4,2)).toBe(0);
    line.taken=true;
    expect(bell(1.4,9)).toBe(0);
    line.taken=false;line.wanted=true;
    expect(bell(1.4,9)).toBe(0);
  }finally{Object.assign(line,previous);}
});

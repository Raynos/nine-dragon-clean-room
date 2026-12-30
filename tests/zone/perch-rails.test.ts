import { expect, it } from 'vitest';
import { WIRES } from '../../src/districts/bird-market/cages';
import { RIM, Y, rim } from '../../src/districts/bird-market/where';
import { LIP, ROAD } from '../../src/districts/engine-row/where';
import { drop } from '../../src/districts/station-road/drop';
import { Loft } from '../../src/zone/roosts/flight';
import { roosts } from '../../src/zone/roosts/sites';

it('keeps every Sparrow Town foot on the curved rail and off the taller post caps',()=>{
  const roost=roosts.find(s=>s.name==='bird-market')!;
  const pieces=drop(RIM.slice(1).map(([x,z],i)=>[...RIM[i]!,x,z] as const),[],[],Y).PIECES;
  // Catalogue railing rises 1093 mm above the kerb at its top bar.
  for(const {foot:p} of new Loft(roost).birds) {
    // The guide poles are just inside this rail. Keep a free sightline
    // from the path and room for either wing on the way to his palm.
    expect(Math.min(...WIRES.map(([z])=>Math.abs(z-p.z)))).toBeGreaterThan(.58);
    expect(p.x).toBeCloseTo(rim(p.z)-.12,2);
    const piece=pieces.find(({at:[x,,z],wide})=>Math.hypot(p.x-x,p.z-z)<wide/2-.077);
    expect(piece).toBeDefined();
    expect(p.y).toBeCloseTo(piece!.at[1]+.1+1.093,3);
  }
});

it('keeps every Engine Row foot on the top pipe beside the first house',()=>{
  const roost=roosts.find(s=>s.name==='engine-row')!;
  const [a,b]=LIP[0]!;
  for(const {foot:p} of new Loft(roost).birds) {
    const along=(p.z-a![1])/(b![1]-a![1]);
    expect(along).toBeGreaterThan(0);
    expect(along).toBeLessThan(1);
    expect(p.x).toBeCloseTo(a![0]+along*(b![0]-a![0])+.09,2);
    expect(p.y).toBeCloseTo(ROAD+.04+1.12+.042,3);
  }
});

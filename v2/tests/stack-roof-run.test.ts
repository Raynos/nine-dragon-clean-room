import { expect, it } from 'vitest';
import { roofRun } from '../src/cityscape/roof-run';
import { StackCity } from '../src/ground/stack';
import { Geo } from '../src/look/geo';
import type { Look } from '../src/look';

function look(phone:boolean) {
  return {tier:{name:phone?'phone':'desktop'},lamp(){}} as unknown as Look;
}

function clear(g:Geo, name:string, x0:number,x1:number, y0:number,y1:number, z0:number,z1:number) {
  const {idx,pos:p}=g;
  for (let i=0;i<idx.length;i+=3) {
    const a=idx[i]*3, b=idx[i+1]*3, c=idx[i+2]*3;
    if (Math.max(p[a],p[b],p[c])<x0 || Math.min(p[a],p[b],p[c])>x1 ||
        Math.max(p[a+1],p[b+1],p[c+1])<y0 || Math.min(p[a+1],p[b+1],p[c+1])>y1 ||
        Math.max(p[a+2],p[b+2],p[c+2])<z0 || Math.min(p[a+2],p[b+2],p[c+2])>z1) continue;
    throw new Error(`${name} blocked near (${p[a]},${p[a+1]},${p[a+2]})`);
  }
}

it('fits the service backs to the roof walk, leaving a reveal around the changing public broadcast', () => {
  const {parts,walls} = new StackCity().builds.get('dragon-gate-square')!;
  for(const phone of [true,false]) {
    const g=new Geo();
    roofRun(g,look(phone),{parts,walls});
    expect(g.pos.every(Number.isFinite)).toBe(true);
    expect(g.triangleCount).toBeGreaterThan(2000);
    clear(g,'escape path',-72,-8,261.9,268,-62,-54);
    clear(g,'ascent to the loft',-72,-68,261.9,268,-54,-38);
    clear(g,'pigeon walk',-72,-60,264,269.5,-38,-28);
    clear(g,'Shan’s third sash',-74,-71.16,267.4,274.03,-37.1,-34.29);
    clear(g,'television',-21.32,-16.68,264.01,266.86,-48,-45.75);
  }
});

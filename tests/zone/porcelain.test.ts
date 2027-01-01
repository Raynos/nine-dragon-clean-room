import { expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { porcelain } from '../../src/zone/shops/porcelain';

it('closes the underside, paints across the seam and holds the level of the tea',()=>{
  const cup=porcelain();
  const p=cup.getAttribute('position'), c=cup.getAttribute('color');
  const rows=cup.parameters.points.length;
  expect(c.count).toBe(p.count);
  expect(cup.index!.count/3).toBeLessThan(4800);
  expect(p.getZ(0)).toBeCloseTo(0,6);
  expect(p.getY(0)).toBeGreaterThan(.002);
  expect(p.getY(rows-1)).toBeCloseTo(.026,6);
  let foot=0, painted=0;
  for(let i=0;i<rows;i++){
    const first=new Vector3().fromBufferAttribute(c,i);
    const last=new Vector3().fromBufferAttribute(c,p.count-rows+i);
    expect(first.distanceTo(last)).toBeLessThan(.00001);
    const r=Math.hypot(p.getX(i),p.getZ(i));
    const h=p.getY(i);
    if(h<1e-6 && r>.021)foot++;
    if(h>.02 && first.z>first.x*2)painted++;
    if(i>=rows-6)expect(h).toBeCloseTo(Math.max(.026+.16*r,2*r-.066),6);
  }
  expect(foot).toBeGreaterThanOrEqual(2);
  expect(painted).toBeGreaterThan(1);
  cup.dispose();
});

import { expect, it } from 'vitest';
import { Bits } from '../../src/look/fx';

const hit={x:1.75, y:1.17, z:-3.3};
function read(bits:Bits) {
  const matrix=bits.mesh.instanceMatrix.array;
  return Array.from({length:bits.mesh.count},(_,i)=>{
    const offset=i*16;
    const x=matrix[offset+12]-hit.x, y=matrix[offset+13]-hit.y, z=matrix[offset+14]-hit.z;
    return {x,y,z,d:Math.hypot(x,y,z)};
  });
}

it('opens two slim sweeps at the actual contact and turns them with the defender', () => {
  const a=new Bits(), b=new Bits();
  a.parry(hit,0,true);
  b.parry(hit,Math.PI/2,true);
  a.update(.08); b.update(.08);
  const front=read(a), side=read(b);
  expect(front.length).toBe(20);
  for(const [i,v] of front.entries()) {
    expect(v.d).toBeGreaterThan(.48);
    expect(v.d).toBeLessThan(.9);
    expect(side[i].x).toBeCloseTo(v.z,4);
    expect(side[i].y).toBeCloseTo(v.y,4);
    expect(side[i].z).toBeCloseTo(-v.x,4);
    expect(v.x+front[(i+10)%20].x).toBeCloseTo(0,4);
    expect(v.y+front[(i+10)%20].y).toBeCloseTo(0,4);
  }
  a.update(.11);
  expect(a.mesh.count).toBe(1);
  expect(a.mesh.instanceMatrix.array[0]).toBe(0);
});

it('keeps the precise signal visible when paper and sparks have used the whole buffer', () => {
  const fx=new Bits(32), buffer=fx.mesh.instanceMatrix.array;
  fx.paper(hit,0,1,96);
  fx.update(.2);
  fx.parry(hit,0,false);
  fx.sparks(hit,0,1,99);
  fx.update(.06);
  expect(fx.mesh.count).toBe(32);
  const colour=fx.mesh.geometry.getAttribute('aTint');
  expect(read(fx).filter((_,i)=>colour.getY(i)>colour.getX(i))).toHaveLength(20);
  for (let i=0;i<20;i++) fx.update(.1);
  expect(fx.mesh.instanceMatrix.array).toBe(buffer);
  expect(fx.mesh.count).toBe(1);
  expect(buffer.every(Number.isFinite)).toBe(true);
});

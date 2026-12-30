import { expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { Drift } from '../../src/zone/roosts/drift';
import { Loft } from '../../src/zone/roosts/flight';
import { roosts } from '../../src/zone/roosts/sites';
import { LoftView } from '../../src/zone/roosts/view';

const site=roosts[0]!, street=site.at.y-1.17;
const player={x:-10.3,y:street,z:112};
const floor=(at:{y:number},d:number)=>at.y-d<=street ? street : null;

function scatter() {
  const loft=new Loft(site), loose=new Drift();
  const start=loft.tick(1/60,{at:{...player,y:site.at.y},speed:5,alarm:0})!;
  loose.start(start,loft.birds);
  return {loft,loose};
}

it('sheds down towards the walkway during the stroke, lifting it in a boot wake only when dry',()=>{
  for(const wet of [0,1]) {
    const {loose}=scatter(), tip=loose.plumes[0]!;
    const next=(speed=0,here=player)=>loose.tick(1/60,here,speed,wet,floor);
    for(let i=0;i<8;i++) next();
    expect(tip.scale).toBe(0);
    let peak=0;
    for(let i=0;i<321;i++) { next(); peak=Math.max(peak,tip.at.y); }
    expect(peak).toBeGreaterThan(site.at.y+.22);
    expect(loose.plumes.every(p=>p.down && p.at.x < site.at.x-.27)).toBe(true);
    expect(tip.at.y).toBeCloseTo(street+.005);
    const v={...tip.at};
    for(let i=0;i<18;i++) next(4,{...v,z:v.z-.12});
    if(wet) expect(tip.at).toEqual(v);
    else {
      expect(tip.at.y).toBeGreaterThan(street+.05);
      expect(tip.at.z).toBeGreaterThan(v.z+.2);
    }
    for(let i=0;i<1200;i++) next();
    expect(loose.live).toBe(false);
    expect(tip.scale).toBe(0);
  }
});

it('uses the existing bird draw and keeps the full flight inside its culling bound',()=>{
  const {loft,loose}=scatter();
  const view=new LoftView(loft.birds,site.at,loose);
  const g=view.mesh.geometry, p=g.getAttribute('position');
  const normal=g.getAttribute('normal');
  const v=new Vector3(), extra=g.index!.count;
  expect(g.groups).toHaveLength(0);
  for(let i=0;i<246;i++) {
    loose.tick(1/60,player,0,0,floor);
    if(i%21) continue;
    view.draw(true);
    expect(g.drawRange.count).toBe(extra);
    for(let j=0;j<72;j++){
      expect(g.boundingSphere!.containsPoint(v.fromBufferAttribute(p,j))).toBe(true);
      expect(v.fromBufferAttribute(normal,j).length()).toBeGreaterThan(.96);
    }
  }
  for(let i=0;i<1150;i++) loose.tick(1/60,player,0,0,floor);
  view.draw();
  expect(g.drawRange.start).toBeGreaterThan(0);
  expect(g.drawRange.count).toBeGreaterThan(extra-400);
  expect(g.drawRange.count+g.drawRange.start).toBe(extra);
  expect(g.index!.getX(g.drawRange.start)).toBeGreaterThanOrEqual(72);
  view.end();
});

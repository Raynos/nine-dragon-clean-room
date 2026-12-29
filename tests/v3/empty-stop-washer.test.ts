import { Scene, type Mesh } from 'three/webgpu';
import { expect, test } from 'vitest';
import { FOOT } from '../../src/districts/kitchen-line/card';
import { STANDS } from '../../src/districts/kitchen-line/where';
import { KITCHEN_STREET } from '../../src/look/catalogue/kitchen-street';
import { LIDS, WINDOWS } from '../../src/zone/neighbourhood/kitchen-line/jobs';
import { kitchens } from '../../src/zone/neighbourhood/kitchen-line/pier';
import { EMPTY } from '../../src/zone/neighbourhood/kitchen-line/supper';
import { slide, washer } from '../../src/zone/neighbourhood/kitchen-line/washer';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import type { Zone } from '../../src/zone/open';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

test('from edge to edge the bowl runs between the actual steamers and the stove',()=>{
  const stall=STANDS[3]!, face=stall.turn*Math.PI/180;
  const left=-stall.wide/4+KITCHEN_STREET.steamers.size[0]/2;
  const right=stall.wide/4-KITCHEN_STREET['noodle-stove'].size[0]/2;
  for(let i=0;i<=300;i++) {
    const p=slide(i/100), dx=p.x-stall.x, dz=p.z-stall.z;
    const a=dx*Math.cos(face)-dz*Math.sin(face), out=dx*Math.sin(face)+dz*Math.cos(face);
    expect(a-.161).toBeGreaterThan(left);
    expect(a+.161).toBeLessThan(right);
    expect(p.y-.078-FOOT).toBeCloseTo(.74+.312);
    expect(out-.139).toBeGreaterThan(.01);
    expect(out+.139).toBeLessThan(.938);
    if(i!==200) expect(out).toBeGreaterThan(.184);
    else expect(out).toBeCloseTo(.184);
  }
});

test('one set of lids, a sliding bowl, then the current punched order, with no residual load',()=>{
  const visit=new SaveShelf().visit(), life=streetLife(visit), scene=new Scene();
  let near=true;
  const street=new Scenery({visit,game:{scene,hero:{}},near:()=>near} as unknown as Zone,life);
  const seen=(id:string)=>scene.getObjectByName('kitchen/'+id)!.visible;
  const marks=()=>[0,1,2].filter(i=>seen('washer mark '+i));
  try {
    washer(street);
    let shapes=0,triangles=0;
    scene.traverse(o=>{
      const m=o as Mesh;
      if(!m.isMesh) return;
      expect(Array.from(m.geometry.getAttribute('position').array).every(Number.isFinite)).toBe(true);
      triangles+=m.geometry.index!.count/3;
      shapes++;
    });
    console.log({shapes,triangles});
    expect(triangles).toBeGreaterThan(500);
    expect(triangles).toBeLessThan(4000);
    kitchens(street);
    life.start(EMPTY,{step:'window',occurrence:1});
    street.draw();
    expect(seen('wet hooks')&&seen('covered pass')&&seen('lid 1')).toBe(true);
    expect(seen('three lids')).toBe(false);
    life.finish(EMPTY,1,{result:'won',choice:'table'});
    street.draw();
    expect(seen('covered pass')||seen('lid 1')).toBe(false);
    expect(seen('three lids')).toBe(true);
    life.start(LIDS,{step:'match-0',occurrence:1});
    street.draw();
    expect(seen('three lids')).toBe(false);
    expect(marks()).toEqual([]);
    life.finish(LIDS,1,{result:'won',choice:'three'});
    for(let n=1;n<=4;n++) {
      street.draw();
      expect(seen('lid 0')&&seen('lid 1')&&seen('lid 2')).toBe(true);
      expect(marks()).toEqual([(n-1)%3]);
      life.start(WINDOWS,{step:'pack',occurrence:n});
      street.draw();
      expect(marks()).toEqual([]);
      life.finish(WINDOWS,n,{result:'won',choice:'window'});
      street.draw();
      expect(marks()).toEqual([]);
      visit.city.clock.tick(481);
    }
    near=false;
    street.draw();
    expect(seen('wet hooks')||seen('yard runners')||marks().length>0).toBe(false);
  } finally { street.end(); }
  expect(scene.children).toHaveLength(0);
});

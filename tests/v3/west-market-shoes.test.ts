import { Scene } from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Zone } from '../../src/zone/open';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { SHOE } from '../../src/zone/neighbourhood/west-market/shoe';
import { shoes } from '../../src/zone/neighbourhood/west-market/shoes';
import { road, stops } from '../../src/zone/neighbourhood/west-market/stops';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

test('a single spare travels from the landing to the rack and stays under its split foot after Continue',async()=>{
  const shelf=new SaveShelf('after-mission-6'), visit=shelf.visit();
  const display=async(v:typeof visit)=>{
    const scene=new Scene(), life=streetLife(v);
    const street=new Scenery({game:{scene},visit:v,near:()=>true} as unknown as Zone, life);
    shoes(street);
    await street.ready();
    const find=(name:string)=>scene.getObjectByName('market/'+name)!;
    const spare=find('spare-shoe');
    return {life,street,find,spare};
  };
  const {life,street,find,spare}=await display(visit);
  for(const name of ['first-binding','second-binding','third-binding','shoe-seat','empty-rack'])
    expect(find(name).visible).toBe(true);
  const lookout=road(85.6,-10.6,16.6);
  expect(Math.hypot(stops.shoe.x-lookout.x,stops.shoe.z-lookout.z)).toBeGreaterThan(2.2);
  expect(spare.position.x).toBeCloseTo(stops.shoe.x);
  expect(spare.position.y).toBeCloseTo(266.6);
  expect(life.start(SHOE,{occurrence:1,step:'shoe'})).toBe(true);
  life.advance(SHOE,1,{step:'rack',load:'shoe'});
  street.draw();
  expect(spare.visible).toBe(false);
  life.advance(SHOE,1,{step:'seat',load:'wedge'});
  street.draw();
  expect(spare.visible).toBe(true);
  const foot=road(88.401,-11.938,16.55);
  expect(spare.position.x).toBeCloseTo(foot.x);
  expect(spare.position.z).toBeCloseTo(foot.z);
  life.finish(SHOE,1,{result:'won',choice:'together'});
  visit.keep();street.end();
  const back=await display(shelf.copy().visit());
  expect(back.spare.visible).toBe(true);
  expect(back.spare.position.x).toBeCloseTo(foot.x);
  expect(back.spare.position.z).toBeCloseTo(foot.z);
  back.street.end();
});

import { Box3,Scene,Vector3 } from 'three/webgpu';
import { expect,test } from 'vitest';
import { Shape } from '../../src/look/parts/shape';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { forks,slot } from '../../src/zone/neighbourhood/west-market/forks';
import { POLE } from '../../src/zone/neighbourhood/west-market/jobs';
import { origin,steps } from '../../src/zone/neighbourhood/west-market/landings';
import { turns } from '../../src/zone/neighbourhood/west-market/stops';
import { endOf,partner,pointAt,startOf } from '../../src/zone/neighbourhood/west-market/turns';
import type { Zone } from '../../src/zone/open';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

test('the grates and the parcels at the top stay clear of every worn board',()=>{
  for(const i of [0,1,3,5]){
    const p=slot(i),q=turns[i===0?0:i*2-1];
    const y=(p.x+203.28)*-.083+(p.z-185.35)*.9965;
    expect(y+.521).toBeLessThan(i===0?6.3-.57/2:5.531);
    expect(Math.hypot(q.x-p.x,q.z-p.z)).toBeGreaterThan(i===0?.62:1.16);
  }
});

test('the folded bench and rail repairs leave room for both shoulders on either end of the load',()=>{
  const shape=new Shape();steps(shape);
  const g=shape.build(),p=g.getAttribute('position');
  expect(g.index!.count/3).toBeLessThan(4000);
  const all=Array.from({length:p.count},(_,i)=>new Vector3().fromBufferAttribute(p,i).add(origin));
  // Keep taller marks off the swept lane at the stair and both bends.
  let close=Infinity;
  for(let leg=0;leg<6;leg++){
    for(let t=startOf(leg);t<endOf(leg);t+=.14){
      const h=pointAt(t);
      for(const at of [h,partner(leg,h,true),partner(leg,h,false)]){
        for(const q of all){
          if(q.y<at.y-.04 || q.y>at.y+2.03)continue;
          close=Math.min(close,(q.x-at.x)**2+(q.z-at.z)**2);
        }
      }
    }
  }
  expect(Math.sqrt(close)).toBeGreaterThan(.48);
  const range=new Box3().setFromPoints(all);
  expect(range.min.y).toBeLessThan(234);
  expect(range.min.y).toBeGreaterThan(233.4);
  expect(range.max.y).toBeGreaterThan(250);
  expect(range.max.y).toBeLessThan(251.1);
  g.dispose();
});

test('one merged stair remains visible after the carrier leaves, its catch flat again',async()=>{
  const visit=new SaveShelf('after-mission-6').visit(),life=streetLife(visit),scene=new Scene();
  const o={visit,game:{scene},near:()=>true} as unknown as Zone;
  const street=new Scenery(o,life);
  forks(street);await street.ready();
  const stair=scene.getObjectByName('market/six-turns')!,catchArm=scene.getObjectByName('market/turn-catch')!;
  expect(stair.visible).toBe(true);
  const down=catchArm.rotation.x;
  life.start(POLE,{occurrence:1,step:'lift2'});street.draw();
  expect(catchArm.rotation.x).toBeLessThan(down-1);
  expect(scene.getObjectByName('market/resting-shutter')!.visible).toBe(true);
  life.advance(POLE,1,{step:'lift3'});street.draw();
  expect(catchArm.rotation.x).toBe(down);
  life.finish(POLE,1,{result:'won',choice:'delivered'});street.draw();
  expect(catchArm.rotation.x).toBe(down);
  expect(stair.visible).toBe(true);
  expect(scene.getObjectByName('market/resting-shutter')!.visible).toBe(false);
  street.end();
  expect(scene.children).toHaveLength(0);
});

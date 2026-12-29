import { Group, Object3D, Scene, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { Carry } from '../../src/zone/neighbourhood/west-market/carry';
import { fellow } from '../../src/zone/neighbourhood/west-market/fellow';
import { forks } from '../../src/zone/neighbourhood/west-market/forks';
import { POLE, pole } from '../../src/zone/neighbourhood/west-market/jobs';
import { stops } from '../../src/zone/neighbourhood/west-market/stops';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { take, turn } from '../../src/zone/neighbourhood/work';
import type { Zone } from '../../src/zone/open';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

for (const who of ['upper','lower']) test('Chai holds one ' + who + ' job with the other end in the player’s hands',async()=>{
  const visit=new SaveShelf().visit(),life=streetLife(visit),scene=new Scene();
  const people:unknown[]=[];
  const hero={pos:{...stops.sling},grounded:true,people,room:()=>true,
    take(p:unknown){people.push(p);return true;},empty(){people.length=0;}};
  const sockets={gripL:new Object3D(),gripR:new Object3D()};
  const palm=new Vector3().copy(stops.sling);palm.y+=.94;
  sockets.gripL.position.copy(palm);sockets.gripL.position.x+=.21;
  sockets.gripR.position.copy(palm);sockets.gripR.position.x-=.21;
  const game={hero,scene,him:{group:new Group(),sockets},extras:new Set(),light:{}};
  const o={visit,game,calm:true,near:()=>true} as unknown as Zone;
  const s=new Scenery(o,life);
  life.start(POLE,{occurrence:1,step:'lift0',who});
  forks(s);
  const view=fellow(s);
  const find=(id:string)=>scene.getObjectByName('market/'+id)!;
  view.draw(0);
  await view.ready();
  await s.ready();
  view.draw(.016);
  expect(find('resting-shutter').visible).toBe(true);
  const carry=new Carry(o,life);
  const t=turn(life,pole,visit.city.clock.now)!;
  expect(carry.pick(pole,t)).toBe(true);
  expect(take(life,pole,t,0,visit.city.clock.now)?.changed).toBe(true);
  for(let tick=0;tick<36;tick++){
    s.draw();view.draw(.016);
    const line=find('straps');
    expect(find('resting-shutter').visible).toBe(false);
    expect(find('raised-shutter').visible).toBe(true);
    expect(line.visible).toBe(true);
    expect(line.localToWorld(new Vector3(0,0,-.5)).distanceTo(palm)).toBeLessThan(.001);
    const tips:Vector3[]=[];
    find('chai').traverse(g=>{if(g.name==='held')tips.push(g.getWorldPosition(new Vector3()));});
    expect(tips).toHaveLength(2);
    const end=tips[0].lerp(tips[1],.5);
    expect(line.localToWorld(new Vector3(0,0,.5)).distanceTo(end)).toBeLessThan(.001);
  }
  carry.free();
  s.end();
  expect(game.extras.size).toBe(0);
  expect(scene.children.length).toBe(0);
});

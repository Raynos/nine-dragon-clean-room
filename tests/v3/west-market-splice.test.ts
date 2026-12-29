import { Group, Scene, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Body } from '../../src/crowd/body';
import { bend, carry, stance } from '../../src/crowd/poses';
import { Animator } from '../../src/hero/anim/animator';
import { resolveParams } from '../../src/hero/params';
import { buildRig, sockets } from '../../src/hero/skeleton';
import { Doll } from '../../src/town/jobs';
import type { Zone } from '../../src/zone/open';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { BASKET } from '../../src/zone/neighbourhood/west-market/basket';
import { helper, splice, spliceAt } from '../../src/zone/neighbourhood/west-market/splice';
import { stops } from '../../src/zone/neighbourhood/west-market/stops';
import { thread } from '../../src/zone/neighbourhood/west-market/thread';
import { guestsIn } from '../../src/zone/people';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

test('the separate lift stays attached at all heights while the spare line joins in the shade',async()=>{
  const visit=new SaveShelf().visit(),scene=new Scene(),life=streetLife(visit);
  const street=new Scenery({game:{scene},visit,near:()=>true} as unknown as Zone,life);
  splice(street);await street.ready();
  const obj=(name:string)=>scene.getObjectByName('market/'+name)!;
  const line=obj('sound-line'),load=obj('crossing');
  expect(obj('splice').visible).toBe(false);
  expect(spliceAt(6).join).toBeGreaterThan(.4);
  expect(spliceAt(6).up+.479).toBeCloseTo(1.49,1);
  for(let i=0;i<460;i++){
    visit.city.clock.tick(.05);street.draw();
    expect(line.position.y-line.scale.y).toBeCloseTo(load.position.y+.784,5);
    expect(line.scale.y).toBeGreaterThan(.2);
    if(i===142){
      expect(obj('splice').scale.x).toBe(1);
      expect(obj('splice-pair').visible).toBe(false);
      life.start(BASKET,{step:'match',occurrence:1});
      life.finish(BASKET,1,{result:'won',choice:'low'});
      street.draw();
      expect(obj('splice-pair').visible).toBe(true);
    }
  }
  expect(obj('splice').visible).toBe(false);
  street.end();
});

test('the winding thread reaches both animated hands for a complete cycle and leaves no floating line', async()=>{
  const visit=new SaveShelf().visit(),scene=new Scene();
  const street=new Scenery({game:{scene},visit,near:()=>true} as unknown as Zone,streetLife(visit));
  const {loop,between,knot}=thread(street);
  await street.ready();
  const g=[...guestsIn(scene)][0],actor=g.now(.016)[0];
  expect(actor.pose).toBe('winds');
  expect(Math.hypot(helper.x-stops.knot.x,helper.z-stops.knot.z)).toBeGreaterThan(1.1);
  const p=resolveParams({height:1.68,sex:0,age:40} as Parameters<typeof resolveParams>[0],5);
  const rig=buildRig(p,.02,false),anim=new Animator(rig,sockets(rig),5,1),doll=new Doll(rig);
  const group=new Group();
  group.position.copy(actor.pos);group.rotation.y=actor.facing;
  const st={pos:{x:0,y:0,z:0},vel:{x:0,y:0,z:0},facing:0,grounded:true,mode:'move' as const};
  const held=(key:string)=>doll.wp[rig.id[key]].clone().applyQuaternion(group.quaternion).add(group.position);
  const tip=(g:Group)=>new Vector3(0,g.scale.y,0).applyQuaternion(g.quaternion).add(g.position);
  for(let i=0;i<23*30;i++){
    const t=i/30;
    anim.update(1/30,st,null);
    doll.set(anim.S.localQ,anim.S.hipsPos);doll.solve();
    stance(doll,.4,t+5,'winds');carry(doll,.4,t+5,'winds');
    doll.solve();bend(doll,'winds',t+20);doll.solve();
    actor.inHands!({group,doll} as Body);
    const a=held('handL'),b=held('handR');
    expect(tip(loop.group).distanceTo(a)).toBeLessThan(.001);
    expect(between.group.position.distanceTo(a)).toBeLessThan(.001);
    expect(tip(between.group).distanceTo(b)).toBeLessThan(.001);
    expect(knot.group.position.distanceTo(b)).toBeLessThan(.001);
    expect(loop.group.scale.y).toBeLessThan(.76);
    expect(knot.group.scale.y).toBeLessThan(.91);
  }
  g.now(.016);
  for(const part of [loop,between,knot])expect(part.group.children[0].visible).toBe(false);
  street.end();
  expect([...guestsIn(scene)]).toHaveLength(0);
});

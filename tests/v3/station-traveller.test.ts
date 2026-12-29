import { Group, Scene } from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Body } from '../../src/crowd/body';
import { Animator } from '../../src/hero/anim/animator';
import { resolveParams } from '../../src/hero/params';
import { buildRig, sockets } from '../../src/hero/skeleton';
import { Doll } from '../../src/town/jobs';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { platform, traveller } from '../../src/zone/neighbourhood/station-road/traveller';
import { SLIP, slip } from '../../src/zone/neighbourhood/station-road/jobs';
import { stops } from '../../src/zone/neighbourhood/station-road/stops';
import { settle, take, turn } from '../../src/zone/neighbourhood/work';
import type { Zone } from '../../src/zone/open';
import { guestsIn } from '../../src/zone/people';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

const people=['needle','spring','binding'];
const signs=[stops.seats,stops.clock,stops.paste];
function shift(shelf:SaveShelf){
  const visit=shelf.visit(),life=streetLife(visit),route=platform();
  const now=()=>visit.city.clock.now;
  const ask=(i=0)=>take(life,slip,turn(life,slip,now())!,i,now())?.changed;
  const actor=()=>route(life.read(SLIP),now(),visit.hour).actor;
  return {visit,life,actor,ask,tick:(t:number)=>visit.city.tick(t)};
}

test('one queue, three destinations, a real wait for the right answer and a walk back',()=>{
  const shelf=new SaveShelf('after-mission-6');
  let v=shift(shelf);
  for(const [i,id] of people.entries()){
    const first=v.actor()!;
    expect(first.who.id).toBe('visitor/station-'+id);
    expect(first.pos).toEqual({x:185.21,y:250.1,z:21.46});
    expect(v.ask()).toBe(true);
    v.tick(.8);
    expect(v.actor()!.pos.x).toBeLessThan(185);
    const between={...v.actor()!.pos};
    v.visit.keep(); v=shift(shelf);
    expect(v.actor()?.pos.x).toBeCloseTo(between.x,3);
    v.tick(7);
    expect(v.ask((i+1)%3)).toBe(false);
    v.tick(180);
    expect(v.actor()!.pos).toEqual({x:182.27,y:250.1,z:20.75});
    expect(v.actor()!.doing).toBe('stand');
    expect(v.ask(i)).toBe(true);
    let last={...v.actor()!.pos};
    for(let j=0;j<138;j++){
      v.tick(.1);
      const a=v.actor()!;
      expect(Math.hypot(a.pos.x-last.x,a.pos.z-last.z)).toBeLessThan(.146);
      expect(a.pos.y).toBeCloseTo(250.1,5);
      last={...a.pos};
      if(j===11){v.visit.keep();v=shift(shelf);expect(v.actor()?.pos.x).toBeCloseTo(last.x,3);}
    }
    const sign=signs[i];
    expect(Math.hypot(last.x-sign.x,last.z-sign.z)).toBeLessThan(1.45);
    expect(v.ask()).toBe(true);
    expect(settle(v.life,slip,()=>{})).toBe(true);
    expect(v.actor()!.pos).toEqual(last);
    v.tick(9);
    expect(v.actor()!.doing).toBe('walk');
    v.tick(19);
    expect(v.actor()).toBeNull();
    v.tick(slip.again!-28);
  }
  expect(v.actor()!.who.id).toBe('visitor/station-needle');
});

test('when a faster runner beats the boy to the clock he still walks all the way',()=>{
  const route=platform(),entry={step:'lead',occurrence:2,at:0,updated:2,paid:[]};
  const p={...route(entry,5,9).actor!.pos};
  const end={...entry,updated:5,result:'won' as const};
  expect(route(end,5,9).actor?.pos.z).toBeCloseTo(p.z,5);
  expect(route(end,9,9).actor!.pos.z).toBeLessThan(p.z);
  expect(route(end,15,9).actor!.pos.z).toBeCloseTo(5.331,5);
});

test.each([true,false])('three stamps follow the right hand and leave with the passenger, phone %s',async phone=>{
  const visit=new SaveShelf('after-mission-6').visit(),life=streetLife(visit),scene=new Scene();
  let near=true;
  const street=new Scenery({game:{scene,told:{phone}},visit,near:()=>near} as unknown as Zone,life);
  traveller(street); await street.ready();
  const stamps=people.map(id=>scene.getObjectByName('stamp '+id)!);
  const hat=scene.getObjectByName('folded timetable')!;
  const sample=()=>[...guestsIn(scene)].flatMap(g=>g.now(1/30));
  for(const i of [0,1,2]){
    const p=resolveParams({height:i===1?1.25:1.67,sex:0,age:i===1?9:28} as Parameters<typeof resolveParams>[0],5);
    const rig=buildRig(p,.02,false),anim=new Animator(rig,sockets(rig),5,1),doll=new Doll(rig);
    const group=new Group();
    expect(life.start(SLIP,{occurrence:i+1,step:'match'})).toBe(true);
    for(let frame=0;frame<82;frame++){
      visit.city.tick(1/30);
      const a=sample()[0]!;
      expect(stamps.every(t=>!t.children[0].visible)).toBe(true);
      group.position.copy(a.pos);group.rotation.y=a.facing;
      anim.update(1/30,{pos:{x:0,y:0,z:0},vel:a.vel,facing:a.facing,grounded:true,mode:'move'},null);
      doll.set(anim.S.localQ,anim.S.hipsPos);doll.solve();
      a.inHands!({doll,group} as Body);
      const wrist=doll.wp[rig.id.handR].clone().applyQuaternion(group.quaternion).add(group.position);
      expect(stamps[i].position.distanceTo(wrist)).toBeLessThan(.0001);
      expect(stamps.map(q=>q.children[0].visible)).toEqual(people.map((_,index)=>i===index));
      expect(hat.children[0].visible).toBe(i===1);
      if(i===1){
        expect(Math.abs(hat.quaternion.length()-1)).toBeLessThan(.0001);
        // His height changes every step. In head space the lower fold
        // should overlap the crown and the ridge should stand above it.
        const head=doll.wp[rig.id.head].clone().applyQuaternion(group.quaternion).add(group.position);
        const brim=hat.position.clone().sub(head).applyQuaternion(hat.quaternion.clone().invert());
        const crown=rig.m.H+rig.m.sole-rig.restPos[rig.id.head].y;
        expect(Math.abs(brim.x)).toBeLessThan(.001);
        expect(brim.y-.041).toBeLessThan(crown);
        expect(brim.y).toBeGreaterThan(crown);
        expect(brim.y-.041).toBeGreaterThan(crown-.05);
        expect(Math.abs(brim.z+rig.restPos[rig.id.head].z)).toBeLessThan(.01);
      }
    }
    life.finish(SLIP,i+1,{result:'won',choice:'clock'});
    visit.city.tick(301);
  }
  near=false;
  expect(sample()).toHaveLength(0);
  expect(stamps.every(t=>!t.children[0].visible)).toBe(true);
  street.end();
  expect([...guestsIn(scene)]).toHaveLength(0);
  expect(scene.children).toHaveLength(0);
});

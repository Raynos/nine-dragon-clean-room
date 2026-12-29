import { Group, Scene, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Body } from '../../src/crowd/body';
import type { Zone } from '../../src/zone/open';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { BASKET } from '../../src/zone/neighbourhood/west-market/basket';
import { people, watching } from '../../src/zone/neighbourhood/west-market/people';
import { toBell, roundTime } from '../../src/zone/neighbourhood/west-market/rounds';
import { scale } from '../../src/zone/neighbourhood/west-market/scale';
import { streetLife } from '../../src/zone/street-life';
import { guestsIn } from '../../src/zone/people';
import { SaveShelf } from './saves/shelf';

async function shift() {
  const visit=new SaveShelf().visit(),life=streetLife(visit),scene=new Scene();
  const street=new Scenery({game:{scene},visit,near:()=>true} as unknown as Zone,life);
  scale(street);people(street);
  await street.ready();
  const seen=(name:string)=>scene.getObjectByName('market/'+name)!;
  function actors(){
    const next=[...guestsIn(scene)].flatMap(g=>g.now(1/60));
    street.draw();
    return next;
  }
  return {seen,actors,visit,life,street};
}

const hand=(where:Vector3)=>{
  const group=new Group();
  const doll={rig:{id:{handR:0,handL:0}},wp:[where]};
  return {group,doll} as unknown as Body;
};

test('the pebble stays away while Chai takes his bowl up the row',async()=>{
  const {actors,seen,visit,street}=await shift();
  function advance(s:number){
    visit.city.clock.tick(s);
    return actors().find(a=>a.who.id==='visitor/runner-chai')!;
  }
  const ch=advance(2.51);
  expect(ch.pose).toBe('over');
  ch.inHands!(hand(new Vector3(2,3,4)));
  expect(seen('hand-stone').children[0].visible).toBe(true);
  expect(seen('pebble').visible).toBe(false);
  advance(1.49);
  expect(seen('hand-stone').children[0].visible).toBe(false);
  expect(seen('pebble').visible).toBe(true);
  expect(advance(16).holds).toContain('bowl');
  expect(seen('pebble').visible).toBe(false);
  advance(roundTime.tea-16);
  expect(seen('pebble').visible).toBe(true);
  street.end();
});

test('Chai steps clear of the pan and waits off both sides of the dial',async()=>{
  const {actors,visit,life,street}=await shift();
  const who=()=>actors().find(a=>a.who.id==='visitor/runner-chai')!;
  life.start(BASKET,{occurrence:1,step:'left'});
  const start={...who().pos};
  const foot=(q:typeof start)=>Math.hypot(q.x-start.x,q.z-start.z);
  visit.city.clock.tick(.35);
  expect(who().doing).toBe('walk');
  expect(foot(who().pos)).toBeCloseTo(.39,1);
  visit.city.clock.tick(.36);
  for(const step of ['short','right','long']){
    life.advance(BASKET,1,{step});
    expect(foot(who().pos)).toBeGreaterThan(.76);
    expect(who().pos).toEqual(watching);
    expect(who().pose).toBe('tells');
  }
  life.advance(BASKET,1,{step:'wrap'});
  visit.city.clock.tick(.3);
  expect(foot(who().pos)).toBeCloseTo(.44,1);
  visit.city.clock.tick(.4);
  expect(who().pos).toEqual(start);
  street.end();
});

test('Chai reaches the hook on foot and watches the load come free',async()=>{
  const {actors,visit,life,street}=await shift();
  life.start(BASKET,{occurrence:1,step:'threat',load:'brass'});
  let prior=toBell[0];
  for(let t=0;t<=8;t+=.1){
    const all=actors().filter(a=>a.who.id==='visitor/runner-chai');
    expect(all.length).toBe(1);
    const p=all[0].pos;
    expect(Math.hypot(prior.x-p.x,prior.z-p.z)).toBeLessThan(.222);
    prior={...p};
    visit.city.clock.tick(.1);
  }
  expect(prior).toEqual(toBell.at(-1));
  life.finish(BASKET,1,{result:'won',choice:'public'});
  expect(actors().find(a=>a.who.id==='visitor/runner-chai')?.pos).toEqual(prior);
  for(let t=0;t<32;t+=.1){
    visit.city.clock.tick(.1);
    const p=actors().find(a=>a.who.id==='visitor/runner-chai')!.pos;
    expect(Math.hypot(prior.x-p.x,prior.z-p.z)).toBeLessThan(.222);
    prior={...p};
  }
  expect(prior).toEqual(toBell[0]);
  street.end();
});

test('both lamps follow the seller’s wrists during a local outage and disappear under story light',async()=>{
  const {actors,seen,visit,life,street}=await shift();
  visit.city.tick(visit.city.clock.until(20));
  life.start('event/blackout',{occurrence:1,step:'warning',due:360});
  const all=actors();
  for(const [who,id] of [['mender-pak','pot-lamp'],['runner-chai','runner-lamp']]){
    const resident=all.find(a=>a.who.id==='visitor/'+who)!;
    expect(resident.pose).toBe('bag');
    resident.inHands!(hand(new Vector3(5,4,2)));
    const group=seen(id);
    expect(group.children[0].visible).toBe(true);
    expect(group.position.y+.52).toBeCloseTo(4,6);
    expect(group.quaternion.x).toBe(0);
    expect(group.quaternion.z).toBe(0);
  }
  visit.holdHour(21);actors();
  expect(seen('pot-lamp').children[0].visible).toBe(false);
  expect(seen('runner-lamp').children[0].visible).toBe(false);
  street.end();
});

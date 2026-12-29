import { Scene } from 'three/webgpu';
import { expect, test } from 'vitest';
import { Animator } from '../../src/hero/anim/animator';
import { resolveParams } from '../../src/hero/params';
import { buildRig, sockets } from '../../src/hero/skeleton';
import { Doll } from '../../src/town/jobs';
import { carry } from '../../src/crowd/poses';
import { guestsIn } from '../../src/zone/people';
import { streetLife } from '../../src/zone/street-life';
import type { Zone } from '../../src/zone/open';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { exchange, pair, signs } from '../../src/zone/neighbourhood/station-road/reply';
import { stub } from '../../src/zone/neighbourhood/station-road/stub';
import { stops } from '../../src/zone/neighbourhood/station-road/stops';
import { take, turn } from '../../src/zone/neighbourhood/work';
import { SaveShelf } from './saves/shelf';

for(const height of [1.51,1.66,1.84])test('at '+height+' m, both hands clear the shoulders and the right taps the left wrist twice',()=>{
  const params=resolveParams({height,sex:1,age:52} as Parameters<typeof resolveParams>[0],5);
  const rig=buildRig(params,.02,false), anim=new Animator(rig,sockets(rig),5,1),d=new Doll(rig);
  const zero={x:0,y:0,z:0};
  anim.update(1/60,{pos:zero,facing:0,vel:zero,grounded:true,mode:'move'},null);
  const {handR,handL,footR,footL}=rig.id;
  let t=0,was=false,wide=0;
  const taps:number[]=[];
  const [perform]=signs(()=>t);
  for(let i=0;i<=360;i++){
    t=i/60;
    d.set(anim.S.localQ, anim.S.hipsPos);d.solve();
    const left=d.wp[footL].clone(),right=d.wp[footR].clone();
    carry(d,.4,t,perform);d.solve();perform(d,t);d.solve();
    expect(d.wp[footR].distanceTo(right)+d.wp[footL].distanceTo(left)).toBeLessThan(.002);
    const a=d.wp[handL],b=d.wp[handR];
    if(Math.min(a.y,b.y)>height*.8 && a.x-b.x>height*.43)wide++;
    const at=b.distanceTo(a)<.103&&b.y>a.y;
    if(at&&!was)taps.push(t);
    was=at;
  }
  expect(wide).toBeGreaterThan(60);
  expect(taps).toHaveLength(2);
  expect(taps[1]!-taps[0]!).toBeCloseTo(.67,1);
});

test('the signed reply waits through a break in the trip and leaves the pavement together',async()=>{
  const visit=new SaveShelf('after-mission-6').visit(),life=streetLife(visit),scene=new Scene();
  const s=new Scenery({visit,game:{scene,told:{phone:true}},near:()=>true} as unknown as Zone,life);
  exchange(s);await s.ready();
  const actors=()=>[...guestsIn(scene)].flatMap(g=>g.now(.05));
  const {clock}=visit.city;
  clock.tick(clock.until(2));
  expect(actors()).toHaveLength(0);
  const next=(n=0)=>take(life,stub,turn(life,stub,clock.now)!,n,clock.now);
  next();next();next();
  expect(actors().map(a=>a.pos)).toEqual(pair.map(a=>a.at));
  expect(actors().every(a=>typeof a.pose==='function')).toBe(true);
  for(const {at} of pair)expect(Math.abs(stops.hands.z-at.z)).toBeGreaterThan(1);
  next();
  expect(actors()).toHaveLength(2);
  next(1);
  expect(actors()).toHaveLength(0);
  clock.tick(clock.until(11));
  expect(actors()).toHaveLength(2);
  s.end();
  expect(actors()).toHaveLength(0);
  expect(scene.children).toHaveLength(0);
});

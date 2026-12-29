import { Group,Scene,Vector3 } from 'three/webgpu';
import { expect,test } from 'vitest';
import type { Zone } from '../../src/zone/open';
import { atHand,Instrument } from '../../src/zone/neighbourhood/hands';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { BASKET,basket } from '../../src/zone/neighbourhood/west-market/basket';
import { porch } from '../../src/zone/neighbourhood/west-market/porch';
import { scale } from '../../src/zone/neighbourhood/west-market/scale';
import { dials,stops } from '../../src/zone/neighbourhood/west-market/stops';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

function bench(key:keyof typeof dials){
  const step=key==='low'?'quiet':key==='bell'?'bell':'short';
  const visit=new SaveShelf('after-mission-6').visit(),life=streetLife(visit);
  life.start(BASKET,{step,occurrence:1});
  const gripR=new Group(),scene=new Scene();
  const start=stops[key==='low'?'porch':key==='bell'?'gong':'beam'];
  const goal=dials[key],yaw=Math.atan2(goal.x-start.x,goal.z-start.z);
  const hero={pos:{...start},facing:yaw+2.96,grounded:true,how:''};
  const input={move:{x:0,y:0},consume:()=>false,isHeld:()=>false,letGo(){}};
  const o={game:{hero,scene,sound(){},him:{group:new Group(),sockets:{gripR}}},visit,
    near:(p:typeof start,r:number)=>Math.hypot(hero.pos.x-p.x,hero.pos.y-p.y,hero.pos.z-p.z)<=r,
    input,film:false,fight:{fighting:false}};
  const use=()=>{
    const hand=new Instrument(BASKET,basket.turns[step].tool!);
    const play=hand.use(o as unknown as Zone,start);
    return {hand,play};
  };
  return {o,scene,visit,life,gripR,goal,yaw,hero,input,use};
}

for(const key of ['beam','bell','low'] as const)test('the '+key+' hand reaches both ends of its moving connection',async()=>{
  const {o,scene,life,gripR,goal,yaw,hero,input,use}=bench(key);
  const street=new Scenery(o as unknown as Zone,life);
  scale(street);porch(street);await street.ready();
  const {play}=use();
  const line=scene.getObjectByName('market/pull-'+key)!;
  const part=scene.getObjectByName('market/'+(key==='low'?'second-pin':key==='bell'?'rope':'brass-runner'))!;
  expect(line.visible).toBe(false);
  const before=structuredClone(hero);
  for(let i=0;i<72;i++){
    input.move.x=key==='bell'?0:-1;
    expect(play.tick(1/60)).toBe('on');
    const state=play.body!(1/60)!;
    expect(state.armed).toBe(false);
    expect(state.lookAt).toEqual(goal);
    if(i>18)expect(state.facing).toBeCloseTo(yaw);
    const p=state.contact!.right!;
    expect(Math.hypot(p.x-hero.pos.x,p.z-hero.pos.z)).toBeLessThan(.51);
    gripR.position.copy(p);
    street.draw();
    expect(line.visible).toBe(true);
    expect(line.position.distanceTo(gripR.position)).toBeLessThan(.001);
    const tip=key==='low'?new Vector3(0,.821,.257):key==='bell'?new Vector3(0,-.74,.018):new Vector3(0,0,.1);
    expect(line.localToWorld(new Vector3(0,1,0)).distanceTo(part.localToWorld(tip))).toBeLessThan(.001);
  }
  expect(hero).toEqual(before);
  play.stop();street.draw();
  expect(line.visible).toBe(false);
  expect(play.body!(0)).toBeNull();
  street.end();expect(scene.children).toHaveLength(0);
});

test.each(['back','forward','away','film','fight','burden','air'])('a %s interruption leaves no live pose or receipt',why=>{
  const {use,hero,input,o,visit}=bench('beam');
  const {play,hand}=use();play.tick(.32);
  expect(play.body!(0)).not.toBeNull();
  if(why==='back')input.move.y=-1;
  if(why==='forward')input.move.y=1;
  if(why==='away')hero.pos.x-=22;
  if(why==='film')o.film=true;
  if(why==='fight')o.fight.fighting=true;
  if(why==='burden')hero.how='front';
  if(why==='air')hero.grounded=false;
  expect(play.tick(1/60)).toBe('done');
  expect(play.body!(0)).toBeNull();
  expect(hand.done).toBe(false);
  expect(atHand(visit,BASKET)).toBeUndefined();
  play.stop();
});

test('a stale release cannot steal the hand from another street',()=>{
  const {use,visit}=bench('beam');
  const old=use(),next=use();
  old.play.tick(.32);next.play.tick(.32);
  expect(old.play.body!(0)).toBeNull();
  expect(old.play.tick(.01)).toBe('done');old.play.stop();
  expect(atHand(visit,BASKET)).toBe(next.hand);
  expect(next.play.body!(0)).not.toBeNull();
  next.play.stop();
});

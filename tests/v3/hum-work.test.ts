import { Scene } from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Zone } from '../../src/zone/open';
import { guestsIn } from '../../src/zone/people';
import { streetLife } from '../../src/zone/street-life';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { settle, take, turn, type Work } from '../../src/zone/neighbourhood/work';
import { blades, BLADES, fault, net, NET } from '../../src/zone/neighbourhood/hum-street/jobs';
import { Escort, count, first, last, step } from '../../src/zone/neighbourhood/hum-street/escort';
import { at, stops } from '../../src/zone/neighbourhood/hum-street/stops';
import street from '../../src/zone/neighbourhood/hum-street/orders';
import { SaveShelf } from './saves/shelf';

function session(work: Work) {
  const shelf = new SaveShelf('after-mission-6'), visit = shelf.visit();
  const life = streetLife(visit), now = () => visit.city.clock.now;
  const read = () => turn(life,work,now())!;
  const use = (name: string, i=0) => {
    const t = read();
    expect(t.step).toBe(name);
    expect(street.stops).toHaveProperty(t.at);
    return take(life,work,t,i,now());
  };
  let income = 0;
  const pay = () => {
    expect(settle(life,work,()=>income++)).toBe(true);
    expect(settle(life,work,()=>income++)).toBe(false);
    expect(read()).toBeNull();
  };
  return { shelf, visit, life, use, read, now, pay, income:()=>income };
}

test('a new bent blade on each shift, a wrong tip, an interruption and no duplicate payment', () => {
  const game=session(blades);
  expect(game.life.read(BLADES)).toBeUndefined();
  for(const n of [1,2,3,4]){
    expect(game.read().occurrence).toBe(n);
    const old = game.read();
    expect(game.use('crate')?.changed).toBe(true);
    const target = fault(n);
    expect([1,2,0,1][n-1]).toBe(target);
    expect(game.use('rack',(target+1)%3)?.changed).toBe(false);
    expect(take(game.life,blades,old,0,game.now())).toBeNull();
    game.visit.city.tick(967);
    game.visit.keep();
    const resumed = game.shelf.copy().visit();
    const t = turn(streetLife(resumed),blades,resumed.city.clock.now);
    expect(t?.step).toBe('rack');
    expect(t?.acts.findIndex(a=>'next' in a)).toBe(target);
    game.use('rack',target);
    expect(game.read().tool?.aim).toBe(target);
    expect(game.read().tool?.start).not.toBe(target);
    game.use('true');
    game.pay();
    expect(game.income()).toBe(n);
    game.visit.city.tick(blades.again!+.2);
  }
});

test('a jump, a fight, another floor, running ahead or the live edge cannot escort Wai', () => {
  const walk = new Escort();
  for(const [s,out,y,yes] of [[last,1,0,1],[first+1,1,2,1],[first+1,2.54,0,1],[first+1,1,0,0]]){
    for(let i=0;i<40;i++)walk.walk(.08,at(s,out,y),!!yes);
  }
  expect(walk.s).toBe(first);
  for(let i=0; i<24;i++)walk.walk(.08,at(walk.s+1.08,1.21),true);
  expect(walk.passed).toBeGreaterThan(3);
  expect(walk.safe).toBe(false);
  const saved = new Escort(walk.passed);
  expect(walk.s-saved.s).toBeLessThan(step);
  for(let i=0;i<60;i++)saved.walk(.08,at(saved.s+1.04,1.21),true);
  expect(saved.safe).toBe(true);
  expect(saved.passed).toBe(count);
});

const mount=async (game:ReturnType<typeof session>,phone:boolean) => {
  const scene=new Scene(), notes: string[] = [];
  const hero={pos:at(first+.31,1.32),grounded:true,dead:false};
  const env={game:{scene,hero,told:{phone},sound(){}},visit:game.visit,calm:true,soon(){},
    near:()=>true,mmo:{note(a:{text:string}){notes.push(a.text);}}};
  const place=new Scenery(env as unknown as Zone,game.life);
  const {show} = await street.scene();
  show(place);await place.ready();
  const tick=(secs:number)=>{
    for(let i=0;i<Math.round(secs*30);i++){
      game.visit.city.tick(1/30); place.draw(); place.draw();
    }
  };
  const wai = () => [...guestsIn(scene)].flatMap(q=>q.now(.03)).find(a=>a.who.id==='visitor/wai');
  const tear = () => { place.end(); expect(scene.children).toHaveLength(0);expect([...guestsIn(scene)]).toHaveLength(0); };
  return {wai,notes,tick,tear,hero,env,scene,get:(name:string)=>scene.getObjectByName(name)!};
};

test.each([false,true])('the customer waits halfway, the party can resume and both winch answers persist, phone %s', async phone => {
  const game=session(net);
  let stage=await mount(game,phone);
  const choice=phone?'slack':'pinned';
  expect(stage.wai()).toBeTruthy();
  expect(game.life.read(NET)).toBeUndefined();
  expect(game.use('lead')?.changed).toBe(true);
  expect(game.read().manual).toBe(true);
  stage.hero.pos=stops.cleat;stage.tick(4);
  expect(game.life.read(NET)?.progress).toBeUndefined();
  expect(stage.notes).toHaveLength(1);
  stage.hero.pos=at(first+2.94,1.26);
  stage.env.calm=false;stage.tick(1.6);
  expect(game.life.read(NET)?.progress).toBeUndefined();
  stage.env.calm=true;stage.tick(2.1);
  expect(game.life.read(NET)?.progress).toBe(3);
  stage.tear();
  game.visit.keep();game.visit.city.tick(600);
  stage=await mount(game,phone);
  const crossing=stage.wai()!;
  expect(crossing.pos.z).toBeCloseTo(at(first+3*step,1.12).z,2);
  for(const s of [first+4.6,first+6.08,first+7.8,last+1.01]){
    stage.hero.pos=at(s,1.42);stage.tick(2.1);
  }
  expect(game.read().step).toBe('rope');
  expect(game.life.read(NET)?.pending).toBeUndefined();
  const mesh=stage.get('haul net');
  expect(mesh.scale.y).toBeLessThan(.3);
  game.use('rope',phone?1:0);game.use(phone?'lower':'lock');
  stage.tick(.1);
  expect(game.life.read(NET)?.choice).toBe(choice);
  expect(mesh.scale.y).toBeCloseTo(phone?1:.208,3);
  game.pay();
  stage.tick(30);expect(stage.wai()).toBeUndefined();
  game.visit.city.tick(net.again!);stage.tick(.2);
  expect(game.read().occurrence).toBe(2);
  expect(stage.wai()).toBeTruthy();
  expect(stage.wai()!.pos.z).toBeCloseTo(at(first,1.12).z,2);
  stage.tear();
});

test('the split shadow rocks at one head only, disappears after a crimp and returns on a different shaft', async () => {
  const game=session(blades), stage=await mount(game,true), tip=stage.get('split shadow');
  const before=tip.position.z, angle=tip.rotation.z;
  stage.tick(.41);
  expect(tip.rotation.z).not.toBeCloseTo(angle,4);
  const shafts = [0,1,2].map(i => stage.get('test spindle '+i));
  expect(shafts.map(q => q.rotation.z)).toEqual([0,tip.rotation.z,0]);
  game.use('crate');game.use('rack',fault(1));game.use('true');game.pay();
  stage.tick(.43);expect(tip.visible).toBe(false);
  expect(shafts[1]!.rotation.z).toBeGreaterThan(0);
  stage.tick(2.57);expect(tip.visible).toBe(false);
  expect(shafts.map(q => q.rotation.z)).toEqual([0,0,0]);
  game.visit.city.tick(blades.again!);stage.tick(.1);
  expect(tip.visible).toBe(true);
  expect(tip.position.z-before).toBeCloseTo(.516,3);
  stage.tear();
});

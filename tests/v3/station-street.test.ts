import { Scene, type Mesh } from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Zone } from '../../src/zone/open';
import { guestsIn } from '../../src/zone/people';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { board, punch } from '../../src/zone/neighbourhood/station-road/jobs';
import lane from '../../src/zone/neighbourhood/station-road/orders';
import { stub, STUB } from '../../src/zone/neighbourhood/station-road/stub';
import { take, turn } from '../../src/zone/neighbourhood/work';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

async function load(phone: boolean) {
  const scene = new Scene(), visit = new SaveShelf('after-mission-6').visit();
  const life = streetLife(visit);
  let near = true;
  const street = new Scenery({ visit, game:{ scene, told:{phone} }, near:()=>near } as unknown as Zone, life);
  const { show } = await lane.scene();
  show(street);
  await street.ready();
  const get = (name: string) => scene.getObjectByName(name)!;
  const tick = (dt: number) => { visit.city.tick(dt);street.draw();street.draw(); };
  const press = (index=0) => {
    const now = visit.city.clock.now;
    expect(take(life,stub,turn(life,stub,now)!,index,now)?.changed).toBe(true);
    tick(.03);
  };
  tick(.01);
  return {scene,street,life,visit,get,tick,press,leave(){near=false;tick(.1);}};
}

test.each([false,true])('the two tickets, cursor, teeth and sheets stream with Station Road, phone %s',async phone=>{
  const {scene,street,life,get,tick,press,leave}=await load(phone);
  expect(life.read(STUB)).toBeUndefined();
  const slide=get('notice slide'),before=slide.position.clone();
  expect(get('the two halves').visible).toBe(true);
  expect(get('manual departures').visible).toBe(false);
  press();press();
  expect(slide.position.distanceTo(before)).toBeLessThan(.001);
  press();
  expect(slide.position.distanceTo(before)).toBeCloseTo(.378,3);
  tick(100);
  expect(slide.position.distanceTo(before)).toBeCloseTo(.378,3);
  let triangles=0;
  scene.traverse(m=>{
    if(!(m as Mesh).isMesh)return;
    const geo=(m as Mesh).geometry;
    const p=geo.getAttribute('position');
    expect(p.array.every(Number.isFinite)).toBe(true);
    triangles+=(geo.index?.count??p.count)/3;
  });
  expect(triangles).toBeGreaterThan(1100);
  expect(triangles).toBeLessThan(16000);
  leave();
  expect(slide.visible).toBe(false);
  street.end();
  expect(scene.children.length).toBe(0);
});

for (const phone of [false,true]) test.each(['hatch','punch'])(
  'the same bridge carries the family or their clinic tickets, %s, phone '+phone,
  async choice=>{
    const {visit,get,tick,press,street,scene}=await load(phone);
    const guests = () => [...guestsIn(scene)].flatMap(q=>q.now(.03));
    const ids = () => guests().map(v=>v.who.id);
    tick(visit.city.clock.until(11));
    for(const id of ['visitor/checker-kai','visitor/paster-lap','visitor/ka-yan'])expect(ids()).toContain(id);
    expect(get('punched stair').visible).toBe(false);
    expect(get('late shift radio').visible).toBe(false);
    const lid=get('tin compass'), shutters=get('waiting shutters');
    const compass=lid.rotation.y;
    expect(shutters.scale.y).toBe(1);
    expect(get('two cups').visible).toBe(false);
    expect(get('two seats').visible).toBe(false);
    press(); press(); press(); press(1); press();
    expect(lid.rotation.y).not.toBe(compass);
    expect(get('supper register').position.y).toBeCloseTo(257.84);
    press(1); press(choice==='hatch'?0:1);
    tick(visit.city.clock.until(20.18));
    const atSupper = ids();
    expect(new Set(atSupper).size).toBe(atSupper.length);
    const joined = guests().filter(w=>w.pos.z<134 && w.pos.z>132).map(w=>w.who.id);
    expect(joined.sort()).toEqual(choice==='hatch'?['visitor/ka-yan','visitor/paster-lap']:['visitor/clinic-worker']);
    expect(shutters.scale.y).toBe(choice==='hatch' ? .154 : 1);
    expect(get('punched stair').visible).toBe(choice==='punch');
    expect(get('programme delivery').visible).toBe(choice==='punch');
    expect(get('late shift radio').visible).toBe(choice==='hatch');
    expect(get('two cups').visible).toBe(choice==='hatch');
    expect(get('two seats').visible).toBe(choice==='punch');
    tick(visit.city.clock.until(2));
    expect(get('two cups').visible).toBe(false);
    expect(get('two seats').visible).toBe(choice==='punch');
    expect(get('waiting hatch').visible).toBe(true);
    expect(guests().filter(w=>w.pos.z<134 && w.pos.z>132)).toHaveLength(0);
    street.end();
    expect([...guestsIn(scene)]).toHaveLength(0);
  });

test.each(['table','shelf'])('New Tower sends back the %s decision only when the work is done',async choice=>{
  const {life,get,tick,street}=await load(true);
  const clue=lane.clues.find(c=>c.at==='seats')!;
  const id='tale/new-tower/hinge';
  expect(life.start(id,{occurrence:1,step:'fitting'})).toBe(true);
  tick(.03);
  expect(clue.read(life,11)).toBeUndefined();
  expect(get('original seat chart').visible).toBe(false);
  expect(get('returned tags').visible).toBe(false);
  expect(life.finish(id,1,{result:'won',choice})).toBe(true);
  tick(.03);
  expect(clue.read(life,11)).toContain(choice==='table'?'Yuen':'Saan');
  expect(get('original seat chart').visible).toBe(choice==='table');
  expect(get('returned tags').visible).toBe(choice==='shelf');
  expect(life.read(STUB)).toBeUndefined();
  street.end();
});

test.each([false,true])('the real brass leaves the slot, slides, and stays on the right, phone %s',async phone=>{
  const {life,visit,get,tick,street}=await load(phone);
  const visible=(name:string)=>get(name).visible;
  expect(visible('station fittings')).toBe(true);
  expect(visible('loose arrow')).toBe(true);
  expect(visible('shadow arrow')).toBe(false);
  const work=(work:typeof board,index=0)=>{
    const now=visit.city.clock.now;
    expect(take(life,work,turn(life,work,now)!,index,now)?.changed).toBe(true);
    tick(.05);
  };
  work(board);
  expect(visible('loose arrow')).toBe(false);
  expect(visible('shadow arrow')).toBe(true);
  const arrow=get('shadow arrow'), middle=arrow.position.clone();
  work(board);
  expect(arrow.position.z-middle.z).toBeCloseTo(.21,3);
  work(board);
  expect(visible('favourite stop')).toBe(false);
  work(punch,2);
  tick(120);
  expect(visible('favourite stop')).toBe(true);
  expect(arrow.position.z-middle.z).toBeCloseTo(.21,3);
  expect(visible('loose arrow')).toBe(false);
  street.end();
});

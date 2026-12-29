import { Group, Scene } from 'three/webgpu';
import { expect, test } from 'vitest';
import { Fight } from '../../src/combat/fight';
import { LOADS, TOLL } from '../../src/districts/west-market/toll';
import { zone } from '../../src/districts/west-market/zone';
import { GridNav } from '../../src/foes/nav';
import { Carrier } from '../../src/kit/carry';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { BASKET, basket } from '../../src/zone/neighbourhood/west-market/basket';
import { onReeds, porterPass } from '../../src/zone/neighbourhood/west-market/pass';
import { reeds } from '../../src/zone/neighbourhood/west-market/reeds';
import { crossing, middle } from '../../src/zone/neighbourhood/west-market/stops';
import { take, turn } from '../../src/zone/neighbourhood/work';
import type { Zone } from '../../src/zone/open';
import { camp } from '../../src/zone/street-camps';
import { streetLife } from '../../src/zone/street-life';
import { rig } from '../bot';
import { Ring } from '../combat/ring';
import { SaveShelf } from './saves/shelf';

const den=zone.camps.find(c=>c.id===LOADS)!;
async function street(){
  const place=await rig([{x:-222,y:249.6,z:162,hy:.5,hx:18,hz:18}]);
  const nav=new GridNav(place.phys,{min:{x:-233,y:248,z:150},max:{x:-209,y:254,z:176}});
  const hero=new Carrier(place,{x:middle(153),y:250.15,z:153});
  const r=new Ring(new Fight({place,level:7,nav,hero,seed:933}));
  const {fight}=r,{dens}=fight;
  const previous=(id:string)=>id==='elsewhere';
  dens.holds=previous;
  dens.add(camp({...den,street:true,foes:den.bands[0]}));
  r.run(.5);
  const shelf=new SaveShelf('after-mission-6'),visit=shelf.visit(),life=streetLife(visit);
  const scene=new Scene(),gripL=new Group();
  const o={game:{hero,scene,him:{group:new Group(),sockets:{gripL}}},visit,fight,input:r.hand,
    near:()=>true,film:false,played:false};
  const zone=o as unknown as Zone;
  const pass=porterPass(zone,life);
  const move=(z:number,d=0)=>{hero.pos.z=z; hero.pos.x=middle(z)+d;pass.tick();};
  move(155);
  expect(dens.holds).toBe(previous);
  life.start(BASKET,{step:'spoon',occurrence:1,load:'lead'});
  pass.tick();
  expect(dens.holds).toBe(previous);
  expect(take(life,basket,turn(life,basket,0)!,1,0)?.changed).toBe(true);
  for(const z of [155.8,157.9,160,163,166.7]){
    move(z);r.run(.2);
    expect(dens.holds?.(LOADS)).toBe(true);
    expect(dens.holds?.(TOLL)).toBe(false);
    expect(dens.holds?.('elsewhere')).toBe(true);
    expect(fight.foes).toHaveLength(3);
    expect(fight.fighting).toBe(false);
  }
  return {pass,move,r,hero,fight,dens,previous,shelf,visit,life,zone,o,gripL,scene};
}

test('the tea crossing keeps the guards asleep in both directions, even on a loaded game',async()=>{
  const {pass,move,dens,previous,shelf,visit,zone,hero,r}=await street();
  for(const z of [crossing.south+.01,crossing.north-.01]){
    move(z);r.run(.2);expect(dens.holds).toBe(previous);
  }
  move(163.6);pass.end();visit.keep();
  const saved=streetLife(shelf.copy().visit()),next=porterPass(zone,saved);
  next.tick();r.run(.2);
  expect(dens.holds?.(LOADS)).toBe(true);
  expect(onReeds({...hero.pos,y:251})).toBe(false);
  const other=()=>false;
  dens.holds=other;next.end();
  expect(dens.holds).toBe(other);
  next.tick();
  expect(dens.holds?.(LOADS)).toBe(true);
  hero.pos.x-=crossing.half+.04;
  expect(dens.holds?.(LOADS)).toBe(false);
  next.tick();r.run(.3);
  expect(dens.holds).toBe(other);
  expect(r.fight.fighting).toBe(true);
  hero.pos.x=middle(hero.pos.z);
  next.tick();
  expect(dens.holds?.(LOADS)).toBe(false);
  next.end();
});

test.each(['attack','heavy','fire'] as const)('%s wakes the load thieves before the next pass update',async button=>{
  const {pass,r,dens,previous}=await street();
  r.hand.press(button);
  expect(dens.holds?.(LOADS)).toBe(false);
  pass.tick();r.run(.25);r.hand.release(button);
  expect(r.fight.fighting).toBe(true);
  expect(dens.holds).toBe(previous);
  pass.end();
});

test('after a single hit the other two join in, even on the marked floor',async()=>{
  const {pass,r,dens}=await street();
  dens.alarm(r.fight.foes[0]);
  expect(dens.holds?.(LOADS)).toBe(false);
  r.run(.3);
  expect(r.fight.foes.every(f=>f.awake)).toBe(true);
  pass.end();
});

test('a live pair hangs from the left hand until interrupted, handed over or hidden by a film',async()=>{
  const {pass,dens,zone,life,hero,scene,gripL,o}=await street();
  const streetView=new Scenery(zone,life);
  reeds(streetView);await streetView.ready();
  const pair=scene.getObjectByName('market/paired-reeds')!;
  gripL.position.set(-220.86,250.91,166.61);
  streetView.draw();
  expect(pair.visible).toBe(true);
  expect(pair.position.distanceTo(gripL.position)).toBeLessThan(.001);
  o.film=true;streetView.draw();
  expect(pair.visible).toBe(false);
  expect(dens.holds?.(LOADS)).toBe(false);
  o.film=false;
  hero.take({id:'shutter',how:'front',kilos:18},true);
  expect(dens.holds?.(LOADS)).toBe(false);
  hero.empty();
  pass.tick();
  expect(dens.holds?.(LOADS)).toBe(true);
  take(life,basket,turn(life,basket,0)!,0,0);
  expect(dens.holds?.(LOADS)).toBe(false);
  streetView.draw();
  expect(pair.visible).toBe(false);
  expect(life.read(BASKET)).toMatchObject({step:'quiet',paid:[]});
  pass.end();streetView.end();
  expect(scene.children).toHaveLength(0);
});

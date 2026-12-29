import { Scene, type Mesh } from 'three/webgpu';
import { expect, test } from 'vitest';
import { nearWash } from '../../src/zone/bird-wash/near';
import { travel } from '../../src/zone/bird-wash/mechanism';
import { basket, beside, brake, lift, local, rail, socket, weight } from '../../src/zone/bird-wash/site';
import * as view from '../../src/zone/bird-wash/view';
import type { Offer, Zone } from '../../src/zone/open';
import { guestsIn } from '../../src/zone/people';
import { SaveShelf } from './saves/shelf';

function market() {
  const scene = new Scene(), visit = new SaveShelf().visit();
  const hero = { pos: beside(1.3,.03,.61), grounded: true, dead: false };
  let offers: readonly Offer[] = [];
  const o = {
    visit, calm: true, game: { scene, hero, sound() {} }, mmo: { note() {} },
    offers(all: Offer[]) { offers = all; },
    near(at:typeof hero.pos,r:number) {
      const p = hero.pos;
      return Math.hypot(p.x-at.x,p.y-at.y,p.z-at.z)<=r;
    },
  } as unknown as Zone;
  const prop = (name:string)=>scene.getObjectByName('Bird wash / '+name)!;
  const guests = ()=>[...guestsIn(scene)];
  return {scene,visit,hero,o,offers:()=>offers,prop,guests};
}

function loaded() { return new Promise<void>(resolve=>setTimeout(resolve,0)); }

test('all fittings in the same coordinate frame as the existing roof and stair',()=>{
  for(const p of [basket,brake,weight,socket,rail]){
    const at = beside(...local(p));
    for(const a of ['x','y','z'] as const) expect(at[a]).toBeCloseTo(p[a],6);
  }
  const [x,,z]=local(rail);
  expect(x).toBeCloseTo(3.055,3);
  expect(z).toBeCloseTo(-.396,3);
});

test('one stationary drawing with a grounded socket, five moving pieces and no new lamps',async()=>{
  const {scene,visit,o,prop,guests,offers}=market();
  const work=view.wash(o);
  work.tick();
  expect(offers()).toEqual([]);
  await work.ready();
  work.tick();
  const fixed=prop('eave');
  expect(guests()).toHaveLength(1);
  expect(offers().map(v=>v.word)).toEqual(['Clear millet husks']);
  let meshes=0, triangles=0, casts=0, disposed=0;
  scene.updateMatrixWorld();
  scene.traverse(q=>{
    const body=q as Mesh;
    expect('isLight' in q).toBe(false);
    if(!body.isMesh)return;
    meshes++;
    casts+=Number(body.castShadow);
    triangles+=body.geometry.index!.count/3;
    body.geometry.addEventListener('dispose',()=>disposed++);
  });
  expect(meshes).toBe(6);
  expect(casts).toBe(1);
  expect(triangles).toBeLessThan(16000);
  const body=fixed.children[0] as Mesh, pos=body.geometry.getAttribute('position');
  const y:number[]=[];
  for(let i=0;i<pos.count;i++) {
    const [x,,z]=local(socket);
    const r=Math.hypot(pos.getX(i)-x,pos.getZ(i)-z);
    if (r>.17 && r<.251 && Math.abs(pos.getY(i))<.15) y.push(pos.getY(i));
  }
  expect(Math.min(...y)).toBeLessThan(0);
  expect(Math.max(...y)).toBeGreaterThan(.013);
  expect(Math.max(...y)).toBeLessThan(.02);

  const empty=prop('empty'),stone=prop('ballast'),wheel=prop('sheave'),grain=prop('husks');
  offers()[0].press();
  const chaff=grain.position.y;
  visit.city.tick(.175);
  work.draw();
  expect(grain.position.y).toBeLessThan(chaff);
  expect(empty.position.y).toBe(basket.y);
  visit.city.tick(.015);
  for(let i=1;i<=40;i++){
    visit.city.tick(travel/40);
    work.draw();
    expect(empty.position.y+stone.position.y).toBeCloseTo(basket.y+weight.y,7);
    expect(empty.position.y-basket.y).toBeCloseTo(lift.radius*wheel.rotation.z,7);
  }
  expect(empty.position.y).toBeCloseTo(110.44);
  expect(grain.position.y).toBeCloseTo(100.632);
  work.end();
  work.end();
  expect(disposed).toBe(meshes);
  expect(scene.children).toEqual([]);
  expect(offers()).toEqual([]);
  expect(guests()).toEqual([]);
});

test('walk away mid-delivery, walk back twice, no extra guests and no stale grip',async()=>{
  const {scene,visit,hero,o,offers,guests,prop}=market();
  const home=hero.pos, away={x:-113,y:310,z:84};
  let asks=0;
  const street=nearWash(o,async()=>{ asks++; return view; });
  await loaded();
  street.tick(1);
  const initial=offers()[0];
  expect(scene.children).toHaveLength(1);
  initial.press();
  visit.city.tick(.27);
  for(let i=0;i<2;i++) {
    hero.pos=away;
    street.tick(2);
    expect(scene.children).toHaveLength(0);
    expect(guests()).toEqual([]);
    visit.city.tick(travel);
    hero.pos=home;
    street.tick(2);
    await loaded();
    street.tick(2);
    street.draw();
    initial.press();
    expect(scene.children).toHaveLength(1);
    expect(guests()).toHaveLength(1);
    expect(offers()).toEqual([]);
    expect(prop('empty').position.y).toBeCloseTo(weight.y);
  }
  expect(asks).toBe(3);
  street.end();
  expect(guests()).toEqual([]);
  expect(scene.children).toEqual([]);
});

test('an unresolved import or pending preparation cannot reopen a retired address',async()=>{
  for(const slow of ['module','view']){
    const {scene,o,offers,guests}=market();
    let release!: ()=>void;
    const wait=new Promise<void>(resolve=>{release=resolve;});
    if(slow==='view') Object.assign(o.game,{view:{makes:()=>wait}});
    const street=nearWash(o,async()=>{ if(slow==='module') await wait; return view; });
    await loaded();
    expect(scene.children).toHaveLength(slow==='view'?1:0);
    expect(offers()).toEqual([]);
    expect(guests()).toEqual([]);
    street.end();
    release();
    await loaded();
    expect(offers()).toEqual([]);
    expect(guests()).toEqual([]);
    expect(scene.children).toEqual([]);
  }
});

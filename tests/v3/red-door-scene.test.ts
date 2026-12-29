import { Scene, type Mesh } from 'three/webgpu';
import { afterEach, expect, test } from 'vitest';
import hours from '../../story/city-hours.json';
import { settle } from '../../src/zone/city/district';
import type { Zone } from '../../src/zone/open';
import { streetLife } from '../../src/zone/street-life';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { AUDIENCE } from '../../src/zone/neighbourhood/red-door/audience';
import { receiving } from '../../src/zone/neighbourhood/red-door/screen';
import { theatre } from '../../src/zone/neighbourhood/red-door/stage';
import { answer, beats, windows } from '../../src/zone/neighbourhood/red-door/windows';
import { SaveShelf } from './saves/shelf';

afterEach(() => settle(() => false));
function visitStreet(box = new SaveShelf()) {
  const scene = new Scene(), visit = box.visit(), life = streetLife(visit);
  const sounds:string[] = [];
  let near = true;
  const o = { visit, calm:true, game:{scene}, near:()=>near, audio:{work:(key:string)=>sounds.push(key)} } as unknown as Zone;
  const street = new Scenery(o, life);
  const prop = (name:string)=>scene.getObjectByName('Audience / '+name)!;
  const tick = (time=1) => { visit.city.tick(time); street.draw(); };
  const away = () => { near = false; street.draw(); };
  return { scene,visit,life,street,prop,tick,away,sounds };
}
test.each(['screen','lids'])('three leaves hang only after the change and come back as %s',async choice=>{
  settle(id=>id===hours.rent);
  const shelf = new SaveShelf(), a = visitStreet(shelf);
  receiving(a.street);
  await a.street.ready();
  expect(a.prop('two knots').visible).toBe(false);
  expect(a.prop('leaf 0').visible).toBe(false);
  settle(id=>id===hours.rent||id===hours.stair);
  a.tick();
  expect(a.prop('silence').visible).toBe(true);
  expect(a.prop('two knots').visible).toBe(true);
  const loose = a.prop('leaf 0').rotation.y;
  expect(a.life.start(AUDIENCE,{step:'rib',occurrence:1})).toBe(true);
  a.tick();
  const flat = a.prop('leaf 0').rotation.y;
  expect(flat-loose).toBeGreaterThan(.22);
  expect(a.prop('leaf 1').rotation.y).toBeLessThan(flat);
  expect(a.life.advance(AUDIENCE,1,{step:'shade'})).toBe(true);
  a.tick();
  expect(a.prop('leaf 1').rotation.y).toBe(flat);
  expect(a.prop('leaf 2').rotation.y).toBeLessThan(flat);
  a.life.finish(AUDIENCE,1,{result:'won',choice});
  a.tick();
  expect(a.prop('leaf 2').rotation.y === flat || !a.prop('leaf 2').visible).toBe(true);
  a.visit.keep();
  a.street.end();
  expect(a.scene.children).toHaveLength(0);
  const b=visitStreet(shelf.copy());
  receiving(b.street);
  await b.street.ready();
  expect(b.prop('bright row').visible).toBe(choice==='lids');
  for(let i=0;i<3;i++)expect(b.prop('leaf '+i).visible).toBe(choice==='screen');
  const extra:string[]=[];
  b.scene.traverse(obj=>{
    const m=obj as Mesh;
    if(!m.isMesh)return;
    const pos=m.geometry.getAttribute('position').array;
    if(!pos.every(Number.isFinite))extra.push(m.parent!.name);
  });
  expect(extra).toEqual([]);
  b.away();
  expect(b.prop('two knots').visible).toBe(false);
  b.street.end();
  expect(b.scene.children).toHaveLength(0);
});

test('the counter, wardrobe and mirror leave together and stay gone',async()=>{
  settle(id=>id===hours.rent);
  const a=visitStreet();
  theatre(a.street);
  await a.street.ready();
  expect(a.prop('sold chits').visible).toBe(true);
  expect(a.prop('half 0').scale.x).toBeGreaterThan(.7);
  a.life.start(AUDIENCE,{step:'shade',occurrence:1});
  a.tick();
  expect(a.prop('half 0').scale.x).toBeLessThan(.2);
  expect(a.prop('half 1').scale.x).toBeGreaterThan(.7);
  a.life.advance(AUDIENCE,1,{step:'house'});
  a.life.finish(AUDIENCE,1,{result:'won',choice:'lids'});
  a.tick();
  expect(a.prop('upstairs').visible).toBe(true);
  settle(id=>id===hours.rent||id===hours.stair);
  a.tick();
  for(const name of ['wings','sold chits','half 0','half 1','upstairs']) expect(a.prop(name).visible).toBe(false);
  a.street.end();
  expect(a.scene.children).toHaveLength(0);
});

test('only an open kitchen shutter answers and nothing queues on a return',async()=>{
  settle(id=>id===hours.rent);
  const a=visitStreet();
  windows(a.street);
  await a.street.ready();
  for(const [i,key] of ['bowCheck','bowls','tinRain'].entries()) {
    a.tick(i?11.9:1.5);
    a.tick(.1);
    expect(a.prop('moving '+key).visible).toBe(true);
    expect(a.sounds).toHaveLength(i+1);
    expect(a.sounds.at(-1)).toBe(key);
  }
  a.tick(beats*7);
  expect(a.sounds).toHaveLength(4);
  settle(id=>id===hours.rent||id===hours.stair);
  a.tick(beats);
  expect(a.prop('moving tinRain').visible).toBe(false);
  expect(a.sounds).toHaveLength(4);
  a.away();
  a.tick(beats);
  expect(a.sounds).toHaveLength(4);
  a.street.end();
  expect(a.scene.children).toHaveLength(0);
  expect(answer(1.5,5,0,false).open).toBe(0);
  expect(answer(25.5,5,2,true).action).toBe(true);
  for(let i=0;i<beats*10;i++) {
    const active=[0,1,2].filter(k=>answer(i/10,16,k,true).open>0);
    expect(active.length).toBeLessThan(2);
  }
});

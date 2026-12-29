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
import { backs, decks } from '../../src/zone/neighbourhood/red-door/backs';
import { passages, pulse, slits } from '../../src/zone/neighbourhood/red-door/wire';
import { stops, name } from '../../src/zone/neighbourhood/red-door/stops';
import { SIGN } from '../../src/districts/red-door/afar';
import { ALONG } from '../../src/look/street/where';
import { bench } from '../../src/zone/neighbourhood/red-door/masks';
import { painters } from '../../src/zone/neighbourhood/red-door/paint';
import { LINES, FIT } from '../../src/zone/neighbourhood/red-door/jobs';
import { PROGRAMME } from '../../src/zone/neighbourhood/red-door/programme';
import { street as publicStreet } from '../../src/zone/people';
import { guestsIn } from '../../src/zone/people';
import { shifts } from '../../src/zone/neighbourhood/red-door/crew';
import { show } from '../../src/zone/neighbourhood/red-door/scene';
import order from '../../src/zone/neighbourhood/red-door/orders';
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
  const clearOfAwning = () => {
    const leaf=a.prop('half 0'), p=leaf.position;
    const left=(p.x-ALONG.at[0])*ALONG.u[0]+(p.z-ALONG.at[1])*ALONG.u[1]-.334*leaf.scale.x;
    // PAINTER in the existing district has its valance from 5.3 to 8.9.
    // Leave space for its bar as well as the cloth, with the shutter in
    // either position and a full head of room for the crew below.
    expect(left).toBeGreaterThan(7.1+3.6/2+.2);
    expect(p.y-.438-ALONG.foot).toBeGreaterThan(2);
  };
  clearOfAwning();
  a.life.start(AUDIENCE,{step:'shade',occurrence:1});
  a.tick();
  expect(a.prop('half 0').scale.x).toBeLessThan(.2);
  clearOfAwning();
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

test('both cuts centre on the real high sign, five decks have distinct fronts and the breaking one leaves',async()=>{
  const [x,z]=SIGN.at,ground=stops.slit;
  expect(name.x).toBeCloseTo(x,5);
  expect(name.z).toBeCloseTo(z,5);
  expect(name.y).toBeGreaterThan(SIGN.from);
  expect(name.y).toBeLessThan(SIGN.to);
  const eye=ground.y+1.56;
  for(const q of slits){
    const t=(q.x-ground.x)/(x-ground.x);
    expect(q.y).toBeCloseTo(eye+(name.y-eye)*t,5);
    expect(q.z).toBeCloseTo(ground.z+(z-ground.z)*t,5);
  }
  expect(pulse(.63)).toBeCloseTo(1);
  expect(pulse(.63+12)).toBeCloseTo(1);
  expect(pulse(3.4)).toBe(0);
  settle(id=>id===hours.rent);
  const a=visitStreet();
  backs(a.street); passages(a.street);
  await a.street.ready();
  expect(decks).toHaveLength(5);
  const counts=new Set<number>();
  for(let i=0;i<5;i++){
    const g=a.prop('soffit '+i);
    expect(g.visible).toBe(true);
    expect(g.position.y).toBeCloseTo(190.57,4);
    const geometry=(g.children[0] as Mesh).geometry, vertices=geometry.getAttribute('position');
    counts.add(geometry.index!.count);
    // The packed arches (53480..53484) run 1.20 m into the face,
    // from z=-.095 to -1.305. Check the triangles as well as their
    // endpoints so a pan cannot bridge the arch through solid stone.
    let clipped=0,back=0,front=0;
    const index=geometry.index!;
    for(let j=0;j<index.count;j+=3){
      const ids=[index.getX(j),index.getX(j+1),index.getX(j+2)];
      if(!ids.some(k=>vertices.getY(k)<-.07))continue;
      if(ids.every(k=>vertices.getZ(k)>-.09))front++;
      else if(ids.every(k=>vertices.getZ(k)<-1.32))back++;
      else clipped++;
    }
    expect(clipped).toBe(0);
    expect(Math.min(back,front)).toBeGreaterThan(20);
  }
  expect(counts.size).toBe(5);
  expect(a.prop('old paper').visible).toBe(true);
  settle(id=>id===hours.rent||id===hours.stair);
  a.tick();
  for(let i=0;i<5;i++)expect(a.prop('soffit '+i).visible).toBe(i!==1);
  expect(a.prop('old paper').visible).toBe(false);
  expect(a.prop('slit 0').visible).toBe(true);
  a.street.end();
  expect(a.scene.children).toHaveLength(0);
});

test('the cut swaps lamps, the brush follows both eyes, the same mask dries below after closure',async()=>{
  settle(id=>id===hours.rent);
  const a=visitStreet();
  bench(a.street); painters(a.street);
  await a.street.ready();
  expect(a.prop('wall lamp').visible).toBe(true);
  expect(a.prop('hand lamp').visible).toBe(false);
  const keep=publicStreet.event;
  try {
    publicStreet.event='power'; a.tick();
    expect(a.prop('wall lamp').visible).toBe(false);
    expect(a.prop('hand lamp').visible).toBe(true);
  } finally { publicStreet.event=keep; }
  // Even the ferryman's long chin clears a 1.8 m hat. Keep the
  // brush in its hand grip, still usable from the ordinary paving.
  const display=a.prop('fitting 0').position.y-a.prop('workbench').position.y;
  expect(display-.235).toBeGreaterThan(1.8);
  expect(display-.331).toBeLessThan(1.8);
  expect(a.prop('eye brush').position.y).toBe(a.prop('fitting 0').position.y);
  const tip=a.prop('eye brush').position.z;
  a.tick();
  expect(a.prop('eye brush').position.z).not.toBe(tip);
  expect(a.prop('eye brush').position.z).toBe(a.prop('fitting 0').position.z);
  a.life.start(FIT,{step:'dry',occurrence:1});
  a.life.finish(FIT,1,{result:'won',choice:'boat',pending:'job'});
  a.tick();
  expect(a.prop('fitting 1').visible).toBe(true);
  expect(a.prop('shadow 1').visible).toBe(true);
  expect(a.prop('hand lamp').visible).toBe(true);
  expect(a.prop('wall lamp').visible).toBe(false);
  expect(a.prop('dry boat high').visible).toBe(true);
  expect(a.prop('dry boat low').visible).toBe(false);
  settle(id=>id===hours.rent||id===hours.stair);
  a.tick();
  expect(a.prop('dry boat high').visible).toBe(false);
  expect(a.prop('dry boat low').visible).toBe(true);
  expect(a.life.read(FIT)?.pending).toBe('job');
  expect(a.prop('lower paper').visible).toBe(true);
  a.life.start(PROGRAMME,{step:'paper',occurrence:1});
  a.life.finish(PROGRAMME,1,{result:'won',choice:'backwards'});
  a.tick();
  expect(a.prop('lower paper').visible).toBe(false);
  a.street.end();
  expect(a.scene.children).toHaveLength(0);
});

test('the lower cue cords, branch and prow retain the three sight lines', async()=>{
  const a=visitStreet();
  painters(a.street);
  await a.street.ready();
  expect(a.prop('apron').scale.y).toBe(1);
  expect(a.prop('prow').rotation.z).not.toBe(0);
  a.life.start(LINES,{step:'boat',occurrence:1}); a.tick();
  expect(a.prop('apron').scale.y).toBeLessThan(.5);
  a.life.advance(LINES,1,{step:'hatch'}); a.tick();
  expect(a.prop('prow').rotation.z).toBe(0);
  expect(Math.abs(a.prop('branches').rotation.z)).toBeLessThan(.05);
  a.life.finish(LINES,1,{result:'won',choice:'open'}); a.tick();
  expect(a.prop('branches').rotation.z).toBeLessThan(-.6);
  a.street.end();
});

test('one surviving cast per hour, from the meal before the fall to a quiet return',()=>{
  let missed = false;
  const cue = (q: unknown) => JSON.stringify(q)===JSON.stringify({past:[hours.stair,'eat']})&&missed;
  const street = {o:{visit:{quests:{holds:cue,done:()=>false}}},life:{read:()=>undefined}} as unknown as Scenery;
  const cast=shifts(street);
  const roster=(h:number)=>cast.flatMap(r=>r.specs.filter(q=>q.arrives(h*120,h)).map(q=>[r.district,q.id]));
  settle(id=>id===hours.rent);
  expect(roster(10).filter(([d])=>d==='red-door')).toHaveLength(2);
  missed=true;
  expect(roster(10).every(([d])=>d==='painters-yard')).toBe(true);
  expect(roster(15)).toContainEqual(['stair-below-red-door','ah-tim']);
  expect(roster(16.5)).toContainEqual(['stair-below-red-door','po']);
  expect(roster(19)).toContainEqual(['mask-yard','po']);
  expect(roster(2)).toHaveLength(0);
  for (const after of [false,true]) {
    missed=false;
    settle(id=>id===hours.rent||after&&id===hours.stair);
    for(let k=0;k<24*12;k++){
      const who=roster(k/12);
      expect(new Set(who.map(([,id])=>id)).size).toBe(who.length);
      if(after)expect(who.some(([d])=>d==='red-door')).toBe(false);
    }
  }
});

test('the live order book includes every stop and releases all meshes, voices and visitors on return',async()=>{
  for (const after of [false,true]) {
    settle(id=>id===hours.rent||after&&id===hours.stair);
    expect(order.open()).toBe(true);
    expect(order.work.map(w=>w.kind)).toEqual(['side','job','job','secret']);
    for (const w of order.work) for(const step of Object.values(w.turns)) {
      expect(stops).toHaveProperty(step.at);
      if(after)expect(['wicket','flats','flap','case','ledge']).not.toContain(step.at);
    }
    const a=visitStreet();
    const people=()=>[...guestsIn(a.scene)].flatMap(g=>g.now(1/60));
    expect(people()).toHaveLength(0);
    show(a.street);
    await a.street.ready();
    expect(people().map(q=>q.who.id).sort()).toEqual(['visitor/ah-tim','visitor/fen','visitor/po']);
    let objects=0,all=0;
    a.scene.traverse(obj=>{
      const m=obj as Mesh;
      if(!m.isMesh)return;
      const points=m.geometry.getAttribute('position').array;
      expect(points.every(Number.isFinite),m.parent?.name).toBe(true);
      objects++;
      all+=m.geometry.index!.count/3;
    });
    expect(objects).toBeLessThan(84);
    expect(all).toBeLessThan(75000);
    a.street.end();
    expect(people()).toHaveLength(0);
    expect(a.scene.children).toHaveLength(0);
  }
});

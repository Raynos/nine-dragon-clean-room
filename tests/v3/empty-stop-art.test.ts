import { Scene, type Mesh } from 'three/webgpu';
import { expect, test } from 'vitest';
import { KitchenRail } from '../../src/districts/kitchen-line/empty-stop-rail';
import { FOOT } from '../../src/districts/kitchen-line/card';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { BASE, bowlAt, cordAt } from '../../src/zone/neighbourhood/kitchen-line/cord';
import { rig } from '../../src/zone/neighbourhood/kitchen-line/rig';
import { kitchens } from '../../src/zone/neighbourhood/kitchen-line/pier';
import { paper, slipWay } from '../../src/zone/neighbourhood/kitchen-line/slip';
import { EMPTY } from '../../src/zone/neighbourhood/kitchen-line/supper';
import { BLANK } from '../../src/zone/neighbourhood/kitchen-line/timetable';
import { breath, trail } from '../../src/zone/neighbourhood/kitchen-line/trail';
import { WINDOWS } from '../../src/zone/neighbourhood/kitchen-line/jobs';
import { BOWL } from '../../src/zone/neighbourhood/meal-rail/orders';
import { streetLife } from '../../src/zone/street-life';
import type { Zone } from '../../src/zone/open';
import { SaveShelf } from './saves/shelf';

test('the cloth and steam agree on two short breaths and one long every cycle', () => {
  const lengths:number[]=[];
  let previous=0;
  for(let n=0;n<480;n++) {
    const t=(n+.5)/100, first=breath(t);
    expect(breath(4.8+t)).toBeCloseTo(first,6);
    if(first>.5 && previous<=.5) lengths.push(0);
    if(first>.5) lengths[lengths.length-1]!++;
    previous=first;
  }
  expect(lengths).toHaveLength(3);
  expect(lengths[0]).toBe(lengths[1]);
  expect(lengths[2]).toBeGreaterThan(3*lengths[0]!);
});

test('turning the scrap leaves it turned, and only the invitation opens behind the last cook', () => {
  const visit=new SaveShelf().visit(), life=streetLife(visit), scene=new Scene();
  const street=new Scenery({visit,game:{scene},near:()=>true} as unknown as Zone,life);
  const group=(name:string)=>scene.getObjectByName('kitchen/'+name)!;
  try {
    trail(street);
    life.start(BLANK,{occurrence:1,step:'high'});
    street.draw();
    expect(group('torn corner').rotation.x).toBeLessThan(.5);
    const closed=group('invitation').rotation.y;
    life.advance(BLANK,1,{step:'cross'});
    street.draw();
    expect(group('torn corner').rotation.x).toBeCloseTo(.82);
    expect(group('invitation').rotation.y).toBe(closed);
    life.advance(BLANK,1,{step:'unfold'});
    life.finish(BLANK,1,{result:'won',choice:'seat'});
    visit.city.clock.tick(1);
    street.draw();
    expect(closed-group('invitation').rotation.y).toBeCloseTo(2.95);
    expect(group('other half').visible && group('roof clamp').visible).toBe(true);
  } finally { street.end(); }
  expect(scene.children).toHaveLength(0);
});

test('the two pulleys take the paper around the west corner of the actual plinth', () => {
  const prev=paper(0);
  expect(prev.x).toBe(-179);
  for(let i=1;i<=240;i++) {
    const p=paper(i/240);
    expect(p.y-FOOT).toBeGreaterThan(2.24);
    expect(Math.hypot(p.x-prev.x,p.z-prev.z,p.y-prev.y)).toBeLessThan(.052);
    expect(Math.max(Math.abs(p.x+179),Math.abs(p.z-6.9))).toBeGreaterThan(3.28);
    Object.assign(prev,p);
  }
  expect(prev.x).toBeCloseTo(-184.7,3);
  expect(prev.z).toBeCloseTo(4.91,3);
  // Both ends sit outside the real awning lips, facing the hole studs.
  expect(paper(0).z).toBeLessThan(3.55+.25-2.3-.24);
  expect(prev.x).toBeLessThan(-182.35+.25-2.3-.24);
  expect(prev.turn).toBeCloseTo(Math.PI*1.25);
  for (const x of [-.239,.239]) {
    const a=prev.x+x*Math.cos(prev.turn), b=prev.z-x*Math.sin(prev.turn);
    expect(Math.abs((a+184.62)*Math.cos(prev.turn)-(b-4.99)*Math.sin(prev.turn)-x)).toBeLessThan(.001);
  }
});

for (const receipt of ['none','meal','felt'] as const) test('both cooks and the two sleeves, previous kitchen choice ' + receipt, () => {
  const visit = new SaveShelf().visit(), life = streetLife(visit), scene=new Scene(), hero={};
  const street = new Scenery({visit,game:{hero,scene},near:()=>true} as unknown as Zone, life);
  const train = new KitchenRail(), station=train.attend(hero);
  const group = (name: string) => scene.getObjectByName('kitchen/'+name)!;
  if(receipt!=='none') {
    life.start(BOWL,{step:'choose',occurrence:1});
    life.finish(BOWL,1,{result:'won',choice:receipt});
  }
  try {
    rig(street); kitchens(street); slipWay(street);
    street.draw();
    expect(group('dishes from the Well').visible).toBe(receipt!=='none');
    expect(group('second stack').visible).toBe(receipt==='meal');
    expect(group('felt strap').visible).toBe(receipt==='felt');
    expect(group('through carriage').visible || group('white sleeve').visible).toBe(false);
    expect(group('hot bowl').visible).toBe(false);
    expect(group('tray').position.y).toBeCloseTo(BASE.y-.065);
    life.start(WINDOWS,{occurrence:1,step:'pass'});
    train.signal('call',4);
    const tray=cordAt(hero)!;
    for(let j=0; j<1700 && !train.signal('open');j++) train.step(1/60);
    expect(train.signal('open')).toBe(true);
    tray.lifting=true;
    for(let i=0;i<=60;i++) {
      tray.up=Math.min(1,i/30);
      tray.through=Math.max(0,i/30-1);
      street.draw();
      expect(group('hot bowl').visible).toBe(true);
      expect(group('window 4').visible && !group('window 7').visible).toBe(true);
      expect(group('white sleeve').visible && group('through carriage').visible).toBe(true);
      const p=group('hot bowl').position, real=bowlAt(tray.up,tray.through);
      expect(Math.hypot(p.x-real.x,p.y-real.y,p.z-real.z)).toBeLessThan(.001);
      expect(group('paddle').visible).toBe(i>30);
    }
    train.step(16); street.draw();
    expect(group('white sleeve').visible || group('through carriage').visible).toBe(false);
    let triangles=0, shapes=0;
    scene.traverse(o=>{
      const m=o as Mesh;
      if(!m.isMesh) return;
      const g=m.geometry;
      expect(Array.from(g.getAttribute('position').array).every(Number.isFinite)).toBe(true);
      triangles+=g.index!.count/3; shapes++;
    });
    console.log({triangles,shapes});
    expect(triangles).toBeGreaterThan(1000);
    expect(triangles).toBeLessThan(18500);
    life.start(EMPTY,{occurrence:1,step:'flame'});
    street.draw();
    const before=group('brass ear').rotation.z;
    life.advance(EMPTY,1,{step:'punch'});
    street.draw();
    expect(group('brass ear').rotation.z).toBeLessThan(before);
  } finally { station.stop(); street.end(); }
  expect(cordAt(hero)).toBeUndefined();
  expect(scene.children).toHaveLength(0);
});

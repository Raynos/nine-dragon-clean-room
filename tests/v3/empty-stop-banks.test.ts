import { Scene, type Mesh } from 'three/webgpu';
import { afterEach, expect, test } from 'vitest';
import hours from '../../story/city-hours.json';
import { settle, whose } from '../../src/zone/city/district';
import { banks, bankside } from '../../src/zone/neighbourhood/kitchen-line/banks';
import { keeper, shadow, shiftAt } from '../../src/zone/neighbourhood/kitchen-line/hours';
import { shun } from '../../src/zone/neighbourhood/kitchen-line/shift';
import { lastPot } from '../../src/zone/neighbourhood/kitchen-line/water';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import type { Zone } from '../../src/zone/open';
import { guestsIn } from '../../src/zone/people';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

afterEach(()=>settle(()=>false));

test('all six water stops name their actual owner, without public buttons or a second quest book',()=>{
  expect(bankside).toHaveLength(6);
  for(const q of Object.values(banks)){
    expect(whose({...q.p,y:q.p.y+.35},null)?.id,q.id).toBe(q.id);
    const lane=bankside.find(b=>b.name===q.id)!;
    expect(lane.work).toHaveLength(0);
    expect(lane.clues).toBeUndefined();
    expect(Object.values(lane.stops)).toEqual([q.p]);
  }
});

test('Shun moves from the wheel to the spoons before the bowl round, and never doubles',()=>{
  const now=keeper();
  expect(now(0,6)).toHaveLength(0);
  settle(k=>k===hours.rent);
  expect(now(0,4.99)).toHaveLength(0);
  const x=new Set<number>();
  for(let t=0;t<25;t+=.11){
    const at=now(t,6);
    expect(at).toHaveLength(1);
    const visitor=at[0]!;
    expect(visitor.who.seed).toBe(shun.seed);
    expect(visitor.pos.z).toBeGreaterThan(-236);
    x.add(+(visitor.pos.x.toFixed(2)));
  }
  expect(x.size).toBeGreaterThan(15);
  for(const h of [8,12,16,19,22])expect(now(7,h)).toHaveLength(0);
  expect([4,5,8,16,22].map(shiftAt)).toEqual([0,1,2,3,0]);
  expect([18.99,19,21.99,22].map(lastPot)).toEqual([false,true,true,false]);
  expect(shadow(8).angle).not.toEqual(shadow(14).angle);
  expect(shadow(9).length).toBeLessThan(.206);
});

for(const bank of bankside) test(bank.name+' starts empty, draws nearby through the shift and leaves cleanly',async()=>{
  settle(k=>k===hours.rent);
  const {show}=await bank.scene!(),visit=new SaveShelf().visit(),scene=new Scene();
  let near=false;
  const street=new Scenery({visit,game:{scene},near:()=>near} as unknown as Zone,streetLife(visit));
  const visible=(name:string)=>scene.getObjectByName('kitchen/'+name)?.visible;
  const groups=()=>scene.children.flatMap(root=>root.children);
  const shown=()=>groups().filter(q=>q.visible);
  try{
    show(street);
    street.draw();
    expect(shown()).toHaveLength(0);
    near=true;
    for(const h of [6,9,14,20,23]){
      visit.city.clock.tick(visit.city.clock.until(h+.01));
      street.draw();
      expect(shown().length).toBeGreaterThan(0);
      if(bank.name===banks.turn.id){
        expect([...guestsIn(scene)]).toHaveLength(1);
        expect([0,1,2].filter(i=>visible('spoon '+i))).toHaveLength(shiftAt(h));
      }
      if(bank.name===banks.paint.id){
        expect(visible('paint shade')).toBe(h===9||h===14);
        expect(visible('rolled shade')).toBe(!visible('paint shade'));
      }
      if(bank.name===banks.dial.id)expect(visible('handle shadow')).toBe(h===9||h===14);
    }
    let triangles=0;
    scene.traverse(o=>{
      const m=o as Mesh;
      if(!m.isMesh)return;
      const g=m.geometry;
      expect(Array.from(g.getAttribute('position').array).every(Number.isFinite)).toBe(true);
      triangles+=g.index!.count/3;
    });
    console.log(bank.name,groups().length,triangles);
    expect(triangles).toBeGreaterThan(0);
    expect(triangles).toBeLessThan(3200);
    near=false;street.draw();
    expect(shown()).toHaveLength(0);
  }finally{street.end();}
  expect(scene.children).toHaveLength(0);
  expect([...guestsIn(scene)]).toHaveLength(0);
});

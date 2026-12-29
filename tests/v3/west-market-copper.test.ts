import { Scene } from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { copper } from '../../src/zone/neighbourhood/west-market/copper';
import { hands } from '../../src/zone/neighbourhood/west-market/hands';
import { stops } from '../../src/zone/neighbourhood/west-market/stops';
import type { Offer, Zone } from '../../src/zone/open';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

test('sort three sizes by sound, without taking Auntie Fong’s job or ringing twice on held use',async()=>{
  const visit=new SaveShelf('after-mission-6').visit(),life=streetLife(visit),scene=new Scene();
  const songs:string[]=[],lines:string[]=[];
  const hero={pos:{...stops.copper},grounded:true};
  let offer:Offer|undefined;
  const o={visit,game:{scene,hero,sound:(name:string)=>songs.push(name)},calm:true,
    mmo:{note:(n:{text:string})=>lines.push(n.text)},offers:(offers:Offer[])=>{offer=offers[0];},
    near:(p:Vec,r:number)=>Math.hypot(hero.pos.x-p.x,hero.pos.y-p.y,hero.pos.z-p.z)<r} as unknown as Zone;
  const street=new Scenery(o,life),hand=hands(o,life);
  copper(street);
  await street.ready();
  const tick=(s:number)=>{visit.city.clock.tick(s);street.draw();hand.tick(s);};
  const money=visit.earner.person.coins;
  try{
    for(let i=0;i<3;i++){
      tick(1);
      const q=offer!,ring=scene.getObjectByName('market/ring-'+i)!;
      expect(q.word).toContain(['small','middle','wide'][i]);
      const initial=ring.position.y;
      q.press();q.press();tick(.095);
      expect(ring.position.y-initial).toBeGreaterThan(.07);
      offer!.press();
      expect(songs).toHaveLength(i+1);
      tick(1);
      expect(ring.position.y).toBeCloseTo(initial,6);
    }
    expect(songs).toEqual(['hit_metal','table_tap','bell']);
    expect(new Set(lines).size).toBe(3);
    expect(lines[2]).toContain('Copper Sam');
    expect(visit.earner.person.coins).toBe(money);
    const stale=offer!;
    hero.pos.x+=3;
    stale.press();tick(1);
    expect(songs).toHaveLength(3);
    expect(offer).toBeUndefined();
  }finally{street.end();hand.end();}
  expect(scene.children).toEqual([]);
});

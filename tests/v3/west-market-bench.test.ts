import { Scene, Texture } from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Zone } from '../../src/zone/open';
import { Shape } from '../../src/look/parts/shape';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { BASKET, basket } from '../../src/zone/neighbourhood/west-market/basket';
import { bench } from '../../src/zone/neighbourhood/west-market/bench';
import { shade } from '../../src/zone/neighbourhood/west-market/shade';
import { take, turn } from '../../src/zone/neighbourhood/work';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

test('the steamer cloth sits on six bowed ribs with a dry reverse and open front',()=>{
  const s=new Shape();
  shade(s);
  const g=s.build(),p=g.getAttribute('position'),n=g.getAttribute('normal');
  const seams=new Set<number>();
  let over=0,under=0;
  for(let i=0;i<p.count;i++){
    expect(p.getY(i)).toBeGreaterThan(2);
    if(Math.abs(p.getZ(i)-.114)<.001 && Math.abs(n.getY(i))>.91){
      const u=p.getX(i);
      if(Math.abs(u/.37-Math.round(u/.37-.5)-.5)>.001)continue;
      if(n.getY(i)>.91){
        expect((2.478+2.199)/2-p.getY(i)).toBeGreaterThan(.029);
        seams.add(Math.round(u*1000));
        over++;
      }else if(n.getY(i)<-.91)under++;
    }
  }
  expect(seams.size).toBe(6);
  expect(over).toBe(under);
  expect(g.index!.count).toBeLessThan(2300);
  g.dispose();
});

test('the pot lifts under the binding and leaves its lead on the cloth, even after closing time', async()=>{
  const visit=new SaveShelf().visit(),life=streetLife(visit),scene=new Scene();
  const noise=new Texture(),screen={wear:{dirt:{noise}}};
  const o={visit,game:{scene},near:()=>true,film:false};
  visit.city.clock.tick(visit.city.clock.until(23));
  const street=new Scenery(o as unknown as Zone,life);
  // Let Props use its unlit test material. Only the plume needs noise.
  Object.assign(o.game,{screen});
  bench(street);
  await street.ready();
  const obj=(id:string)=>scene.getObjectByName('market/'+id)!;
  const plume=scene.getObjectByName('Steam')!,lid=obj('steamer');
  const y=lid.position.y;
  expect(obj('hot-coals').visible).toBe(false);
  expect(plume.visible).toBe(false);
  expect(obj('spoon').visible).toBe(false);
  life.start(BASKET,{step:'wrap',occurrence:1,load:'dark'});
  street.draw();
  expect(lid.position.y-y).toBeGreaterThan(.1);
  expect(obj('soft-reed').visible).toBe(true);
  expect(plume.visible).toBe(true);
  expect(obj('spoon').visible).toBe(false);
  o.film=true;street.draw();
  expect(plume.visible).toBe(false);
  o.film=false;
  life.advance(BASKET,1,{step:'spoon',load:'lead'});
  street.draw();
  expect(lid.position.y).toBe(y);
  expect(obj('soft-reed').visible).toBe(false);
  expect(obj('spoon').visible).toBe(true);
  visit.city.clock.tick(visit.city.clock.until(6));
  street.draw();
  expect(plume.visible).toBe(true);
  expect(obj('hot-coals').visible).toBe(true);
  street.end();
  expect(scene.children).toEqual([]);
  noise.dispose();
});

for(const hour of [10,12])test('the '+hour+' o’clock stamping works with or without Pak on the terrace',async()=>{
  const visit=new SaveShelf('after-mission-6').visit(),life=streetLife(visit),scene=new Scene();
  const clock=visit.city.clock;
  clock.tick(clock.until(hour));
  life.start(BASKET,{occurrence:1,step:'wrap',load:'dark'});
  const street=new Scenery({game:{scene},visit,near:()=>true} as unknown as Zone,life);
  bench(street);
  await street.ready();
  expect(scene.getObjectByName('market/loan-stamp')?.visible).toBe(hour===10);
  const act=()=>take(life,basket,turn(life,basket,clock.now)!,0,clock.now);
  expect(act()?.changed).toBe(true);
  street.draw();
  expect(scene.getObjectByName('market/spoon')?.visible).toBe(true);
  expect(act()?.reply).toContain('stamp');
  expect(life.read(BASKET)?.step).toBe('brass');
  clock.tick(clock.until(hour===10?12:10));street.draw();
  expect(scene.getObjectByName('market/loan-stamp')?.visible).toBe(hour!==10);
  street.end();
});

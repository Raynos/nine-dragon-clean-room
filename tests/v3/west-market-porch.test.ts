import { Box3,Scene } from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Zone } from '../../src/zone/open';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { BASKET } from '../../src/zone/neighbourhood/west-market/basket';
import { POLE } from '../../src/zone/neighbourhood/west-market/jobs';
import { porch } from '../../src/zone/neighbourhood/west-market/porch';
import { scale } from '../../src/zone/neighbourhood/west-market/scale';
import { stops,stove } from '../../src/zone/neighbourhood/west-market/stops';
import { at, STANDS, stoolsOf } from '../../src/districts/kitchen-line/where';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

for (const choice of ['low','public']) test('a ' + choice + ' weighing reaches the correct stove on another visit', async () => {
  const shelf = new SaveShelf('after-mission-6'), before = shelf.visit();
  streetLife(before).start(BASKET,{occurrence:1,step:'finish'});
  streetLife(before).finish(BASKET,1,{result:'won',choice});
  before.keep();
  const visit = shelf.copy().visit(), scene = new Scene();
  const street = new Scenery({visit, game:{scene}, near:()=>true} as unknown as Zone,streetLife(visit));
  porch(street);
  scale(street);
  await street.ready();
  const has = (name: string) => scene.getObjectByName('market/'+name)!.visible;
  expect(has('embers')).toBe(true);
  expect(has('second-weighing')).toBe(choice==='low');
  expect(has('test-pair')).toBe(choice==='low');
  expect(has('tare')).toBe(choice==='public');
  expect(has('pebble')).toBe(false);
  expect(has('kitchen-tokens')).toBe(choice==='low');
  expect(has('kitchen-plate')).toBe(choice==='public');
  const p = stove(1.83,.35);
  const first = STANDS[0];
  for (const [x,,z] of [...stoolsOf(first,0),at(first,-.35,-.55)]) expect(Math.hypot(x-p.x,z-p.z)).toBeGreaterThan(1.34);
  expect(first.wide/2).toBeLessThan(1.83-.269);
  street.end();
  expect(scene.children).toHaveLength(0);
});

test('Fook installs every delivered load, retaining each earlier repair over Continue',async()=>{
  let shelf=new SaveShelf('after-mission-6');
  for(let occurrence=1;occurrence<=4;occurrence++){
    const before=shelf.visit(),order=streetLife(before);
    expect(order.start(POLE,{step:'go5',occurrence})).toBe(true);
    before.keep();shelf=shelf.copy();
    const visit=shelf.visit(),life=streetLife(visit),scene=new Scene();
    const street=new Scenery({visit,game:{scene},near:()=>true} as unknown as Zone,life);
    porch(street);await street.ready();
    const parts=['shutter','rail','yoke'].map(k=>scene.getObjectByName('market/fitted-'+k)!);
    expect(parts.filter(g=>g.visible).length).toBe(Math.min(3,occurrence-1));
    expect(life.finish(POLE,occurrence,{result:'won',choice:'delivered'})).toBe(true);
    visit.holdHour(12);street.draw();
    expect(parts.filter(g=>g.visible).length).toBe(Math.min(3,occurrence));
    for(const g of parts)if(g.visible){
      const box=new Box3().setFromObject(g);
      expect(box.min.y).toBeGreaterThan(233.08);
      expect(box.max.x).toBeLessThan(stops.porch.x-.28);
    }
    const open=parts[0].position.x;
    visit.holdHour(22);street.draw();
    expect(open-parts[0].position.x).toBeGreaterThan(.17);
    street.end();visit.keep();shelf=shelf.copy();
    expect(scene.children).toHaveLength(0);
  }
});

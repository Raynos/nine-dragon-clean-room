import { Scene } from 'three/webgpu';
import { afterEach, expect, test } from 'vitest';
import hours from '../../story/city-hours.json';
import { people } from '../../src/districts/kitchen-line/people';
import { settle } from '../../src/zone/city/district';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { site, stops } from '../../src/zone/neighbourhood/kitchen-line/places';
import { show } from '../../src/zone/neighbourhood/kitchen-line/scene';
import { workers, yan } from '../../src/zone/neighbourhood/kitchen-line/shift';
import { nightSeat } from '../../src/zone/neighbourhood/kitchen-line/table';
import { EMPTY } from '../../src/zone/neighbourhood/kitchen-line/supper';
import { cordAt } from '../../src/zone/neighbourhood/kitchen-line/cord';
import { guestsIn, planOf } from '../../src/zone/people';
import { streetLife } from '../../src/zone/street-life';
import type { Zone } from '../../src/zone/open';
import { SaveShelf } from './saves/shelf';

afterEach(() => settle(()=>false));

test('the cook, carrier and keeper retain one identity through each change of clothes', () => {
  const {own,plan}=planOf(people,site,{phone:true}), all=[...people.stands,...people.rounds];
  for(const id of ['cook-4','cook-1','waits-bag','carries-water','carries-bowls','takes-bowls','washes','bones-train','signal-early'])
    expect(own.has(site+'/'+id),id).toBe(true);
  for(const name of ['Po-ying','Yan','Shun']) {
    const residents=plan.residents.filter(p=>own.get(p.id)?.name===name);
    expect(residents.length,name).toBeGreaterThan(0);
    expect(new Set(residents.map(p=>p.seed)).size).toBe(1);
    expect(new Set(residents.map(p=>p.voice)).size).toBe(1);
    for(let hour=0;hour<24;hour+=.125){
      const present=all.filter(p=>p.name===name && (!p.hours || (p.hours[0]<=p.hours[1]
        ? hour>=p.hours[0] && hour<p.hours[1]:hour>=p.hours[0]||hour<p.hours[1])));
      expect(present.length,name+' '+hour).toBe(name==='Po-ying' ? 1 :
        Number(name==='Shun' ? hour>=8 && hour<22 : hour>=5 && hour<18));
    }
  }
  expect(people.rounds.find(p=>p.id==='carries-bowls')?.along.length).toBeGreaterThan(9);
});

for(const choice of ['open','relay','table'])test(choice+' through two cold visits, clean retire and one real supper', () => {
  settle(k=>k===hours.rent);
  const shelf=new SaveShelf(), v=shelf.visit(), first=streetLife(v);
  if(choice!=='open') {
    first.start(EMPTY,{occurrence:1,step:'supper'});
    first.finish(EMPTY,1,{choice,result:'won'});
    v.keep();
  }
  const scene=new Scene(), hero={};
  for(const atWell of [false,true,false,true]){
    const visit=shelf.copy().visit(), life=streetLife(visit);
    const near=(p:typeof stops.pot)=> atWell === (p.x>0);
    const street=new Scenery({visit,game:{scene,hero},near} as unknown as Zone,life);
    const g=(name:string)=>scene.getObjectByName('kitchen/'+name);
    try {
      show(street);
      street.draw();
      if(atWell){
        expect(g('211 m return')?.visible).toBe(choice==='relay');
        expect(g('short cord')).toBeUndefined();
        expect(cordAt(hero)).toBeUndefined();
        continue;
      }
      const after=workers(street);
      expect([...guestsIn(scene)]).toHaveLength(1);
      expect(after(0,16)).toHaveLength(0);
      expect(after(0,18)[0]?.who.seed).toBe(yan.seed);
      const where=new Set<string>();
      for(let t=0;t<60;t+=.31) for(const worker of after(t,18.5)) {
        where.add(worker.pos.x.toFixed(1));
        if(worker.doing==='sit') expect(worker.job).toBe('sit');
      }
      expect(where.size>30).toBe(choice==='relay');
      expect(after(0,19)[0]?.doing==='sit').toBe(choice==='table');
      expect(after(0,22).length).toBe(Number(choice==='table'));
      if(choice==='table')expect(after(0,22)[0]?.pos).toEqual(nightSeat);
      visit.city.clock.tick(visit.city.clock.until(23));
      street.draw();
      expect(g('outbound')?.visible).toBe(choice==='relay');
      expect(g('extra stool')?.visible).toBe(choice==='table');
      expect(g('apron')?.visible).toBe(choice==='table');
      expect(g('211 m return')).toBeUndefined();
      visit.city.clock.tick(visit.city.clock.until(8));
      street.draw();
      expect(g('apron')?.visible).toBe(false);
    } finally { street.end(); }
    expect([...guestsIn(scene)]).toHaveLength(0);
    expect(cordAt(hero)).toBeUndefined();
    expect(scene.children).toHaveLength(0);
  }
});

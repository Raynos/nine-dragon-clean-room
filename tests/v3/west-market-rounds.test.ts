import { expect, test } from 'vitest';
import { DAY } from '../../src/zone/clock';
import type { Zone } from '../../src/zone/open';
import { guestsIn } from '../../src/zone/people';
import { hoistSignal } from '../../src/zone/public/circuit';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { TOWEL, POLE } from '../../src/zone/neighbourhood/west-market/jobs';
import { people } from '../../src/zone/neighbourhood/west-market/people';
import { chaiRound, pakAway, pakBegins, pakRound, roundTime } from '../../src/zone/neighbourhood/west-market/rounds';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

test('Pak takes all six flights each way, works on the porch and returns to the same bench', () => {
  const sample=pakRound();
  const at=(n:number)=>sample(pakBegins+n*24/DAY,false,false);
  const start={...at(0).pos};
  let prior=start, minimum=Infinity, waited=0;
  for(let n=0;n<=roundTime.mend+3;n+=.25){
    const q=at(n), p=q.pos;
    minimum=Math.min(minimum,p.y);
    if(p.y<233 && q.idle && q.pose==='winds')waited+=.25;
    expect(Math.hypot(p.x-prior.x,p.z-prior.z)).toBeLessThan(.284);
    expect(Math.abs(p.y-prior.y)).toBeLessThan(.23);
    prior={...p};
  }
  expect(minimum).toBeCloseTo(232.55,1);
  expect(waited).toBeGreaterThan(120);
  expect(prior).toEqual(start);
  expect(sample(10,false,false).pos.y).toBeCloseTo(232.55,1);
  expect(pakAway(10)).toBe(true);
  expect(sample(12,true,false).pos).toEqual(start);
  expect(pakAway(12)).toBe(false);
});

test('a live net cue and a meal change the hands, and a second worker does not turn up beside Chai', () => {
  const chai=chaiRound();
  expect(chai(2,6).holds).toContain('crate');
  expect(chai(15,13).holds).toContain('bowl');
  expect(chai(roundTime.tea-4,13).holds).toContain('pole');
  const visit=new SaveShelf().visit(),life=streetLife(visit);
  visit.city.clock.tick(visit.city.clock.until(8));
  const street=new Scenery({game:{scene:{add(){},remove(){}}},
    near:()=>true,visit} as unknown as Zone, life);
  people(street);
  const cue=hoistSignal(17,6);
  const all=()=>[...guestsIn(street.o.game.scene)].flatMap(h=>h.now(.016));
  const worker=(id:string)=>all().find(q=>q.who.id==='visitor/'+id);
  try {
    cue.update(5);
    expect(worker('mender-pak')?.pose).toBe('points');
    cue.update(6.1);
    expect(worker('mender-pak')?.pose).not.toBe('points');
    expect(worker('one-shoe')?.job).toBe('sit');
    expect(worker('copper-buyer')).toBeDefined();
    expect(worker('runner-chai')).toBeDefined();
    life.start(TOWEL,{step:'lift',occurrence:1});
    expect(worker('runner-chai')?.pose).toBe('points');
    life.finish(TOWEL,1,{result:'won'});
    expect(worker('runner-chai')).toBeUndefined();
    visit.city.clock.tick(89.9);
    expect(worker('runner-chai')).toBeUndefined();
    visit.city.clock.tick(.2);
    expect(worker('runner-chai')).toBeDefined();
    life.start(POLE,{step:'go1',occurrence:1});
    visit.city.clock.tick(180);
    expect(worker('runner-chai')).toBeUndefined();
    life.finish(POLE,1,{result:'won'});
    expect(worker('runner-chai')).toBeDefined();
  } finally { cue.end();street.end(); }
  expect(all()).toEqual([]);
});

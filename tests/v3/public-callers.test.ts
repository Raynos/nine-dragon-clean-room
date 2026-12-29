import { expect, test } from 'vitest';
import type { Mark } from '../../src/mmo/state';
import type { Zone } from '../../src/zone/open';
import big from '../../src/zone/open/big';
import { askPair, nextTurning, quietWay } from '../../src/zone/public/callers';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

const source = 'tale/hum-street/fan', key = 'guide/hum-street/quiet';
function start(choice = 'private') {
  const shelf = new SaveShelf('after-mission-6'), visit = shelf.visit(), life = streetLife(visit);
  life.start(source,{step:'finish',occurrence:1});
  life.finish(source,1,{result:'won',choice});
  visit.keep();
  return shelf;
}

async function journey(shelf: SaveShelf) {
  const visit = shelf.visit(), life = streetLife(visit);
  const pos = {...quietWay[0]!.at}, heard: string[] = [];
  let signs: readonly Mark[] = [];
  const mmo = { followed:'main-story', note(n: { text: string }) {heard.push(n.text);} };
  const o = { visit, place:'city', calm:true, step:61, busy:true, played:false, game:{hero:{pos}}, mmo,
    marks(m: readonly Mark[]) { signs=m; }, soon(){visit.keep();} };
  const part = await big.begin(o as unknown as Zone);
  return {o,life,visit,pos,heard, signs:() => signs, tick:() => part!.tick?.(.3), end:() => part!.end?.()};
}

test('a private call survives the stair, a title return and an interruption without claiming the tracker',async () => {
  const box = start(), a = await journey(box);
  a.tick(); expect(a.signs()).toEqual([]);
  expect(askPair(a.visit)).toBe(true);
  expect(askPair(a.visit)).toBe(false);
  a.visit.keep(); a.tick();
  expect(a.signs()).toEqual([expect.objectContaining({id:key,kind:'friend',over:1.1,rim:true})]);
  const halfway = quietWay.findIndex(q => q.name==='Halfway down');
  Object.assign(a.pos,quietWay[halfway]!.at);
  a.tick();
  const step = a.signs()[0]!;
  expect(step.at.y).toBeLessThan(a.pos.y);
  a.end(); expect(a.signs()).toEqual([]);
  const b = await journey(box.copy());
  Object.assign(b.pos,a.pos); b.tick(); expect(b.signs()[0]).toEqual(step);
  b.o.played = true; b.tick(); expect(b.signs()).toEqual([]);
  b.o.played = false; b.o.step = 1; b.tick(); expect(b.signs()).toEqual([]);
  b.o.step = 61; b.o.calm = false; b.tick(); expect(b.signs()).toEqual([]);
  b.o.calm = true; b.tick(); expect(b.signs()[0]).toEqual(step);
  const person = b.visit.earner.person, {coins,xp} = person;
  for (let i=halfway+1; i<quietWay.length; i++) {
    Object.assign(b.pos,quietWay[i]!.at); b.tick();
    if (i+1<quietWay.length) expect(b.signs()[0]?.at).toEqual(quietWay[i+1]?.at);
  }
  b.tick(); expect(b.signs()).toEqual([]);
  expect(b.heard.filter(x=>x?.includes('West gate'))).toHaveLength(1);
  expect(b.life.read(key)).toMatchObject({occurrence:1,result:'won',paid:[]});
  expect(b.life.read(source)).toMatchObject({choice:'private',result:'won'});
  expect(b.o.mmo.followed).toBe('main-story');
  expect(person).toMatchObject({coins,xp});
  b.end();
});

test('the public class cannot call a guide, and going elsewhere frees the private pair until asked again',async () => {
  expect(askPair(start('bench').visit())).toBe(false);
  const a = await journey(start());
  askPair(a.visit); a.tick();
  a.pos.y -= 30; a.tick();
  expect(a.life.read(key)).toMatchObject({result:'left',paid:[]});
  expect(a.heard).toEqual([]);
  Object.assign(a.pos,quietWay[0]!.at);
  a.tick(); expect(a.signs()).toEqual([]);
  expect(askPair(a.visit)).toBe(true);
  a.tick(); expect(a.signs()).toHaveLength(1);
  expect(a.life.read(key)?.occurrence).toBe(2);
  expect(nextTurning({x:34.25,y:64,z:106})).toBe('away');
  a.end();
});

test('the electrical cut suspends an open private line and a repair restores the same direction', async () => {
  const a = await journey(start()), v = a.visit;
  v.city.tick(v.city.clock.until(20));
  askPair(v); a.tick();
  const sign = a.signs()[0];
  expect(sign).toBeDefined();
  const due = v.earner.person.played + 360;
  a.life.start('event/blackout',{occurrence:1,step:'warning',due});
  a.tick(); expect(a.signs()).toEqual([]);
  expect(a.life.read('event/blackout')).toMatchObject({step:'warning',due});
  expect(a.life.finish('event/blackout',1,{result:'won'})).toBe(true);
  a.tick(); expect(a.signs()[0]).toEqual(sign);
  a.end();
});

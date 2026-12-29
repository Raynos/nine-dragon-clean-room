// Events written before the street ledger already have an outcome. A title
// return must not count as doing that job, sending news, or hearing an alarm.
import { expect, test } from 'vitest';
import type { Zone } from '../../src/zone/open';
import big from '../../src/zone/open/big';
import events, { type How } from '../../src/zone/parts/events';
import news from '../../src/zone/parts/news';
import { aftermath } from '../../src/zone/public/away';
import { receiver } from '../../src/zone/public/relay';
import { eventKey, incidents } from '../../src/zone/public/sites';
import { publicShift } from '../../src/zone/public/wire';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

type Old = 'one-tap'|'on-the-cart';
function old(id: Old, how: How) {
  const shelf = new SaveShelf('after-mission-6'), v = shelf.visit();
  v.file.mine.get(events).been[id] = { how, at: 775, won: how==='won' ? 3 : 0 };
  v.keep();
  const key = 'both-hands.mine.1', data = JSON.parse(shelf.getItem(key)!);
  delete data.parts['street-life'];
  shelf.setItem(key,JSON.stringify(data));
  return shelf;
}

async function arrive(shelf: SaveShelf) {
  const visit=shelf.visit();
  let writes=0;
  const o = { place:'city', visit, calm:true, step:82, mmo:{}, soon(){ writes++; } };
  const run = await big.begin(o as unknown as Zone);
  run?.tick?.(.25); run?.end?.();
  return { visit, writes };
}

for (const id of ['on-the-cart','one-tap'] as const) for (const how of ['won','lost','left'] as const)
  test('a pre-ledger '+id+' '+how+' reaches its other street but is never re-awarded or announced',async()=>{
    const source = old(id,how), first = source.copy(), original = source.visit();
    const oldPlay = original.earner.person, paid = {coins:oldPlay.coins, xp:oldPlay.xp, level:oldPlay.level};
    const heard = original.file.mine.get(news), history = original.file.mine.get(events);
    const {visit, writes} = await arrive(first), life=streetLife(visit), to = incidents[id].receives;
    expect(aftermath(visit,id)).toMatchObject({occurrence:1,result:how,paid:[]});
    expect(receiver(visit,to)).not.toBe(id);
    expect(life.read(eventKey(id))).toMatchObject({occurrence:1,step:'legacy',result:how,paid:[]});
    expect(life.read(eventKey(id))?.pending).toBeUndefined();
    expect(life.read(eventKey(id))?.repaired).toBeUndefined();
    expect(publicShift(visit,id)?.outcome).toMatchObject({at:775,result:how});
    expect(visit.file.mine.get(events)).toEqual(history);
    expect(visit.file.mine.get(news)).toEqual(heard);
    expect(visit.earner.person).toMatchObject(paid);
    expect(writes).toBe(1); visit.keep();
    const back = await arrive(first.copy());
    expect(back.writes).toBe(0);
    expect(aftermath(back.visit,id)).toEqual(aftermath(visit,id));
    expect(back.visit.file.mine.get(news)).toEqual(heard);
    expect(back.visit.file.mine.get(events)).toEqual(history);
    expect(back.visit.earner.person).toMatchObject(paid);
    expect(streetLife(source.visit()).read(eventKey(id))).toBeUndefined();
  });

test('the old result does not replace a more recent street record or an ongoing shift',async()=>{
  const shelf=old('one-tap','left'), v=shelf.visit(), life=streetLife(v);
  life.start('event/one-tap',{step:'fill',occurrence:2,progress:71,due:v.earner.person.played+90});
  life.start('street-record/one-tap',{step:'fill',occurrence:1});
  life.finish('street-record/one-tap',1,{result:'lost'});
  life.mend('street-record/one-tap',1,'padlock');
  v.keep();
  const {visit,writes} = await arrive(shelf.copy());
  expect(writes).toBe(0);
  expect(aftermath(visit,'one-tap')).toMatchObject({occurrence:1,result:'lost',repaired:'padlock'});
  expect(streetLife(visit).read('event/one-tap')).toMatchObject({occurrence:2,progress:71,step:'fill'});
  expect(publicShift(visit,'one-tap')?.state).toBe('active');
});

test('a settled event missing only its receiving record keeps its repaired branch and its first claim',async()=>{
  const box = new SaveShelf('after-mission-6'), v=box.visit(), life=streetLife(v);
  life.start('event/on-the-cart',{step:'push',occurrence:3,progress:9,where:'landing/9'});
  life.finish('event/on-the-cart',3,{result:'lost'});
  life.mend('event/on-the-cart',3,'boards');
  life.start('event/payday',{step:'joined',occurrence:4,progress:2});
  life.finish('event/payday',4,{result:'won',pending:'first'});
  v.keep();
  const {visit} = await arrive(box.copy());
  expect(aftermath(visit,'on-the-cart')).toMatchObject({occurrence:3,result:'lost',repaired:'boards',progress:9,where:'landing/9'});
  expect(aftermath(visit,'payday')).toMatchObject({occurrence:4,result:'won',progress:2});
  expect(streetLife(visit).read('event/payday')).toMatchObject({pending:'first',paid:[]});
  expect(aftermath(visit,'payday')?.pending).toBeUndefined();
  expect(visit.file.mine.get(news)).toEqual(v.file.mine.get(news));
});

test('an older slot keeps one result visible during a second alarm and cannot mend the old one through a stale press',async()=>{
  const save=old('on-the-cart','lost'), {visit}=await arrive(save), life=streetLife(visit);
  expect(life.start('event/on-the-cart',{step:'warning',occurrence:2,due:visit.earner.person.played+37})).toBe(true);
  expect(life.mend('event/on-the-cart',1,'boards')).toBe(false);
  visit.keep();
  const b=await arrive(save.copy());
  expect(aftermath(b.visit,'on-the-cart')).toMatchObject({occurrence:1,result:'lost'});
  expect(publicShift(b.visit,'on-the-cart')).toMatchObject({state:'warning',occurrence:2});
  expect(b.writes).toBe(0);
});

test('a future street book remains unchanged even if the original events contain a record',async()=>{
  const save=old('one-tap','won'), key='both-hands.mine.1', value=JSON.parse(save.getItem(key)!);
  const future={v:777,entries:{'future/ferry':{old:'no'}},extra:'untouched'};
  value.parts['street-life']=future; save.setItem(key,JSON.stringify(value));
  const {visit,writes}=await arrive(save);
  expect(writes).toBe(0); visit.keep();
  expect(JSON.parse(save.getItem(key)!).parts['street-life']).toEqual(future);
});

test('fresh heroes do not inherit the incident of another hero in their city',async()=>{
  const source=old('one-tap','lost'), first=await arrive(source); first.visit.keep();
  const second=source.visit('2'), o={place:'city',visit:second,mmo:{},soon(){throw Error('Unexpected migration');}};
  const run=await big.begin(o as unknown as Zone); run?.end?.();
  expect(aftermath(second,'one-tap')).toBeUndefined();
  expect(streetLife(second).read('event/one-tap')).toBeUndefined();
});

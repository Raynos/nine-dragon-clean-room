import { expect, test } from 'vitest';
import { streetLife } from '../../src/zone/street-life';
import events from '../../src/zone/parts/events';
import { settle } from '../../src/zone/neighbourhood/work';
import { linesFor, type Goods } from '../../src/zone/supply/timetable';
import { orders } from '../../src/zone/supply/orders';
import { handle, influence, leftover, rescue, status, ticket, work } from '../../src/zone/supply/ledger';
import { SaveShelf } from './saves/shelf';

const results: [Goods, number, string][] = [
  ['breakfast', 0, 'window'], ['breakfast', 1, 'walk'],
  ['bedding', 0, 'side'], ['bedding', 1, 'held'], ['bedding', 2, 'spliced'],
  ['light', 0, 'relay'], ['light', 1, 'link'],
  ['materials', 0, 'landing'], ['materials', 1, 'table'],
  ['wind', 0, 'kite'], ['wind', 1, 'awning'],
];
const run = (id: Goods, branch = 0) => {
  const r = linesFor(id);
  let shelf = new SaveShelf('after-mission-6');
  let v = shelf.visit();
  const order = orders[id], now = () => v.city.clock.now, life = () => streetLife(v);
  for (let i = 0; i < 12; i++) {
    const t = work(life(), r, now());
    if (!t) break;
    if (t.step === 'wait') {
      expect(handle(life(),r,t,0,now())).toBeNull();
      v.city.clock.tick(8.1);
    }
    const index = t.step === 'decide' ? branch : 0;
    expect(handle(life(),r,t,index,now())?.changed).toBe(true);
    expect(handle(life(),r,t,index,now())).toBeNull();
    v.keep();
    shelf = shelf.copy(); v = shelf.visit();
  }
  return { shelf, v, r, order, now, life: life() };
};

test.each(results)('%s branch %i leaves one wage. The arrival and previous choice survive a repeat', (id, b, choice) => {
  const { v, r, order, now, life } = run(id,b);
  expect(life.read(order.id)).toMatchObject({ result: 'won', choice, pending: 'job' });
  const paid: string[] = [];
  expect(settle(life,order,k=>paid.push(k))).toBe(true);
  expect(settle(life,order,k=>paid.push(k))).toBe(false);
  expect(paid).toEqual(['job']);
  const eta = life.read(ticket(r))!.due!;
  expect(eta).toBeGreaterThan(now());
  expect(status(life,r,eta-.05).done).toBeUndefined();
  expect(status(life,r,eta+.05).done).toBe(choice);
  v.city.clock.tick(Math.max(order.again!,eta-now()) + 2);
  const offer = work(life,r,now())!;
  expect(offer.occurrence).toBe(2);
  expect(handle(life,r,offer,0,now())?.changed).toBe(true);
  expect(status(life,r,now()).done).toBe(choice);
});

test('the reel passes from the Night Market to a child. A stale menu cannot return it twice', () => {
  const { life, r, now, v } = run('light');
  expect(leftover(life,r,now(),false)).toBeUndefined();
  v.city.clock.tick(r.cycle + r.arrive);
  const loose = leftover(life,r,now(),false)!;
  expect(loose.at).toBe('shelter');
  expect(rescue(life,r,loose,now(),false)).toBe(true);
  expect(rescue(life,r,loose,now(),false)).toBe(false);
  const child = leftover(life,r,now(),false)!;
  expect(child.at).toBe('school');
  expect(rescue(life,r,child,now(),false)).toBe(true);
  expect(influence(v,life).reel).toBe(true);
  expect(life.read(child.id)?.paid).toEqual([]);
});

test('only after the story can the old torn kite be recovered. The shelter remains on the bridge', () => {
  const { life, r, now, v } = run('wind',1);
  v.city.clock.tick(r.cycle + r.arrive);
  expect(leftover(life,r,now(),false)).toBeUndefined();
  const kite = leftover(life,r,now(),true)!;
  expect(rescue(life,r,kite,now(),true)).toBe(true);
  expect(status(life,r,now()).done).toBe('awning');
  expect(influence(v,life).kite).toBe(true);
  expect(rescue(life,r,kite,now(),true)).toBe(false);
});

test('the old cart loss is preserved. A fresh occurrence overrides it without rewriting the event', () => {
  const v = new SaveShelf().visit(), life = streetLife(v), id = 'event/on-the-cart';
  v.file.mine.get(events).been['on-the-cart'] = { at: 1, how: 'lost', won: 0 };
  expect(influence(v,life).bed).toBe('lost');
  life.start(id,{ occurrence:2, step:'signal' });
  expect(influence(v,life).bed).toBe('active');
  life.finish(id,2,{ result:'left' }); life.mend(id,2,'stowed');
  expect(influence(v,life).bed).toBe('mended');
  expect(life.read(id)).toMatchObject({ result:'left', repaired:'stowed', paid:[] });
});

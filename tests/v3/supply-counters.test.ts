import { expect, test } from 'vitest';
import type { Vec } from '../../src/core/hook';
import type { Quest } from '../../src/mmo/state';
import type { Offer, Zone } from '../../src/zone/open';
import { streetLife } from '../../src/zone/street-life';
import { point, sites, type Site } from '../../src/zone/supply/sites';
import { orders } from '../../src/zone/supply/orders';
import { counters } from '../../src/zone/supply/counters';
import { handle, ticket, work } from '../../src/zone/supply/ledger';
import { lines } from '../../src/zone/supply/timetable';
import { SaveShelf } from './saves/shelf';

type Row = { text?: string; act?: string; do?(): void };
function stage(site: Site) {
  const v = new SaveShelf().visit(), life = streetLife(v), pos = point(sites[site]);
  let offered: Offer[] = [], rows: Row[] = [], log: Quest[] = [], saved = 0, paid: string[] = [];
  const notes: string[] = [];
  const o = {
    visit:v, game:{ hero:{ pos, grounded:true }, sound(){} }, calm:true,
    haul:{ gives: (_: unknown, name: string) => paid.push(name) },
    mmo:{ note(q:{text:string}){ notes.push(q.text); }, log(_:string, q: Quest[]) { log=q; } },
    near:(p:Vec,r:number)=>Math.hypot(p.x-pos.x,p.y-pos.y,p.z-pos.z)<r,
    menu:(make:(shut:()=>void)=>{ rows():Row[] })=>{ rows=make(()=>{rows=[];}).rows(); },
    soon(){ saved++; }, offers(q:Offer[]) { offered=q; },
  };
  const desk = counters(o as unknown as Zone,life);
  const go = (where: Site) => { Object.assign(pos,point(sites[where])); desk.tick(.4); };
  const closest = () => offered.find(q=>o.near(q.at,.01))!;
  return { desk, o, v, life, go, closest, rows:()=>rows, saves:()=>saved, log:()=>log, paid, notes };
}

test.each(lines.map(r=>[r.id] as const))('%s can be picked up at any work stop without a prior visit', id => {
  const order = orders[id];
  for (const where of Object.keys(order.stops) as Site[]) {
    const d=stage(where);
    d.closest().press();
    expect(d.rows()[0].text).toBe(order.stops[where]);
    expect(d.life.read(order.id)).toBeUndefined();
    const accept=d.rows().find(r=>r.act)!.do!;
    d.o.calm=false; accept(); d.o.calm=true;
    expect(d.saves()).toBe(0);
    accept(); accept();
    expect(d.saves()).toBe(1);
    const started = d.life.read(order.id)!;
    expect(d.log()[0]?.at).toEqual(point(sites[order.turns[started.step].at]));
    d.desk.stop(); expect(d.log()).toEqual([]);
    expect(d.paid).toEqual([]);
  }
});

test('a shelf hold lasts across refreshes. Moving or leaving cancels the old button, never its paid receipt', () => {
  const d=stage('door');
  d.closest().press(); d.rows().find(r=>r.act)!.do!();
  d.go('shelf'); d.closest().press(); d.rows().find(r=>r.act==='Hold the turning shelf')!.do!();
  const hold = d.closest();
  expect(hold.hold).toBeGreaterThan(1);
  d.desk.tick(.4); expect(d.closest()).toBe(hold);
  d.go('stair'); hold.press(); expect(d.paid).toEqual([]);
  d.go('shelf'); d.closest().press(); hold.press(); d.desk.tick(.4);
  expect(d.paid).toEqual(['The blue binding']);
  expect(d.life.read(orders.bedding.id)?.paid).toEqual(['job']);
  expect(d.log()).toEqual([]);
  d.desk.stop(); hold.press(); expect(d.paid.length).toBe(1);
});

test('the receiver sees the next bed arrive even if both shifts chose to hold the shelf', () => {
  const d = stage('shelf');
  for (let i = 0; i < 2; i++) {
    d.closest().press(); d.rows().find(r => r.act)!.do!();
    d.closest().press(); d.rows().find(r => r.act === 'Hold the turning shelf')!.do!();
    d.closest().press();
    d.go('door');
    d.closest().press();
    expect(d.rows().some(r => r.text?.includes('out for delivery'))).toBe(true);
    const due = d.life.read('supply/delivered/bedding')!.due!;
    d.v.city.clock.tick(due - d.v.city.clock.now + 1);
    d.desk.tick(.4); d.closest().press();
    expect(d.rows().some(r => r.text?.includes('out for delivery'))).toBe(false);
    d.v.city.clock.tick(651);
    d.go('shelf');
  }
});

test.each(lines.map(r=>[r.id,r] as const))('%s retires its request and tells the result at every counter until the next shift', (id,r) => {
  const d = stage(r.hands[1].site), clock = d.v.city.clock, order = orders[id];
  const stops = Object.keys(order.stops) as Site[];
  for (let i = 0; i < 10; i++) {
    const t = work(d.life,r,clock.now);
    if (!t) break;
    expect(handle(d.life,r,t,0,clock.now)?.changed).toBe(true);
  }
  const due = d.life.read(ticket(r))!.due!;
  for (const where of stops) {
    d.go(where); d.closest().press();
    expect(d.rows().some(row => row.text?.includes('out for delivery'))).toBe(true);
    expect(d.rows().map(row => row.text)).not.toContain(order.stops[where]);
  }
  clock.tick(due - clock.now + 1);
  for (const where of stops) {
    d.go(where); d.closest().press();
    const lines = d.rows().map(row => row.text).filter(Boolean);
    expect(lines).not.toContain(order.stops[where]);
    expect(lines).toContain('Another order comes with the next shift.');
    expect(lines.length).toBeGreaterThan(1);
  }
  clock.tick(1200);
  d.go(stops[0]); d.closest().press();
  expect(d.rows()[0].text).toBe(order.stops[stops[0]]);
});

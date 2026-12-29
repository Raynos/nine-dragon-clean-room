import { expect, test } from 'vitest';
import { spots } from '../../src/districts/linen-walk/site';
import type { Lane } from '../../src/zone/neighbourhood/lanes';
import { SaveShelf } from './saves/shelf';
import { delivery } from '../../src/zone/public/shifts';
import { streetLife } from '../../src/zone/street-life';
import { take, turn, settle, type Work } from '../../src/zone/neighbourhood/work';
import { MINUTE, minute } from '../../src/zone/neighbourhood/four-towers/minute';
import { trolley, lids, evening } from '../../src/zone/neighbourhood/four-towers/jobs';
import { whisper, glass } from '../../src/zone/neighbourhood/four-towers/secrets';
import { gap, leg, Load } from '../../src/zone/neighbourhood/four-towers/route';
import { stops } from '../../src/zone/neighbourhood/four-towers/stops';
import { hasPass } from '../../src/zone/neighbourhood/four-towers/pass';

const lanes = Object.values(import.meta.glob<Lane>('../../src/zone/neighbourhood/*/orders.ts', { eager: true, import: 'default' }));
const street = lanes.find(l => l.work.some(w => w.id === 'tale/four-towers/minute'));

test('the Four Towers order book reaches both sides of the drying court', () => {
  expect(street?.name).toBe('The Four Towers');
  expect(street!.stops).toMatchObject({ pantry: spots.pantry, linen: spots.linen });
  expect(street!.work.filter(w => w.kind === 'job')).toHaveLength(2);
  expect(street!.work.some(w => w.kind === 'job' && w.again)).toBe(true);
  expect(street!.work.some(w => w.kind === 'secret')).toBe(true);
  for (const w of street!.work) {
    expect(w.turns[w.first]).toBeDefined();
    for (const t of Object.values(w.turns)) {
      for (const variation of [t, ...t.later ?? [], t.after?.change ?? {}]) {
        expect(street!.stops[variation.at ?? t.at]).toBeDefined();
        for (const a of variation.acts ?? t.acts) if ('next' in a) expect(w.turns[a.next]).toBeDefined();
      }
    }
  }
});

test('the laundry list follows the actual mast, including its repair, without resolving the event', () => {
  const message = street!.clues!.find(c => c.at === 'stair')!;
  const id = 'event/runaway';
  const answers = new Set<string>();
  for (const result of ['won', 'lost', 'left'] as const) {
    const shelf = new SaveShelf(), v = shelf.visit(), life = streetLife(v);
    expect(message.read(life, 12)).toContain('Mill Roofs');
    expect(life.start(id, { step: 'mast', occurrence: 1 })).toBe(true);
    expect(message.read(life, 12)).toContain('howling');
    expect(life.read(id)?.result).toBeUndefined();
    expect(life.finish(id, 1, { result })).toBe(true);
    answers.add(message.read(life, 12)!);
    if (result !== 'won') {
      expect(life.mend(id, 1, 'helped')).toBe(true);
      answers.add(message.read(life, 12)!);
    }
    expect(life.read(id)?.result).toBe(result);
    expect(life.read(MINUTE)).toBeUndefined();
  }
  expect(answers.size).toBe(5);
});


function round(shelf: SaveShelf, job: Work, step: string, n = 0) {
  const v = shelf.visit(), l = streetLife(v), t = turn(l, job, v.city.clock.now)!;
  expect(t?.step).toBe(step);
  if (t.manual && !['take', 'nod'].includes(step)) {
    const way = leg(t)!;
    const load = new Load(way, t.occurrence, false);
    expect(load.onRoute(stops[way.from])).toBe(true);
    for (const p of way.route) expect(load.onRoute(p.at)).toBe(true);
    for (const at of [{ x: 151.4, y: 330, z: -139 }, { x: 130.6, y: 330, z: -164.4 }])
      expect(load.onRoute(at)).toBe(false);
    expect(way.from).toBe(t.at);
    const a = t.acts[n];
    if (step === 'down') {
      expect(way.to).toBe('gate');
      expect(a).toMatchObject({ next: 'ledger' });
    } else if ('next' in a) {
      const next = job.turns[a.next];
      expect(way.to).toBe(t.occurrence % 2 ? next.at : next.later?.[0]?.at ?? next.at);
    }
  }
  expect(take(l, job, t, n, v.city.clock.now)?.changed).toBe(true);
  expect(take(l, job, t, n, v.city.clock.now)).toBeNull();
  v.keep();
}

test.each(['table', 'pad'])('save at every handoff, including the unpaid %s decision', choice => {
  const box = new SaveShelf();
  for (const step of ['soup', 'door', 'basin', 'up', 'catch', 'down']) round(box, minute, step);
  const s = box.visit(), life = streetLife(s);
  const t = turn(life, minute, 1000)!;
  expect(take(life, minute, t, 0, 1000)).toMatchObject({ changed: false });
  expect(life.read(MINUTE)).toMatchObject({ where: 'book', load: 'tally' });
  expect(delivery(s, 'ward')).toBeUndefined();
  round(box, minute, 'ledger', 1);
  for (const step of ['road', 'ticket', 'kitchen', 'bench', 'line', 'peg']) {
    round(box, minute, step);
    expect(hasPass(streetLife(box.visit()))).toBe(true);
  }
  round(box, minute, 'press', choice === 'pad' ? 1 : 0);
  expect(delivery(box.visit(), 'ward')).toBeUndefined();
  round(box, minute, choice === 'pad' ? 'brake' : 'swap');
  const v = box.visit(), end = streetLife(v);
  expect(end.read(MINUTE)).toMatchObject({ result: 'won', choice, pending: 'first' });
  expect(delivery(v, 'ward')).toMatchObject({ piece: choice, late: choice === 'table' });
  expect(delivery(box.visit('2'), 'ward')).toBeUndefined();
  const paid: string[] = [];
  settle(end, minute, kind => paid.push(kind));
  v.keep();
  const reloaded = streetLife(box.copy().visit());
  settle(reloaded, minute, kind => paid.push(kind));
  expect(paid).toEqual(['side']);
  expect(reloaded.read(MINUTE)?.paid).toEqual(['first']);
  expect(turn(reloaded, minute, 1e8)).toBeNull();
});

test('the covered route costs more rolling on both shifts and never visits the mirror', () => {
  for (const occurrence of [1, 2]) {
    const length = (steps: string[]) => {
      let total = 0, mirrors = 0;
      for (const step of steps) {
        const t = trolley.turns[step];
        const trip = leg({ ...t, ...(occurrence === 2 ? t.later?.[0] : {}), step, occurrence, id: trolley.id, started: true })!;
        let at = stops[trip.from];
        for (const point of trip.route) {
          total += gap(at, point.at);
          if (point.mirror) mirrors++;
          at = point.at;
        }
      }
      return { total, mirrors };
    };
    const bare = length(['short', 'guard', 'shine']);
    const wrapped = length(['cover', 'long', 'cloth', 'quiet']);
    expect(bare.mirrors).toBe(1);
    expect(wrapped.mirrors).toBe(0);
    expect(wrapped.total).toBeGreaterThan(bare.total);
  }
});

test('four distinct rubbings. A wrong name never spends the last lid or pays twice', () => {
  const box = new SaveShelf();
  for (const [step, rubbing] of [['look', 'P'], ['fish', 'PI'], ['greens', 'PIN'], ['tea', 'PING']]) {
    round(box, lids, step);
    expect(streetLife(box.visit()).read(lids.id)?.load).toBe(rubbing);
  }
  const visit = box.visit(), life = streetLife(visit), ticket = turn(life, lids, 0)!;
  expect(take(life, lids, ticket, 2, 0)?.changed).toBe(false);
  expect(settle(life, lids, () => { throw Error('Early wage'); })).toBe(false);
  round(box, lids, 'name', 1);
  const end = streetLife(box.visit());
  expect(end.read(lids.id)).toMatchObject({ result: 'won', choice: 'ping', pending: 'job' });
  const paid: string[] = [];
  expect(settle(end, lids, kind => paid.push(kind))).toBe(true);
  expect(settle(end, lids, kind => paid.push(kind))).toBe(false);
  expect(paid).toEqual(['job']);
  expect(turn(end, lids, 1e8)).toBeNull();
});

test.each([0, 1])('a trolley keeps its own crossing across sunset and alternates on the next shift, route %i', path => {
  const box = new SaveShelf();
  expect([16, 17, 23, 0, 1, 2, 3].map(evening)).toEqual([false, true, true, true, true, false, false]);
  for (let i = 1; i <= 2; i++) {
    expect(evening(box.visit().hour)).toBe(true);
    round(box, trolley, 'take', path);
    if (path) {
      round(box, trolley, 'cover');
      round(box, trolley, 'wrap');
      expect(streetLife(box.visit()).read(trolley.id)?.load).toBe('wrapped');
    }
    const walk = path ? ['long', 'cloth', 'quiet'] : ['short', 'guard', 'shine'];
    for (const step of walk) {
      if (step === walk[1]) {
        const v = box.visit();
        v.city.tick(v.city.clock.until(8));
        expect(evening(v.hour)).toBe(false);
        const route = leg(turn(streetLife(v), trolley, v.city.clock.now)!)!;
        expect(route.to).toBe((i + path) % 2 ? 'south' : 'north');
        expect(route.route.some(point => point.mirror)).toBe(!path);
        v.keep();
      }
      round(box, trolley, step);
    }
    round(box, trolley, 'park');
    const v = box.visit(), life = streetLife(v);
    expect(life.read(trolley.id)).toMatchObject({ occurrence: i, choice: i === 1 ? 'blue' : 'white', pending: i === 1 ? 'job' : 'repeat' });
    let paid = 0;
    for (let n = 0; n < 2; n++) settle(life, trolley, () => { paid++; });
    expect(paid).toBe(1);
    expect(turn(life, trolley, v.city.clock.now + 120)).toBeNull();
    v.city.tick(v.city.clock.until(18) + 2880);
    v.keep();
  }
});

test('the wind remembers the whispered words. Neither secret can create the ballroom find or collect its coins', () => {
  for (const ask of [0, 1]) {
    const box = new SaveShelf();
    round(box, whisper, 'ask', ask);
    round(box, whisper, ask ? 'full' : 'wind');
    round(box, whisper, ask ? 'extra' : 'hungry');
    for (const step of ['snag', 'one', 'two', 'three', 'nod']) round(box, glass, step);
    const v = box.visit(), end = streetLife(v);
    expect(end.read(whisper.id)?.choice).toBe(ask ? 'shared' : 'kept');
    expect(v.won.finds).toEqual([]);
    for (const w of [whisper, glass]) {
      expect(settle(end, w, () => { throw Error('Secret wage'); })).toBe(false);
      expect(end.read(w.id)?.paid).toEqual([]);
    }
  }
});

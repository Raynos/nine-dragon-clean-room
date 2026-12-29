import { expect, test } from 'vitest';
import { lanes as orders, type Lane } from '../../src/zone/neighbourhood/lanes';
import type { Offer, Zone } from '../../src/zone/open';
import { wayUp } from '../../src/one/m1/return-way';
import { settle, take, turn } from '../../src/zone/neighbourhood/work';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';
import { CART, FRUIT, HANDLE, PARADE, SILK, TORN } from '../../src/zone/neighbourhood/dragon-gate/orders';

const key = 'tale/dragon-gate/head';
const lanes = Object.values(import.meta.glob<Lane>('../../src/zone/neighbourhood/*/orders.ts', { eager: true, import: 'default' }));
const gate = lanes.find(s => s.work.some(w => w.id === key))!;

test('the rescue direction can stand right by the work on the net and the counter under it', () => {
  const visit = new SaveShelf().visit(), life = streetLife(visit);
  const fruit = gate.work.find(w => w.id === FRUIT)!;
  // The tiny copies also have a prompt at the market counter after this ending.
  life.start(key, { occurrence: 1, step: 'keep' });
  life.finish(key, 1, { result: 'won', choice: 'eaves' });
  let list: readonly Offer[] = [];
  const job = orders({
    visit, near: () => true, mmo: { log() {} },
    offers: (all: Offer[]) => { list = all; },
  } as unknown as Zone, [gate]);
  for (const stop of ['net', 'market']) {
    const q = list.find(o => o.id.startsWith(FRUIT + '/'))!;
    expect(q.at).toBe(gate.stops[stop]);
    // Half a pace off the foot of the stair, the direction points back under it.
    const foot = stop === 'net' ? q.at : { ...q.at, x: q.at.x - .55 };
    const p = wayUp(foot)!.at, d = Math.hypot(p.x - foot.x, p.y - foot.y, p.z - foot.z);
    expect(d).toBeLessThan(6);
    expect(d).toBeGreaterThan(q.waits ?? -1);
    if (stop === 'net') {
      take(life, fruit, turn(life, fruit, 0)!, 0, 0);
      job.tick?.(3);
    }
  }
});

test('the Gate offers a repaired head, recurring hand deliveries and a clue reaching the original roof find', () => {
  expect(gate?.name).toBe('Dragon Gate Square');
  expect(gate.work.map(w => w.kind)).toEqual(expect.arrayContaining(['side', 'job', 'secret']));
  for (const w of gate.work) {
    expect(w.turns[w.first]).toBeTruthy();
    for (const t of Object.values(w.turns)) {
      expect(gate.stops[t.at], t.at).toBeTruthy();
      for (const a of t.acts) if ('next' in a) expect(w.turns[a.next], a.next).toBeTruthy();
    }
  }
  expect(gate.stops.roof).toMatchObject({ x: -17.2, z: 94.4 });
  expect(gate.stops.net?.y).toBeCloseTo(231.55, 1);
});

test.each([
  [FRUIT, null, 'oranges', true],
  [HANDLE, TORN, 'handle', false],
  [CART, PARADE, 'six', true],
  [SILK, null, 'lining', false],
] as const)('a handoff of %s can be interrupted at every stop and settled only by the right person', (id, required, load, repeats) => {
  const shelf = new SaveShelf('after-mission-6');
  const job = gate.work.find(w => w.id === id)!;
  const v = shelf.visit(), begin = streetLife(v);
  if (required) {
    expect(turn(begin, job, 1)).toBeNull();
    begin.start(required, { occurrence: 1, step: 'started' }); begin.finish(required, 1, { result: 'won' });
  }
  const first = turn(begin, job, 1)!;
  take(begin, job, first, 0, 1);
  v.keep();
  for (let n = 0; n < 3; n++) {
    const again = shelf.visit(), life = streetLife(again), t = turn(life, job, 2);
    if (!n) expect(life.read(id)?.load).toBe(load);
    if (!t) break;
    expect(t.started).toBe(true);
    expect(take(life, job, first, 0, 2)).toBeNull();
    take(life, job, t, t.step === 'cross' ? 1 : 0, 2);
    again.keep();
  }
  const again = shelf.visit(), life = streetLife(again);
  expect(life.read(id)?.result).toBe('won');
  if (id === CART) expect(life.read(id)?.load).toBe('five');
  const paid: string[] = [];
  for (let i = 0; i < 2; i++) settle(life, job, kind => paid.push(kind));
  expect(paid).toEqual(id === SILK ? [] : ['job']);
  expect(turn(life, job, again.city.clock.now)).toBeNull();
  expect(turn(life, job, again.city.clock.now + 800)?.occurrence).toBe(repeats ? 2 : undefined);
});

test.each(['eaves', 'hall'])('the original parade comes first, and the %s choice and its single payment survive a restart', choice => {
  const shelf = new SaveShelf(), v = shelf.visit(), life = streetLife(v);
  const work = gate.work.find(w => w.id === key)!;
  expect(turn(life, work, 0)).toBeNull();
  life.start(work.requires!, { occurrence: 1, step: 'dance' });
  life.finish(work.requires!, 1, { result: 'won' });
  const first = turn(life, work, 1)!;
  expect(first.started).toBe(false);
  take(life, work, first, 0, 1);
  take(life, work, turn(life, work, 2)!, choice === 'eaves' ? 0 : 1, 2);
  v.keep();
  const next = shelf.visit(), again = streetLife(next), timing = turn(again, work, 3)!;
  expect(timing.manual).toBe(true);
  expect(again.read(key)?.load).toBe('jaw');
  expect(take(again, work, timing, 0, 3)?.changed).toBe(false);
  expect(take(again, work, timing, 1, 4)?.changed).toBe(true);
  expect(take(again, work, timing, 1, 4)).toBeNull();
  const finish = turn(again, work, 5)!;
  expect(finish.manual).toBeUndefined();
  take(again, work, finish, choice === 'eaves' ? 0 : 1, 5);
  const paid: string[] = [];
  expect(settle(again, work, kind => paid.push(kind))).toBe(true);
  next.keep();
  const loaded = streetLife(shelf.visit());
  expect(loaded.read(key)?.choice).toBe(choice);
  expect(settle(loaded, work, kind => paid.push(kind))).toBe(false);
  expect(turn(loaded, work, 9999)).toBeNull();
  expect(paid).toEqual(['side']);
  const changed = gate.clues?.filter(q => q.read(loaded, 13) && !q.read(life, 13));
  expect(changed?.length).toBeGreaterThanOrEqual(2);
});

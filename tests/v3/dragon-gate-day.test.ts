import { expect, test } from 'vitest';
import type { Lane } from '../../src/zone/neighbourhood/lanes';
import { settle, take, turn } from '../../src/zone/neighbourhood/work';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

const key = 'tale/dragon-gate/head';
const lanes = Object.values(import.meta.glob<Lane>('../../src/zone/neighbourhood/*/orders.ts', { eager: true, import: 'default' }));
const gate = lanes.find(s => s.work.some(w => w.id === key))!;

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

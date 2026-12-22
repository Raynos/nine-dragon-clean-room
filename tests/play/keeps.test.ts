// What the story keeps from mission to mission: the goal that is never ticked, the counter, and what play decided.
import { describe, expect, it } from 'vitest';
import { Book } from '../../src/zone/book';
import { faults } from '../../src/zone/faults';
import type { World } from '../../src/zone/goals';
import type { Quest, Step } from '../../src/zone/quest';
import type { Shelf } from '../../src/zone/saves';
import { City, Visit } from '../../src/zone/visit';

const store = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
const nowhere: World = { dt: 1, level: 1, calm: true, near: () => false, beaten: () => false, aboard: () => false };
/** twenty short missions that touch the counter where the real ones do; the numbers are the story's */
const step = (id: string, more: Partial<Step> = {}): Step => ({ id, text: id, goal: { do: 'use', at: 'x', verb: 'x' }, ...more });
const AT: Record<number, Step[]> = {
  4: [step('house', { counts: [{ line: 'all', to: 88 }] })],
  6: [step('roof', { counts: [{ line: 'all', to: 578, when: { chose: ['t6', 'stair', 'clear'] } }, { line: 'all', to: 566, when: { chose: ['t6', 'stair', 'blocked'] } }] }), step('floors', { goal: { do: 'count', line: 'all', to: 611 } })],
  7: [step('one', { goal: { do: 'press', at: 'x', ask: { button: 'interact', say: '' } }, counts: [{ line: 'all', by: 1 }] })],
  11: [step('told', { counts: [{ line: 'all', pencil: 812 }] }), step('through', { goal: { do: 'count', line: 'all', to: 811 } }), step('short', { goal: { do: 'count', line: 'all', to: 812 } })],
  15: [step('in', { goal: { do: 'count', line: 'in', to: 3 } }), step('out', { counts: [{ line: 'out', by: 1 }] })],
  16: [step('bridge', { goal: { do: 'count', line: 'out', to: 3 } })],
};
const missions: Quest[] = Array.from({ length: 20 }, (_, i) => ({
  id: `t${i + 1}`, kind: 'main', name: 'A mission', level: i + 1, place: 'x', opens: i ? { done: `t${i}` } : undefined, steps: AT[i + 1] ?? [step('only')],
  marks: i === 5 ? [{ id: 'stair', options: ['clear', 'blocked'], by: 'who stands in the door when the roof cracks' }] : undefined,
}));
const hands: Quest = { id: 'both', kind: 'main', name: 'Both hands', level: 1, place: 'x', stands: { past: ['t20', 'only'] }, steps: [{ id: 'goal', text: 'Make her use both hands', goal: { do: 'stand' } }] };
const book = new Book([hands, ...missions]);
const visitOf = (shelf: Shelf | null): Visit => new Visit(new City(shelf), shelf, '1', undefined, book);

/** plays all twenty, and opens the game anew after every step */
function play(stair: 'clear' | 'blocked'): { said: string[]; shown: string[]; visit: Visit } {
  const shelf = store(), said: string[] = [], shown: string[] = [];
  const open = (): Visit => { const v = visitOf(shelf); v.counter.onClick((line, n) => said.push(`${line} ${n}`)); return v; };
  let v = open();
  for (let n = 0; n < 60 && !v.quests.done('t20'); n++) {
    v.tick(nowhere);
    const l = v.quests.tracked();
    if (!l) continue;
    shown.push(`${l.quest.id}: ${v.quests.standing().map((x) => x.step.text).join()}`);
    if (l.quest.id === 't6') v.quests.mark('t6', 'stair', stair);
    const g = l.step.goal;
    if (g.do === 'count') {
      while ((v.counter.of(g.line as string) ?? 0) < (g.to as number)) v.counter.click(g.line as string);
      v.tick(nowhere);
    } else v.quests.did(l.quest.id, l.step.id);
    v.keep();
    if (!v.quests.done('t20')) v = open();
  }
  return { said, shown, visit: v };
}

describe('from the first mission to the last', () => {
  it('one goal stays unticked, is never the one he follows, and is ticked by the last mission', () => {
    const { shown, visit } = play('clear');
    expect(new Set(shown.map((x) => x.split(':')[0])).size).toBe(20);
    expect(shown.every((x) => x.endsWith(': Make her use both hands') && !x.startsWith('both'))).toBe(true);
    expect(visit.quests.done('both')).toBe(false);
    const coins = visit.earner.person.coins;
    visit.tick(nowhere);
    expect([visit.quests.done('both'), visit.quests.standing().length]).toEqual([true, 0]);
    expect(visit.earner.person.coins, 'nobody is paid for it').toBe(coins);
  });
  it('the counter runs 88, 611, 612, 811, 812, then in 3, out 1, out 3', () => {
    for (const [stair, start] of [['clear', 578], ['blocked', 566]] as const) {
      const { said, visit } = play(stair), order = [88, start, 611, 612, 811, 812].map((n) => said.indexOf(`all ${n}`));
      expect(order.every((x, i) => x > (order[i - 1] ?? -1)), stair).toBe(true);
      expect(said.slice(0, 3)).toEqual(['all 88', `all ${start}`, `all ${start + 1}`]);
      expect(said.slice(said.indexOf('all 812'))).toEqual(['all 812', 'in 1', 'in 2', 'in 3', 'out 1', 'out 2', 'out 3']);
      expect([visit.counter.of('all'), visit.counter.pencil('all')]).toEqual([812, null]);
    }
  });
});
it('the pencilled number stands until it is reached, and he can be turned back one', () => {
  const shelf = store(), v = visitOf(shelf);
  v.counter.move({ line: 'all', to: 810, pencil: 812 }); v.counter.click('all');
  v.keep();
  const w = visitOf(shelf);
  expect([w.counter.of('all'), w.counter.pencil('all')]).toEqual([811, 812]);
  w.counter.click('all'); w.counter.click('all', -1);
  expect([w.counter.of('all'), w.counter.pencil('all')]).toEqual([811, null]);
});
it('what play decided is kept once, and only what the mission names', () => {
  const v = visitOf(null);
  expect(v.quests.mark('t6', 'stair', 'open')).toBe(false); expect(v.quests.mark('t6', 'cart', 'cut')).toBe(false);
  expect(v.quests.mark('t6', 'stair', 'blocked')).toBe(true); expect(v.quests.mark('t6', 'stair', 'clear')).toBe(false);
  expect(v.quests.holds({ chose: ['t6', 'stair', 'blocked'] })).toBe(true);
});
it('the checker takes all of it, and refuses each with a mistake', () => {
  expect(faults(book)).toEqual([]);
  const bad = (q: Partial<Quest>): string => faults(new Book([...missions, { ...hands, ...q }])).join();
  expect(bad({ kind: 'job' })).toMatch(/is "main", and has one step/);
  expect(bad({ stands: { past: ['t20', 'nope'] } })).toMatch(/no step "nope"/);
  expect(bad({ marks: [{ id: 'goal', options: ['a', 'b'], by: 'x' }] })).toMatch(/a step and a mark/);
  expect(bad({ marks: [{ id: 'm', options: ['a'], by: 'x' }] })).toMatch(/two options/);
  expect(bad({ opens: { chose: ['t6', 'stair', 'open'] } })).toMatch(/is never "open"/);
  expect(bad({ steps: [step('p', { goal: { do: 'press', at: 'x', ask: { button: 'interact', how: 'both' } } })] })).toMatch(/second button/);
  expect(bad({ steps: [step('p', { counts: [{ line: 'all' }] })] })).toMatch(/a count needs/);
});

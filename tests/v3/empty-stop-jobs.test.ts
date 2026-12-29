import { expect, it } from 'vitest';
import { finds } from '../../src/districts/kitchen-line/finds';
import { card } from '../../src/districts/kitchen-line/card';
import { settle, take, turn, type Work } from '../../src/zone/neighbourhood/work';
import { EMPTY } from '../../src/zone/neighbourhood/kitchen-line/supper';
import { BLANK, timetable } from '../../src/zone/neighbourhood/kitchen-line/timetable';
import { lids, mealFor, seats, windows } from '../../src/zone/neighbourhood/kitchen-line/jobs';
import { stops } from '../../src/zone/neighbourhood/kitchen-line/places';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

function session() {
  const shelf = new SaveShelf();
  let grants = 0;
  function move(work: Work, step: string, right = 0, now = 0) {
    const v = shelf.visit(), life = streetLife(v), t = turn(life, work, now)!;
    expect(t?.step).toBe(step);
    expect(t.at in stops).toBe(true);
    for (const [i, act] of t.acts.entries()) if ('tryAgain' in act) {
      const before = JSON.stringify(life.read(work.id));
      expect(take(life, work, t, i, now)?.changed).toBe(false);
      expect(JSON.stringify(life.read(work.id))).toBe(before);
    }
    expect(take(life, work, t, right, now)?.changed).toBe(true);
    expect(take(life, work, t, right, now)).toBeNull();
    v.keep();
    return t;
  }
  function pay(work: Work) {
    const v = shelf.visit(), life = streetLife(v);
    for (let j = 0; j < 3; j++) settle(life, work, kind => { grants++; v.earner.errand(kind); });
    v.keep();
    return streetLife(shelf.copy().visit()).read(work.id)!;
  }
  return { move, pay, shelf, paid: () => grants };
}

it('keeps a visible seam and three different lids, and cannot replace a paid order', () => {
  const { shelf, move, pay, paid } = session();
  const v = shelf.visit(), s = streetLife(v);
  expect(turn(s, lids, 0)).toBeNull();
  expect(turn(s, windows, 0)).toBeNull();
  expect(s.start(EMPTY, { occurrence: 1, step: 'supper' })).toBe(true);
  expect(s.finish(EMPTY, 1, { result: 'won', choice: 'relay' })).toBe(true);
  v.keep();
  move(lids, 'borrow');
  expect(new Set(seats.map(q => q.fit)).size).toBe(3);
  for (const [i, p] of seats.entries()) {
    const trial = move(lids, 'match-' + i, p.fit);
    const seat = move(lids, 'steam-' + i);
    expect(trial.at).toBe(p.at);
    expect(seat.at).toBe(p.at);
    expect(seat.tool?.stops[seat.tool.aim]).toBe('steam draws in');
  }
  expect(pay(lids).choice).toBe('three');
  expect(turn(streetLife(shelf.visit()), lids, 999999)).toBeNull();
  expect(paid()).toBe(1);
});

it('keeps the address through reload, rotates the bowl and actual pane, and pays a late delivery only once', () => {
  const { shelf, move, pay, paid } = session();
  const v = shelf.visit(), s = streetLife(v);
  s.start(lids.id, { occurrence: 1, step: 'steam-2' });
  s.finish(lids.id, 1, { result: 'won', choice: 'three' });
  v.keep();
  const panes: number[] = [];
  let now = 0;
  for (let n = 1; n <= 6; n++) {
    const meal = mealFor(n);
    panes.push(meal.window);
    const open = move(windows, 'ticket', 0, now);
    expect(open.occurrence).toBe(n);
    expect(open.word).toContain(meal.mark);
    const pick = move(windows, 'pack', (n - 1) % 3, now);
    expect(pick.at).toBe(meal.at);
    expect(move(windows, 'seal', 0, now).word).toContain(meal.name);
    const skip = n % 3 === 0;
    move(windows, 'call', skip ? 1 : 0, now);
    const late = skip || n % 2 === 0;
    if (!skip) {
      const pass = move(windows, 'pass', late ? 1 : 0, now + 86400);
      expect(pass.manual).toBe(true);
      expect(pass.hint).toContain(meal.mark);
    }
    if (late) expect(move(windows, 'late', 0, now).at).toBe('clock');
    const current = streetLife(shelf.visit());
    expect(turn(current, windows, Number.MAX_SAFE_INTEGER)).toBeNull();
    expect(take(current, windows, open, 0, now)).toBeNull();
    const receipt = pay(windows);
    expect(receipt.choice).toBe(late ? 'platform' : 'window');
    expect(receipt.paid).toEqual([n === 1 ? 'job' : 'repeat']);
    expect(paid()).toBe(n);
    const after = streetLife(shelf.visit());
    now = receipt.updated + windows.again!;
    expect(turn(after, windows, now - .01)).toBeNull();
    expect(take(after, windows, open, 0, now)).toBeNull();
  }
  expect(panes).toEqual([4, 7, 9, 4, 7, 9]);
});

it('leaves the original keepsake, hooks and five coins with their original claimant', () => {
  const { shelf, move, pay, paid } = session();
  const before = shelf.visit().earner.person;
  const coins = before.coins, xp = before.xp;
  move(timetable, 'joint');
  move(timetable, 'high');
  move(timetable, 'cross', 1);
  move(timetable, 'unfold');
  expect(pay(timetable)).toMatchObject({ choice: 'seat', paid: [] });
  expect(streetLife(shelf.visit()).read(BLANK)?.result).toBe('won');
  expect(paid()).toBe(0);
  expect(shelf.visit().earner.person).toMatchObject({ coins, xp });
  expect(card.climb!.steps.filter(s => 'line' in s).map(s => s.line)).toEqual(['gate-ledge', 'to-the-roofs', 'across-south']);
  expect(finds.hidden.find(f => f.id === 'last-cook')?.holds).toEqual({ pockets: 5 });
});

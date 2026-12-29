import { afterEach, expect, test } from 'vitest';
import hours from '../../story/city-hours.json';
import { settle as card } from '../../src/zone/city/district';
import { streetLife } from '../../src/zone/street-life';
import { settle, take, turn, type Work } from '../../src/zone/neighbourhood/work';
import { family, fallen, leaving, open, quiet } from '../../src/zone/neighbourhood/red-door/conditions';
import { audience, AUDIENCE } from '../../src/zone/neighbourhood/red-door/audience';
import { cast, fitting, handLamp, measures, understudy } from '../../src/zone/neighbourhood/red-door/jobs';
import { programme } from '../../src/zone/neighbourhood/red-door/programme';
import { SaveShelf } from './saves/shelf';

const before = () => card(id => id === hours.rent);
const after = () => card(id => id === hours.rent || id === hours.stair);
afterEach(() => card(() => false));

function move(shelf: SaveShelf, w: Work, step: string, n = 0, now = 0) {
  const v = shelf.visit(), life = streetLife(v), ticket = turn(life, w, now)!;
  expect(ticket?.step).toBe(step);
  expect(take(life, w, ticket, n, now)?.changed).toBe(true);
  expect(take(life, w, ticket, n, now)).toBeNull();
  v.keep();
}
function claim(shelf: SaveShelf, w: Work) {
  const v = shelf.visit(), life = streetLife(v);
  expect(turn(life, w, Number.MAX_SAFE_INTEGER)).toBeNull();
  const payments: string[] = [];
  for (let i = 0; i < 3; i++) settle(life, w, kind => { v.earner.errand(kind); payments.push(kind); });
  expect(payments).toEqual(w.kind === 'secret' ? [] : [w.kind]);
  v.keep();
  const other = streetLife(shelf.copy().visit());
  expect(settle(other, w, () => { throw Error('Already paid'); })).toBe(false);
  return other.read(w.id)!;
}

test.each([0, 1, 2, 3, 4, 5])('close after %i steps, carry the same three leaves and one receipt', stops => {
  for (const choice of [0, 1]) {
    before();
    const shelf = new SaveShelf();
    const steps = ['spare', 'rib', 'shade', 'waiter', 'house'];
    for (let i = 0; i <= steps.length; i++) {
      const life = streetLife(shelf.visit()), t = turn(life, audience, 0);
      if (stops === i) {
        after();
        if (t) {
          expect(take(life, audience, t, i === 3 ? 1 : 0, 0)).toBeNull();
          expect(turn(life, audience, 0)).toMatchObject({ step: steps[i], at: 'rail' });
        }
      }
      if (i === 5) break;
      const ticket = turn(life, audience, 0)!;
      expect(ticket.at === 'rail').toBe(i >= stops);
      if (i === 3) for (const wrong of [0, 2])
        expect(take(life, audience, ticket, wrong, 0)?.changed).toBe(false);
      move(shelf, audience, steps[i], i === 3 ? 1 : i === 4 ? choice : 0);
    }
    expect(claim(shelf, audience)).toMatchObject({ choice: choice ? 'lids' : 'screen', paid: ['first'] });
    expect(streetLife(shelf.visit('2')).read(AUDIENCE)).toBeUndefined();
    before();
    expect(turn(streetLife(shelf.visit()), audience, 9e6)).toBeNull();
  }
});

test.each([0, 1, 2])('programme changes place at step %i without creating another find', stops => {
  before();
  const shelf = new SaveShelf();
  for (const [i, step] of ['look', 'paper'].entries()) {
    const life = streetLife(shelf.visit()), old = turn(life, programme, 0)!;
    if (i === stops) {
      after();
      expect(take(life, programme, old, 0, 0)).toBeNull();
    }
    expect(turn(life, programme, 0)?.at).toBe((i >= stops ? ['scar', 'trunk'] : ['slit', 'ledge'])[i]);
    move(shelf, programme, step);
  }
  after();
  expect(claim(shelf, programme)).toMatchObject({ choice: 'backwards', paid: [] });
  expect(turn(streetLife(shelf.visit()), programme, 1e7)).toBeNull();
});

test('leave the understudy at the apron, sea or grove and each knot stays tied', () => {
  const shelf = new SaveShelf();
  before();
  move(shelf, understudy, 'late'); move(shelf, understudy, 'knot');
  after();
  move(shelf, understudy, 'boat'); move(shelf, understudy, 'hatch');
  expect(claim(shelf, understudy)).toMatchObject({ choice: 'open', paid: ['job'] });
  expect(turn(streetLife(shelf.visit()), understudy, 1e7)).toBeNull();
});

test.each([0, 1, 2, 3, 4])('a fitting at step %i survives closure and rotates on the next job', stops => {
  const shelf = new SaveShelf(), seen = new Set<string>();
  before();
  for (let n = 1; n <= 4; n++) {
    const shape = cast(n), now = n === 1 ? 0 : fitting.again!;
    expect(handLamp(n, false)).toBe(n % 2 === 0);
    expect(handLamp(n, true)).toBe(true);
    for (const [i, step] of ['request', 'match', 'fit', 'dry'].entries()) {
      const life = streetLife(shelf.visit()), t = turn(life, fitting, now)!;
      if (n === 1 && stops === i) {
        after();
        expect(take(life, fitting, t, i === 1 ? shape : 0, now)).toBeNull();
      }
      const current = turn(life, fitting, now)!;
      expect(current.occurrence).toBe(n);
      if (i === 1) {
        expect(current.acts[shape].label).toContain(measures[shape]);
        expect(take(life, fitting, current, (shape + 1) % 3, now)?.changed).toBe(false);
      }
      if (i === 3) expect(current.at).toBe(fallen() ? 'lowPin' : 'case');
      move(shelf, fitting, step, i === 1 ? shape : 0, now);
    }
    after();
    const paid = claim(shelf, fitting);
    expect(paid.paid).toEqual([n > 1 ? 'repeat' : 'job']);
    expect(turn(streetLife(shelf.visit()), fitting, paid.updated + fitting.again! - .01)).toBeNull();
    seen.add(paid.choice!);
  }
  expect(seen.size).toBe(3);
});

test('do not imply a family rescue, a reopened room or a show during mourning', () => {
  const q = new SaveShelf().visit().quests;
  card(() => false);
  expect(open()).toBe(false);
  before();
  expect(open()).toBe(true);
  expect(family(new SaveShelf().visit().streets)).toBeUndefined();
  expect(leaving(q)).toBe(false);
  expect(quiet(q)).toBe(false);
  const past: Parameters<typeof leaving>[0] = {
    holds: c => JSON.stringify(c) === JSON.stringify({ past: [hours.stair, 'roof'] }), done: () => false,
  };
  expect(leaving(past)).toBe(true);
  after();
  expect(leaving(past)).toBe(false);
  expect(quiet(past)).toBe(true);
  expect(quiet({ ...past, done: id => id === hours.burial })).toBe(false);
  for (const [choice, look] of [['one', 'kwong-at-the-window'], ['four', 'case-of-brushes']])
    expect(family({ places: () => ['unrelated', 'home'], at: p => p === 'home' ? [look] : [] })).toBe(choice);
});

import { expect, test } from 'vitest';
import { sites, point, type NewCause } from '../../src/zone/public/sites';
import { Work } from '../../src/zone/public/work';

const all = Object.keys(sites) as NewCause[];
const street = (id: NewCause) => { const event = new Work(id); event.begin(1, 11); return event; };
function use(event: Work, verb = 'work') {
  const action = event.actions().find(a => a.id === verb)!;
  expect(action, event.id + '/' + event.index + ' needs ' + verb).toBeDefined();
  return event.act(verb, action.at);
}
function resume(e: Work) {
  const save = JSON.parse(JSON.stringify(e.save()));
  const next = new Work(e.id);
  next.restore(save);
  return next;
}

for (const id of all) test(id + ' ignores distant presses and distinguishes a pass from a loss', () => {
  const missed = street(id);
  expect(missed.act('work', point(0, 0, 0))).toBe(false);
  expect(missed.act('work', { ...missed.stop.at, y: missed.stop.at.y + 6 })).toBe(false);
  expect(missed.result).toBeUndefined();
  missed.tick(1, missed.due + 1, missed.stop.at, false, false);
  expect(missed.result).toBe('left');
  const active = street(id); expect(use(active)).toBe(true);
  const next = resume(active);
  next.tick(1, next.due + 1, next.stop.at, false, false);
  expect(next.result).toBe('lost');
});

test('one hull, four hulls, one hull. A braced pull survives the last complete heave', () => {
  let event = street('last-boat-up');
  for (const count of [1, 5, 6]) {
    use(event); use(event);
    const held = event.stop.at; const before = event.boats;
    event.tick(12, 13, { ...held, z: held.z + 9 }, false, false);
    expect(event.boats).toBe(before);
    event.tick(5, 18, held, false, true); event = resume(event);
    event.tick(40, 58, held, false, false); expect(event.boats).toBe(count);
  }
  expect(event.result).toBe('won');
});

test('a smashed lamp can be replaced. Three adjacent dark places turn the search back', () => {
  let e = street('lamp-line');
  use(e); use(e); use(e);
  const a = e.stop.at;
  e.tick(10, 11, a, true, false);
  expect(e.dark).toBe(1);
  expect(e.save().where).toBe('River lamp 3');
  e = resume(e); expect(e.dark).toBe(1);
  expect(e.stop.at).toEqual(sites['lamp-line'][2]!.at);
  expect(e.actions()[0]?.at).toEqual(e.stop.at);
  use(e, 'relight'); expect(e.dark).toBe(0);
  expect(e.stop.at).toEqual(a);
  e.tick(30, 41, a, true, false);
  expect(e.result).toBe('lost');
  const won = street('lamp-line');
  for (let i = 0; i < 7; i++) use(won);
  expect(won.result).toBe('won');
});

test('let go of a taut line and it slips. A hand on the other end keeps the family tying', () => {
  const lost = street('the-knot'); use(lost);
  lost.tick(28, 29, point(0, 0, 0), true, false);
  expect(lost.result).toBe('lost');
  let won = street('the-knot'); use(won);
  won.tick(28, 29, point(0, 0, 0), true, true); won = resume(won);
  expect(won.result).toBeUndefined();
  use(won); use(won); use(won);
  expect(won.result).toBe('won');
});

for (const id of ['payday', 'runaway'] as const) test(id + ' needs a timed catch in reach, never a free win on reload', () => {
  let e = street(id); use(e); use(e);
  expect(use(e)).toBe(false);
  e.tick(6, 7, e.stop.at, false, false); e = resume(e);
  expect(e.catchable).toBe(true);
  expect(use(e)).toBe(true); expect(e.result).toBeUndefined();
  use(e); expect(e.result).toBe('won');
  const late = street(id); use(late); use(late);
  late.tick(44, 45, late.stop.at, false, false);
  expect(late.result).toBe('lost');
});

test('the six-minute cut has a tactile pattern, alternative brake crews and two genuinely different deck heights', () => {
  let e = street('blackout'); expect(e.due).toBe(361);
  use(e);
  const shape = e.shape;
  expect(use(e, 'feed-' + ((shape + 1) % 3))).toBe(false);
  e = resume(e); expect(e.shape).toBe(shape); expect(e.index).toBe(0);
  expect(use(e, 'feed-' + shape)).toBe(true);
  use(e); expect(e.index).toBe(2);
  expect(use(e, 'rally')).toBe(true); expect(e.rallied).toBe(true);
  expect(e.waves()).toEqual([]);
  const low = e.stop.at;
  use(e);
  expect(e.stop.at.y - low.y).toBeGreaterThan(6);
  expect(e.act('work', low)).toBe(false);
  use(e); expect(e.result).toBe('won');
  const fail = street('blackout'); use(fail);
  for (let n = 0; n < 3; n++) use(fail, 'feed-' + ((fail.shape + 1) % 3));
  expect(fail.result).toBe('lost');
});

test('a lamp every ten metres, following the bend at the arches', () => {
  const lamps = sites['lamp-line'];
  for (let i = 1; i < lamps.length; ++i) {
    const a = lamps[i-1]!.at, b = lamps[i]!.at;
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(9.8);
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThanOrEqual(10.01);
  }
});

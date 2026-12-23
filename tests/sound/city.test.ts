import { expect, test } from 'vitest';
import { CityEar, FIRST, PLAYS, RESTS, type Man, type Street } from '../../src/sound/city';
import { Deck } from '../../src/sound/deck';
import { made } from '../../src/sound/made';
import { FIGHT, HEIGHTS, PIECES } from '../../src/sound/score';

const DT = 1 / 20, HIGH = HEIGHTS[2].play, STREET = HEIGHTS[1].play;
const man = (x: number, more: Partial<Man> = {}): Man => ({ alive: true, awake: true, pos: { x, y: 250, z: 0 }, ...more });
const at = (more: Partial<Street> = {}, y = 250): Street => ({ at: { x: 0, y, z: 0 }, foes: [], quiet: false, ...more });
/** what is heard, one after the other, and for how long (s) */
function hears(ear: CityEar, secs: number, s: Street | ((t: number) => Street)): [string, number][] {
  const all: [string, number][] = [];
  for (let t = 0; t < secs; t += DT) { const now = ear.hear(typeof s === 'function' ? s(t) : s, DT)?.play ?? '', last = all.at(-1); if (last?.[0] === now) last[1] += DT; else all.push([now, DT]); }
  return all;
}
const plays = (ear: CityEar): void => { hears(ear, FIRST + 1, at()); };

test('a piece for some minutes, then none for some minutes', () => {
  const all = hears(new CityEar(), FIRST + 2 * (PLAYS + RESTS), at());
  expect(all.map(([p]) => p).slice(0, 4)).toEqual(['', HIGH, '', HIGH]);
  expect(all[1][1]).toBeCloseTo(PLAYS, 0); expect(all[2][1]).toBeCloseTo(RESTS, 0);
});
test('the square and the bridges are high, the Night Market under them is the street', () => {
  const ear = new CityEar(); plays(ear);
  expect(hears(ear, 10, at({}, 226)).at(-1)![0]).toBe(STREET);
  expect(hears(ear, 10, at({}, 250)).at(-1)![0]).toBe(HIGH);
});
test('one man is no fight, two are, and it stays until the last of them is down', () => {
  const ear = new CityEar(); plays(ear);
  expect(hears(ear, 5, at({ foes: [man(3)] })).map(([p]) => p)).toEqual([HIGH]);
  expect(hears(ear, 5, at({ foes: [man(3), man(40)] })).map(([p]) => p)).toEqual([HIGH]);
  expect(hears(ear, 5, at({ foes: [man(3), man(5)] })).map(([p]) => p)).toEqual([FIGHT.play]);
  expect(hears(ear, 20, at({ foes: [man(3), man(5, { alive: false })] })).map(([p]) => p)).toEqual([FIGHT.play]);
  expect(hears(ear, 30, at()).map(([p]) => p)).toEqual([FIGHT.play, '', HIGH]);
});
test('a boss is a fight by himself, and men who have seen him from afar are heard coming', () => {
  expect(hears(new CityEar(), 2, at({ foes: [man(3, { boss: {} })] })).at(-1)![0]).toBe(FIGHT.play);
  const far = new CityEar().hear(at({ foes: [man(18), man(20)] }), DT)!; expect(far.up).toEqual(FIGHT.seen);
});
test('nothing over a talk or a film, not between two of them, and not beside a radio', () => {
  const ear = new CityEar(); plays(ear);
  expect(hears(ear, 20, (t) => at({ quiet: t % 5 < 3, foes: [man(2), man(3)] })).map(([p]) => p)).toEqual(['']);
  const two = new CityEar(); plays(two); expect(hears(two, 5, at({ tune: true })).map(([p]) => p)).toEqual(['']); expect(two.hear(at(), DT)!.play).toBe(HIGH);
});
test('a talk that begins while a piece goes out has silence as soon as any other', () => {
  const deck = new Deck(new Map(PIECES.map((p) => [p, made(p.slice(5))]))), calm = { play: HIGH, up: HEIGHTS[2].up };
  deck.want(calm, 0); deck.want({ play: FIGHT.play, up: FIGHT.up, now: true }, 20); deck.want(null, 20.1, 5); deck.want(null, 20.3, 0.6);
  for (const v of deck.voices) expect(v.ends).toBeLessThanOrEqual(20.91);
});
test('a place apart has no calm music, only a fight\'s', () => {
  expect(hears(new CityEar(), FIRST + PLAYS, at({ apart: true })).filter(([p]) => p)).toEqual([]);
  expect(hears(new CityEar(), 2, at({ apart: true, foes: [man(3), man(5)] })).at(-1)![0]).toBe(FIGHT.play);
});

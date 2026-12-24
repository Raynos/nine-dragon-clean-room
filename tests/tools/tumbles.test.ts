// What the chain's player counts as a fall: tools/chain/tumbles.mjs
import { expect, it } from 'vitest';
// @ts-expect-error a plain script without types
import { counts, FALL, tumbles } from '../../tools/chain/tumbles.mjs';

type Look = { t: number; x: number; y: number; z: number; st: string; on?: boolean; off?: boolean };
type Fall = { m: number; from: Look; how: string } | null;
const hows: string[] = [];
/** `y` and state over the time (s), a picture every `dt` */
const plays = (secs: number, at: (t: number) => Partial<Look>, dt = 1 / 30): number[] => { const f = tumbles(FALL) as (q: Look) => Fall, all: number[] = []; for (let t = 0; t < secs; t += dt) { const m = f({ t, x: 0, y: 0, z: 0, st: 'move', ...at(t) }); if (m) { all.push(Math.round(m.m)); hows.push(m.how); } } return all; };
const drops = (from: number, to: number) => (t: number): number => Math.max(to, from - 0.5 * 20 * t * t);

it('counts a fall once, when he has landed, and as deep as it was', () => { expect(plays(4, (t) => ({ y: drops(25, 0)(t) }))).toEqual([25]); });
it('counts it also at five pictures a second', () => { expect(plays(4, (t) => ({ y: drops(25, 0)(t) }), 0.2)).toEqual([25]); });
it('takes no step down, no lift, no umbrella and no scene for one', () => {
  expect(plays(3, (t) => ({ y: drops(3, 0)(t) }))).toEqual([]);
  expect(plays(20, (t) => ({ y: 40 - 2 * t }))).toEqual([]);
  expect(plays(3, (t) => ({ y: t < 1 ? 226 : 215 }))).toEqual([]);
});
it('counts one the game catches him out of, and one it holds its breath in, once each', () => {
  expect(plays(4, (t) => (t < 1.2 ? { y: 60 - 10 * t * t } : { x: 30, y: 58 }))).toEqual([14]);
  expect(plays(5, (t) => ({ y: t < 1 ? 40 - 10 * t * t : t < 1.2 ? 30 : drops(30, 0)(t - 1.2) }))).toEqual([40]);
});
it('counts in the page itself, from its pictures', () => {
  const asked: ((now: number) => void)[] = [], hero = { pos: { x: 0, y: 25, z: 0 }, st: 'move', grounded: true }, page: { one: unknown; hisFalls?: { how: string; says: string }[] } = { one: { game: { hero } } };
  new Function('window', 'requestAnimationFrame', counts)(page, (f: (now: number) => void) => asked.push(f));
  for (let i = 0; i < 180; i++) { hero.pos.y = drops(25, 0)(i / 60); hero.grounded = i === 0 || hero.pos.y === 0; asked.shift()?.((i * 1000) / 60); }
  expect(page.hisFalls).toEqual([{ how: 'fell', says: '25 m, from 0.0 25.0 0.0 to 0.0 0.0 0.0' }]);
});
it('tells his own fall from one he catches himself in and from one a scene makes', () => {
  hows.length = 0; plays(4, (t) => ({ y: drops(25, 0)(t) })); plays(9, (t) => (t < 1 ? { y: 40 - 10 * t * t } : { y: Math.max(0, 30 - 5 * (t - 1)), st: 'glide' })); plays(4, (t) => ({ y: drops(25, 0)(t), off: true })); plays(4, (t) => (t < 1.5 ? { y: drops(40, 0)(t) } : { y: 17.5, st: 'mantle' }));
  expect(hows).toEqual(['fell', 'caught', 'scene', 'fell']);
});

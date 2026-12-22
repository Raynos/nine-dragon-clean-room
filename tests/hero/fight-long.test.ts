// Ten minutes of the bot fighting, every body of it watched: no joint of anybody is to jump (it is not so yet: CEILING), and no hand stays up.
import { expect, it } from 'vitest';
import { Vector3 } from 'three';
import { JOINTS, jumps, type Frame } from './clip-check';
import { lull, watchFight } from './fight-watch';

const SECS = Number(process.env.FIGHT_SECS ?? 600);
/**
 * The ceiling is not the goal: the goal is none, and P3 is not done before that. It stands just above what was measured, and
 * only ever goes down. Every jump counts, whoever's and in whatever, but for a leg whose foot takes hold of the floor or leaves
 * it while the body goes on (clip-check.ts, `excuse`); how often that is said is bounded as well. LIST=1 names every one.
 */
const CEILING = { all: 62, hero: 19, excused: 60 }; // (measured in two runs: 49 and 58, 15 and 16, 55 and 54; the fight goes a little differently with every change and on every machine)
it('a long fight has no more joints that jump than are known, and no hand that stays up', async () => {
  const w = await watchFight(SECS), by = new Map<string, { n: number; m: number; at: number }>(), why = new Map<string, number>();
  for (const j of w.jumps) { const k = `${j.who.replace(/ \d+$/, '')}: ${j.was} > ${j.now}, ${j.joint}`, x = by.get(k) ?? { n: 0, m: 0, at: j.t }; x.n++; x.m = Math.max(x.m, j.m); by.set(k, x); }
  for (const j of w.excused) why.set(j.why, (why.get(j.why) ?? 0) + 1);
  const mine = w.jumps.filter((j) => j.who === 'hero').length, off = [...why].map(([k, n]) => `${n} ${k}`).join('; ');
  console.info(`${w.secs} s, ${w.bodies} bodies, ${w.frames} pictures, ${w.waves} sets won, ${w.falls} falls, ${w.blows.length} blows landed, ${lull(w).toFixed(0)} s the longest lull; ${w.jumps.length} jumps, ${mine} of them the hero's (and ${w.excused.length} let off: ${off}), ${w.stuck.length} hands stuck\n` + [...by].sort((a, b) => b[1].n - a[1].n).slice(0, 60).map(([k, x]) => `${String(x.n).padStart(4)}  ${x.m.toFixed(2)} m  ${k}  (${x.at.toFixed(2)} s)`).join('\n') + '\n' + w.stuck.slice(0, 12).join('\n') + '\n' + JSON.stringify(w.doing));
  if (process.env.LIST) { for (const j of w.jumps) console.info(['J', j.t.toFixed(2), j.who, j.joint, j.m.toFixed(2), j.was, 'to', j.now].join(' ')); for (const j of w.excused) console.info(['E', j.t.toFixed(2), j.who, j.joint, j.m.toFixed(2), j.was, 'to', j.now, '|', j.why].join(' ')); }
  expect(lull(w), 'no blow landed for so long (s)').toBeLessThan(30);
  expect(w.stuck).toEqual([]);
  expect(mine, 'jumps of the hero').toBeLessThanOrEqual(CEILING.hero);
  expect(w.jumps.length, 'jumps of anybody').toBeLessThanOrEqual(CEILING.all);
  expect(w.excused.length, 'let off').toBeLessThanOrEqual(CEILING.excused);
}, 0);

it('what it has to catch: a foot that is somewhere else in one picture, on a man who runs; not one that comes down and stands as he pulls up', () => {
  // (8 m/s: he goes 13 cm in a picture)
  const run = (foot: (i: number) => number, body: (i: number) => number, joint = 'footL', high = 0.09) => Array.from({ length: 12 }, (_, i) => ({ at: new Vector3(0, 0, body(i) * 0.133), joints: Object.fromEntries(JOINTS.map((j) => [j, new Vector3(0, high, j === joint ? (foot(i) - body(i)) * 0.133 : 0)])) as Frame['joints'] }));
  const found = (f: ReturnType<typeof run>) => jumps(f).map((j) => [j.joint, j.tick]);
  expect(found(run((i) => i + (i > 6 ? 1.2 : 0), (i) => i))).toEqual([['footL', 7]]);
  const lands = (i: number) => Math.min(i, 6), stops = (i: number) => Math.min(i, 7);
  expect(found(run(lands, stops))).toEqual([]);
  // (the same thing done by a hand, or by a foot up in the air, has no such reason)
  expect(found(run(lands, stops, 'handL'))).toEqual([['handL', 7]]);
  expect(found(run(lands, stops, 'footL', 0.5))).toEqual([['footL', 7]]);
});
it('nor may the fight stop being one: he fell off the floor once, and nine minutes of nothing had no jumps in them either', () => {
  expect(lull({ secs: 600, blows: [3, 9, 31, 36] })).toBe(564);
});

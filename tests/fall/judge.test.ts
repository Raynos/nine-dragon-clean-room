// What falls after a blast. The game's judge (quick, only where something changed) against a slow check that shares no code with it
// (byhand.ts), on a town of 27 houses and 9 bridges that each of them makes for itself.
// All 300 blasts, about a minute: BLASTS=300 node tools/test.mjs tests/fall/judge.test.ts
import { beforeAll, describe, expect, it } from 'vitest';
import { settle, type Graph } from '../../src/fall/graph';
import { Judge } from '../../src/fall/judge';
import { tips } from '../../src/fall/steady';
import { compile } from '../../src/plan/compile';
import { five } from '../../src/plan/five';
import { dice, type Dice } from './cheats';
import { hand, planned } from './town';

const MANY = Number(process.env.BLASTS ?? 25), town = compile(planned()), g = town.graph;
/** all the pieces with their middle in a ball somewhere */
const ball = (q: Graph, d: Dice, most = 11): number[] => { const at = q.pieces[Math.floor(d() * q.pieces.length)], r = 2 + d() * (most - 2); return q.pieces.flatMap((p, i) => Math.hypot(p.x - at.x, p.y - at.y, p.z - at.z) < r && p.kind !== 'rock' ? [i] : []); };
const gone = (q: Graph, ids: readonly number[]): Uint8Array => { const d = new Uint8Array(q.pieces.length); for (const i of ids) d[i] = 1; return d; };
const names = (q: Graph, dead: Uint8Array): string => q.pieces.flatMap((p, i) => dead[i] ? [p.id] : []).sort().join(' ');
const asked = (q: Graph, ids: readonly number[]): Uint8Array => { const j = new Judge(q); for (const _ of j.lose(ids)); return j.dead; };

describe('the quick check and the slow one', () => {
  const blasts: { ids: number[]; slow: string }[] = []; let close = Infinity;
  beforeAll(() => { const slow = hand(), d = dice(11), some = Array.from({ length: MANY }, () => ball(g, d));
    // and four houses that lose all of their ground floor but one row: what is left is 5 m deep, and the storm has it over
    for (const h of ['h0_0', 'h1_0', 'h1_2', 'h3_1']) some.push(g.pieces.flatMap((p, i) => p.owner === h && p.s === 0 && p.i > 0 ? [i] : []));
    for (const ids of some) { blasts.push({ ids, slow: [...slow.after(new Set(ids.map((i) => g.pieces[i].id)))].sort().join(' ') }); close = Math.min(close, slow.close); } }, 600000);
  const wrong = (fast: (ids: number[]) => Uint8Array): number => blasts.filter((b) => names(g, fast(b.ids)) !== b.slow).length;

  it('know the same town, and with nothing lost nothing falls', () => { expect(town.faults).toEqual([]); const slow = hand(); expect(slow.cells.map((c) => c.id).sort()).toEqual(g.pieces.map((p) => p.id).sort()); expect(slow.after(new Set()).size).toBe(0); expect(asked(g, []).includes(1)).toBe(false); });
  it(`say the same of ${MANY} random blasts, and of four that leave a thin wall standing`, () => { let fell = 0; for (const b of blasts) fell += b.slow.split(' ').length - b.ids.length; console.log(`${blasts.length} blasts, ${fell} pieces fell after them, the closest call ${close.toExponential(1)}`); expect(fell).toBeGreaterThan(MANY); expect(wrong((ids) => asked(g, ids))).toBe(0); });
  it('crush a room that hangs between two others, too: 183.75 t on one that may carry 175 (found by blast 204 of 300)', () => { const ids = ['4/3,1', '5/3,0', '5/2,1', '5/3,1', '5/3,2', '6/3,1'].map((q) => g.pieces.findIndex((p) => p.id === `h3_2/${q}`)); expect(ids).not.toContain(-1); expect(names(g, asked(g, ids)).split(' ')).toContain('h3_2/4/2,2'); expect(names(g, asked(g, ids))).toBe([...hand().after(new Set(ids.map((i) => g.pieces[i].id)))].sort().join(' ')); });
  it('and differ when the quick one is broken: nothing tips, nothing is crushed, or a reach is half again as long', () => {
    expect(wrong((ids) => settle(g, gone(g, ids)).dead)).toBeGreaterThan(0);
    const strong: Graph = { ...g, cap: g.cap.map((v) => v * 1e6) }; expect(wrong((ids) => settle(strong, gone(g, ids), { tips }).dead)).toBeGreaterThan(0);
    const long: Graph = { ...g, pieces: g.pieces.map((p) => ({ ...p, over: p.over * 1.5 })) }; expect(wrong((ids) => settle(long, gone(g, ids), { tips }).dead)).toBeGreaterThan(0);
  });
});

describe('the judge asks only where something changed', () => {
  for (const [name, many] of [['great arch', 40], ['Red Door', 40], ['station hall', 40], ['main tower', 2], ['train', 2]] as const) it(`${name}: the same as asking everything`, () => { const { graph: q } = compile(five[name]()), d = dice(5); for (let t = 0; t < many; t++) { const ids = ball(q, d); expect(names(q, asked(q, ids)), `blast ${t}`).toBe(names(q, settle(q, gone(q, ids), { tips }).dead)); } });
  it('one blast after another, too', () => { const j = new Judge(g), d = dice(3), all: number[] = []; for (let t = 0; t < 8; t++) { const ids = ball(g, d, 5).filter((i) => !j.dead[i]); all.push(...ids); for (const _ of j.lose(ids)); const again = new Judge(g); for (const _ of again.lose([])); expect(again.dead.includes(1)).toBe(false); expect(settle(g, j.dead.slice(), { tips }).dead).toEqual(j.dead); } expect(all.length).toBeGreaterThan(8); });
});

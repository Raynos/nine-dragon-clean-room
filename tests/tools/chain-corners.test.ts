// How the long run's player (tools/walks/the-chain.mjs) takes a corner, and when he leaps, at the places in Sparrow Town where the third strict run ended through him: mission 3, 24 December 2026, every place out of its log
import { expect, it } from 'vitest';

interface At { x: number; y: number; z: number }
interface Corner extends At { id: string; t: number; past?: boolean }
const { cornerOf, leaps, passed, VAIN, vain } = (await import('../../tools/chain/rounds.mjs' as string)) as {
  cornerOf(corner: Corner | null, s: At, to: At, id: string, now: number): Corner; passed(at: At, corner: At): boolean; leaps(s: At, to: At, q: { backs: number; ms: number; leapt: At | null }): boolean;
  VAIN: number; vain(was: (At & { ms: number }) | null, q: { at: At; ms: number; hurt: boolean; before: number; after: number }): (At & { ms: number }) | null;
};
const p = (x: number, y: number, z: number): At => ({ x, y, z });
/** the landing's corner, the arrow behind it on the next flight, and where he was, a second each: before it, 1 m past it */
const LANDING = p(203, 230.7, 180), NEXT = p(205, 230.2, 178), BEFORE = p(203.9, 230.7, 180), BEYOND = p(202.1, 230.7, 179.7);

it("the landing's corner: once he has been at it he goes on, even from a metre past it", () => {
  let c = cornerOf(null, BEFORE, LANDING, 'm3', 0); expect(c).toMatchObject(LANDING);
  /* (between the two he ran through it) */ expect(passed(p(203.4, 230.7, 180), c)).toBe(true); c.past = true; c = cornerOf(c, BEYOND, NEXT, 'm3', 900); expect(c).toMatchObject(NEXT); expect(c.past).toBeUndefined();
});
it('but not before he has been there, though the arrow goes on earlier: straight on he stood under the stair', () => {
  const c = cornerOf(null, p(206.9, 232.5, 181.6), LANDING, 'm3', 0); expect(passed(BEFORE, c)).toBe(false); expect(cornerOf(c, BEFORE, NEXT, 'm3', 900)).toBe(c);
  /* (nor is he there on the landing above or below) */ expect(passed(p(203, 237.1, 180), c)).toBe(false);
});
it("the side of the landing: he never leaps off a stair because its next landing lies lower", () => {
  const top = p(209.1, 233.9, 180.7); for (const ms of [5100, 7000, 8900, 20_000]) expect(leaps(top, LANDING, { backs: 0, ms, leapt: null }), `${ms} ms`).toBe(false);
});
it('from a perch he leaps, once in every place however late, and does not go on leaping there', () => {
  const bar = p(197.4, 164.4, 186.3), below = p(196, 124, 185), q = { backs: 0, leapt: null };
  expect(leaps(bar, below, { ...q, ms: 4000 })).toBe(false); expect(leaps(bar, below, { ...q, ms: 6000 })).toBe(true); expect(leaps(bar, below, { ...q, ms: 10_300 })).toBe(true);
  expect(leaps(bar, below, { ...q, ms: 10_300, leapt: bar })).toBe(false); expect(leaps(bar, below, { ...q, ms: 10_300, leapt: p(208.5, 233.7, 179.7) })).toBe(true);
});
it('on his own floor he leaps only when going back has not helped twice', () => { const s = p(10, 250, 10), to = p(14, 250, 10), q = { ms: 6000, leapt: null }; expect(leaps(s, to, { ...q, backs: 1 })).toBe(false); expect(leaps(s, to, { ...q, backs: 2 })).toBe(true); });
it('and out of fights in which nobody lands a blow, once they have lasted 20 s on one spot: Red Thread, 0.7 m under his floor at Red Door', () => {
  const at = p(178.3, 192, 65.7), q = { at, ms: 8900, hurt: false, before: 300, after: 300 }; let n = vain(null, q); n = vain(n, q); expect(n!.ms).toBeLessThan(VAIN); n = vain(n, q); expect(n!.ms).toBeGreaterThan(VAIN);
  /* (a blow of his or of theirs, and it begins anew; and on another spot too) */ expect(vain(n, { ...q, after: 260 })).toBeNull(); expect(vain(n, { ...q, hurt: true })).toBeNull(); expect(vain(n, { ...q, at: p(182, 192, 65.7) })!.ms).toBe(8900);
});

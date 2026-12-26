// Where the missions set him down he stands free.
import { beforeAll, expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { begins, cityBody, here, local } from './city-body';

let city: Awaited<ReturnType<typeof cityBody>>;
beforeAll(async () => { if (here) city = await cityBody(); }, 300_000);

/** Where the missions set him down or have somebody stand in the city's own metres: [mission and name, where] */
const marks = (): [string, Vec][] => {
  const out: [string, Vec][] = [], is = (v: unknown): v is { at: Vec; facing: number } => { const m = v as { at?: Vec; facing?: unknown } | null; return !!m && typeof m === 'object' && typeof m.facing === 'number' && typeof m.at?.x === 'number' && typeof m.at.z === 'number'; };
  // (what stands in a closed room is told in the room's metres, about 0: the city begins at 60 m)
  const tells = (of: string, v: unknown): void => { if (is(v)) { if (v.at.y > 60 && Math.abs(v.at.x) < 256 && Math.abs(v.at.z) < 256) out.push([of, v.at]); } else if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) for (const [k, q] of Object.entries(v)) if (is(q)) tells(`${of}.${k}`, q); };
  for (const [f, all] of Object.entries(import.meta.glob<Record<string, unknown>>('../../src/one/{m*,stories/**}/where.ts', { eager: true }))) for (const [k, v] of Object.entries(all)) tells(`${f.replace(/^.*src\/one\//, '').replace('/where.ts', '')} ${k}`, v);
  // (the drains are told in metres of their own, though they begin at 60)
  return out.filter(([name]) => !name.startsWith('m11 DRAINS_MARKS'));
};
/** no place where anybody stands: where the arrow points, and he is taken in as he comes near */
const GOALS = ['m8 GATE'];
it.skipIf(!here)('no mission sets anybody down inside a wall', async () => {
  // (and where each part of every mission begins that is walked by itself)
  const { BEGINS } = await begins(), all = [...marks(), ...Object.entries(BEGINS).flatMap(([id, m]) => Object.entries(m).flatMap(([part, [, , at]]): [string, Vec][] => (at && at[1] > 60 ? [[`${id}, ${part}`, { x: at[0], y: at[1], z: at[2] }]] : [])))], { solids } = city, UP = [.5, 1.5] as const; expect(all.length).toBeGreaterThan(40);
  const within = all.filter(([name]) => !GOALS.includes(name)).flatMap(([name, at]) => {
    // (a hand's breadth is let go: who stands with his back to a wall)
    const b = solids.find((q) => q.tone !== 'floor' && Math.hypot(q.x - at.x, q.z - at.z) < Math.hypot(q.hx, q.hz) && UP.some((h) => Math.abs(at.y + h - q.y) < q.hy) && (() => { const r = q.rot; if (r && Math.abs(r.x) + Math.abs(r.z) > .01) return false; const [u, v] = local(q, [at.x, at.z]); return Math.min(q.hx - Math.abs(u), q.hz - Math.abs(v)) > .1; })());
    if (!b) return []; const [u, v] = local(b, [at.x, at.z]); return [`${name} at ${at.x.toFixed(1)} ${at.y.toFixed(1)} ${at.z.toFixed(1)}: ${Math.min(b.hx - Math.abs(u), b.hz - Math.abs(v)).toFixed(2)} m inside a body ${[b.hx, b.hy, b.hz].map((q) => (2 * q).toFixed(1)).join(' x ')}`];
  });
  expect(within).toEqual([]);
});

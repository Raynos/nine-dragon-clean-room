// Seeded randomness for the look kit. Every module takes a seed, so a rerun of the
// generator draws the same city.

export type Rng = (() => number) & {
  range(a: number, b: number): number;
  int(a: number, b: number): number;
  pick<T>(list: readonly T[]): T;
  chance(p: number): boolean;
};

export function rng(seed: number): Rng {
  let a = (seed * 0x9e3779b1) >>> 0 || 1;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const r = next as Rng;
  r.range = (lo, hi) => lo + (hi - lo) * next();
  r.int = (lo, hi) => Math.floor(lo + (hi - lo + 1) * next());
  r.pick = (list) => list[Math.floor(next() * list.length) % list.length];
  r.chance = (p) => next() < p;
  return r;
}

/** A stable 0..1 hash of up to three numbers, for seeds derived from position. */
export function hash3(x: number, y = 0, z = 0): number {
  let h = Math.imul((x * 73856093) | 0, 1) ^ Math.imul((y * 19349663) | 0, 1) ^ Math.imul((z * 83492791) | 0, 1);
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

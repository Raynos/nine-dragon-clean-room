// The game of elephant chess that hangs over the chess yard: a whole one, from the first move to mate (GAME; a test plays it by the rules), and where each lantern hangs at every moment of it. A piece
// is pulled along its wires to its new point; what it takes goes dark, is drawn up and hung on the rack at the side. After the last move they all hang there for a while, and then go back to begin again.
import { GAME } from './moves';

/** who stands where at the beginning: 90 letters, file 0 to 8 and rank 0 to 9. Capitals have the southern side: K general, A guard, E elephant, H horse, R chariot, C cannon, P soldier */
export const START = 'RHEAKAEHR..........C.....C.P.P.P.P.P..................p.p.p.p.p.c.....c..........rheakaehr';
/** s from one move to the next, s before the first, s they all hang still after the last, and s they take to go back */ export const EVERY = 6, FIRST = 4, STILL = 24, BACK = 9;
/** points a second along the wires */ export const PACE = 1.25;
export const MOVES = GAME.trim().split(/\s+/).map((m) => [Number(m.slice(0, 2)), Number(m.slice(2))] as const);
/** s of a whole game */ export const LONG = FIRST + MOVES.length * EVERY + STILL + BACK;
interface Leg { from: number; secs: number; a: readonly [f: number, r: number]; b: readonly [f: number, r: number]; /** it is taken: up, over to the rack, and dark */ taken?: true; /** how high it hangs there, 1 at the wires */ high?: number }
export interface Piece { sign: string; home: readonly [f: number, r: number]; legs: Leg[] }
const at = (i: number): readonly [number, number] => [i % 9, Math.floor(i / 9)];
/** the rack of whoever took it: beside the board, one tall row, every other lantern higher than its neighbours */ export const rack = (sign: string, n: number): readonly [f: number, r: number] => (sign < 'a' ? [9.2, 9 - Math.floor(n / 2) * 1.15 - (n % 2) * .575] : [-1.2, Math.floor(n / 2) * 1.15 + (n % 2) * .575]);
export const PIECES: readonly Piece[] = (() => {
  const all: Piece[] = [], on = new Map<number, Piece>(), gone = { up: 0, low: 0 }; [...START].forEach((sign, i) => { if (sign !== '.') { const p: Piece = { sign, home: at(i), legs: [] }; all.push(p); on.set(i, p); } });
  MOVES.forEach(([from, to], n) => {
    const p = on.get(from)!, a = at(from), b = at(to), begins = FIRST + n * EVERY, secs = Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1]) / PACE), hit = on.get(to); p.legs.push({ from: begins, secs, a, b }); on.delete(from); on.set(to, p);
    if (hit) { const k = hit.sign < 'a' ? gone.up++ : gone.low++, side = rack(hit.sign, k); hit.legs.push({ from: begins + secs * .55, secs: 3.4, a: b, b: side, taken: true, high: k % 2 ? .75 : .32 }); }
  });
  for (const p of all) { const last = p.legs.at(-1); if (last) p.legs.push({ from: LONG - BACK, secs: BACK - 1, a: last.b, b: p.home }); } return all;
})();
const ease = (k: number): number => k * k * (3 - 2 * k);
export interface Hangs { f: number; r: number; /** 0 where it hangs in the game, 1 drawn up to the wires */ up: number; lit: boolean; /** how it leans while it is pulled: along the files, along the ranks (radians) */ lean: readonly [number, number] }
/** where a piece hangs, `t` s after the game began */
export function hangs(p: Piece, t: number): Hangs {
  const gone = p.legs.findIndex((l) => l.taken), rest = gone < 0 ? 0 : p.legs[gone]!.high!; let f = p.home[0], r = p.home[1], up = 0, lit = true, lean: readonly [number, number] = [0, 0];
  for (const { from, secs, a, b, taken } of p.legs) {
    if (t < from) break; const k = Math.min(1, (t - from) / secs), home = from >= LONG - BACK, e = ease(taken ? Math.max(0, Math.min(1, (k - .15) / .77)) : k), dark = !lit; f = a[0] + (b[0] - a[0]) * e; r = a[1] + (b[1] - a[1]) * e;
    if (taken) { lit = k < .08; up = k < .25 ? ease(k / .25) : k > .85 ? 1 - ease((k - .85) / .15) * (1 - rest) : 1; } else if (home && dark) { up = Math.max(rest * (1 - k), Math.sin(k * Math.PI)); lit = k > .9; } else up = home ? Math.sin(k * Math.PI) * .3 * ((p.home[0] * 7 + p.home[1] * 3) % 3) : 0;
    // (it hangs back while it is pulled, and swings out where it comes to rest)
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = t - from - secs, s = k < 1 ? -.16 * Math.sin(k * Math.PI * 2) : .13 * Math.exp(-1.6 * u) * Math.sin(u * 4.2); lean = [(b[0] - a[0]) / d * s, (b[1] - a[1]) / d * s];
  }
  return { f, r, up, lit, lean };
}
/** the number of the move that came to its end between two moments, or -1; and whether it took something */
export function ends(was: number, now: number): { n: number; takes: boolean } | null { for (let n = Math.max(0, Math.floor((was - FIRST) / EVERY)); n < MOVES.length && FIRST + n * EVERY <= now; n++) { const [a, b] = MOVES[n]!, p = at(a), q = at(b), end = FIRST + n * EVERY + Math.max(1, Math.hypot(q[0] - p[0], q[1] - p[1]) / PACE); if (end > was && end <= now) return { n, takes: PIECES.some((x) => x.legs.some((l) => l.taken && l.from > FIRST + n * EVERY && l.from < FIRST + (n + 1) * EVERY)) }; } return null; }

// What a front has to know of its surroundings, asked once and written on a tape. To ask it of 320,000 boxes takes seconds, to play the tape back next to nothing: the fronts are
// thrown by the same dice both times, and come out the same.
import type { Around, Box } from './around';

/** a box with fronts, and no more of it than they need: its middle, its half sizes, its turn about y, how it is painted (64 and up a house, 24 a shop front) and its own number */
export interface House { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number; as: number; own: number }
/** an upright side of it: its turn, the way out, its size, its middle, and whether its windows are counted from the left */
export interface Side { a: number; nx: number; nz: number; deep: number; wide: number; x: number; z: number; forward: boolean; name: string }
/** a floor before a wall. `kind`: in a street with shops, in a quiet one, or on somebody's roof */
export interface Along { y: number; kind: 'busy' | 'quiet' | 'roof' }
export interface Eyes {
  /** can one see this piece of wall, from `d` m before it: 0 nothing of it, 1 some, 2 all */ seen(s: Side, x: number, y: number, wide: number, high: number, d?: number): 0 | 1 | 2;
  /** which floors run along it, wide enough to walk on, from `low` to `high` */ along(s: Side, x: number, wide: number, low: number, high: number): Along[];
  /** so many half metres behind the side's back is it all house, up to `most` */ behind(s: Side, x: number, wide: number, y: number, most: number): number;
}

/** a point `u` m from the side's left end and `d` m before it */
export const before = (s: Side, u: number, d: number): [number, number] => { const k = u - s.wide / 2; return [s.x + Math.cos(s.a) * k + s.nx * d, s.z - Math.sin(s.a) * k + s.nz * d]; };

/** Asks the city itself */
export function live(w: Around, isHouse: (b: Box) => boolean, busy: (x: number, y: number, z: number) => boolean): Eyes {
  return {
    seen(s, x, y, wide, high, d = .1) { let n = 0; for (const [p, q] of [[.5, .5], [.06, .06], [.94, .06], [.06, .94], [.94, .94]] as const) { const [u, v] = before(s, x + wide * p, d); if (!w.at(u, y + high * q, v)) n++; } return n === 5 ? 2 : n ? 1 : 0; },
    along(s, x, wide, low, high) {
      const [mx, mz] = before(s, x + wide / 2, .6);
      return w.floors(mx, mz, low, high).filter(({ y }) => ([[.15, .6], [.85, .6], [.5, 1.5]] as const).every(([k, d]) => w.goesOn(...before(s, x + wide * k, d), y)))
        .map(({ y, on }) => ({ y: low + Math.round((y - low) * 100) / 100, kind: on && isHouse(on) ? 'roof' : busy(mx, y, mz) ? 'busy' : 'quiet' }));
    },
    behind(s, x, wide, y, most) { let n = 0; while (n < most && [.1, .5, .9].every((k) => { const [u, v] = before(s, x + wide * k, -s.deep - (n + 1) / 2); return !!w.at(u, y, v, (q) => q.paint?.as === 16 || isHouse(q)); })) n++; return n; },
  };
}

const KINDS = ['busy', 'quiet', 'roof'] as const;
/** The same, and writes down every answer */
export function taped(of: Eyes, tape: number[]): Eyes {
  return {
    seen(...ask) { const n = of.seen(...ask); tape.push(n); return n; },
    along(...ask) { const all = of.along(...ask), low = ask[3]; tape.push(all.length); for (const { y, kind } of all) { const n = Math.round((y - low) * 100); tape.push(n & 255, n >> 8, KINDS.indexOf(kind)); } return all; },
    behind(...ask) { const n = of.behind(...ask); tape.push(n); return n; },
  };
}
/** Plays them back, from `at` on */
export function played(tape: Uint8Array, at: number): Eyes {
  return {
    seen: () => tape[at++] as 0 | 1 | 2,
    along: (_s, _x, _wide, low) => Array.from({ length: tape[at++]! }, () => { const n = tape[at]! + tape[at + 1]! * 256, kind = KINDS[tape[at + 2]!]!; at += 3; return { y: low + n / 100, kind }; }),
    behind: () => tape[at++]!,
  };
}

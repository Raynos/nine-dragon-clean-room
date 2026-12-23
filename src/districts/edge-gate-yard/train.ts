// What moves in the yard, reckoned and not drawn: the cars that roll from shed to shed, and the ten water cars on the line. Whoever plays here says how things stand
// (`shows` in look.ts); by themselves they stand still.
import { CARS, LINE, SIDING, TRACKS, ZERO, carZ } from './where';

/** The rolling cars: two on each track. The numbers are those of the game (src/side/games/unseen.ts), so that they stand at its beginning where it lets them go */
export const ROLL = { long: 6.2, pace: 3.2, apart: 13, half: 11 } as const;
const LOOP = ROLL.half * 2 + ROLL.long;
/** every rolling car so many seconds after they were let go: its x, its z, and which way it rolls (m/s along z) */
export const rolling = (t: number): { x: number; z: number; v: number }[] => TRACKS.flatMap((x, i) => { const way = i % 2 ? 1 : -1; return [0, 1].map((k) => { const u = (((k * ROLL.apart + t * ROLL.pace + i * 5) % LOOP) + LOOP) % LOOP - LOOP / 2; return { x, z: ZERO.z + u * way, v: ROLL.pace * way }; }); });

/** How the train stands: `there` it waits, `goes` it is on its way out (so many seconds), `gone` the nine are out and the seventh is in the siding, `bangs` its brake was
 *  pulled (so many seconds), `stopped` its hatches are open, `none` nobody is there */
export type How = 'there' | 'goes' | 'gone' | 'bangs' | 'stopped' | 'none';
export interface State { how: How; t: number }
export interface Pose { x: number; z: number; yaw: number; /** it is there at all */ on: boolean; /** its hatch, 0 to 1 */ open: number }
const ease = (k: number): number => { const q = Math.min(1, Math.max(0, k)); return q * q * (3 - 2 * q); };
/** s: it rolls till the seventh car is at the points, stands, that car is pushed aside by hand, the last three close up, and it goes */
export const WHEN = { rolls: 13, stands: 15.5, aside: 24.5, closes: 27.5, leaves: 29, out: 42 } as const;
/** m from where the seventh car stands to the points */ const POINTS = SIDING.from - 3 - carZ(7);
/** s after the brake: the bang runs from the first car to the last */ export const BANG = .13, /** s: so long after the last bang the hatches open */ OPENS = 1.2;
/** the siding: along the line, across to it, along it. `m`: how far that car has been pushed */
function aside(m: number): { x: number; z: number; yaw: number } {
  const z0 = SIDING.from - 3, across = SIDING.x - LINE.x, down = SIDING.to - SIDING.from, slant = Math.hypot(across, down), k = Math.min(1, Math.max(0, (m - 3) / slant)), s = ease(k), z = m < 3 ? z0 + m : m < 3 + slant ? SIDING.from + down * k : SIDING.to + (m - 3 - slant);
  return { x: LINE.x + across * s, z, yaw: Math.atan2(across * 6 * k * (1 - k), down) };
}
/** m it is pushed in all */ export const PUSHED = 3 + Math.hypot(SIDING.x - LINE.x, SIDING.to - SIDING.from) + 3;
/** a water car, 1 to 10; 0 is the engine in front of them */
export function car(n: number, { how, t }: State): Pose {
  const z = n ? carZ(n) : CARS.first + CARS.every + .5, still: Pose = { x: LINE.x, z, yaw: 0, on: true, open: 0 };
  if (how === 'none') return { ...still, on: false }; if (how === 'there') return still;
  if (how === 'bangs' || how === 'stopped') {
    // (each runs into the one before it, and stands a little closer from then on)
    const s = how === 'stopped' ? 99 : t, by = .16 * Math.max(0, n - 1), hit = BANG * n, k = Math.min(1, Math.max(0, s / Math.max(.05, hit))), back = s > hit ? .05 * Math.exp(-(s - hit) * 7) * Math.cos((s - hit) * 22) : 0;
    return { ...still, z: z + by * k * k - back, open: n ? ease((s - BANG * CARS.n - OPENS - n * .17) / .7) : 0 };
  }
  const s = how === 'gone' ? 999 : t;
  if (n === 7) { if (s < WHEN.rolls) return { ...still, z: z + POINTS * ease(s / WHEN.rolls) }; return { ...still, ...aside(PUSHED * ease((s - WHEN.stands) / (WHEN.aside - WHEN.stands))) }; }
  const close = n > 7 ? CARS.every * ease((s - WHEN.aside) / (WHEN.closes - WHEN.aside)) : 0, off = Math.max(0, s - WHEN.leaves), now = z + POINTS * ease(s / WHEN.rolls) + close + .5 * .9 * off * off;
  return { ...still, z: now, on: now < LINE.to - 4 };
}
/** the gate's two leaves: 1 is open. It shuts behind the last car, and it shuts too when the train was stopped */
export const gateOpen = ({ how, t }: State): number => (how === 'none' || how === 'gone' || how === 'stopped' ? 0 : how === 'goes' ? 1 - ease((t - WHEN.out + 3) / 3) : how === 'bangs' ? 1 - ease((t - 1) / 4) : 1);

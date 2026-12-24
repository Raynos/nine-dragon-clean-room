// The night fishers' rafts on the river below the southern bridge: where each one is, and its fire, which lies in the water (river.ts). What they look like and who stands on them is in
// ../river-bank/rafts.ts, and that moves them. One in the water before the lift tower's foot, two in the water behind it. Nothing heavy here: both districts need it.
import type { Lamp } from '../../look/parts/shape';
import { by } from './where';

/** the two rounds: from z to z, where the straights end; each raft with the round it is on and where on it, 0 to 1 */
export const ROUNDS = [{ z0: -64, z1: -50 }, { z0: -22, z1: -4 }] as const, RAFTS = [{ round: 0, from: .1 }, { round: 1, from: .05 }, { round: 1, from: .55 }] as const;
/** m from the river's middle to each straight, m/s, m from a raft's middle to its fire */ export const SIDE = 3, SPEED = .42, BOW = 2.05;
const TURN = Math.PI * SIDE;
export const roundOf = (i: number): number => { const { z0, z1 } = ROUNDS[RAFTS[i]!.round]!; return (z1 - z0 + TURN) * 2; };
/** where a raft's middle is, so many metres on its round: up along the bank he walks on, round, down on the far side, and round */
function on(i: number, s: number): { x: number; z: number } {
  const { z0, z1 } = ROUNDS[RAFTS[i]!.round]!, long = z1 - z0, all = roundOf(i); let u = ((s % all) + all) % all; const at = (z: number, out: number) => { const p = by(z, out); return { x: p.x, z: p.z }; };
  if (u < long) return at(z1 - u, -SIDE); u -= long; if (u < TURN) { const a = u / SIDE; return at(z0 - Math.sin(a) * SIDE, -Math.cos(a) * SIDE); } u -= TURN;
  if (u < long) return at(z0 + u, SIDE); u -= long; const a = u / SIDE; return at(z1 + Math.sin(a) * SIDE, Math.cos(a) * SIDE);
}
/** and which way it looks: the mean of a raft's length, or it would jerk at the river's bends */
export function raft(i: number, s: number): { x: number; z: number; yaw: number } { const a = on(i, s + 1.9), b = on(i, s - 1.9), m = on(i, s); return { x: (a.x + b.x + m.x * 2) / 4, z: (a.z + b.z + m.z * 2) / 4, yaw: Math.atan2(a.x - b.x, a.z - b.z) }; }

/** the river's surface as it is drawn (river.ts writes it), or null while nobody draws it */ export const WATER: { y: number | null } = { y: null };

/** The fires, as the river sees them. `at` is written anew while somebody is there who moves them; until then they lie far below */
export const FIRES: readonly (Lamp & { at: [number, number, number] })[] = RAFTS.map(() => ({ at: [0, -999, 0], colour: [1, .46, .12], power: 34, reach: 10, kind: 'sign' }));

// D24, Station Road: the maintenance walk round the outside of the New Tower's foot, from the bridge in the east to the one in the west. It is there so that
// the square and Station Road are joined on foot while the tower is shut (until mission 18). (The ten lines are in ../station-road.)
// ../new-tower/foot.ts reads `open` here for the gap in the west platform's railing.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { END, FIRST, half, LAST, on, OUT, UP, WIDE } from './plan';

const RAD = Math.PI / 180, spot = (n: number, x: number, z: number, degrees: number): Mark => { const [a, b, c] = on(n, x, z, .05); return { at: { x: a, y: b, z: c }, facing: degrees * RAD }; };
/** the corners of a slice's two ends, `z` out from the wall, in the order in which one goes round. His name for it holds on the whole walk, also where no box of ours lies */
const SLICES = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i), rim = (n: number, z: number): (readonly [number, number])[] => { const out = n === LAST ? Math.min(z, WIDE) : z, h = half(out), ends = [on(n, h, out), on(n, n === LAST ? END : -h, out)]; return (z < 0 ? ends : ends.reverse()).map(([x, , q]) => [x, q] as const); };
/** round each slice of the walk: there he may be */
const walk = Array.from({ length: LAST - FIRST + 1 }, (_, i) => { const n = FIRST + i, h = half(OUT.to), at = [[-h, 0], [h, 0], [-h, OUT.to], [h, OUT.to]].map(([x, z]) => on(n, x!, z!)), xs = at.map((p) => p[0]), zs = at.map((p) => p[2]); return { min: { x: Math.min(...xs), y: UP - 3, z: Math.min(...zs) }, max: { x: Math.max(...xs), y: UP + 6, z: Math.max(...zs) } }; });
export const card: Card = {
  open: true, id: 'tower-walk', partOf: 'station-road', number: 24, name: 'Station Road',
  // (the first metres of it, beside the two bridges, lie in the boxes of those)
  box: { min: { x: 72, y: UP - 3, z: 147.8 }, max: { x: 170, y: UP + 8, z: 194 } }, walk, floor: [...SLICES.map((n) => rim(n, -.3)), ...[...SLICES].reverse().map((n) => rim(n, OUT.to + .3))].flat(),
  ways: [], joins: [{ at: { x: 74, y: UP, z: 143 }, to: 'new-tower' }, { at: { x: 166.5, y: UP, z: 141 }, to: 'station-road-bridge' }], spots: { /** where he gets up after he was beaten, and the middle of the walk */ rise: spot(2, 0, 1.3, 20), middle: spot(7, 0, 1.3, 0) },
};

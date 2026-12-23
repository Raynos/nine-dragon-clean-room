// D3, Kitchen Line, its second half: the long tables. South of the square the walk opens on to a terrace over the kitchens' own houses. Cooks' stalls and
// tables stand there in rows, end-on to the valley like the comb's teeth. The walk beside it, with the houses on the cliff, is West Market's from z 38 on. (The card of the district,
// its ten lines, is in ../kitchen-line/card.ts. A folder of its own, so that a phone holds only the half he is in.)
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';

/** the walk's paving, and the terrace's, 10 cm lower */
export const FOOT = 250.12, TERRACE = 250.02;
/** the walk's middle, from the square to the south, in the city's metres */
export const WALK = [[-186.2, 24.4], [-188.5, 30], [-191.8, 38.9], [-194.7, 48.1], [-197, 57.6], [-199.6, 67.8], [-202.2, 77.9], [-204.6, 87.7], [-206.9, 97.2], [-209, 105]] as const;
/** a spot beside the walk: so far along it, and so far to the valley's side (metres). And the way the walk goes there: its angle about y, 0 to +z */
export function beside(along: number, out: number): { x: number; z: number; turn: number } {
  let left = along; for (let i = 0; ; i++) {
    const a = WALK[i]!, b = WALK[i + 1]!, dx = b[0] - a[0], dz = b[1] - a[1], long = Math.hypot(dx, dz);
    if (left > long && i < WALK.length - 2) { left -= long; continue; } return { x: a[0] + (dx * left + dz * out) / long, z: a[1] + (dz * left - dx * out) / long, turn: Math.atan2(dx, dz) };
  }
}
const spot = (along: number, out: number, turned: number): Mark => { const p = beside(along, out); return { at: { x: p.x, y: (out > 5 ? TERRACE : FOOT) + 0.04, z: p.z }, facing: p.turn + turned }; };
export const card: Card = {
  open: true, id: 'kitchen-line-arm', partOf: 'kitchen-line', number: 3, name: 'Kitchen Line',
  box: { min: { x: -204, y: 248, z: 20 }, max: { x: -168, y: 270, z: 90 } },
  // (from the terrace up: whoever glides off its edge lands on a roof at y 247 from which nothing leads up, and the city fetches him)
  walk: [{ min: { x: -203, y: 249.2, z: 18 }, max: { x: -170, y: 262, z: 89 } }],
  // a thin wall of the plain city behind the walk, solid and not to be seen
  unpainted: [{ min: { x: -203, y: 250, z: 30 }, max: { x: -198.5, y: 253.5, z: 31.6 } }],
  ways: [
    { at: { x: -183.4, y: FOOT, z: 18 }, facing: 2.75, wide: 8, high: 5, to: 'kitchen-line' }, { at: { x: -191.5, y: FOOT, z: 38 }, facing: -0.35, wide: 8, high: 5, to: 'west-market' },
    // (the two openings in the walk's railing)
    { at: { x: -193, y: FOOT, z: 60 }, facing: -1.8, wide: 3.8, high: 4, to: 'west-market' }, { at: { x: -197.4, y: FOOT, z: 77 }, facing: -1.82, wide: 3.8, high: 4, to: 'west-market' },
  ],
  spots: {
    /** where he gets up after he was beaten: on the walk, before the first tables */ rise: spot(6, 2.4, 0), /** the long tables: something to eat */ tables: spot(20, 11.5, 1.57), camp: spot(59, 12, 3.14), side: spot(29, 7, -1.57),
    view: spot(50.5, 19, 1.57), activity: spot(28, 15, 0),
  },
};

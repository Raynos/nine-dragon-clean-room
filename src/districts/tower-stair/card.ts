// D21, The New Tower: the stair up to it from the Night Market's square. (The ten lines are in ../new-tower/card.ts.) What is true only here: everybody who has a letter to hand in comes up
// from the market this way, and rests twice. Below it is loud and red, above it is pale and quiet.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { FOOT, HIGH, KITES, LOW, MID, TEA, TERRACES, TOP, X0, X1, from, levelOf } from './plan';
import { STANDS } from './stands';

const spot = (x: number, y: number, z: number, degrees: number): Mark => ({ at: { x, y: y + 0.05, z }, facing: degrees * Math.PI / 180 }), box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
const terrace = (t: keyof typeof TERRACES) => { const { x0, x1, z0, z1 } = TERRACES[t], y = levelOf(t); return box(x0 - 0.3, x1 + 0.3, y - 2, y + 8, z0 - 0.3, z1 + 0.3); };
export const card: Card = {
  ...(STANDS ? { open: true as const } : {}), id: 'tower-stair', partOf: 'new-tower', number: 21, name: 'The New Tower', stops: { stop: 'The Tower Stair' },
  box: box(49, 80, LOW - 5, HIGH + 9, 75, 137), walk: [box(FOOT.x0 - 0.4, X1 + 0.4, LOW - 2, LOW + 12, FOOT.z0 - 0.3, from(1)), box(X0 - 0.4, X1 + 0.4, LOW, HIGH + 9, from(0), from(3)), box(X0 - 0.4, TOP.east + 0.4, LOW + 12, HIGH + 9, from(3) - 0.5, TOP.z1 + 0.3), terrace('tea'), terrace('kites'), terrace('yard')],
  ways: [], joins: [{ at: { x: FOOT.x0, y: LOW, z: 78.6 }, to: 'night-market' }, { at: { x: TOP.east, y: HIGH, z: 133.8 }, to: 'letter-walk' }],
  spots: {
    stop: spot(MID, LOW, 78.6, 0), /** where he gets up after he was beaten */ rise: spot(65, levelOf('tea'), 93, -90), tea: spot(TEA[0] + 1.3, levelOf('tea'), TEA[1], -90), 'tea-keeper': spot(TEA[0] - 0.85, levelOf('tea'), TEA[1], 90),
    kites: spot(KITES[0] - 1.3, levelOf('kites'), KITES[1], 90), yard: spot(56.4, levelOf('yard'), 118.4, 90), top: spot(MID, HIGH, 134, 180), gorge: spot(77.6, levelOf('kites'), 99.6, 135),
    'find 1': spot(51.7, levelOf('tea'), 97.3, 90), 'find 2': spot(52.9, levelOf('yard'), 113.4, 45), 'find 3': spot(78.2, levelOf('kites'), 108.2, -90),
  },
};

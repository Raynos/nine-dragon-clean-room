// Street interactions use world vectors. No dependency on rendering, room
// furnishing or survey files is needed to locate a resident's shift.
import type { Vec } from '../../../core/hook';
import type { V3 } from '../../../look/parts/shape';
import { atSite, depthOf, type Purpose, type StreetSite } from './plan';

export interface WorkPoint {
  id: string;
  purpose: Purpose;
  door: Vec;
  at: Vec;
  back?: Vec;
  facing: number;
}
const vec = ([x, y, z]: V3): Vec => ({ x, y, z });
export function workAt(q: StreetSite): WorkPoint {
  const { id, purpose, turn, rear } = q, depth = depthOf(q);
  const inward = purpose === 'trade' || purpose === 'home' ? 1.2 : depth * .5;
  return { id, purpose, door: vec(atSite(q, 0, .05, 1.2)), at: vec(atSite(q, 0, .05, -inward)),
    ...(rear && { back: vec(atSite(q, 0, .05, -depth - 1.2)) }), facing: (turn + 180) * Math.PI / 180 };
}

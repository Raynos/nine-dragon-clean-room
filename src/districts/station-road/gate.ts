// The little gate in the footbridge's railing, over the track. It is shut for everybody, for under it lies the road, 30 m down: a firm thing among the district's own, and
// over it an unseen edge that no leap gets past. Only mission 2 opens it, while he jumps down on the 6:10 (src/one/m2/aboard.ts). If the district comes in anew, it is shut again.
import { G_EDGE, type Physics } from '../../core/physics';
import type { Solid } from '../../core/place';
import { Shape } from '../../look/parts/shape';
import { painted } from '../../look/things/make';
import { BRIDGE, GAP } from './bridge';

const UP = 1.15, HOLDS = 8, THIN = .05, BARS = painted([.5, .3, .03], { wet: .5, grime: .6 }), WIDE = 1.75;
/** how far it stands open to the eye: 0 to 1, and where it is going */
const leaf = { is: 0, to: 0 };
const upright = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
export function gateSolids(): Solid[] {
  const one = { tone: 'wall' as const, x: GAP.x - THIN, z: GAP.z, hx: GAP.half + .02, hz: THIN, rot: upright };
  return [{ ...one, y: BRIDGE.deck + UP / 2, hy: UP / 2 }, { ...one, y: BRIDGE.deck + UP + HOLDS / 2, hy: HOLDS / 2, edge: -1 }];
}
/** its leaf, from the hinge at the south post on to the north */
export function gateShape(): Shape {
  const s = new Shape(), l = 2 * GAP.half - .06; for (const y of [.14, .55, .98]) s.tube([[0, y, 0], [0, y, -l]], y > .9 ? .03 : .02, BARS, 6, true); for (const z of [-.02, -l]) s.tube([[0, .1, z], [0, 1.02, z]], .026, BARS, 6, true);
  s.tube([[0, .14, -.02], [0, .98, -l]], .016, BARS, 5); return s;
}
/** the leaf's turn about its hinge, out over the track; `dt` later */
export function swings(dt: number): number { leaf.is += Math.max(-dt * 2.6, Math.min(dt * 2.6, leaf.to - leaf.is)); return leaf.is * WIDE; }
export const HINGE = { x: GAP.x, y: BRIDGE.deck, z: GAP.z + GAP.half - .03 } as const;

/** opens it; what comes back shuts it again */
export function opens(phys: Physics): () => void {
  const from = { x: BRIDGE.x, z: GAP.z }, off = [phys.cast(from.x, BRIDGE.deck + .7, from.z, -1, 0, 0, 1.2), phys.cast(from.x, BRIDGE.deck + UP + 1, from.z, -1, 0, 0, 1.2, G_EDGE)].flatMap((hit) => (hit && Math.abs(hit.collider.translation().z - GAP.z) < .05 && Math.abs(hit.collider.translation().x - GAP.x) < .2 ? [hit.collider] : []));
  for (const c of off) c.setEnabled(false); leaf.to = 1; return () => { for (const c of off.splice(0)) if (c.isValid()) c.setEnabled(true); leaf.to = 0; };
}

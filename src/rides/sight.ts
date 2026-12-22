// What stands between the lens and two who fight on a car's roof dissolves: a lamp post there hides the one thing worth seeing. Whoever draws
// the fight says where the two are; the steel (cable-look.ts) reads it. Off unless somebody sets it, and nothing solid changes.
import { Vector3 } from 'three/webgpu';
import { cameraPosition, clamp, dot, float, fract, length, min, mix, positionWorld, screenCoordinate, smoothstep, step, uniform, vec2 } from 'three/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** the two of them (world, at the chest), and whether anybody asks (0 to 1) */
export const SIGHT = { one: uniform(new Vector3()), other: uniform(new Vector3()), on: uniform(0) };
/** gone within so far of the line from the lens to either of them, all there from so far (m); and the same round the lens itself, where a post would fill half the picture */
const LINE = [0.4, 0.75] as const, LENS = [1.9, 3] as const;

/** For a material's mask: true where the steel is to be seen. `high`: how high over the roof this spot is (m); the roof itself always stays */
export function seenPast(high: N): N {
  const past = (to: N): N => { const way: N = to.sub(cameraPosition), from: N = (positionWorld as N).sub(cameraPosition), t: N = clamp(dot(from, way).div(dot(way, way)), 0, 1); return smoothstep(LINE[0], LINE[1], length(from.sub(way.mul(t)))); };
  const there: N = min(min(past(SIGHT.one), past(SIGHT.other)), smoothstep(LENS[0], LENS[1], length((positionWorld as N).sub(cameraPosition))));
  // (in fine grain and not see-through: it costs no sorting, and smoothing makes a veil of it)
  const grain: N = fract(float(52.9829189).mul(fract(dot((screenCoordinate as N).xy, vec2(0.06711056, 0.00583715)))));
  return mix(float(1), there, (SIGHT.on as N).mul(step(0.06, high))).greaterThan(grain.mul(0.98).add(0.01));
}

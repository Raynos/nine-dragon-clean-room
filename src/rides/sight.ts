// What stands between the lens and those who fight on a car's roof dissolves: a post or the car's own mast there hides the one thing worth seeing. In every picture of
// the game's own lens it is told where he is and whom he fights (`looksPast`, pages/one/game.ts); the steel (cable-look.ts) reads it. A film sees all of it, and nothing solid changes.
import { Vector3 } from 'three/webgpu';
import { cameraPosition, clamp, dot, float, fract, length, max, min, mix, positionWorld, screenCoordinate, smoothstep, step, uniform, vec2, vec3 } from 'three/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** he, whom he fights and the next of them (world, at the chest), and whether anybody asks (0 to 1) */
export const SIGHT = { one: uniform(new Vector3()), other: uniform(new Vector3()), third: uniform(new Vector3()), on: uniform(0) };
interface At { readonly x: number; readonly y: number; readonly z: number }
/** Once a picture: his feet and those of up to two others. `on`: false in a film, at once. Otherwise it comes and goes in a third of a second */
export function looksPast(dt: number, on: boolean, he: At, other: At = he, third: At = other): void {
  for (const [u, p] of [[SIGHT.one, he], [SIGHT.other, other], [SIGHT.third, third]] as const) u.value.set(p.x, p.y + 1.1, p.z); SIGHT.on.value = on ? Math.min(1, SIGHT.on.value + dt * 3) : 0;
}
/** gone within so far of the line from the lens to either of them, all there from so far (m); and the same round the lens itself, where a post would fill half the picture */
const LINE = [0.4, 0.75] as const, LENS = [1.9, 3] as const;
/** from the chest down to the shoes and up to the hat (m) */
const TALL = [1, 0.7] as const;

/** For a material's mask: true where the steel is to be seen. `high`: how high over the roof this spot is (m); the roof itself always stays */
export function seenPast(high: N): N {
  // (to the height of him that this spot would cover, from shoe to hat: a line to his chest alone left the mast's lower beam across his legs)
  const past = (to: N): N => {
    const chest: N = to.sub(cameraPosition), from: N = (positionWorld as N).sub(cameraPosition), far: N = clamp(dot(from.xz, chest.xz).div(max(dot(chest.xz, chest.xz), 0.01)), 0.05, 1);
    const way: N = vec3(chest.x, clamp(from.y.div(far), chest.y.sub(TALL[0]), chest.y.add(TALL[1])), chest.z), t: N = clamp(dot(from, way).div(dot(way, way)), 0, 1); return smoothstep(LINE[0], LINE[1], length(from.sub(way.mul(t))));
  };
  const there: N = min(min(past(SIGHT.one), min(past(SIGHT.other), past(SIGHT.third))), smoothstep(LENS[0], LENS[1], length((positionWorld as N).sub(cameraPosition))));
  // (in fine grain and not see-through: it costs no sorting, and smoothing makes a veil of it)
  const grain: N = fract(float(52.9829189).mul(fract(dot((screenCoordinate as N).xy, vec2(0.06711056, 0.00583715)))));
  return mix(float(1), there, (SIGHT.on as N).mul(step(0.06, high))).greaterThan(grain.mul(0.98).add(0.01));
}

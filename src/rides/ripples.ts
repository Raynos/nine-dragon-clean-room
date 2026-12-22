// Rings that run out over the wet roof from the point of a sword. They are water and draw nothing of their own: a low wave that turns what lies in
// the wet, so that a sign breaks where the wave goes through it, and where nothing lies in it there is next to nothing to see. The steel reads them
// (cable-look.ts); whoever has a ring says where it is. None: a flat roof.
import { Vector4 } from 'three/webgpu';
import { cos, exp, float, length, positionWorld, uniform, vec2, vec3 } from 'three/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** in the world: x, z, how wide it is by now (m), and how high the wave still is (0 to 1) */
export const RIPPLES = [0, 1, 2].map(() => uniform(new Vector4(0, 0, 0, 0)));
/** how broad the wave is, how close its crests are (m), and how steep it is at most */
const BROAD = 0.16, CREST = 0.11, STEEP = 0.34;

/** how the water leans here, to be added to what way it looks (up is y) */
export function leans(): N {
  const at: N = (positionWorld as N).xz; let x: N = vec2(0, 0);
  for (const r of RIPPLES as N[]) { const d: N = at.sub(r.xy), l: N = length(d).max(0.001), u: N = l.sub(r.z); x = x.add(d.div(l).mul(cos(u.mul(6.283 / CREST))).mul(exp(u.div(BROAD).pow(2).negate())).mul(r.w)); }
  return vec3(x.x, float(0), x.y).mul(STEEP);
}

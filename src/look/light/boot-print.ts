// The worn rubber on his boots and the imprint left on the ground
// share the same coordinates centred 58 mm behind the ball of the foot.
import { abs, clamp, float, fract, fwidth, length, min, mix, smoothstep, vec2 } from '../tsl';

type N = any;
export function bootPrint(q: N, side: N): N {
  // A narrower heel, the flex groove under the ball, and a medial cutout
  // on the corresponding side. Fade the tread at a distance.
  const v = q.y, u = q.x.mul(side);
  const toe = length(vec2(u.add(.08), v.sub(.42).mul(1.62))).mul(1.12);
  const heel = length(vec2(u.sub(.04).mul(1.26), v.add(.59).mul(2.44)));
  const instep = length(vec2(u.sub(.33).mul(1.92), v.add(.13).mul(2.18)));
  const width = clamp(fwidth(q).length(), .04, .44);
  const rim = smoothstep(float(.91).sub(width), float(1).add(width), min(min(toe, heel), instep)).oneMinus();
  const cut = fract(v.mul(6.3).sub(abs(u).mul(.73))).sub(.5).abs();
  const lug = mix(float(.71), smoothstep(.08, .19, cut).mul(.64).add(.36), smoothstep(.04, .12, width).oneMinus());
  return rim.mul(lug).mul(smoothstep(.02, .08, v.add(.255).abs()).mul(.7).add(.3));
}

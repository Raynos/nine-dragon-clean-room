// A small fruit can fill the street camera. Use the same surface and
// draw as every other prop. Only its peel carries UVs instead of a
// constant roughness and glow. Return view normal xyz and roughness w.
import { If, cross, inverseSqrt } from 'three/tsl';
import { Fn, dFdx, dFdy, dot, floor, fract, hash, max, normalize, positionView, smoothstep, vec2, vec4 } from '../look/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

export function rind(normal: N, how: N): N {
  return Fn(() => {
    const out = vec4(normal, how.x).toVar();
    // Roughly 1.7 mm between oil glands at the equator. Take the
    // gradients outside the branch and roll off before flicker.
    const uv = how.mul(vec2(-148, 70)).sub(vec2(148, 0));
    const sx = dFdx(uv).toVar(), sy = dFdy(uv).toVar();
    const dx = dFdx(positionView).toVar(), dy = dFdy(positionView).toVar();
    If(how.x.lessThan(0), () => {
      const pixel = max(dot(sx, sx), dot(sy, sy));
      const near = smoothstep(.09, 2.2, pixel).oneMinus();
      out.w.assign(.365);
      If(near.greaterThan(.001), () => {
        const seed = hash(dot(floor(uv), vec2(1, 197)));
        const offset = fract(vec2(37, 83).mul(seed)).sub(.5).mul(.32);
        const local = fract(uv).sub(.5).sub(offset);
        const pit = smoothstep(.003, .097, dot(local, local)).oneMinus();
        const strength = near.mul(pit).mul(seed.mul(.58).add(.71));
        // Build the two tangents from the screen derivatives so
        // individual pores follow the turning fruit in either hand.
        const a = cross(dy, normal) as N, b = cross(normal, dx) as N;
        const u = a.mul(sx.x).add(b.mul(sy.x)), v = a.mul(sx.y).add(b.mul(sy.y));
        const scale = inverseSqrt(max(max(dot(u, u), dot(v, v)), 1e-16));
        const inward = u.mul(local.x).add(v.mul(local.y)).mul(scale).mul(strength);
        const rough = seed.sub(.5).mul(near).mul(.13).add(.365).add(strength.mul(.22));
        out.assign(vec4(normalize(normal.sub(inward.mul(1.33))), rough));
      });
    });
    return out;
  })();
}

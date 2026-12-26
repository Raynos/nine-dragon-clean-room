// What one sees of a wall from across a street or a gorge, where the near material (near.ts, gone at 26 m) is no more, up to 60 m: large fields of another plaster, dark runs from under its upper edge, and
// between them the pale stone that the rain has washed. It lies under the near material close by.
//
// All of it is reckoned from where the wall stands and which piece it is, so nothing comes again. One read of the painted sheet of runs (../painted/streaks.webp, which every place loads
// anyway) a dot on a wall, none on what lies level nor beyond FAR.
import { If } from 'three/tsl';
import { Fn, abs, cameraPosition, clamp, dFdx, dFdy, dot, exp, float, floor, fract, max, min, mix, normalWorldGeometry, positionWorld, sin, smoothstep, step, texture, vec2, vec3 } from '../tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** m from the eye: gone from here on, and from CLEAR to there it fades. (It once went as far as 320 m: a read for every wall of the city in the picture) */
const FAR = 60, CLEAR = 40, /** m: how wide and how high a field is that was plastered in one go */ WIDE = 8.3, TALL = 6.1;
const odd = (x: N, y: N): N => fract(sin(dot(vec2(x, y), vec2(12.9898, 78.233))).mul(43758.5453));

/** `much`: 0 to 1, how much of a bare wall this is; a house front (`front` 1) has windows and gets all of it fainter. `top`, `foot`: m to its piece's upper and lower edge. `slow`, `fine`: the
 *  city's own noises there, 0 to 1 */
export function years(o: { runs: N; much: N; front: N; top: N; foot: N; own: N; slow: N; fine: N; colour: N }): N {
  return Fn(() => {
    const P: N = positionWorld, face: N = normalWorldGeometry, far: N = P.distance(cameraPosition).toVar(), colour: N = vec3(o.colour).toVar(), much: N = float(o.much).mul(smoothstep(FAR, CLEAR, far)).toVar();
    const along: N = mix(P.x, P.z, step(abs(face.z), abs(face.x))).toVar(), ax: N = dFdx(along).toVar(), ay: N = dFdy(along).toVar(), yx: N = dFdx(P.y).toVar(), yy: N = dFdy(P.y).toVar(), top: N = float(o.top).toVar(), foot: N = float(o.foot).toVar(), own: N = float(o.own).toVar(), slow: N = float(o.slow).toVar(), fine: N = float(o.fine).toVar(), front: N = float(o.front).toVar();
    If(much.greaterThan(0.01), () => {
      // 1. large fields of another plaster, or bare cement, each with a crooked edge of its own; in one of three. A house front has them behind its windows, so there they are faint
      const col: N = floor(along.div(WIDE).add(odd(own, 23))).toVar(), h: N = P.y.div(TALL).add(odd(col, own)).toVar(), row: N = floor(h).toVar(), v: N = fract(h).toVar(), u: N = fract(along.div(WIDE).add(odd(own, 23))).toVar(), k: N = odd(col.add(91), row.add(own)).toVar();
      const half: N = vec2(odd(col, row.add(5)).mul(0.2).add(0.24), odd(row, col.add(9)).mul(0.2).add(0.22)), off: N = vec2(abs(u.sub(0.5)), abs(v.sub(0.5))).sub(half), out: N = max(off.x, off.y.mul(TALL / WIDE)).add(fine.sub(0.5).mul(0.05)).add(slow.sub(0.5).mul(0.06)).toVar(), most: N = max(max(colour.x, colour.y), max(colour.z, 0.001)), least: N = min(min(colour.x, colour.y), colour.z), /* (what is painted in a strong colour is a tank or a door: nobody plasters it) */ pale: N = smoothstep(0.62, 0.4, most.sub(least).div(most)), there: N = step(0.64, k).mul(front.mul(0.75).oneMinus()).mul(pale);
      const grey: N = dot(colour, vec3(0.3, 0.55, 0.15)), other: N = mix(vec3(grey).mul(vec3(0.7, 0.73, 0.77)), vec3(grey).mul(vec3(1.32, 1.26, 1.14)), step(0.82, k));
      colour.assign(mix(colour, other, smoothstep(0.008, -0.008, out).mul(there).mul(0.7).mul(much))); colour.mulAssign(smoothstep(0.018, 0, abs(out)).mul(there).mul(0.2).mul(much).oneMinus());
      // 2. dark runs, and only from under an edge: long under a high wall, short under a low one. (What runs from the sills a house front draws itself: pages/city/facade.ts)
      const reach: N = mix(float(1.8), float(8), odd(own, 3)).mul(slow.mul(0.6).add(0.6)).toVar(), sheet: N = (texture(o.runs, vec2(along.div(9.7).add(odd(own, 7)), clamp(top.div(reach), 0.02, 1).oneMinus())) as N).grad(vec2(ax.div(9.7), yx.div(reach)), vec2(ay.div(9.7), yy.div(reach))).r, wept: N = smoothstep(0.12, 0.7, sheet).mul(step(top, reach)).toVar();
      // 3. between the runs the rain has washed its upper part pale; and right over the ground it is a little darker. All in all it stays as light as it was
      colour.mulAssign(exp(top.mul(-0.22)).mul(0.26).add(0.03).mul(much).add(1)); colour.mulAssign(exp(foot.mul(-1.3)).mul(0.3).mul(much).oneMinus());
      colour.assign(mix(colour, vec3(0.034, 0.032, 0.029), wept.mul(mix(float(0.42), float(0.24), front)).mul(much)));
    });
    return colour;
  })();
}

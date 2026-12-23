// The long soft lines that lamps draw in damp ground, where no mirror lies (a mirror draws the street a second time; this draws nothing).
//
// The real lights (near.ts) end where they give less than 1, which is right for what they light. But the shine of a lamp eight metres off lies halfway to
// it, past that end, so damp ground stayed dull. These few lamps go on shining there: what the real light already gives is left out, so that none counts twice.
import { cameraPosition, clamp, dot, float, max, normalize, positionWorld, vec3 } from '../tsl';
import { Loop, uniformArray } from 'three/tsl';
import * as THREE from 'three/webgpu';
import type { Lamp } from '../parts/shape';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

/** `lamps` in the world's metres; `wide`: how big a thing shines, m, a tube of neon more than a bulb. For `damp` of a scan material */
export function lines(lamps: readonly (Pick<Lamp, 'at' | 'colour' | 'power' | 'reach'> & { wide?: number })[]): (rough: N, slope: N) => N {
  const where: N = uniformArray(lamps.map((l) => new THREE.Vector4(...l.at, l.reach)), 'vec4'), what: N = uniformArray(lamps.map((l) => new THREE.Vector4(l.colour[0] * l.power, l.colour[1] * l.power, l.colour[2] * l.power, l.wide ?? .2)), 'vec4');
  return (rough, slope) => {
    const P: N = positionWorld, view: N = normalize(cameraPosition.sub(P)).toVar(), up: N = normalize(vec3(slope.x, 1, slope.y)).toVar(), nv: N = max(dot(up, view), .04).toVar(), own: N = rough.mul(rough).toVar(), sum: N = vec3(0).toVar();
    Loop(lamps.length, ({ i }: { i: N }) => {
      const at: N = where.element(i).toVar(), c: N = what.element(i).toVar(), to: N = at.xyz.sub(P).toVar(), dd: N = max(dot(to, to), .2).toVar(), way: N = to.div(dd.sqrt()).toVar(), half: N = normalize(way.add(view)).toVar();
      const nl: N = clamp(dot(up, way), 0, 1), nh: N = clamp(dot(up, half), 0, 1), vh: N = clamp(dot(view, half), 0, 1);
      // (a big thing shines as if the ground were rougher, and no brighter in all)
      const a: N = clamp(own.add(c.w.div(dd.sqrt().mul(2))), .02, 1).toVar(), aa: N = a.mul(a), k: N = nh.mul(nh).mul(aa.sub(1)).add(1), round: N = own.div(a), D: N = aa.div(k.mul(k).mul(Math.PI)).mul(round.mul(round));
      const s: N = a.mul(.5), V: N = float(.25).div(nl.mul(s.oneMinus()).add(s).mul(nv.mul(s.oneMinus()).add(s))), f: N = vh.oneMinus(), F: N = f.mul(f).mul(f).mul(f).mul(f).mul(.96).add(.04);
      const w: N = clamp(dd.div(at.w.mul(at.w)), 0, 1), fall: N = w.mul(w).oneMinus(), rest: N = fall.mul(fall).oneMinus();
      sum.addAssign(c.rgb.mul(D.mul(V).mul(F).mul(nl).div(dd).mul(rest)));
    });
    return sum.min(vec3(1.2));
  };
}
/** The `most` strongest of a street's lamps and signs, for `lines` (what lights a room lies in no paving) */
export const strongest = (lamps: readonly Lamp[], most = 16): (Lamp & { wide: number })[] => lamps.filter((l) => l.kind !== 'room').sort((a, b) => b.power - a.power).slice(0, most).map((l) => ({ ...l, wide: l.kind === 'sign' ? .7 : .22 }));

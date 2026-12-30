// A water film over street paving. Trace only short, visible reflections. The air
// grid and the analytic lights still cover misses and sources outside the view.
// No extra scene render, frame history or target. This runs before the existing
// temporal resolve, and reads the untouched colour so it cannot feed back.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { Break, If, Loop, getScreenPosition, getViewPosition, perspectiveDepthToViewZ, reflect } from 'three/tsl';
import { Fn, clamp, dot, float, min, mix, normalize, packNormalToRGB, normalView, screenUV,
  smoothstep, uniform, unpackRGBToNormal, vec2, vec3, vec4 } from '../tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
// A node property also travels with the material copies made by twin().
type Receiver = THREE.Material & { pavingFilmNode?: THREE.Node };
export function receiveFilm(m: Receiver, film: THREE.Node): void { m.pavingFilmNode = film; }
export const filmOf = (m: Receiver): N | undefined => m.pavingFilmNode;

// Coverage in the spare component of the normal attachment. A fully dry
// opaque surface keeps alpha 1. Glass, rain and soft shadows retain the
// existing MRT write masks, independent of the underlying paving.
export const streetNormal = (): N => Fn((builder: { material: THREE.Material }) => {
  const film = filmOf(builder.material);
  return vec4(packNormalToRGB(normalView), film ? film.oneMinus() : float(1));
})();

const IOR = 1.333;
export const waterF0 = ((IOR - 1) / (IOR + 1)) ** 2;
// Diffuse sky entering the pool, then leaving towards an overhead eye.
// The cosine-weighted mean of Schlick's (1-cos theta)^5 is 1/21.
// At a grazing angle the reflection pass takes the extra share.
const meanIn = (1 - waterF0) * (1 - 1/21);
export const throughWater = meanIn * (1 - waterF0);
// A Lambertian floor sends sin²(critical angle) of its energy into
// the escape cone. The rest and the internally reflected share return.
export const escapeCone = 1 / (IOR * IOR);
export const backToStone = 1 - meanIn * escapeCone;
const FIRST = .055;
export const reflectionSteps = Array.from({ length: 17 }, (_, i) => FIRST * (i + 1) ** 2);

/** Two most recent impacts. The short secondary crest follows the same
 *  travel as the sprinkle on the ground. A wall or a second street above
 *  this one must not ripple just because the map coordinates match. */
export class Ripples {
  private readonly centres = [uniform(new THREE.Vector4()), uniform(new THREE.Vector4())];
  private readonly force = uniform(new THREE.Vector2());
  private n = 0;
  reset(): void { this.force.value.set(0, 0); this.n = 0; }
  add(p: Vec, radius: number, energy: number): void {
    if (this.n === 2) return;
    this.centres[this.n].value.set(p.x, p.y, p.z, radius);
    this.force.value.setComponent(this.n++, energy);
  }
  slope(p: N): N {
    const total = vec2(0).toVar();
    If(this.force.x.greaterThan(0), () => {
      for (const [i, at] of this.centres.entries()) {
        const delta = p.sub(at.xyz), d = delta.xz.length().max(.001).toVar();
        const along = d.sub(at.w).div(.046).toVar();
        const trough = along.add(1.54);
        const wake = along.mul(along.pow2().oneMinus().max(0))
          .sub(trough.mul(trough.pow2().oneMinus().max(0)).mul(.45));
        const sameFloor = smoothstep(.032, .092, delta.y.abs()).oneMinus();
        total.addAssign(delta.xz.div(d).mul(wake).mul(sameFloor).mul(i ? this.force.y : this.force.x).mul(.31));
      }
    });
    return total;
  }
}

export function reflectedStreet(camera: THREE.PerspectiveCamera, colour: N, depth: N, slopes: N, amount: N, ripples: Ripples): N {
  const inverse = uniform(camera.projectionMatrixInverse), projection = uniform(camera.projectionMatrix);
  const view = uniform(camera.matrixWorldInverse);
  const world = uniform(camera.matrixWorld);
  const near = uniform(camera.near).onRenderUpdate(() => camera.near);
  const far = uniform(camera.far).onRenderUpdate(() => camera.far);
  const ahead = (uv: N): N => perspectiveDepthToViewZ(depth.sample(uv).level(0).r, near, far);
  const at = (p: N): N => getScreenPosition(p, projection);
  const edge = (u: N): N => min(min(u.x, u.y), min(u.x.oneMinus(), u.y.oneMinus()));
  return Fn(() => {
    const result = colour.rgb.toVar(), surface = slopes.sample(screenUV).toVar();
    const wet = clamp(surface.a.oneMinus(), 0, 1).mul(amount).toVar();
    const P: N = (getViewPosition(screenUV, depth.r, inverse) as N).toVar();
    const up = view.mul(vec4(0, 1, 0, 0)).xyz.toVar();
    const normal = unpackRGBToNormal(surface.rgb).toVar();
    If(wet.greaterThan(.035).and(P.z.greaterThan(-28)).and(dot(normal, up).greaterThan(.8)), () => {
      // A pool levels the grain of the stone. Keep a little of it to break
      // reflections at worn edges. Work in view space throughout the trace.
      const change = ripples.slope(world.mul(vec4(P, 1)).xyz);
      const tilt = view.mul(vec4(change.x, 0, change.y, 0)).xyz;
      const plane = normalize(mix(up, normal, mix(.22, .055, wet)).add(tilt)).toVar();
      const incident = normalize(P).toVar(), dir = (reflect(incident, plane) as N).toVar();
      const grazing = clamp(dot(incident.negate(), plane), 0, 1).oneMinus();
      const fresnel = grazing.pow(5).mul(1 - waterF0).add(waterF0);
      const origin = P.add(up.mul(.012)).toVar();
      const prev = float(0).toVar();
      Loop(reflectionSteps.length, ({ i }: { i: any }) => {
        const d = float(i).add(1).pow2().mul(FIRST).toVar();
        const point = origin.add(dir.mul(d)).toVar(), uv = at(point).toVar();
        If(point.z.greaterThan(-.1).or(edge(uv).lessThan(.001)), () => { Break(); });
        const crossing = ahead(uv).sub(point.z).toVar();
        If(crossing.greaterThan(0), () => {
          // Reject a foreground silhouette crossing the projected ray. A
          // genuine surface crosses smoothly within the previous interval.
          const hi = d.toVar(), lo = prev.toVar();
          for (let k = 0; k < 4; ++k) {
            const mid = hi.add(lo).mul(.5).toVar(), p = origin.add(dir.mul(mid)).toVar();
            If(ahead(at(p)).greaterThan(p.z), () => { hi.assign(mid); }).Else(() => { lo.assign(mid); });
          }
          const hit = origin.add(dir.mul(hi)).toVar(), where = at(hit).toVar();
          const miss = ahead(where).sub(hit.z).abs();
          const mask = smoothstep(.045, hi.mul(.035).add(.13), miss).oneMinus()
            .mul(smoothstep(.0, .055, edge(where))).mul(smoothstep(10, 16, hi).oneMinus())
            .mul(smoothstep(16, 28, P.z.negate()).oneMinus());
          const light = colour.sample(where).level(0).rgb;
          // The five taps widen with hit distance and roughness. Limit
          // outliers from bare filaments before the temporal resolve.
          const radius = wet.oneMinus().mul(.017).add(.001).mul(smoothstep(0, 4, hi));
          const x = vec2(radius.mul(.31), 0), y = vec2(0, radius);
          const sample = (u: any): any => min(colour.sample(u).level(0).rgb, vec3(16));
          const spread = sample(where.add(x)).add(sample(where.sub(x))).add(sample(where.add(y))).add(sample(where.sub(y)));
          const bounce = mix(min(light, vec3(16)), spread.mul(.25), wet.mul(-.38).add(.85));
          result.assign(mix(result, bounce, mask.mul(wet).mul(fresnel).min(.8)));
          Break();
        });
        prev.assign(d);
      });
    });
    return result;
  })();
}

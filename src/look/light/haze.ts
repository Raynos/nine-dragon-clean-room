// Haze with light in it (row L6). From the eye to what it sees, the air is asked at some thirty places how thick it is and how
// much light stands in it: the light grids know both the glow of the lamps and how much sky and sun reach there. So a shaft
// falls where there is a hole in the roofs, neon fills the deep with its colours, and both stop at walls.
//
// Drawn at a quarter of the size, each pixel starting at another depth; the full picture then takes the four nearest whose
// depth is like its own, so that no light leaks round an edge. Two full-screen steps. Budget: 0.7 ms on the laptop.
import * as THREE from 'three/webgpu';
import { Loop, getViewPosition, int, rtt } from 'three/tsl';
import { Fn, abs, clamp, dot, exp, float, floor, fract, length, max, min, mix, normalize, pow, screenCoordinate, screenUV, sin, smoothstep, uniform, vec2, vec3, vec4 } from '../tsl';
import type { Grids } from './grids';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
export const STEPS = 32;

export interface HazeOpts { steps?: number; size?: number; far?: number; /** TSL: extra sun shade at a place, such as the sun's shadow map */ sun?: (p: N) => N; /** TSL: power at a place */ power?: (p: N) => N }

export class Haze {
  /** light lost a metre where it is thinnest */
  readonly thick = uniform(0.0011);
  /** it is thicker below this height (m), by this many times, over this many metres */
  readonly deep = uniform(new THREE.Vector3(-20, 5, 45));
  readonly sky = uniform(new THREE.Color(0.1, 0.16, 0.26)); readonly tint = uniform(new THREE.Color(0, 0, 0)); readonly sunLight = uniform(new THREE.Color(0, 0, 0)); readonly sunWay = uniform(new THREE.Vector3(0, 1, 0));
  /** how strongly the lamps' light and the open zenith's show in it */
  readonly lamps = uniform(1.3); readonly shaft = uniform(3.2);
  /** the glow hugs the lamps: where less light than this stands in the air, it shows ever less of it (else a street of shops
   *  drowns in orange milk) */
  readonly hug = uniform(9);
  /** In thick air light is handed on from drop to drop, so it reaches farther round corners than a straight line does: the
   *  sky's share is lifted by this power, and shows this strongly. (Set by eye against 02b, not measured.) */
  readonly spread = uniform(0.6); readonly pale = uniform(0.3);
  /** the air is clear near him and full from here on, m: the near half stays dark and sharp, as in the pictures */
  /** how much of the air the wet floor shows, 0 to 1 (`veil`): all of it would leave no black on the floor */
  readonly floor = uniform(0.8);
  readonly clear = uniform(new THREE.Vector2(16, 75));
  /** and it is thicker with height: from this many m, over this many, by this many times (wet air under a lid of cloud) */
  readonly high = uniform(new THREE.Vector3(6, 50, 1.4));
  /** how much of the air lies before the sky itself (hours.ts) */
  readonly over = uniform(1);
  private readonly inverse = uniform(new THREE.Matrix4()); private readonly world = uniform(new THREE.Matrix4()); private readonly eye = uniform(new THREE.Vector3()); private readonly time = uniform(0); private readonly turn = uniform(0);
  constructor(private readonly grids: Grids, private readonly o: HazeOpts = {}) {}

  /** Once a frame, before it is drawn. */
  follow(camera: THREE.PerspectiveCamera, dt: number): void { (this.inverse.value as THREE.Matrix4).copy(camera.projectionMatrixInverse); (this.world.value as THREE.Matrix4).copy(camera.matrixWorld); camera.getWorldPosition(this.eye.value as THREE.Vector3); this.time.value += dt; this.turn.value = (this.turn.value + 0.61803399) % 1; }

  /** TSL: how much light a metre of this air takes */
  thickness(p: N): N {
    const d = this.deep, low: N = smoothstep(0, 1, d.x.sub(p.y).div(d.z)), t = this.time;
    // banks that drift: slow swells, not noise, so that nothing swims from step to step
    const bank: N = sin(p.x.mul(0.043).add(t.mul(0.05)).add(sin(p.y.mul(0.09).add(p.z.mul(0.021))).mul(1.7))).mul(sin(p.z.mul(0.037).sub(t.mul(0.04)).add(p.y.mul(0.11)))).mul(0.35).add(1);
    const high: N = smoothstep(0, 1, p.y.sub((this.high as N).x).div((this.high as N).y));
    return this.thick.mul(low.mul(d.y).add(1).add(high.mul((this.high as N).z))).mul(bank);
  }

  /** TSL: the light that stands in the air at a place, without the sun's */
  private neon(light: N, power: N): N { const l: N = max(light.r, max(light.g, light.b)); return light.mul(l.div(l.add(this.hug))).mul(this.lamps).mul(power).div(4 * Math.PI); }
  private pales(a: { sky: N; zenith: N }): N { return this.sky.mul(pow(max(a.sky, 0), this.spread).mul(this.pale).add(a.zenith.mul(a.zenith).mul(0.3).mul(this.shaft))).add(this.tint); }

  /**
   * TSL: the air along a way, roughly, from two places on it: its light, and what it lets through. For the mirror, whose
   * picture holds no air: a wet floor would show the far end black that the eye sees pale.
   */
  veil(p: N, way: N, long: N): N {
    return Fn(() => {
      const one: N = p.add(way.mul(min(long.mul(0.3), 4))).toVar(), two: N = p.add(way.mul(long.mul(0.75))).toVar(), A = this.grids.air(one), B = this.grids.air(two), a: N = this.pales(A).add(this.neon(A.light, float(1))), b: N = this.pales(B).add(this.neon(B.light, float(1)));
      // (only from open street: beside a wall the way soon ends in a shop, and the far place lies beyond the houses, in the open sky)
      const open: N = smoothstep(0.02, 0.25, A.zenith), pass: N = exp(this.thickness(two).mul(max(long.sub(22), 0)).mul(open).negate()); return vec4(a.mul(0.4).add(b.mul(0.6)).mul(float(1).sub(pass)).mul(this.floor), pass.mul(this.floor).add(float(1).sub(this.floor)));
    })();
  }

  /** for `haze` of darkPicture: the picture's light and depth in, the light behind the air out */
  readonly apply = (light: N, depth: N): N => {
    const { steps = STEPS, size = 0.25, far = 320 } = this.o, { grids } = this;
    const place = (at: N): N => getViewPosition(at, depth.sample(at).r, this.inverse as N) as N;
    const air: N = Fn(() => {
      const view: N = place(screenUV).toVar(), way: N = normalize((this.world as N).mul(vec4(view, 0)).xyz).toVar(), all: N = length(view), long: N = min(all, far).mul(mix(1, this.over, smoothstep(far * 1.05, far * 1.2, all))).toVar();
      const start: N = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189).add(this.turn)), sum: N = vec3(0).toVar(), left: N = float(1).toVar(), was: N = float(0).toVar();
      const g = 0.55, c: N = dot(way, this.sunWay), lobe: N = float((1 - g * g) / (4 * Math.PI)).div(pow(max(float(1 + g * g).sub(c.mul(2 * g)), 1e-3), 1.5)).toVar();
      Loop(steps, ({ i }: { i: N }) => {
        // short steps near the eye, long ones far off
        const k: N = float(int(i)).add(start).div(steps), t: N = long.mul(pow(k, 1.6)).toVar(), p: N = (this.eye as N).add(way.mul(t)).toVar(), dt: N = t.sub(was).toVar(); was.assign(t);
        const a = grids.air(p), full: N = this.thickness(p).toVar(), s: N = full.mul(smoothstep((this.clear as N).x, (this.clear as N).y, t).mul(0.95).add(0.05)), power: N = this.o.power ? this.o.power(p) : float(1);
        // (the signs glow into all of the air, near him too: that is what makes it look wet)
        const lamps: N = this.neon(a.light, power), lit: N = this.pales(a).add(this.sunLight.mul(a.sun.mul(this.o.sun ? this.o.sun(p) : float(1)).mul(lobe)));
        const pass: N = exp(s.mul(dt).negate()); sum.addAssign(lit.mul(left).mul(float(1).sub(pass))); sum.addAssign(lamps.mul(left).mul(full.mul(dt).min(1))); left.mulAssign(pass);
      });
      return vec4(sum, left);
    })();
    const soft: N = rtt(air as N, null as never, null as never, { resolutionScale: size, depthBuffer: false } as never);
    soft.value.name = 'Light • haze'; 
    return Fn(() => {
      const grid: N = vec2(soft.size()).toVar(), at: N = screenUV.mul(grid).sub(0.5), cell: N = floor(at), f: N = at.sub(cell), here: N = place(screenUV).z.negate().toVar(), sum: N = vec4(0).toVar(), all: N = float(0).toVar();
      for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const u: N = clamp(cell.add(vec2(x + 0.5, y + 0.5)).div(grid), 0, 1), z: N = place(u).z.negate(), w: N = (x ? f.x : float(1).sub(f.x)).mul(y ? f.y : float(1).sub(f.y)).add(0.02).mul(float(1).div(abs(z.sub(here)).div(here.add(0.5)).mul(24).add(0.02)));
        sum.addAssign((soft.sample(u) as N).mul(w)); all.addAssign(w);
      }
      const h: N = sum.div(all); return light.mul(h.a).add(h.rgb);
    })();
  };
}

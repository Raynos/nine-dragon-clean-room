// Haze with light in it (row L6). From the eye to what it sees, the air is asked at sixteen places how thick it is and how
// much light stands in it: the light grids know both the glow of the lamps and how much sky and sun reach there. So a shaft
// falls where there is a hole in the roofs, neon fills the deep with its colours, and both stop at walls.
//
// Cost with all three steps: .24 to .26 ms in the lit street and .20 to .23 in the shaft (1920 x 1200, build Mac, taken while
// others worked; `__light.hazeCost()` on pages/light). With 32 places, also evened out, .40 and .28 to .31.
// Beside 64 places a pixel differs by .16 and .32 of 255 in the mean; 32 without evening out by .12 and .26.
//
// Drawn at a quarter of the size, each pixel starting at another depth; the full picture then takes the four nearest whose
// depth is like its own, so that no light leaks round an edge. One small step to ask, one to even out, one full to join. Budget: 0.7 ms on the laptop.
import * as THREE from 'three/webgpu';
import { If, Loop, getViewPosition, int, rtt } from 'three/tsl';
import { Fn, abs, clamp, dot, exp, float, floor, fract, length, max, min, mix, normalize, pow, screenCoordinate, screenUV, sin, smoothstep, uniform, vec2, vec3, vec4 } from '../tsl';
import type { Grids } from './grids';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
export const STEPS = 16;

export interface HazeOpts { /** a fixed number of steps, for measuring; else `Haze.steps` */ steps?: number; /** the old join, which undid the whole matrix five times a pixel: only to compare its cost */ old?: boolean; size?: number; far?: number; /** TSL: extra sun shade at a place, such as the sun's shadow map */ sun?: (p: N) => N; /** TSL: power at a place */ power?: (p: N) => N }

export class Haze {
  /** light lost a metre where it is thinnest */
  readonly thick = uniform(0.0011);
  /** it is thicker below this height (m), by this many times, over this many metres */
  readonly deep = uniform(new THREE.Vector3(-20, 5, 45));
  /** the thick air of the deep swallows the sky's light on its way down: what is left of its red, green and blue at the bottom. Without it a shaft of light stood there white as milk, where picture 02 has a dark blue one */
  readonly sunk = uniform(new THREE.Color(0.2, 0.55, 0.6));
  readonly sky = uniform(new THREE.Color(0.1, 0.16, 0.26)); readonly tint = uniform(new THREE.Color(0, 0, 0)); readonly sunLight = uniform(new THREE.Color(0, 0, 0)); readonly sunWay = uniform(new THREE.Vector3(0, 1, 0));
  /** how strongly the lamps' light and the open zenith's show in it */
  readonly lamps = uniform(1.3); readonly shaft = uniform(1.6);
  /** the glow hugs the lamps: where less light than this stands in the air, it shows ever less of it (else a street of shops
   *  drowns in orange milk) */
  readonly hug = uniform(9);
  /** and close by a big sign it shows no more than this, however bright the sign is: the air there would burn out to one pale spot */
  readonly cap = uniform(1e6);
  /** the hour's own share of the lamps' glow (hours.ts `seen`) */
  readonly seen = uniform(1);
  /** In thick air light is handed on from drop to drop, so it reaches farther round corners than a straight line does: the
   *  sky's share is lifted by this power, and shows this strongly. (Set by eye against 02b, not measured.) */
  readonly spread = uniform(0.6); readonly pale = uniform(0.3);
  /** how much of the air the wet floor shows, 0 to 1 (`veil`): all of it would leave no black on the floor */
  readonly floor = uniform(0.8);
  /** the air is clear near him and full from here on, m: the near half stays dark and sharp, as in the pictures */
  readonly clear = uniform(new THREE.Vector2(16, 75));
  /** how much of the lamps' light the air right before the eye shows; all of it from `clear.x` on. It lies over every black. */
  readonly near = uniform(0.15);
  /** 1: the quarter picture is evened out over three by three pixels; 0 only to compare */
  readonly even = uniform(1);
  /** and it is thicker with height: from this many m, over this many, by this many times (wet air under a lid of cloud) */
  readonly high = uniform(new THREE.Vector3(6, 50, 1.4));
  /** how much of the air lies before the sky itself (hours.ts) */
  readonly over = uniform(1);
  /** 1 while some street has no power: only then is it asked for at every step */
  readonly dim = uniform(0);
  /** places asked along the way: the smoothing over time fills in between them */
  readonly steps = uniform(STEPS, 'int');
  /** metres before the eye = 1 / (depth * x + y): all that the join needs of the camera */
  private readonly flat = uniform(new THREE.Vector2(0, 1));
  private readonly inverse = uniform(new THREE.Matrix4()); private readonly world = uniform(new THREE.Matrix4()); private readonly eye = uniform(new THREE.Vector3()); private readonly time = uniform(0); private readonly turn = uniform(0);
  constructor(private readonly grids: Grids, private readonly o: HazeOpts = {}) {}

  private readonly made: N[] = []; dispose(): void { for (const t of this.made) t.dispose(); this.made.length = 0; }

  /** Once a frame, before it is drawn. */
  follow(camera: THREE.PerspectiveCamera, dt: number): void { (this.inverse.value as THREE.Matrix4).copy(camera.projectionMatrixInverse); (this.world.value as THREE.Matrix4).copy(camera.matrixWorld); camera.getWorldPosition(this.eye.value as THREE.Vector3);
    const e = camera.projectionMatrixInverse.elements, twice = camera.coordinateSystem === THREE.WebGLCoordinateSystem && !camera.reversedDepth; (this.flat.value as THREE.Vector2).set(twice ? e[11] * 2 : e[11], twice ? e[15] - e[11] : e[15]);
    this.time.value += dt; this.turn.value = (this.turn.value + 0.61803399) % 1; }

  /** TSL: how far down in the deep's thick air a place lies, 0 to 1 */
  private low(p: N): N { const d = this.deep as N; return smoothstep(0, 1, d.x.sub(p.y).div(d.z)); }
  /** TSL: how much light a metre of this air takes */
  thickness(p: N): N {
    const d = this.deep, low: N = this.low(p), t = this.time;
    // banks that drift: slow swells, not noise, so that nothing swims from step to step
    const bank: N = sin(p.x.mul(0.043).add(t.mul(0.05)).add(sin(p.y.mul(0.09).add(p.z.mul(0.021))).mul(1.7))).mul(sin(p.z.mul(0.037).sub(t.mul(0.04)).add(p.y.mul(0.11)))).mul(0.35).add(1);
    const high: N = smoothstep(0, 1, p.y.sub((this.high as N).x).div((this.high as N).y));
    return this.thick.mul(low.mul(d.y).add(1).add(high.mul((this.high as N).z))).mul(bank);
  }

  /** TSL: the light that stands in the air at a place, without the sun's */
  private neon(light: N, power: N): N { const l: N = max(light.r, max(light.g, light.b)); return light.mul(l.div(l.add(this.hug))).div(l.div(this.cap).add(1)).mul(this.lamps).mul(this.seen).mul(power).div(4 * Math.PI); }
  private pales(a: { sky: N; zenith: N }, p: N): N { return this.sky.mul(mix(vec3(1), this.sunk, this.low(p))).mul(pow(max(a.sky, 0), this.spread).mul(this.pale).add(a.zenith.mul(a.zenith).mul(0.3).mul(this.shaft))).add(this.tint); }

  /**
   * TSL: the air along a way, roughly, from two places on it: its light, and what it lets through. For the mirror, whose
   * picture holds no air: a wet floor would show the far end black that the eye sees pale.
   */
  veil(p: N, way: N, long: N): N {
    return Fn(() => {
      const one: N = p.add(way.mul(min(long.mul(0.3), 4))).toVar(), two: N = p.add(way.mul(long.mul(0.75))).toVar(), A = this.grids.air(one), B = this.grids.air(two), a: N = this.pales(A, one).add(this.neon(A.light, float(1))), b: N = this.pales(B, two).add(this.neon(B.light, float(1)));
      // (only from open street: beside a wall the way soon ends in a shop, and the far place lies beyond the houses, in the open sky)
      const open: N = smoothstep(0.02, 0.25, A.zenith), pass: N = exp(this.thickness(two).mul(max(long.sub(22), 0)).mul(open).negate()); return vec4(a.mul(0.4).add(b.mul(0.6)).mul(float(1).sub(pass)).mul(this.floor), pass.mul(this.floor).add(float(1).sub(this.floor)));
    })();
  }

  /** for `haze` of darkPicture: the picture's light and depth in, the light behind the air out */
  readonly apply = (light: N, depth: N): N => {
    const { size = 0.25, far = 320, old } = this.o, steps: N = this.o.steps ?? this.steps, { grids } = this;
    // (the middle of a quarter-size pixel lies just between two of the depth's: a hair to one side, or two steps may take different ones, and light leaks round the edge)
    const seen = (at: N): N => depth.sample(at.add(vec2(0.25).div(vec2(depth.size())))).r, place = (at: N): N => getViewPosition(at, seen(at), this.inverse as N) as N;
    const ahead = (at: N): N => (old ? place(at).z.negate() : float(1).div((seen(at) as N).mul((this.flat as N).x).add((this.flat as N).y)));
    const air: N = Fn(() => {
      const view: N = place(screenUV).toVar(), way: N = normalize((this.world as N).mul(vec4(view, 0)).xyz).toVar(), all: N = length(view), long: N = min(all, far).mul(mix(1, this.over, smoothstep(far * 1.05, far * 1.2, all))).toVar();
      const start: N = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189).add(this.turn)), sum: N = vec3(0).toVar(), left: N = float(1).toVar(), was: N = float(0).toVar();
      const g = 0.55, c: N = dot(way, this.sunWay), lobe: N = float((1 - g * g) / (4 * Math.PI)).div(pow(max(float(1 + g * g).sub(c.mul(2 * g)), 1e-3), 1.5)).toVar();
      Loop(steps, ({ i }: { i: N }) => {
        // short steps near the eye, long ones far off; each asks one place somewhere in its own stretch and answers for all of it,
        // so that the stretches cover the whole way, however few they are
        const to: N = long.mul(pow(float(int(i)).add(1).div(steps), 1.6)).toVar(), dt: N = to.sub(was).toVar(), t: N = was.add(dt.mul(start)).toVar(), p: N = (this.eye as N).add(way.mul(t)).toVar(); was.assign(to);
        const a = grids.air(p), full: N = this.thickness(p).toVar(), s: N = full.mul(smoothstep((this.clear as N).x, (this.clear as N).y, t).mul(0.95).add(0.05)), power: N = float(1).toVar(); if (this.o.power) If((this.dim as N).greaterThan(0) as never, () => { power.assign(this.o.power!(p)); });
        // (the signs glow into all of the air, near him too: that is what makes it look wet)
        const lamps: N = this.neon(a.light, power).mul(mix(this.near, 1, smoothstep(0, (this.clear as N).x, t))), lit: N = this.pales(a, p).add(this.sunLight.mul(a.sun.mul(this.o.sun ? this.o.sun(p) : float(1)).mul(lobe)));
        const pass: N = exp(s.mul(dt).negate()); sum.addAssign(lit.mul(left).mul(float(1).sub(pass))); sum.addAssign(lamps.mul(left).mul(full.mul(dt).min(1))); left.mulAssign(pass);
      });
      return vec4(sum, left);
    })();
    const small = (what: N, name: string): N => { const t: N = rtt(what, null as never, null as never, { resolutionScale: size, depthBuffer: false } as never); t.value.name = name; this.made.push(t); return t; };
    const rough: N = small(air, 'Light • haze');
    // The starting depths repeat evenly in every three by three pixels, so their mean is free of the weave that few steps leave.
    // Still at a quarter of the size, and only among pixels of the same depth.
    const soft: N = small(Fn(() => {
      const px: N = vec2(1).div(vec2(rough.size())).toVar(), here: N = ahead(screenUV).toVar(), own: N = (rough.sample(screenUV) as N).toVar(), sum: N = own.toVar(), all: N = float(1).toVar();
      for (const [x, y] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) {
        const u: N = clamp(screenUV.add(px.mul(vec2(x, y))), 0, 1), w: N = clamp(float(1.5).sub(abs(ahead(u).sub(here)).div(here.add(0.5)).mul(10)), 0, 1);
        sum.addAssign((rough.sample(u) as N).mul(w)); all.addAssign(w);
      }
      return mix(own, sum.div(all), this.even);
    })(), 'Light • haze, evened');
    return Fn(() => {
      const grid: N = vec2(soft.size()).toVar(), at: N = screenUV.mul(grid).sub(0.5), cell: N = floor(at), f: N = at.sub(cell), here: N = ahead(screenUV).toVar(), sum: N = vec4(0).toVar(), all: N = float(0).toVar();
      for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const u: N = clamp(cell.add(vec2(x + 0.5, y + 0.5)).div(grid), 0, 1), z: N = ahead(u), w: N = (x ? f.x : float(1).sub(f.x)).mul(y ? f.y : float(1).sub(f.y)).add(0.02).mul(float(1).div(abs(z.sub(here)).div(here.add(0.5)).mul(24).add(0.02)));
        sum.addAssign((soft.sample(u) as N).mul(w)); all.addAssign(w);
      }
      const h: N = sum.div(all); return light.mul(h.a).add(h.rgb);
    })();
  };
}

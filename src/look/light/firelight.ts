// A point above the square has a much longer reach than the local lamps.
// The six burst positions are known. Probe the static world before the
// festival and keep the distance to the first hit in each direction.
import { DataTexture, LinearFilter, RedFormat, UnsignedByteType, Vector2, Vector4, type PerspectiveCamera } from 'three/webgpu';
import { Fn, If, abs, atan, dot, exp, float, getViewPosition, length, max, min, mix, screenUV, smoothstep, step, texture, uniform, vec2, vec3, vec4 } from 'three/tsl';
import type { Vec } from '../../core/hook';
import { G_WORLD } from '../../core/physics';
import { common } from '../common';

interface Flash extends Vec {
  readonly tint: readonly [number, number, number];
  readonly power: number;
  readonly radius?: number;
}
interface Walls {
  cast(x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number, filter: number): { t: number } | null;
}
const SIDE = 32, AREA = SIDE*SIDE, BANKS = 6;
export const RANGE = 196;
const fields = new WeakMap<object, Firelight>();
const ways = new Float32Array(AREA*3);
for (let i = 0; i < AREA; i++) {
  let x = 2*(i%SIDE)/(SIDE-1)-1, y = 2*Math.floor(i/SIDE)/(SIDE-1)-1;
  const z = 1 - Math.abs(x) - Math.abs(y);
  if (z < 0) {
    const f = (1 - Math.abs(y)) * Math.sign(x);
    y = (1 - Math.abs(x)) * Math.sign(y);
    x = f;
  }
  const d = Math.sqrt(x*x + y*y + z*z);
  ways[i*3] = x/d; ways[i*3+1] = y/d; ways[i*3+2] = z/d;
}

export function fromSky(scene: object, bursts: readonly Flash[], walls: Walls) {
  return fields.get(scene)?.listen(bursts, walls);
}

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

export class Firelight {
  readonly at = new Vector4(0, 0, 0, 0);
  readonly other = new Vector4(0, 0, 0, 0);
  private readonly colour = new Vector4();
  private readonly secondary = new Vector4();
  private readonly radii = new Vector2();
  private readonly lamp: N = common(this.at);
  private readonly band: N = common(this.colour);
  private readonly depth = new Uint8Array(AREA*BANKS);
  private readonly map = new DataTexture(this.depth, SIDE, SIDE*BANKS, RedFormat, UnsignedByteType);
  private scene?: object;
  private owner = 0;

  constructor() {
    this.map.name = 'Firelight • reaches of the gorge';
    this.map.minFilter = this.map.magFilter = LinearFilter;
    this.map.needsUpdate = true;
  }

  mount(scene: object): void {
    this.scene = scene;
    fields.set(scene, this);
  }

  listen(bursts: readonly Flash[], world: Walls) {
    const id = ++this.owner, count = Math.min(bursts.length, BANKS);
    this.at.w = this.other.w = 0;
    let ray = 0;
    const off = () => { if (id === this.owner) this.at.w = this.other.w = 0; };
    return {
      draw: () => {
        if (id !== this.owner) return;
        // G_WORLD omits the moving cars and bodies. A covered district
        // makes no queries. Finish each square before revealing its light.
        const start = ray, stop = Math.min(ray + 64, count*AREA);
        for (; ray < stop; ray++) {
          const v = (ray % AREA)*3, b = bursts[Math.floor(ray/AREA)]!;
          const hit = world.cast(b.x, b.y, b.z, ways[v]!, ways[v+1]!, ways[v+2]!, RANGE, G_WORLD);
          // Give the close rail and the distant viaduct different
          // precision while keeping all six maps in six kilobytes.
          this.depth[ray] = hit ? Math.round(255*Math.sqrt(hit.t/RANGE)) : 255;
        }
        if (start < stop && stop % AREA === 0) this.map.needsUpdate = true;
        let winner = -1, power = .001, second = -1, last = .001;
        for (let i = 0; i < Math.floor(ray/AREA); i++) {
          const f = bursts[i]!;
          if (f.power > power) { second = winner; last = power; power = f.power; winner = i; }
          else if (f.power > last) { second = i; last = f.power; }
        }
        if (winner < 0) { off(); return; }
        const f = bursts[winner]!, rgb = f.tint;
        this.at.set(f.x, f.y, f.z, power);
        this.colour.set(rgb[0]+.16, rgb[1]+.12, rgb[2]+.09, winner);
        this.radii.x = f.radius ?? 0;
        if (second >= 0) {
          const b = bursts[second]!, c = b.tint;
          this.other.set(b.x, b.y, b.z, last);
          this.secondary.set(c[0]+.16, c[1]+.12, c[2]+.09, second);
          this.radii.y = b.radius ?? 0;
        } else this.other.w = 0;
      },
      hide: off,
      end: () => {
        if (id === this.owner) { off(); this.owner++; }
      },
    };
  }

  /** First surface along this sightline. Same octahedral fold as the shader. */
  range(to: Vec): number {
    const x = to.x-this.at.x, y = to.y-this.at.y, z = to.z-this.at.z;
    const d = Math.abs(x)+Math.abs(y)+Math.abs(z) || 1;
    const u = z < 0 ? (1-Math.abs(y)/d)*(x < 0 ? -1 : 1) : x/d;
    const v = z < 0 ? (1-Math.abs(x)/d)*(y < 0 ? -1 : 1) : y/d;
    const i = Math.round((u*.5+.5)*(SIDE-1)), j = Math.round((v*.5+.5)*(SIDE-1));
    return (this.depth[this.colour.w*AREA + j*SIDE + i]! / 255) ** 2 * RANGE;
  }

  /** Irradiance falls with the inverse square outside the hot core.
   * Widen the source as the shell expands and cools. */
  falls(point: N, normal: N): N {
    const source = this.lamp, rgb = this.band;
    return Fn(() => {
      const lit: N = vec3(0).toVar();
      If(source.w.greaterThan(.0001), () => {
        const from: N = point.sub(source.xyz).toVar();
        const d2: N = dot(from, from).toVar();
        If(d2.lessThan(RANGE*RANGE), () => {
          const d: N = max(d2, .0001).sqrt().toVar();
          const way: N = from.div(abs(from.x).add(abs(from.y)).add(abs(from.z)).add(.0001));
          const sign: N = step(vec2(0), way.xy).mul(2).sub(1);
          const back: N = abs(way.yx).oneMinus().mul(sign);
          const st: N = mix(way.xy, back, step(way.z, 0)).mul(.5).add(.5).mul(SIDE-1).add(.5);
          const uv: N = st.add(vec2(0, rgb.w.mul(SIDE))).div(vec2(SIDE, SIDE*BANKS));
          const sample: N = (texture(this.map, uv) as N).level(0).r.toVar();
          const reach: N = sample.mul(sample).mul(RANGE).toVar('burstReach');
          const penumbra: N = d.mul(.052).add(.29);
          const seen: N = smoothstep(penumbra.mul(1.65), .04, d.sub(reach));
          const cosine: N = dot(normal, from).negate().div(d);
          const face: N = cosine.mul(.87).add(.13).max(0);
          const cut: N = smoothstep(RANGE, RANGE*.61, d);
          const fall: N = float(10250).div(d2.add(source.w.oneMinus().mul(139)).add(324));
          lit.assign(rgb.xyz.mul(source.w).mul(seen).mul(cut).mul(face).mul(fall));
        });
      });
      return lit;
    })();
  }

  /** Single scattering along the visible part of the ray through a
   * luminous shell's neighbourhood. The integral of 1 / (r² + x²) is
   * the angle swept out at the source divided by r. Subtract its value
   * at the rim of the volume so grazing rays fade continuously to zero.
   * Lives in the existing HDR resolve. No extra scene draw or depth copy. */
  air(camera: PerspectiveCamera, haze: N): (light: N, depth: N) => N {
    const inverse: N = uniform(camera.projectionMatrixInverse), world: N = uniform(camera.matrixWorld);
    const next: N = uniform(this.other), tint: N = uniform(this.secondary), radii: N = uniform(this.radii);
    const reach = 48;
    return (light: N, depth: N) => Fn(() => {
      const added: N = vec3(0).toVar();
      If(this.lamp.w.greaterThan(.001), () => {
        const p: N = (getViewPosition(screenUV, depth.r, inverse) as N).toVar();
        const eye: N = world.mul(vec4(0, 0, 0, 1)).xyz.toVar();
        const far: N = max(.001, length(p)).toVar();
        const way: N = world.mul(vec4(p.div(far), 0)).xyz.toVar();
        const scatter = (lamp: N, colour: N, size: N) => {
          const delta: N = lamp.xyz.sub(eye).toVar(), along: N = dot(delta, way).toVar();
          const side: N = max(0, dot(delta, delta).sub(along.mul(along))).toVar();
          const half: N = max(0, float(reach * reach).sub(side)).sqrt().toVar();
          const a: N = max(half.negate(), along.negate()), b: N = min(half, far.sub(along));
          const span: N = b.sub(a).toVar();
          If(span.greaterThan(.001), () => {
            const width: N = size.mul(.68).add(4.4), soft: N = width.mul(width).toVar();
            const r2: N = side.add(soft).toVar(), r: N = r2.sqrt().toVar();
            const angle: N = atan(r.mul(span), r2.add(a.mul(b)));
            const integral: N = max(0, angle.div(r).sub(span.div(soft.add(reach * reach))));
            // Use the same density as the skyline at the height of the
            // burst and account for extinction back to the eye.
            const density: N = max(haze.x, haze.y.mul(exp(max(0, lamp.y.sub(120)).mul(-Math.LN2/130)))).toVar();
            const pass: N = exp(density.mul(max(0, along)).negate());
            const power: N = density.mul(10250 / (4 * Math.PI)).mul(pass).mul(lamp.w);
            added.addAssign(colour.xyz.mul(power).mul(integral));
          });
        };
        scatter(this.lamp, this.band, radii.x);
        If(next.w.greaterThan(.001), () => { scatter(next, tint, radii.y); });
      });
      return light.add(added);
    })();
  }

  dispose(): void {
    if (this.scene && fields.get(this.scene) === this) fields.delete(this.scene);
    this.owner++;
    this.at.w = this.other.w = 0;
    this.map.dispose();
  }
}

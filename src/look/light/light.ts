// The city's light as one light of three.js: add it to a scene once, and every standard node material is lit by the two grids,
// the sky and the nearest 128 lamps. It adds no draws. What it knows about the hour and the power comes from uniforms.
import * as THREE from 'three/webgpu';
import { cameraPosition, clamp, dot, float, max, mix, normalize, positionWorld, smoothstep, uniform, vec3 } from '../tsl';
import { normalWorld, roughness } from 'three/tsl';
import { LAMP, type Sun } from './bake';
import { Grids, PHONE, FINE, COARSE } from './grids';
import { Near, NEAREST } from './near';
import type { Ask } from './worker';
import type { Roofs } from './roofs';
import { upright, type Turned } from './boxes';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

/** a lamp, a sign or a lit room, as src/look/parts/shape.ts lists them. `circuit` is the street whose power it hangs on. */
export interface Source { at: readonly [number, number, number]; colour: readonly [number, number, number]; power: number; reach: number; circuit?: number }
export const pack = (all: readonly Source[]): Float32Array => Float32Array.from(all.flatMap((s) => [...s.at, s.reach, ...s.colour.map((c) => c * s.power), s.circuit ?? 0]));

class CityLightNode extends (THREE as N).AnalyticLightNode {
  static get type(): string { return 'CityLightNode'; }
  setup(builder: N): void {
    const { grids, near, sky, ground, gain, shine, parts, mirrored } = (this as N).light as CityLight, { context } = builder, n: N = normalWorld, p: N = positionWorld;
    context.reflectedLight.directDiffuse.toStack(); context.reflectedLight.directSpecular.toStack();
    if (parts.grid) {
      const g = grids.read(p, n), up: N = n.y.mul(0.5).add(0.5), all: N = mix(ground, sky, up).mul(g.sky);
      context.irradiance.addAssign(g.lamps.mul(near.rest(p)).add(g.bounce).mul(gain).add(all));
      // what a wet face mirrors when no true mirror is there: the light of the air along the way it looks, soft
      const eye: N = normalize(p.sub(cameraPosition)), r: N = eye.sub(n.mul(dot(eye, n).mul(2))), one = grids.air(p.add(r.mul(2.6))), two = grids.air(p.add(r.mul(7.5)));
      const soft: N = mirrored ? float(1).sub(mirrored(p).mul(clamp(n.y, 0, 1))) : float(1);
      context.radiance.addAssign(one.light.mul(0.45).add(two.light.mul(0.55)).mul(shine.div(Math.PI)).mul(mix(float(1), float(0.6), roughness as N)).add(sky.mul(two.sky.mul(clamp(r.y.mul(1.5).add(0.25), 0, 1)).div(Math.PI))).mul(soft));
    }
    if (parts.near) near.each(p, (way, colour) => builder.lightsNode.setupDirectLight(builder, this, { lightDirection: way.transformDirection(cameraView()), lightColor: colour }));
  }
}
import { cameraViewMatrix } from '../tsl';
const cameraView = (): N => cameraViewMatrix;

export interface LightOpts { phone?: boolean; most?: number; parts?: Partial<Record<'grid' | 'near', boolean>> }

export class CityLight extends THREE.Light {
  readonly grids: Grids; readonly near: Near; private readonly worker: Worker;
  /** a second worker for what cannot wait two seconds behind a bake: what a new lamp sees, and where the rain lands */
  private readonly quick: Worker;
  /** the sky's light on a face turned up, and what comes from below; the grids' and the soft mirror's gain */
  readonly sky = uniform(new THREE.Color(0.1, 0.16, 0.26)); readonly ground = uniform(new THREE.Color(0.02, 0.03, 0.04)); readonly gain = uniform(0.4); readonly shine = uniform(0.4);
  readonly parts: Record<'grid' | 'near', boolean>;
  /** TSL: 1 where a true mirror shows what a face mirrors (mirror.ts). Set it before the first frame. */
  mirrored?: (p: N) => N;
  sun: Sun = { dir: [0.3, 0.9, 0.2], colour: [0, 0, 0] };
  /** by circuit, 0 to 1 */
  power: Float32Array = new Float32Array(256).fill(1);
  /** ms of the last bake of each grid, in the worker, and of the slowest write here */
  readonly took = { fine: 0, coarse: 0, write: 0, bakes: 0 };
  private busy = false; private stale = { fine: true, coarse: true }; private want: [number, number, number] = [0, 0, 0]; private waiting: (() => void)[] = [];

  constructor(renderer: THREE.WebGPURenderer, public solids: readonly Turned[], public lamps: readonly Source[], o: LightOpts = {}) {
    super(0xffffff, 1);
    this.parts = { grid: true, near: true, ...o.parts };
    const size = o.phone ? PHONE : { fine: FINE, coarse: COARSE }, list = pack(lamps); this.grids = new Grids(renderer, size.fine, size.coarse);
    this.near = new Near(list, (l) => this.send({ do: 'round', lamps: l }), o.most ?? (o.phone ? 12 : NEAREST));
    this.worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    this.quick = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = this.quick.onmessage = ({ data }) => {
      if (data.did === 'roofs') this.roofed?.(data);
      else if (data.did === 'round') this.near.saw(data.lamp, data.map);
      else { this.busy = false; this.took[data.which as 'fine' | 'coarse'] = data.ms; this.took.bakes++; this.grids[data.which as 'fine' | 'coarse'].take(data); }
    };
    const boxes = upright(solids); this.worker.postMessage({ do: 'open', ...size, boxes, lamps: list } satisfies Ask); this.quick.postMessage({ do: 'open', ...size, boxes, lamps: list, quick: true } satisfies Ask);
  }
  /** the rain's map: ask for it, and who takes it (rain.ts) */
  roofed?: (r: Roofs) => void;
  roofs(x: number, y: number, z: number, lean: [number, number]): void { this.send({ do: 'roofs', at: [x, y, z], lean }); }
  private send(q: Ask): void { if (q.do !== 'round' && q.do !== 'roofs') this.worker.postMessage(q); if (q.do !== 'bake') this.quick.postMessage(q); }
  /** the hour, the power or the walls changed: both grids are made again, one after the other */
  again(): void { this.stale = { fine: true, coarse: true }; }
  /** boxes went or came inside `where` (low x, y, z, high x, y, z) */
  rebuilt(solids: readonly Turned[], where: readonly number[]): void { this.solids = solids; this.send({ do: 'boxes', boxes: upright(solids), where }); this.near.forget(where); this.again(); }

  /** Once a frame, before it is drawn. */
  follow(eye: THREE.Vector3, dt: number, flicker?: (lamp: number) => number): void {
    const { fine, coarse } = this.grids, f = fine.block, c = coarse.block, t = performance.now();
    this.near.follow(eye, dt, this.power, flicker); fine.follow(eye, dt);
    for (const g of [fine, coarse]) if (g.busy) { if (g.step() && !this.stale.fine && !this.stale.coarse && !this.busy) for (const w of this.waiting.splice(0)) w(); break; }
    this.took.write = Math.max(this.took.write * 0.995, performance.now() - t);
    // the fine grid's middle, in whole steps of six cells
    const snap = (v: number, n: number): number => Math.round(v / f.cell / 6) * 6 - n / 2, low: [number, number, number] = [snap(eye.x, f.nx), snap(eye.y, f.ny), snap(eye.z, f.nz)];
    if (low.some((v, i) => v !== this.want[i])) { this.want = low; this.stale.fine = true; }
    if (this.busy) return;
    const which = this.stale.coarse && !coarse.busy && (!coarse.low || !this.stale.fine || this.took.bakes % 2) ? 'coarse' : this.stale.fine && coarse.low !== null && !fine.busy ? 'fine' : null; if (!which) return;
    this.stale[which] = false; this.busy = true;
    this.send({ do: 'bake', which, low: which === 'fine' ? this.want : [-c.nx / 2, -c.ny / 2, -c.nz / 2], power: this.power.slice(), sun: this.sun });
  }
  /** when all that was asked for is in */
  settled(): Promise<void> { return new Promise((r) => this.waiting.push(r)); }
  override dispose(): void { this.worker.terminate(); this.quick.terminate(); super.dispose(); }
}
(CityLight as N).registerNode?.(CityLightNode);
void max; void smoothstep; void vec3; void LAMP;

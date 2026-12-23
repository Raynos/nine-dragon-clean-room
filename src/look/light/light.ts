// The city's light as one light of three.js: add it to a scene once, and every standard node material is lit by the two grids,
// the sky and the nearest 128 lamps. It adds no draws. What it knows about the hour and the power comes from uniforms.
import { common } from '../common';
import * as THREE from 'three/webgpu';
import { cameraPosition, clamp, dot, float, max, mix, normalize, positionWorld, smoothstep, sqrt, vec3 } from '../tsl';
import { normalWorld, roughness } from 'three/tsl';
import { LAMP, type Sun } from './bake';
import { burning } from './hours';
import { Grids, PHONE, FINE, COARSE } from './grids';
import { linesBurn, linesFollow } from './lines';
import { Near, NEAREST } from './near';
import type { Ask } from './worker';
import type { Roofs } from './roofs';
import { upright, type Turned } from './boxes';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

/** a lamp, a sign or a lit room, as src/look/parts/shape.ts lists them. `circuit` is the street whose power it hangs on. */
export interface Source { at: readonly [number, number, number]; colour: readonly [number, number, number]; power: number; reach: number; circuit?: number; /** It hangs in a room that no daylight reaches, and burns by day too. Left out: the baker goes by the sky round it, in cells of 5 m, and takes a deep room for the street before it. Not for making a street prettier at noon */ inside?: true }
/** how much of its power each lamp has at this hour: `open` is the sky round it (Baker.open), `day` the day's brightness */
export const burnsAt = (lamps: readonly Source[], open: ArrayLike<number>, day: number): Float32Array => Float32Array.from(open, (o, i) => (lamps[i]?.inside ? 1 : burning(o, day)));
export const pack = (all: readonly Source[]): Float32Array => Float32Array.from(all.flatMap((s) => [...s.at, s.reach, ...s.colour.map((c) => c * s.power), s.circuit ?? 0]));

class CityLightNode extends (THREE as N).AnalyticLightNode {
  static get type(): string { return 'CityLightNode'; }
  setup(builder: N): void {
    const { grids, near, sky, ground, gain, thrown, round, shine, lift, fill, wide, parts, mirrored } = (this as N).light as CityLight, { context } = builder, n: N = normalWorld, p: N = positionWorld;
    context.reflectedLight.directDiffuse.toStack(); context.reflectedLight.directSpecular.toStack();
    if (parts.grid) {
      const g = grids.read(p, n), up: N = n.y.mul(0.5).add(0.5), all: N = mix(ground, sky, up).mul(mix(g.sky, sqrt(max(g.sky, 0)), (fill as N).mul(.5)).mul((lift as N).x).add((lift as N).y).add((fill as N).mul(.05)));
      context.irradiance.addAssign(g.lamps.mul(near.rest(p)).mul(gain).add(g.bounce.mul(thrown)).add(g.back.mul(round)).add(all));
      // what a wet face mirrors when no true mirror is there: the light of the air along the way it looks, soft
      const eye: N = normalize(p.sub(cameraPosition)), r: N = eye.sub(n.mul(dot(eye, n).mul(2))), one = grids.air(p.add(r.mul(2.6))), two = grids.air(p.add(r.mul(7.5)));
      const soft: N = mirrored ? float(1).sub(mirrored(p).mul(clamp(n.y, 0, 1))) : float(1);
      context.radiance.addAssign(one.light.mul(0.45).add(two.light.mul(0.55)).mul(shine.div(Math.PI)).mul(mix(float(1), float(0.6), roughness as N)).add(sky.mul(two.sky.mul((wide as N).x).mul(clamp(r.y.mul(1.5).add((wide as N).y), 0, 1)).div(Math.PI))).mul(soft));
    }
    if (parts.near) near.each(p, (way, colour) => builder.lightsNode.setupDirectLight(builder, this, { lightDirection: way.transformDirection(cameraView()), lightColor: colour }));
  }
}
import { cameraViewMatrix } from '../tsl';
const cameraView = (): N => cameraViewMatrix;

export interface LightOpts { phone?: boolean; /** the height of the wide grid's middle, m: 0 without it */ middle?: number; most?: number; parts?: Partial<Record<'grid' | 'near', boolean>> }

export class CityLight extends THREE.Light {
  readonly grids: Grids; readonly near: Near; private readonly worker: Worker;
  /** a second worker for what cannot wait two seconds behind a bake: what a new lamp sees, and where the rain lands */
  private readonly quick: Worker;
  /** the sky's light on a face turned up, and what comes from below; the grids' and the soft mirror's gain */
  readonly sky = common(new THREE.Color(0.1, 0.16, 0.26)); readonly ground = common(new THREE.Color(0.02, 0.03, 0.04)); readonly gain = common(0.4); /** the same for light that walls throw back, from one side and from all round: more by day (hours.ts) */ readonly thrown = common(0.4); readonly round = common(new THREE.Color(0, 0, 0)); readonly shine = common(0.4);
  /** the open sky's part on every face: times this, and at least so much of it, so that no wall sinks to black */
  readonly lift = common(new THREE.Vector2(1, 0));
  /** at least so much of the sky at this hour (hour-light.ts), whatever the eye is used to */
  least = 0;
  /** 0 by evening and night, 1 in full day: more sky gets in where only a little of it is seen, as under an awning or in the front of a shop. The open ground gains nothing.
   *  And a twentieth of the sky everywhere, since an open shop lies inside its house, where these grids know of no sky at all (a room he is in holds the sky at 0, zone/city/indoors.ts).
   *  Damp ground gives back its whole share of the sky too (material.ts `day`) */
  readonly fill = common(0);
  /** the sky in a wet sheen: times this, and how far below level a face may look and still mirror some (0.25: a little) */
  readonly wide = common(new THREE.Vector2(1, 0.25));
  readonly parts: Record<'grid' | 'near', boolean>;
  /** TSL: 1 where a true mirror shows what a face mirrors (mirror.ts). Set it before the first frame. */
  mirrored?: (p: N) => N;
  sun: Sun = { dir: [0.3, 0.9, 0.2], colour: [0, 0, 0] };
  /** by circuit, 0 to 1 */
  power: Float32Array = new Float32Array(256).fill(1);
  /** by lamp, 0 to 1: put out where the day is bright (hours.ts). `daylight` settles it by the hour */
  burns: Float32Array; private open: Float32Array | null = null; readonly day = common(0);
  /** By lamp, 0 to 1 and more: what somebody has made of it. Lit or put out by hand (`level`); a carried one is not in the grids at all (`carry`, until `putDown`) */
  private levels: Float32Array; private held: Uint8Array;
  /** Somebody lights this lamp or puts it out. `grids`: they are made again with it, half a second later; not for what only flickers */
  level(lamp: number, much: number, grids = false): void { this.levels[lamp] = much; if (grids && !this.held[lamp]) this.again(); }
  /** Somebody carries this lamp and is here now. The first time it goes out of the grids, where its glow would stay behind */
  carry(lamp: number, x: number, y: number, z: number): void { if (!this.held[lamp]) { this.held[lamp] = 1; this.again(); } this.near.move(lamp, x, y, z); }
  /** It was put down where it is now, and lights from afar again. Both workers hear its new place before the next bake */
  putDown(lamp: number): void { if (!this.held[lamp]) return; this.held[lamp] = 0; this.send({ do: 'set', lamp, at: this.near.at(lamp) }); this.near.putDown(lamp); this.again(); }
  daylight(day: number): void { this.day.value = day; this.settle(); }
  private settle(): void {
    if (!this.open) return; let most = 0; const now = burnsAt(this.lamps, this.open, this.day.value as number); for (let i = 0; i < now.length; i++) most = Math.max(most, Math.abs(now[i] - this.burns[i]));
    linesBurn((at) => { const i = this.lamps.findIndex((l) => Math.abs(l.at[0] - at[0]) + Math.abs(l.at[1] - at[1]) + Math.abs(l.at[2] - at[2]) < .02); return i < 0 ? burning(this.opens({ x: at[0], y: at[1], z: at[2] }), this.day.value as number) : now[i]!; });
    // (the near lamps follow at once; the grids are made again only for a change that shows)
    if (most > 0.15) { this.burns = now; this.again(); }
  }
  /** ms of the last bake of each grid, in the worker, and of the slowest write here */
  readonly took = { fine: 0, coarse: 0, write: 0, bakes: 0 };
  /** which list of lamps this is: an answer says which one it is about */
  private age = 0;
  private readonly mid: number; private busy = false; private stale = { fine: true, coarse: true }; /** The worker holds a wide grid that was never worked out, since the lamps are others. The fine one takes its sky from it: made first, all of it was black, and stayed so until he had gone 9 m */ private blank = true; private want: [number, number, number] = [0, 0, 0]; private waiting: (() => void)[] = [];

  constructor(renderer: THREE.WebGPURenderer, solids: readonly Turned[], public lamps: readonly Source[], o: LightOpts = {}) {
    super(0xffffff, 1);
    this.parts = { grid: true, near: true, ...o.parts };
    const size = o.phone ? PHONE : { fine: FINE, coarse: COARSE }, list = pack(lamps); this.burns = new Float32Array(lamps.length).fill(1); this.levels = new Float32Array(lamps.length).fill(1); this.held = new Uint8Array(lamps.length); this.grids = new Grids(renderer, size.fine, size.coarse);
    this.mid = Math.round((o.middle ?? 0) / size.coarse.cell); this.near = new Near(list, (l) => this.send({ do: 'round', lamps: l, at: l.flatMap((n) => this.near.at(n)) }), o.most ?? (o.phone ? 12 : NEAREST));
    this.worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    this.quick = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = this.quick.onmessage = ({ data }) => {
      // (worked out for the lamps before these: it would leave some of them without a number, and what they light black)
      if (data.age !== this.age && data.did !== 'roofs') { if (data.did === 'bake') this.busy = false; return; }
      if (data.did === 'roofs') this.roofed?.(data);
      else if (data.did === 'round') this.near.saw(data.lamp, data.map);
      else { this.busy = false; this.took[data.which as 'fine' | 'coarse'] = data.ms; this.took.bakes++; this.grids[data.which as 'fine' | 'coarse'].take(data); if (data.airy) this.airy = { sky: data.airy, low: data.low }; if (data.open) { this.open = data.open; this.settle(); } }
    };
    const boxes = upright(solids); this.worker.postMessage({ do: 'open', age: this.age, ...size, boxes, lamps: list } satisfies Ask); this.quick.postMessage({ do: 'open', age: this.age, ...size, boxes, lamps: list, quick: true } satisfies Ask);
  }
  /** the rain's map: ask for it, and who takes it (rain.ts) */
  roofed?: (r: Roofs) => void;
  roofs(x: number, y: number, z: number, lean: [number, number]): void { this.send({ do: 'roofs', at: [x, y, z], lean }); }
  private send(q: Ask): void { if (q.do !== 'round' && q.do !== 'roofs') this.worker.postMessage(q); if (q.do !== 'bake') this.quick.postMessage(q); }
  /** the hour, the power or the walls changed: both grids are made again, one after the other */
  again(): void { this.stale = { fine: true, coarse: true }; }
  /** other lamps, and other things in their way: a part of the city has come in or gone. Both grids are made again */
  relit(solids: readonly Turned[], lamps: readonly Source[]): void { const list = pack(lamps), boxes = upright(solids), { fine: { block: fine }, coarse: { block: coarse } } = this.grids; this.lamps = lamps; this.burns = new Float32Array(lamps.length).fill(1); this.levels = new Float32Array(lamps.length).fill(1); this.held = new Uint8Array(lamps.length); this.open = null; this.age++; this.blank = true; this.near.set(list); this.worker.postMessage({ do: 'open', age: this.age, fine, coarse, boxes, lamps: list } satisfies Ask); this.quick.postMessage({ do: 'open', age: this.age, fine, coarse, boxes, lamps: list, quick: true } satisfies Ask); this.again(); }
  /** boxes went or came inside `where` (low x, y, z, high x, y, z) */
  rebuilt(solids: readonly Turned[], where: readonly number[]): void { this.send({ do: 'boxes', boxes: upright(solids), where }); this.near.forget(where); this.again(); }

  /** Once a frame, before it is drawn. */
  follow(eye: THREE.Vector3, dt: number, flicker?: (lamp: number) => number): void {
    const { fine, coarse } = this.grids, f = fine.block, c = coarse.block, t = performance.now();
    this.near.follow(eye, dt, this.power, (l) => this.burns[l] * this.levels[l] * (flicker?.(l) ?? 1)); linesFollow(eye); fine.follow(eye, dt);
    for (const g of [fine, coarse]) if (g.busy) { if (g.step() && !this.stale.fine && !this.stale.coarse && !this.busy) for (const w of this.waiting.splice(0)) w(); break; }
    this.took.write = Math.max(this.took.write * 0.995, performance.now() - t);
    // the fine grid's middle, in whole steps of six cells
    const snap = (v: number, n: number): number => Math.round(v / f.cell / 6) * 6 - n / 2, low: [number, number, number] = [snap(eye.x, f.nx), snap(eye.y, f.ny), snap(eye.z, f.nz)];
    if (low.some((v, i) => v !== this.want[i])) { this.want = low; this.stale.fine = true; }
    if (this.busy) return;
    const which = this.stale.coarse && !coarse.busy && (this.blank || !this.stale.fine || this.took.bakes % 2) ? 'coarse' : this.stale.fine && !this.blank && !fine.busy ? 'fine' : null; if (!which) return;
    this.stale[which] = false; this.busy = true; if (which === 'coarse') this.blank = false;
    this.send({ do: 'bake', which, low: which === 'fine' ? this.want : [-c.nx / 2, this.mid - c.ny / 2, -c.nz / 2], power: this.power.slice(), sun: this.sun, burns: this.burns.map((b, i) => (this.held[i] ? 0 : b * this.levels[i])) });
  }
  private airy: { sky: Uint8Array; low: readonly number[] } | null = null;
  /** how much sky stands open round a place, 0 to 1 (`Baker.airy`): 0.6 in a sunny street, 0.2 in a covered walk high over a drop, 0.07 at its bottom. 0 before the grids are in */
  opens(p: { x: number; y: number; z: number }): number {
    const { airy } = this, { cell, nx, ny, nz } = this.grids.coarse.block; if (!airy) return 0;
    const at = (v: number, low: number, n: number): number => Math.min(n - 1, Math.max(0, Math.floor(v / cell) - low)); return airy.sky[(at(p.z, airy.low[2], nz) * ny + at(p.y, airy.low[1], ny)) * nx + at(p.x, airy.low[0], nx)] / 255;
  }
  /** when all that was asked for is in */
  settled(): Promise<void> { return new Promise((r) => this.waiting.push(r)); }
  override dispose(): void { this.worker.terminate(); this.quick.terminate(); for (const g of [this.grids.fine, this.grids.coarse]) for (const t of Object.values(g.picture)) t.dispose(); this.near.dispose(); super.dispose(); }
}
(CityLight as N).registerNode?.(CityLightNode);
void max; void smoothstep; void vec3; void LAMP;

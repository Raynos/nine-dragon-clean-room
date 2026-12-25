// The city's light as one light of three.js: add it to a scene once, and every standard node material is lit by the two grids,
// the sky and the nearest 128 lamps. It adds no draws. What it knows about the hour and the power comes from uniforms.
import { did } from '../../core/works';
import { common } from '../common';
import * as THREE from 'three/webgpu';
import { cameraPosition, clamp, dot, float, max, mix, normalize, positionWorld, smoothstep, sqrt, vec3 } from '../tsl';
import { diffuseColor, normalWorld, roughness } from 'three/tsl';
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

/** what a thing gives back (what falls on it times its colour) from which on it needs no help */ const DARKEST = .2; /** how much of the shade's floor falls on whoever and whatever has come into the place (`userData.guest`) */ const GUESTS = .36;
class CityLightNode extends (THREE as N).AnalyticLightNode {
  static get type(): string { return 'CityLightNode'; }
  setup(builder: N): void {
    const { grids, near, sky, ground, gain, thrown, round, shine, lift, fill, wide, shade, parts, mirrored } = (this as N).light as CityLight, { context } = builder, n: N = normalWorld, p: N = positionWorld;
    context.reflectedLight.directDiffuse.toStack(); context.reflectedLight.directSpecular.toStack();
    if (parts.grid) {
      const g = grids.read(p, n), up: N = n.y.mul(0.5).add(0.5), all: N = mix(ground, sky, up).mul(mix(g.sky, sqrt(max(g.sky, 0)), (fill as N).mul(.5)).mul((lift as N).x).add((lift as N).y).add((fill as N).mul(.05)));
      const comes: N = g.lamps.mul(near.rest(p)).mul(gain).add(g.bounce.mul(thrown)).add(g.back.mul(round)).add(all);
      // (the darkest a thing may look, whatever its colour and whatever falls on it: cool, a little less from below and on every second side, or a corner has no edge. In a room the sky is 0, and this with it)
      const grey: N = vec3(.3, .55, .15), own: N = dot((diffuseColor as N).rgb, grey), none: N = smoothstep(0, DARKEST, dot(comes, grey).mul(own)).oneMinus().mul(clamp((sky as N).b.mul(4), 0, 1)), side: N = n.y.mul(.2).add(n.x.mul(.16)).add(n.z.mul(.09)).add(.8);
      context.irradiance.addAssign(comes);
      // (laid on as if a lamp threw it: soaked ground lets hardly any of the sky in, and stayed black. People get less of it and it is grey: they are the dark figures before the wall, in the colours of their cloth)
      const floor: N = builder.material?.userData.guest ? vec3(dot(shade as N, grey)).mul(GUESTS) : shade; context.reflectedLight.directDiffuse.addAssign(floor.mul(none).mul(side).div(own.add(.03)).mul((diffuseColor as N).rgb).div(Math.PI));
      // what a wet face mirrors when no true mirror is there: the light of the air along the way it looks, soft
      const eye: N = normalize(p.sub(cameraPosition)), r: N = eye.sub(n.mul(dot(eye, n).mul(2))), one = grids.air(p.add(r.mul(2.6))), two = grids.air(p.add(r.mul(7.5)));
      const soft: N = mirrored ? float(1).sub(mirrored(p).mul(clamp(n.y, 0, 1))) : float(1);
      context.radiance.addAssign(one.light.mul(0.45).add(two.light.mul(0.55)).mul(shine.div(Math.PI)).mul(mix(float(1), float(0.6), roughness as N)).add(sky.mul(two.sky.mul((wide as N).x).mul(clamp(r.y.mul(1.5).add((wide as N).y), 0, 1)).div(Math.PI))).mul(soft));
    }
    if (parts.near) near.each(p, (way, colour) => builder.lightsNode.setupDirectLight(builder, this, { lightDirection: way.transformDirection(cameraView()), lightColor: colour }));
  }
}
import { SureWorker } from '../../core/sure-worker';
import { cameraViewMatrix } from '../tsl';
const cameraView = (): N => cameraViewMatrix;

/** cells: so far from the fine grid's middle it still stays. It reaches 7 cells farther than it is read (Grid.follow), so nothing is lost by it */
const STAYS = 4.2;
/** he sees the game, and no cover is over it: only then does the slow thread rest */
const seen = (): boolean => typeof document !== 'undefined' && document.documentElement.dataset.shown === 'yes' && !document.body.classList.contains('loading');

export interface LightOpts { phone?: boolean; /** the height of the wide grid's middle, m: 0 without it */ middle?: number; most?: number; parts?: Partial<Record<'grid' | 'near', boolean>> }

export class CityLight extends THREE.Light {
  readonly grids: Grids; readonly near: Near; private readonly worker: SureWorker;
  /** a second worker for what cannot wait two seconds behind a bake: what a new lamp sees, and where the rain lands */
  private readonly quick: SureWorker;
  /** the sky's light on a face turned up, and what comes from below; the grids' and the soft mirror's gain */
  readonly sky = common(new THREE.Color(0.1, 0.16, 0.26)); readonly ground = common(new THREE.Color(0.02, 0.03, 0.04)); readonly gain = common(0.4); /** the same for light that walls throw back, from one side and from all round: more by day (hours.ts) */ readonly thrown = common(0.4); readonly round = common(new THREE.Color(0, 0, 0)); readonly shine = common(0.4);
  /** the open sky's part on every face: times this, and at least so much of it, so that no wall sinks to black */
  readonly lift = common(new THREE.Vector2(1, 0));
  /** what a thing in the deepest shade gives back at least: 10 m into the dark one still tells wall, door and man apart. Black: nothing (the missions' own places are lit by hand) */
  readonly shade = common(new THREE.Color(0, 0, 0));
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
  private readonly mid: number; private busy = false; private stale = { fine: true, coarse: true }; /** The worker holds a wide grid that was never worked out, since the lamps are others. The fine one takes its sky from it: made first, all of it was black, and stayed so until he had gone 9 m */ private blank = true; /** the same is so of the wide grid the thread has now: it came out of the store */ private bare = true; /** which one comes first when both have to be made */ private turn: 'fine' | 'coarse' = 'coarse'; private want: [number, number, number] = [0, 0, 0]; private waiting: (() => void)[] = [];

  constructor(renderer: THREE.WebGPURenderer, solids: readonly Turned[], public lamps: readonly Source[], o: LightOpts = {}) {
    super(0xffffff, 1);
    this.parts = { grid: true, near: true, ...o.parts };
    const size = o.phone ? PHONE : { fine: FINE, coarse: COARSE }, list = pack(lamps); this.burns = new Float32Array(lamps.length).fill(1); this.levels = new Float32Array(lamps.length).fill(1); this.held = new Uint8Array(lamps.length); this.grids = new Grids(renderer, size.fine, size.coarse);
    this.mid = Math.round((o.middle ?? 0) / size.coarse.cell); this.near = new Near(list, (l) => this.send({ do: 'round', lamps: l, at: l.flatMap((n) => this.near.at(n)) }), o.most ?? (o.phone ? 12 : NEAREST));
    this.worker = new SureWorker(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
    this.quick = new SureWorker(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
    this.worker.onmessage = this.quick.onmessage = ({ data }) => {
      // (worked out for the lamps before these: it would leave some of them without a number, and what they light black)
      // (but the grids go by the place and not by a lamp's number: those worked out for the list before are far better than none)
      const old = data.age !== this.age; if (old && data.did === 'round') return;
      if (data.did === 'roofs') this.roofed?.(data);
      else if (data.did === 'round') { did('lamps'); this.near.saw(data.lamp, data.map); }
      else { this.busy = false; if (data.which === 'coarse') { this.put = 0; this.bare = !!data.kept; /* (the near one was made from the wide one before) */ if (this.early) { this.early = false; this.stale.fine = true; } } this.took[data.which as 'fine' | 'coarse'] = data.ms; this.took.bakes++; this.grids[data.which as 'fine' | 'coarse'].take(data); if (data.airy) this.airy = { sky: data.airy, low: data.low }; if (data.open && !old) { this.open = data.open; this.settle(); } }
    };
    const boxes = upright(solids); this.worker.postMessage({ do: 'open', age: this.age, ...size, boxes, lamps: list } satisfies Ask); this.quick.postMessage({ do: 'open', age: this.age, ...size, boxes, lamps: list, quick: true } satisfies Ask);
  }
  /** the rain's map: ask for it, and who takes it (rain.ts) */
  roofed?: (r: Roofs) => void;
  roofs(x: number, y: number, z: number, lean: [number, number]): void { this.send({ do: 'roofs', at: [x, y, z], lean }); }
  /** (a thread that is still to get the new list gets with it what is told here) */
  private send(q: Ask): void { if (q.do === 'round' && this.next && !this.next.boxes) this.hands(); /* (it asks by the new list's numbers) */ const told = q.do === 'boxes' || q.do === 'set'; if (q.do !== 'round' && q.do !== 'roofs' && !(told && this.next)) this.worker.postMessage(q); if (q.do !== 'bake' && !(told && this.next && !this.next.boxes)) this.quick.postMessage(q); }
  /** the hour, the power or the walls changed: both grids are made again, one after the other */
  again(): void { this.stale = { fine: true, coarse: true }; }
  /** Other lamps, and other things in their way: a part of the city has come in or gone. Both grids are made again. The threads get the list with the next picture, and the slow one not before it has answered: on the way
   *  into a district six lists came in ten seconds, each threw away what was being worked out for the one before, and he stood in the wrong light all that time */
  relit(solids: readonly Turned[], lamps: readonly Source[]): void {
    const list = pack(lamps), spot = (l: Source): string => l.at.join(), was = new Map(this.lamps.map((l, i) => [spot(l), i])), { burns, levels } = this, day = this.day.value as number;
    // (as bright as it was a moment ago; and a lamp nobody had yet goes by the sky that stood open there before. All of them burned here, at noon too, until the slow thread had answered)
    this.burns = Float32Array.from(lamps, (l) => { const i = was.get(spot(l)); return i !== undefined ? burns[i]! : l.inside || !this.airy ? 1 : burning(this.opens({ x: l.at[0], y: l.at[1], z: l.at[2] }), day); });
    this.levels = Float32Array.from(lamps, (l) => levels[was.get(spot(l)) ?? -1] ?? 1); this.lamps = lamps; this.held = new Uint8Array(lamps.length); this.open = null; this.age++; this.near.set(list); this.next = { solids, list, boxes: null };
  }
  private next: { solids: readonly Turned[]; list: Float32Array; /** once the quick thread has it */ boxes: Float32Array | null } | null = null;
  /** the list goes to the threads: once a picture, before anything is asked of them */
  private hands(): void {
    const { next, age, grids: { fine: { block: fine }, coarse: { block: coarse } } } = this; if (!next) return;
    if (!next.boxes) { next.boxes = upright(next.solids); /* (a plain copy, given away: a message that copies 10 MB cost a picture 14 to 21 ms, each time a street came or went) */ const boxes = next.boxes.slice(); this.quick.postMessage({ do: 'open', age, fine, coarse, boxes, lamps: next.list, quick: true } satisfies Ask, [boxes.buffer]); return; }
    if (!this.busy) { this.next = null; this.worker.postMessage({ do: 'open', age, fine, coarse, boxes: next.boxes, lamps: next.list } satisfies Ask, [next.boxes.buffer]); /* (while he plays the near one comes first, with the sky of the wide one before: the wide one takes the resting thread 7 to 10 s. Under a cover nobody sees it, and two bakes are fewer than three) */ this.early = this.rests && !this.bare && this.put < 3; this.put = this.early ? this.put + 1 : 0; this.blank = !this.early; this.turn = this.early ? 'fine' : 'coarse'; this.again(); }
  }
  /** the near one was asked for before the wide one it belongs to, and is made once more after that */ private early = false; /** so many lists in a row have put the wide one off: at most three, or on a long run it never came */ private put = 0;
  /** boxes went or came inside `where` (low x, y, z, high x, y, z) */
  rebuilt(solids: readonly Turned[], where: readonly number[]): void { const { next } = this, boxes = upright(solids); this.send({ do: 'boxes', boxes, where }); if (next) { next.solids = solids; if (next.boxes) next.boxes = boxes.slice(); /* (its own: it is given away, and the quick thread may have to be told again) */ } this.near.forget(where); this.again(); }

  /** Once a frame, before it is drawn. */
  follow(eye: THREE.Vector3, dt: number, flicker?: (lamp: number) => number): void {
    const { fine, coarse } = this.grids, f = fine.block, c = coarse.block, t = performance.now();
    this.hands(); this.near.follow(eye, dt, this.power, (l) => this.burns[l] * this.levels[l] * (flicker?.(l) ?? 1)); linesFollow(eye); fine.follow(eye, dt);
    for (const g of [fine, coarse]) if (g.busy) { if (g.step() && !this.stale.fine && !this.stale.coarse && !this.busy && !this.next) for (const w of this.waiting.splice(0)) w(); break; }
    this.took.write = Math.max(this.took.write * 0.995, performance.now() - t);
    // the fine grid's middle, in whole steps of six cells. It stays till the eye is well past the half way: whoever went to and fro there had it made anew each time, and as he begins the lens slides back over such a line
    const snap = (v: number, n: number, was: number): number => (Math.abs(v / f.cell - n / 2 - was) <= STAYS ? was : Math.round(v / f.cell / 6) * 6 - n / 2), [x, y, z] = this.want, low: [number, number, number] = [snap(eye.x, f.nx, x), snap(eye.y, f.ny, y), snap(eye.z, f.nz, z)];
    if (low.some((v, i) => v !== this.want[i])) { this.want = low; this.stale.fine = true; }
    const plays = seen(); if (plays !== this.rests) { this.rests = plays; this.worker.postMessage({ do: 'rests', on: plays } satisfies Ask); }
    if (this.busy || this.next) return; /* (the slow thread still has the old list: these lamps' numbers mean others there) */
    const which = this.stale.coarse && !coarse.busy && (this.blank || !this.stale.fine || this.turn === 'coarse') ? 'coarse' : this.stale.fine && !this.blank && !fine.busy ? 'fine' : null; if (!which) return;
    this.stale[which] = false; this.busy = true; this.turn = which === 'coarse' ? 'fine' : 'coarse'; if (which === 'coarse') this.blank = false;
    this.send({ do: 'bake', which, low: which === 'fine' ? this.want : [-c.nx / 2, this.mid - c.ny / 2, -c.nz / 2], power: this.power.slice(), sun: this.sun, burns: this.burns.map((b, i) => (this.held[i] ? 0 : b * this.levels[i])) });
  }
  /** the slow thread was told that he plays */ private rests = false;
  private airy: { sky: Uint8Array; low: readonly number[] } | null = null;
  /** how much sky stands open round a place, 0 to 1 (`Baker.airy`): 0.6 in a sunny street, 0.2 in a covered walk high over a drop, 0.07 at its bottom. 0 before the grids are in */
  opens(p: { x: number; y: number; z: number }): number {
    const { airy } = this, { cell, nx, ny, nz } = this.grids.coarse.block; if (!airy) return 0;
    const at = (v: number, low: number, n: number): number => Math.min(n - 1, Math.max(0, Math.floor(v / cell) - low)); return airy.sky[(at(p.z, airy.low[2], nz) * ny + at(p.y, airy.low[1], ny)) * nx + at(p.x, airy.low[0], nx)] / 255;
  }
  /** nothing is being worked out, and nothing waits to be: every lamp that is there shines */
  get still(): boolean { const { fine, coarse } = this.grids; return !this.next && !this.busy && !this.stale.fine && !this.stale.coarse && !fine.busy && !coarse.busy; }
  /** when all that was asked for is in */
  settled(): Promise<void> { return new Promise((r) => this.waiting.push(r)); }
  override dispose(): void { this.worker.terminate(); this.quick.terminate(); for (const g of [this.grids.fine, this.grids.coarse]) for (const t of Object.values(g.picture)) t.dispose(); this.near.dispose(); super.dispose(); }
}
(CityLight as N).registerNode?.(CityLightNode);
void max; void smoothstep; void vec3; void LAMP;

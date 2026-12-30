// All of the city's light in one object, for a page to stand its things in: grids and lamps, hour and weather, haze, rain, the
// one mirror and the power. Each part can be left out. The order of the calls matters, so they are numbered.
//
//   1  const air = new CityAir(renderer, scene, { solids, lamps, clock: 17.6, weather: 'rain' })
//   2  Object.assign(now, air.weather()) before any material is made of `now` (scans/material.ts `weather()`)
//   3  the wet floor, a mesh of its own:  scanMaterial(scans, dirt, now, air.mirror ? { mirror: air.mirror.read } : {})
//   4  const dark = darkPicture(renderer, scene, camera, { ..., haze: air.haze?.apply });  air.dress(dark)
//   5  once a frame, before dark.render():  air.follow(camera, dt)
import * as THREE from 'three/webgpu';
import { waterTime } from '../parts/glass-water';
import { vertexStage as stage } from 'three/tsl';
import { float, max, mix, positionWorld, smoothstep, uniform } from '../tsl';
import { DAYLIGHT } from './hours';
import { Hands, USED, handLamps } from './hands';
import type { Turned } from './boxes';
import { Haze } from './haze';
import { HourLight } from './hour-light';
import { CityLight, type Source } from './light';
import { Mirror } from './mirror';
import { Power, held, type District } from './power';
import { Rain } from './rain';
import { Storm, WEATHER, leanOf } from './storm';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const vertexStage = stage as N;
type P3 = readonly [number, number, number];
// (`gain` in light.ts is 0.4: the baked light of lamps on walls, held down so that shadows stay dark. Set by eye against 02b.)
export type AirPart = 'grid' | 'near' | 'haze' | 'sun' | 'rain' | 'mirror';
export interface AirOpts {
  solids: readonly Turned[]; lamps: readonly Source[]; districts?: readonly District[]; clock?: number; weather?: keyof typeof WEATHER; phone?: boolean; without?: ReadonlySet<string>;
  /** where people light a lamp when the street loses its power, at most 16 */
  hands?: readonly P3[];
  /** the height of the middle of the wide grid (light.ts): 0 without it */ middle?: number;
  /** the height of the wet floor to mirror for an eye at this height, or null */
  floor?: (eye: number) => number | null;
}
/** boxes given as [low corner, high corner] */
export const solidsOf = (boxes: readonly (readonly [P3, P3])[]): Turned[] => boxes.map(([a, b]) => ({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, hx: (b[0] - a[0]) / 2, hy: (b[1] - a[1]) / 2, hz: (b[2] - a[2]) / 2 }));

export class CityAir {
  readonly light: CityLight; readonly haze: Haze | null; readonly hours: HourLight; readonly power: Power; readonly storm = new Storm(); readonly rain: Rain | null; readonly mirror: Mirror | null;
  /** does the eye get used to a street without power? Not where the lights are out for two seconds only */
  adapts = true;
  private readonly seconds = uniform(0);
  private readonly runoff = uniform(new THREE.Vector4());
  private readonly wet = uniform(1); private readonly floor: (eye: number) => number | null;

  constructor(renderer: THREE.WebGPURenderer, scene: THREE.Scene, o: AirOpts) {
    const has = (p: AirPart): boolean => !o.without?.has(p), { phone = false } = o, light = (this.light = new CityLight(renderer, o.solids, [...o.lamps, ...handLamps(o.hands ?? [])], { phone, middle: o.middle, parts: { grid: has('grid'), near: has('near') } }));
    scene.add(light); this.floor = o.floor ?? (() => 0);
    this.power = new Power(renderer, o.districts ?? [], levels => { light.power = levels; });
    light.power = this.power.now;
    this.hands = o.hands?.length ? new Hands(scene, o.hands) : null;
    this.haze = has('haze') ? new Haze(light.grids, { power: (p) => this.power.at(p) }) : null;
    this.hours = new HourLight(scene, light, this.haze, has('sun') && !phone ? 2048 : 0);
    this.mirror = has('mirror') && !phone ? new Mirror(scene) : null; const { mirror, haze } = this;
    if (mirror) { light.mirrored = (p) => mirror.covers(p); if (haze) mirror.veil = (p, way, long) => haze.veil(p, way, long); }
    this.storm.turn(WEATHER[o.weather ?? 'dry'], true); this.hours.set(o.clock ?? 20, this.storm.now);
    this.rain = has('rain') ? new Rain(scene, light.grids, (x, y, z, lean) => light.roofs(x, y, z, lean)) : null; light.roofed = (m) => this.rain?.take(m);
  }
  /** TSL: how wet and how lit each place is, for the materials. Under a roof a third of the wet stays. `power` is 0 by daylight and after a cut, `cut` only after a cut. */
  weather(): { runoff: N; seconds: N; wet: N; power: N; cut: N; home: N; day: N } { const wet: N = this.wet; return { runoff: this.runoff, seconds: this.seconds, wet: this.rain ? wet.mul(mix(0.34, 1, this.rain.wets(positionWorld))) : wet, power: this.power.at(positionWorld).mul(this.burns(positionWorld)), cut: this.power.at(positionWorld), home: this.hours.home, day: this.light.fill }; }
  /** TSL: the lamps' own rule (hours.ts `burning`) for what glows: windows and signs go out where the day is bright. Read in the wide grid, once a corner. */
  private burns(p: N): N { const { light } = this, day: N = max(light.grids.coarse.at('bounce', p).a, 0).mul(light.day); return vertexStage(float(1).sub(smoothstep(DAYLIGHT[0], DAYLIGHT[1], day))); }
  private hold: ((much: number) => void) | null = null; private held = 0; private seen = false; private readonly hands: Hands | null; /** seconds without power where he stands */ private black = 0; private used = 0;
  /** After darkPicture: the hour leans its lens, and rain writes no slopes or speeds. */
  /** `film`: the picture's film leans to the day's where the sky stands open; leave it out if the place has set a film of its own. */
  dress(dark: { tone: Record<string, N>; clear(m: THREE.Material): void; hold?(much: number): void }, film = false): void {
    const own = <T>(k: string, take: (v: N) => T): { node: N; own: T } => ({ node: dark.tone[k], own: take(dark.tone[k].value) }), one = (v: N): number => v as number, copy = (v: N): THREE.Vector3 => (v as THREE.Vector3).clone();
    if (film) this.hours.film = { corners: own('corners', one), shadow: own('shadow', copy), light: own('light', copy), ...(dark.tone.glow ? { glow: own('glow', one), glowFrom: own('glowFrom', one) } : {}) };
    this.hold = (much) => dark.hold?.(much); this.hours.tone = ['exposure', 'saturation', 'contrast'].map((k) => ({ node: dark.tone[k], own: dark.tone[k].value as number })); this.hours.set(this.hours.clock, this.storm.now); for (const m of this.rain?.meshes ?? []) dark.clear(m.material as THREE.Material); this.rain?.dress(); }

  /** The place is closed: its workers stop, and what it holds on the card goes (grids, mirror, haze, the sun's shadow) */
  dispose(): void { this.light.dispose(); this.haze?.dispose(); this.mirror?.dispose(); this.hours.sun.dispose(); }

  /** Once a frame, before it is drawn. */
  follow(camera: THREE.PerspectiveCamera, dt: number): void {
    const { light, haze, hours, power, storm, rain, mirror } = this, eye = camera.position;
    power.tick(dt); if (power.changed && !power.busy) { power.changed = false; light.again(); }
    if (this.ready || this.held > 0) { const now = held(this.held, power.busy, power.here(eye), dt); if (now !== this.held) this.hold?.(this.held = now); }
    // the eye gets used to a dark street once the last sign has gone: walls and edges come up again, blue-grey, and people light lamps
    // (not asked: whether the grids are ready. They are made again and again while lamps go on, and each time he would start from black)
    this.black = !this.adapts || power.here(eye) >= 0.5 ? 0 : power.busy ? this.black : this.black + dt; const used = this.black > 0 ? Math.min(1, this.black / USED) : Math.max(0, this.used - dt);
    if (used !== this.used) { this.used = used; hours.used(used); (light.lift.value as THREE.Vector2).y = Math.max(light.least, used * 1.2); }
    if (this.hands?.tick(this.black, dt, power.now)) light.again();
    storm.tick(dt); this.wet.value = storm.wet; this.seconds.value = storm.time;
    waterTime(this.runoff.value, storm.time, storm.wet, storm.now.rain);
    // In the harbour the luminous channel and directional light are
    // explicit. Leave only the diffuse return for rain and local haze.
    hours.strike(storm.flash * (storm.coast ? .13 : 1));
    if (rain) { const [x, z] = leanOf(storm.now); rain.hard.value = storm.now.rain; (rain.lean.value as THREE.Vector2).set(x, z); (rain.sky.value as THREE.Color).copy(light.sky.value as THREE.Color); rain.follow(eye, dt); }
    if (mirror) { mirror.time.value += dt; mirror.rain.value = storm.now.rain; const y = this.floor(eye.y); if (y !== mirror.height) mirror.lay(y); }
    if (light.grids.coarse.low) { hours.sees(light.opens(eye), this.seen ? dt : 0); this.seen = true; }
    hours.follow(eye); if (haze) { haze.dim.value = power.dark ? 1 : 0; haze.follow(camera, dt); } light.follow(eye, dt);
  }
  /** Has the lamps' light come in at all? Unlike `ready` it stays true while the grids are written again, as they are whenever a lamp flickers: a cover may wait for this one */
  get came(): boolean { const { fine, coarse } = this.light.grids; return fine.low !== null && coarse.low !== null; }
  /** Are both grids in, and wholly written? No photograph before that. */
  get ready(): boolean { const { fine, coarse } = this.light.grids; return fine.low !== null && coarse.low !== null && !fine.busy && !coarse.busy; }
}

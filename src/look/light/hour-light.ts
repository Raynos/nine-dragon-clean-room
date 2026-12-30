// Puts an hour (hours.ts) on a scene: the sun and its shade, the sky behind everything, the sky's light in the grids and the
// haze. One sun with one shadow map near the eye; past its edge the coarse grid says what stands in the sun, so far roofs and
// walls are lit rightly without being drawn a second time.
//
// The map follows in 8 m steps, or when the turning sun shifts a nearby shadow a texel.
import { common } from '../common';
import { lowCity, withHills } from './hills';
import * as THREE from 'three/webgpu';
import { mx_noise_float } from 'three/tsl';
import { Fn, clamp, dot, exp, length, max, mix, normalize, positionWorld, positionWorldDirection, pow, smoothstep, vec2, vec3 } from '../tsl';
import { filmAt, shadeAt, hourAt, lift, sunOf, another, type Hour } from './hours';
import { WEATHER, under, type Weather } from './storm';
import type { CityLight } from './light';
import type { Haze } from './haze';
import { inTurns, ShadeInTurns } from '../../draw/shade-turns';
import { softShade } from './soft-shade';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const NEAR = 64, /** m he goes until the shadow is drawn anew: so far from its edge the coarse grid has taken over */ STEP = 8;
/** how much of a full day it is, 0 to 1: nothing at the hours of dusk and dawn (a day of 1), all of it from ten to three */ export const clear = (day: number): number => Math.min(1, Math.max(0, (day - 1) / 2.5));
/** The day's film, against the deep's (dark.ts DARK): times its exposure, saturation, contrast, glow and dark corners, and from where the glow begins. Found by the look rows on the sunny street: open shade, honest colours, no veil. */
export const DAY = { exposure: 1.044, saturation: 1.22, contrast: 0.638, corners: 0.35, glow: 0.75, glowFrom: 6, shadow: new THREE.Vector3(0.92, 1, 1.19), light: new THREE.Vector3(1.02, 0.995, 1.02) };
/** and on top of it for an eye that stands in the shade beside the sun (hours.ts `shadeAt`): times the exposure and the contrast, which else presses a tenth of the sun's light down to a sixtieth */
export const SHADE = { exposure: 1.35, contrast: 0.3 };
type Own<T> = { node: { value: unknown }; own: T };
export interface Film { corners: Own<number>; glow?: Own<number>; glowFrom?: Own<number>; shadow: Own<THREE.Vector3>; light: Own<THREE.Vector3> }
/** what reaches the deepest corner by evening and night, where a lamp puts about 2 on the street: a gate, a stair or a man in the shade is dark, not black. Found by eye in six districts */
const SHADOWS = 0.13, /** and by day, as a share of the sky: the walls of a covered lane stood nearly as black at noon as at dusk */ NOON = 0.3, grey = (c: readonly number[]): number => c[0]! * 0.3 + c[1]! * 0.55 + c[2]! * 0.15;
const mixed = (a: number, b: number, k: number): number => a + (b - a) * k;

export class HourLight {
  readonly sun = new THREE.DirectionalLight(0xffffff, 1);
  private readonly shadowWay = new THREE.Vector3();
  hour: Hour = hourAt(20); clock = 20;
  /** the lightning's own light, over the whole sky: 0 most of the time (storm.ts) */
  readonly flash = common(0);
  /** the share of homes with a light in the window */
  readonly home = common(1);
  /** the picture step's own exposure, saturation and contrast (`tone` of darkPicture), if the hour may lean them */
  tone?: { node: { value: unknown }; own: number }[];
  /** the picture step's other numbers, if the day may lean them (`DAY`) */
  film?: Film; private lean = 0;
  /** the sun, on every face: a room that no sunbeam reaches holds it at 0 (src/zone/city/indoors.ts) */ readonly colour = common(new THREE.Color()); private readonly eye = common(new THREE.Vector3()); private readonly at = new THREE.Vector3(1e9, 0, 0); private readonly drawn = new THREE.Vector3();
  /** 1; 0 in a room with a sun of its own, whose shadow map reaches to all its walls */ private readonly wide = common(1);
  private readonly zenith = common(new THREE.Color()); private readonly skyline = common(new THREE.Color()); private readonly glow = common(new THREE.Color()); private readonly way = common(new THREE.Vector3(0, 1, 0));
  /** how its shadow map is drawn */ readonly shade: ShadeInTurns | null = null;
  constructor(scene: THREE.Scene, private readonly light: CityLight, private readonly haze: Haze | null, shadow = 2048) {
    const s = this.sun, c = s.shadow.camera; s.castShadow = shadow > 0; s.shadow.mapSize.setScalar(shadow || 1); Object.assign(c, { left: -NEAR, right: NEAR, top: NEAR, bottom: -NEAR, near: 1, /* (from 300 m towards the sun to just behind the last spot it is asked for) */ far: 300 + NEAR }); s.shadow.normalBias = 0.06; s.shadow.bias = -0.0004; s.shadow.autoUpdate = false; (s.shadow as N).filterNode = softShade(shadow > 1024); if (shadow) (s.shadow as N).shadowNode = this.shade = new ShadeInTurns(s);
    const far: N = shadow ? smoothstep(NEAR * 0.68, NEAR - STEP, length(positionWorld.sub(this.eye))) : 1;
    // (the colour is asked once a face, so the grid's answer rides in it)
    // The map holds what is drawn near him. A tower 100 m to the west isn't in it, and the evening sun, 6 degrees high, shone through it and burnt the floors behind it white: so near him too it is dark where the coarse
    // grid sees no sun at all. (Its cells are 5 m wide, so it says nothing about edges: those stay the map's. A room with a sun of its own asks the map alone)
    (s as N).colorNode = Fn(() => { const seen: N = light.grids.air(positionWorld).sun; return this.colour.mul(mix(mix(1, smoothstep(0.03, 0.25, seen), this.wide), seen, far.mul ? far.mul(this.wide) : far)); })();
    scene.add(s, s.target);
    (scene as N).backgroundNode = this.sky(); this.set(20);
  }
  /** a strip of the last light along the skyline, on the sun's side, and how uneven the cloud is, 0 to 1 */
  private readonly strip = common(new THREE.Color(0, 0, 0)); private readonly cloud = common(0); /** what lies below the skyline, and how much of it: a gorge has air there, not sky */ private readonly under = common(new THREE.Color(0, 0, 0)); private readonly sunk = common(0); /** the far city's lamps: how many are on, and how far it has gone by, m */ readonly lamps = common(0); readonly past = common(0);
  /** Colours of one's own over the hour's, until the next `set`: for a place whose dusk is painted (one.ts). */
  paint(p: { zenith: readonly number[]; skyline: readonly number[]; glow: readonly number[]; strip: readonly number[]; sun: readonly number[]; under: readonly number[]; cloud: number }): void { this.sunk.value = 1; for (const [u, c] of [[this.under, p.under], [this.zenith, p.zenith], [this.skyline, p.skyline], [this.glow, p.glow], [this.strip, p.strip], [this.colour, p.sun]] as const) (u.value as THREE.Color).setRGB(c[0]!, c[1]!, c[2]!); this.cloud.value = p.cloud; }
  /** TSL: the sky along a way */
  sky(d: N = positionWorldDirection): N {
    return Fn(() => { const up: N = clamp(d.y, 0, 1), toSun: N = max(dot(normalize(d), this.way), 0), low: N = exp(up.mul(-3.8));
      // (long banks of cloud, drawn out towards the skyline)
      const at: N = d.xz.div(up.add(0.16)), bank: N = mx_noise_float(at.mul(vec2(0.55, 1.3))).add(mx_noise_float(at.mul(vec2(1.7, 3.4)).add(7)).mul(0.5)).mul(this.cloud).mul(0.75).mul(smoothstep(0, 0.07, up)).add(1).max(0.2);
      const base: N = mix(this.zenith, this.skyline, low).mul(bank).add(this.strip.mul(exp(up.mul(-19))).mul(toSun.mul(0.75).add(0.25)).mul(bank).mul(smoothstep(-0.14, 0, d.y))); const air: N = withHills(base, this.under, this.skyline, d).add(lowCity(d, this.past, this.lamps, this.skyline)); return mix(base, air, this.sunk).add(this.glow.mul(pow(toSun, 6).mul(0.55).add(pow(toSun, 90).mul(1.6))).mul(low.mul(0.8).add(0.2))).add(vec3(0.5, 0.6, 0.85).mul(this.flash)); })();
  }
  /** where the sun stands, in degrees of the compass, for a place that wants it on another side than the hour has it; null: the hour's */
  bearing: number | null = null;
  /** the hour by the clock, 0 to 24 */
  set(clock: number, weather: Weather = WEATHER.dry): void {
    const daylight = this.hour.sun[0] > .02;
    this.clock = clock; const h = (this.hour = { ...under(hourAt(clock), weather), ...(this.bearing === null ? {} : { bearing: this.bearing }) }), sun = sunOf(h), { light, haze } = this, put = (u: N, c: readonly number[]): void => { (u.value as THREE.Color).setRGB(c[0], c[1], c[2]); };
    put(this.colour, h.sun); put(this.zenith, h.zenith); put(this.skyline, h.skyline); put(this.glow, h.glow); put(this.strip, [0, 0, 0]); this.sunk.value = 0; this.cloud.value = 0.6 * Math.min(1, weather.rain); (this.way.value as THREE.Vector3).set(...sun.dir);
    const k = lift(h); light.thrown.value = h.thrown / k; put(light.round, h.round.map((v) => v / k)); light.grids.lift.value = k; light.daylight(h.day); light.fill.value = clear(h.day); light.least = mixed(Math.min(0.6, SHADOWS / grey(h.sky)), NOON, clear(h.day)); (light.lift.value as THREE.Vector2).y = Math.max(light.least, this.night * 1.2); put(light.sky, h.sky); put(light.ground, h.ground); this.sun.visible = true;
    if (haze) { put(haze.sky, h.sky.map((v, i) => v * h.air[i])); put(haze.tint, h.tint); put(haze.sunLight, h.sun); (haze.sunWay.value as THREE.Vector3).set(...sun.dir); haze.thick.value = 0.0011 * h.haze; (haze.clear.value as THREE.Vector2).set(...h.clear); haze.over.value = h.over; haze.seen.value = h.seen; (haze.deep.value as THREE.Vector3).y = h.mist; } this.home.value = h.home;
    this.lens();
    if (another(light.sun, sun)) { light.sun = sun; light.again(); }
    // A texel spans 2 * NEAR / size at a distance of NEAR / 2. Compare with the map itself,
    // so many small clock ticks still move the shadow. Dawn always needs a fresh map.
    const turn = Math.min(Math.PI / 180, 4 / this.sun.shadow.mapSize.x);
    if (daylight !== (h.sun[0] > .02) || this.shadowWay.dot(this.way.value as THREE.Vector3) < Math.cos(turn)) this.at.setScalar(1e9);
  }
  /** Once a frame: how much sky stands open round the eye (CityLight.opens). The film follows as an eye does, in about two seconds; at once the first time. */
  sees(open: number, dt: number): void {
    if (!this.film) return; const k = dt > 0 ? 1 - Math.exp(-dt * 1.5) : 1, next = this.lean + (filmAt(this.hour, open) - this.lean) * k, cover = this.cover + (shadeAt(this.hour, open) - this.cover) * k;
    if (Math.abs(next - this.lean) + Math.abs(cover - this.cover) > 1e-4) { this.lean = next; this.cover = cover; this.lens(); }
  }
  /** the eye is used to a street without power, 0 to 1 */
  used(much: number): void { this.night = much; this.lens(); }
  /** he stands in a dark room and looks out at a bright street, 0 to 1: the lens stays half as far open, or the street burns white (the meter must be off too: one.ts `indoors`) */
  room(much: number): void { this.inside = much; this.lens(); }
  private night = 0; private cover = 0; private inside = 0;
  private lens(): void {
    const { hour: h, film: f } = this, k = f ? this.lean : 0, by = [DAY.exposure, DAY.saturation, DAY.contrast], s = f ? this.cover : 0, wide = [(1 - this.inside * 0.5) * (1 + this.night * 0.2) * mixed(1, SHADE.exposure, s), 1, mixed(1, SHADE.contrast, s) * (1 - this.night * 0.2)]; this.tone?.forEach((t, i) => { t.node.value = t.own * h.lens[i] * wide[i] * mixed(1, by[i], k); });
    if (!f) return; f.corners.node.value = f.corners.own * mixed(1, DAY.corners, k); if (f.glow) f.glow.node.value = f.glow.own * mixed(1, DAY.glow, k); if (f.glowFrom) f.glowFrom.node.value = mixed(f.glowFrom.own, DAY.glowFrom, k);
    for (const q of ['shadow', 'light'] as const) (f[q].node.value as THREE.Vector3).copy(f[q].own).lerp(DAY[q], k);
  }
  /** lightning: all that sees the sky, for a moment */
  strike(flash: number): void {
    if (flash === this.flash.value) return; this.flash.value = flash; const h = this.hour, f = (c: readonly number[], k: number): number[] => [c[0] + 2.6 * k * flash, c[1] + 3.1 * k * flash, c[2] + 4.2 * k * flash];
    for (const [u, c, k] of [[this.light.sky, h.sky, 1], [this.haze?.sky, h.sky.map((v, i) => v * h.air[i]), 0.6]] as const) if (u) { const v = f(c, k); (u.value as THREE.Color).setRGB(v[0], v[1], v[2]); }
  }
  /** The sun of a room, painted or hung on chains (src/zone/city/indoors.ts): it shines from that side, and the shadow map is the room's alone. null: the hour's sun again. Once a picture, after `follow` */
  own(way: readonly [number, number, number] | null): void {
    if (!way) { if (this.wide.value === 0) { this.wide.value = 1; this.at.setScalar(1e9); } return; }
    this.wide.value = 0; this.aims(this.eye.value as THREE.Vector3, new THREE.Vector3(...way).normalize()); this.sun.shadow.needsUpdate = true;
  }
  /** Once a frame, before it is drawn. */
  follow(eye: THREE.Vector3): void {
    (this.eye.value as THREE.Vector3).copy(eye); const s = this.sun;
    if (this.at.distanceTo(eye) < STEP) return;
    this.at.copy(eye); this.shadowWay.copy(this.way.value as THREE.Vector3); this.aims(eye, this.shadowWay); if (this.hour.sun[0] > 0.02) inTurns(s); else s.shadow.needsUpdate = false;
  }
  private aims(eye: THREE.Vector3, w: THREE.Vector3): void {
    const s = this.sun;
    // whole steps of the map's own grid, seen from the sun, so that edges do not crawl
    const step = (NEAR * 2) / s.shadow.mapSize.x, right = new THREE.Vector3(0, 1, 0).cross(w).normalize(), up = w.clone().cross(right), a = eye.dot(right), b = eye.dot(up);
    this.drawn.copy(eye).addScaledVector(right, Math.round(a / step) * step - a).addScaledVector(up, Math.round(b / step) * step - b);
    s.target.position.copy(this.drawn); s.position.copy(this.drawn).addScaledVector(w, 300); s.target.updateMatrixWorld(); s.updateMatrixWorld();
  }
}

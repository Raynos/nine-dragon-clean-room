// Puts an hour (hours.ts) on a scene: the sun and its shade, the sky behind everything, the sky's light in the grids and the
// haze. One sun with one shadow map near the eye; past its edge the coarse grid says what stands in the sun, so far roofs and
// walls are lit rightly without being drawn a second time.
//
// Cost: one shadow pass of what stands within 70 m, and only in a frame where he has gone 4 m or the sun has moved a degree.
import * as THREE from 'three/webgpu';
import { Fn, clamp, dot, exp, length, max, mix, normalize, positionWorld, positionWorldDirection, pow, smoothstep, uniform, vec3 } from '../tsl';
import { hourAt, lift, sunOf, another, type Hour } from './hours';
import { WEATHER, under, type Weather } from './storm';
import type { CityLight } from './light';
import type { Haze } from './haze';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const NEAR = 64;

export class HourLight {
  readonly sun = new THREE.DirectionalLight(0xffffff, 1);
  hour: Hour = hourAt(20); clock = 20;
  /** the lightning's own light, over the whole sky: 0 most of the time (storm.ts) */
  readonly flash = uniform(0);
  /** the share of homes with a light in the window */
  readonly home = uniform(1);
  /** the picture step's own exposure, saturation and contrast (`tone` of darkPicture), if the hour may lean them */
  tone?: { node: { value: unknown }; own: number }[];
  private readonly colour = uniform(new THREE.Color()); private readonly eye = uniform(new THREE.Vector3()); private readonly at = new THREE.Vector3(1e9, 0, 0); private readonly drawn = new THREE.Vector3();
  private readonly zenith = uniform(new THREE.Color()); private readonly skyline = uniform(new THREE.Color()); private readonly glow = uniform(new THREE.Color()); private readonly way = uniform(new THREE.Vector3(0, 1, 0));
  constructor(scene: THREE.Scene, private readonly light: CityLight, private readonly haze: Haze | null, shadow = 2048) {
    const s = this.sun, c = s.shadow.camera; s.castShadow = shadow > 0; s.shadow.mapSize.setScalar(shadow || 1); Object.assign(c, { left: -NEAR, right: NEAR, top: NEAR, bottom: -NEAR, near: 1, far: 420 }); s.shadow.normalBias = 0.06; s.shadow.bias = -0.0004; s.shadow.autoUpdate = false; s.shadow.radius = 2;
    const far: N = shadow ? smoothstep(NEAR * 0.72, NEAR * 0.92, length(positionWorld.sub(this.eye))) : 1;
    // (the colour is asked once a face, so the grid's answer rides in it)
    (s as N).colorNode = Fn(() => this.colour.mul(mix(1, light.grids.air(positionWorld).sun, far)))();
    scene.add(s, s.target);
    (scene as N).backgroundNode = this.sky(); this.set(20);
  }
  /** TSL: the sky along a way */
  sky(d: N = positionWorldDirection): N {
    return Fn(() => { const up: N = clamp(d.y, 0, 1), toSun: N = max(dot(normalize(d), this.way), 0), low: N = exp(up.mul(-3.8));
      const base: N = mix(this.zenith, this.skyline, low); return base.add(this.glow.mul(pow(toSun, 6).mul(0.55).add(pow(toSun, 90).mul(1.6))).mul(low.mul(0.8).add(0.2))).add(vec3(0.5, 0.6, 0.85).mul(this.flash)); })();
  }
  /** the hour by the clock, 0 to 24 */
  set(clock: number, weather: Weather = WEATHER.dry): void {
    this.clock = clock; const h = (this.hour = under(hourAt(clock), weather)), sun = sunOf(h), { light, haze } = this, put = (u: N, c: readonly number[]): void => { (u.value as THREE.Color).setRGB(c[0], c[1], c[2]); };
    put(this.colour, h.sun); put(this.zenith, h.zenith); put(this.skyline, h.skyline); put(this.glow, h.glow); (this.way.value as THREE.Vector3).set(...sun.dir);
    const k = lift(h); light.thrown.value = h.thrown / k; put(light.round, h.round.map((v) => v / k)); light.grids.lift.value = k; light.daylight(h.day); put(light.sky, h.sky); put(light.ground, h.ground); this.sun.visible = true;
    if (haze) { put(haze.sky, h.sky.map((v, i) => v * h.air[i])); put(haze.tint, h.tint); put(haze.sunLight, h.sun); (haze.sunWay.value as THREE.Vector3).set(...sun.dir); haze.thick.value = 0.0011 * h.haze; (haze.clear.value as THREE.Vector2).set(...h.clear); haze.over.value = h.over; haze.seen.value = h.seen; (haze.deep.value as THREE.Vector3).y = h.mist; } this.home.value = h.home;
    this.tone?.forEach((t, i) => { t.node.value = t.own * h.lens[i]; });
    if (another(light.sun, sun)) { light.sun = sun; light.again(); }
    this.at.setScalar(1e9);
  }
  /** lightning: all that sees the sky, for a moment */
  strike(flash: number): void {
    if (flash === this.flash.value) return; this.flash.value = flash; const h = this.hour, f = (c: readonly number[], k: number): number[] => [c[0] + 2.6 * k * flash, c[1] + 3.1 * k * flash, c[2] + 4.2 * k * flash];
    for (const [u, c, k] of [[this.light.sky, h.sky, 1], [this.haze?.sky, h.sky.map((v, i) => v * h.air[i]), 0.6]] as const) if (u) { const v = f(c, k); (u.value as THREE.Color).setRGB(v[0], v[1], v[2]); }
  }
  /** Once a frame, before it is drawn. */
  follow(eye: THREE.Vector3): void {
    (this.eye.value as THREE.Vector3).copy(eye); const s = this.sun;
    if (this.at.distanceTo(eye) < 4) return;
    // whole steps of the map's own grid, seen from the sun, so that edges do not crawl
    this.at.copy(eye); const w = this.way.value as THREE.Vector3, step = (NEAR * 2) / s.shadow.mapSize.x, right = new THREE.Vector3(0, 1, 0).cross(w).normalize(), up = w.clone().cross(right), a = eye.dot(right), b = eye.dot(up);
    this.drawn.copy(eye).addScaledVector(right, Math.round(a / step) * step - a).addScaledVector(up, Math.round(b / step) * step - b);
    s.target.position.copy(this.drawn); s.position.copy(this.drawn).addScaledVector(w, 300); s.target.updateMatrixWorld(); s.updateMatrixWorld(); s.shadow.needsUpdate = this.hour.sun[0] > 0.02;
  }
}

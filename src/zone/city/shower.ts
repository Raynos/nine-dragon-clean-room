// A shower over the city: the finished rain (look/light/rain.ts) in its own scene, wet paving, wind in the cloth, and for the people where it is dry.
// All that it draws is there from the first pictures on, under the cover, and weightless until it rains: nothing has its shaders made in the street.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { Dark } from '../../look/dark';
import type { CityAir } from '../../look/light/air';
import { Rain } from '../../look/light/rain';
import { CanopyRim } from '../../look/light/canopy-rim';
import { CanopySpray } from '../../look/light/canopy-spray';
import { leanOf, WEATHER } from '../../look/light/storm';

/** drawn so many pictures at the start, without a drop in them */
const FIRST = 4, /** how hard it comes down: between a wet evening (1) and a storm (2), below local strikes, with a view of the storm offshore */ HARD = 1.35, /** 0 to 1: less than this is none */ NONE = 0.02;
export class Shower {
  readonly rim: CanopyRim;
  readonly spray: CanopySpray;
  private readonly breeze = new THREE.Vector3();
  private readonly rain: Rain; private left = 0; private first = FIRST;
  constructor(scene: THREE.Scene, private readonly air: CityAir, dark: Pick<Dark, 'clear'> | null, phone: boolean) {
    this.rim = new CanopyRim(scene);
    const { light } = air; this.rain = new Rain(scene, light.grids, (x, y, z, lean) => { light.roofs(x, y, z, lean); }, phone ? { near: 1500, far: 900, splashes: 260 } : {}); light.roofed = (m) => { this.rain.take(m); };
    this.spray = new CanopySpray(this.rain);
    scene.add(this.spray.mesh);
    dark?.clear(this.spray.mesh.material);
    for (const m of this.rain.meshes) dark?.clear(m.material as THREE.Material); this.rain.dress();
  }
  /** it begins, and in so many seconds it is over */
  begins(secs: number, hard = HARD): void { this.left = secs; this.air.storm.turn({ rain: hard, wind: 4.5, from: WEATHER.rain.from }); }
  /** 0 none, 1 a wet evening and more */
  get now(): number { const { rain } = this.air.storm.now; return rain < NONE ? 0 : rain; }
  get wet(): number { return this.air.storm.wet; }
  dry(p: Vec): boolean { return this.rain.dry(p); }
  /** once a picture, after the air */
  draw(eye: THREE.Vector3, dt: number): void {
    const { rain, air: { storm, light } } = this; if (this.left > 0 && (this.left -= dt) <= 0) storm.turn(WEATHER.dry);
    const { rim, breeze } = this;
    const { wind, from } = storm.now;
    breeze.set(Math.cos(from)*wind, 0, Math.sin(from)*wind).add(rim.air);
    this.spray.draw(eye, dt, rim, this.now && rim.radius && !rain.dry(rim.centre) ? this.now : 0, breeze);
    rain.hard.value = this.now; if (this.now > 0) { const [x, z] = leanOf(storm.now); (rain.lean.value as THREE.Vector2).set(x, z); (rain.sky.value as THREE.Color).copy(light.sky.value as THREE.Color); rain.follow(eye, dt); return; }
    if (this.first > 0) this.first--; for (const m of rain.meshes) m.visible = this.first > 0;
  }
  dispose(): void { this.spray.dispose(); for (const m of this.rain.meshes) { m.removeFromParent(); m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }
}

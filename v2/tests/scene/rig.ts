// The game's own loop, headless, for scenes: the real hero, camera, rides and scene player in the game's tick order.
import { SpringCamera } from '../../src/actors/camera';
import { Mover } from '../../src/actors/mover';
import type { Shelf } from '../../src/audio/voices/shelf';
import { G_WORLD, type Physics } from '../../src/core/physics';
import { Place, type PlaceGeo } from '../../src/core/place';
import { bodyBlocked } from '../../src/core/safe-ground';
import { Rides } from '../../src/core/rides';
import { buildCourse } from '../../src/course/course';
import { M } from '../../src/metrics';
import { ScenePlayer, type Now } from '../../src/scene/player';
import { Pad } from '../bot';

export const COURSE = buildCourse(), WIDE = 874 / 402, TALL = 402 / 874;
export class Rig {
  readonly told: string[] = [];
  readonly nums: Record<string, number> = { sun: 1 };
  readonly music: string[] = ['explore'];
  readonly pad = new Pad();
  readonly place: Place; readonly hero: Mover; readonly cam: SpringCamera; readonly rides: Rides; readonly scenes: ScenePlayer;
  constructor(readonly phys: Physics, readonly aspect = WIDE, shelf: Shelf | null = null, readonly geo: PlaceGeo = COURSE) {
    this.place = new Place(phys, geo);
    this.rides = new Rides(phys, geo.rides ?? []);
    this.hero = new Mover(this.place, geo.spawn);
    this.cam = new SpringCamera(phys);
    this.scenes = new ScenePlayer({ hero: this.hero, cam: this.cam, phys, rides: this.rides, shelf, stage: {
      do: (e, v) => { this.told.push(v === undefined ? e : `${e} ${v}`); }, get: (n) => this.nums[n], set: (n, v) => { this.nums[n] = v; },
      mood: () => this.music.at(-1) as 'explore', music: (m) => { this.music.push(m); },
    } });
    this.run(0.2);
  }
  lens = { eye: { x: 0, y: 0, z: 0 }, look: { yaw: 0, pitch: 0 }, roll: 0, fov: 0, heroShown: true };
  tick(now: Now = {}) {
    this.scenes.tick(now);
    if (!this.scenes.paused) { this.hero.tick(this.scenes.controls(this.pad), this.cam); this.cam.yaw += this.rides.tick(this.hero); this.phys.step(); this.pad.now += M.tick; }
    this.cam.update(M.tick, this.hero.pos, this.aspect, { facing: this.hero.facing, speed: Math.hypot(this.hero.vel.x, this.hero.vel.z) });
    this.lens = this.scenes.lens(M.tick, this.aspect);
  }
  run(s: number, now: Now = {}, each?: () => void) { for (let i = 0; i < Math.round(s / M.tick); i++) { this.tick(now); each?.(); } }
  finish(each?: () => void) { for (let i = 0; this.scenes.main && i < 60 * 60; i++) { this.tick(); each?.(); } }
  /** what the game is left with */
  get state() { const { x, z } = this.hero.pos; return { told: this.told, sun: this.nums.sun, saved: this.scenes.save(), x: Math.round(x * 4) / 4, z: Math.round(z * 4) / 4, way: Math.round(Math.cos(this.hero.facing) * 4) / 4 }; }
  blocked() { return !!this.phys.cast(this.lens.eye.x, this.lens.eye.y + 0.1, this.lens.eye.z, 0, -1, 0, 0.1, G_WORLD) || bodyBlocked(this.phys, this.hero.pos.x, this.hero.pos.y, this.hero.pos.z); }
}

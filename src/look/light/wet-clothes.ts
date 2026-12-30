import { type Scene, Vector4 } from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { movingShelter } from './moving-shelter';
import { leanOf, type Weather } from './storm';

type Shower = { readonly now: number; dry(feet: Vec): boolean };
const dry = new Vector4(0, 0, 0, 0);
const scenes = new WeakMap<object, WetClothes>();
export const wornIn = (scene: object | null): WetClothes | undefined => scene ? scenes.get(scene) : undefined;

// The skin takes a film very quickly. The coat holds much more water,
// especially after stepping under a roof. A lacquered umbrella sheds it.
function soak(p: Vector4, rain: number, dt: number, time: number, lacquer = false): void {
  if (dt <= 0 || !(rain || p.x || p.y)) return;
  const to = Math.min(1, rain);
  p.x += (to - p.x) * -Math.expm1(-dt / (to > p.x ? lacquer ? .68 : 6.4 : lacquer ? 11 : 52));
  p.y += (to - p.y) * -Math.expm1(-dt / (to > p.y ? .94 : 4.8));
  if (!to && p.x < .001) p.x = 0;
  if (!to && p.y < .001) p.y = 0;
  p.z = rain;
  p.w = time;
}

export class WetClothes {
  /** Garment saturation, skin film, falling rain and seconds in this scene. */
  readonly coat = new Vector4(0, 0, 0, 0);
  readonly hat = new Vector4(0, 0, 0, 0);
  readonly canopy = new Vector4(0, 0, 0, 0);
  private readonly people = new Map<string, Vector4>();
  private readonly sky;
  private readonly head = { x: 0, y: 0, z: 0 };
  private time = 0;
  private dt = 0;
  private windX = 0;
  private windZ = 0;
  constructor(scene: Scene, private readonly shower: Shower) {
    this.sky = movingShelter(scene);
    scenes.set(scene, this);
  }

  /** Rain out in the open, independent of the player's shelter. */
  get falling(): number { return this.shower.now; }

  // The roof map takes a person's feet and already allows for their
  // height. The moving canopy takes the point the drop would have hit.
  private covered(at: Vec, height: number): boolean {
    const p = this.head;
    p.x = at.x; p.y = at.y + height; p.z = at.z;
    return this.sky.covers(p, this.windX, this.windZ);
  }

  draw(dt: number, at: Vec | undefined, air: Weather, open = false): void {
    this.dt = dt;
    this.time += dt;
    if (this.shower.now) [this.windX, this.windZ] = leanOf(air);
    const falling = at && this.shower.now && !this.shower.dry(at) ? this.shower.now : 0;
    soak(this.coat, falling && at && !this.covered(at, 1.59) ? falling : 0, dt, this.time);
    soak(this.hat, falling && at && !this.covered(at, 1.82) ? falling : 0, dt, this.time, true);
    soak(this.canopy, open ? falling : 0, dt, this.time, true);
  }

  /** A body can be handed to another customer or change detail. Keep
   * the water with the resident, including the interval off camera. */
  resident(id: string, at: Vec, height: number, umbrella: boolean): Vector4 {
    const { dt, time, shower } = this;
    const rain = shower.now && !umbrella && !shower.dry(at) && !this.covered(at, height) ? shower.now : 0;
    let p = this.people.get(id);
    if (!p) {
      if (!rain || !dt) return dry;
      this.people.set(id, p = new Vector4(0, 0, 0, time - dt));
    }
    if (time - dt > p.w + .001) soak(p, p.z, time - dt - p.w, time - dt);
    soak(p, rain, time - p.w, time);
    if (!p.x && !p.y) this.people.delete(id);
    return p;
  }
}

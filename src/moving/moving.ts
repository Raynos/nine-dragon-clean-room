// All that moves in the city by itself, near and far: what flies between the towers, the hoists, fans, washing and lamps, cats and rats. Where it goes was laid out once
// (./bake.ts, tools/zone/moving.mjs), so it is there in the whole city and not only round him, and nothing of it has a body: it can neither push him nor stand in a mission's way.
import type * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import { Airs } from './airs';
import type { Name } from './forms';
import { movers, stage, type Air } from './movers';
import { Pools } from './pools';
import type { Rows } from './rows';
import { Screens } from './screens';
import { Solid } from './solid';
import { Sounds, type Near, type Voice } from './sounds';
import { Passing } from './train-line';

const FILES = import.meta.glob<Rows>('./*.json', { import: 'default' });
/** what was laid out for a city; null: nothing yet */ export const rowsOf = async (city: string): Promise<Rows | null> => { const get = FILES[`./${city}.json`]; if (!get) { console.warn(`nothing moves in the city ${city}: node tools/zone/moving.mjs`); return null; } return get().catch((e: unknown) => { console.warn('nothing moves in the city:', e); return null; }); };
export interface Asks { phone: boolean; /** gives a material the districts' lamps */ lit(m: THREE.Material): void; /** TSL: the light in the air at a place */ air(p: unknown): unknown; /** a see-through material tells the later pictures nothing (look/dark.ts) */ clear(m: THREE.Material): void }

const HEARD: Partial<Record<Name, Voice>> = { barge: 'motor', patrol: 'motor', drone: 'small', basket: 'wheel', blades: 'fan' };
/** (nobody has listened to its sounds yet, so they are not to be heard) */ const SOUNDS = false;
/** What is laid out and is drawn only once it looks good from close by: which rows of a kind go along now. (Water still stands there as white strands from afar; goods hoists, patrols, cats and rats are too plain at 8 m; birds, sparks and the kitchens' steam can hardly be seen) */
const ONLY: Partial<Record<keyof Rows, (row: readonly number[]) => boolean>> = { falls: () => false, hoists: () => false, patrols: () => false, flocks: () => false, sparks: () => false, /* (out of the gratings) */ smokes: (r) => !!r[5], /* (the cats' bodies are too coarse at 3 m) */ beasts: () => false };
/** The train that passes far off waits until missions 2 and 19 were walked with it */ const TRAIN = false;
export class Moving {
  /** the city's seconds: nothing starts when he comes, it has always gone on */ t = 1000;
  private readonly solid: Solid; private readonly airs: Airs; private readonly screens: Screens; private readonly pools: Pools; private readonly sounds = new Sounds();
  /** the train that passes far off */ readonly train = new Passing();
  constructor(scene: THREE.Scene, laid: Rows, { phone, lit, air, clear }: Asks) {
    const rows: Rows = { ...laid, ...Object.fromEntries(Object.entries(ONLY).map(([k, goes]) => [k, (laid[k as keyof Rows] as number[][]).filter(goes)])) }, all = movers(rows, phone, TRAIN ? this.train : null); this.solid = new Solid(all, phone); this.pools = new Pools(all); clear(this.pools.mesh.material as THREE.Material); lit(this.solid.mesh.material as THREE.Material); this.airs = new Airs(rows, phone, air); clear(this.airs.mesh.material as THREE.Material); this.screens = new Screens(rows, lit); scene.add(this.pools.mesh, this.solid.mesh, this.airs.mesh, this.screens.mesh);
  }
  /** the large craft comes in over the great arch now: said by whoever shows the square first (the title) */ greets(): void { stage.from = this.t; }
  /** once a picture */
  draw(camera: THREE.PerspectiveCamera, him: Vec, dt: number, air: Air & { /** m/s along x and z */ blows: { x: number; z: number }; /** m from the station, whether its own train is drawn, and whether Kitchen Line's is */ station: readonly [number, boolean, boolean] }): void { this.t += dt; if (TRAIN) this.train.tick(dt, ...air.station); this.solid.draw(this.t, camera, him, air); this.pools.draw(camera.position, this.solid.has); this.airs.draw(this.t, camera, air.blows); this.screens.draw(this.t, air.power, camera); if (SOUNDS) this.sounds.tick(dt, () => this.near(camera.position)); }
  /** m to the nearest of each kind that is heard. Of the solid things only what is in the picture is known, and a little longer */
  private near(eye: THREE.Vector3): Near {
    const out: Near = {}, is = (v: Voice, d: number): void => { if (d < (out[v] ?? 90)) out[v] = d; }; for (const m of this.solid.all) { const v = HEARD[m.name]; if (v && this.solid.lately(m)) is(v, Math.hypot(m.was[0]! - eye.x, m.was[1]! - eye.y, m.was[2]! - eye.z)); }
    for (const { kind, at } of this.airs.all) if (kind === 'steam' || kind === 'mist') is(kind === 'mist' ? 'water' : 'steam', Math.hypot(at[0] - eye.x, at[1] - eye.y, at[2] - eye.z)); return out;
  }
  get drew(): { things: number; triangles: number } { return this.solid.drew; }
  dispose(): void { this.solid.dispose(); this.airs.dispose(); this.screens.dispose(); this.pools.dispose(); this.sounds.stop(); }
}
/* eslint-disable @typescript-eslint/no-explicit-any */
/** TSL: what light reaches a puff of steam or a drop: the lamps round it, and what it sees of the sky */
export const airAt = (light: { grids: { air(p: any): { light: any; sky: any; zenith: any } }; sky: any }, p: unknown): unknown => { const a = light.grids.air(p); return a.light.mul(.32).add(light.sky.mul(a.sky.mul(.55).add(a.zenith.mul(.25)))); };
/** the wind in m/s along x and z */
export const blowing = (w: { wind: number; from: number }): { x: number; z: number } => ({ x: Math.cos(w.from) * w.wind, z: Math.sin(w.from) * w.wind });

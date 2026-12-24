// C8, shots 6 and 7: from across the canyon the whole block goes down inside its own dust, and then it is quiet. The picture is the recording of
// fall/red-door/gallery.ts, with its own sky, light and haze; here it is only fetched ahead, shown from the cut on, and put away.
import type { Object3D } from 'three/webgpu';
import type { Game, Lens } from '../../../pages/one/types';
import { seat } from './where';
import { galleryFall, type GalleryFall } from '../../fall/red-door/gallery';

/** the first posts crack this long before the cut (s) */
export const AHEAD = 0.8;
type View = { ready: boolean; makes(o: Object3D): Promise<void>; anew(): void; light: { air?: { haze: { thick: { value: unknown } } | null } } };
const view = (game: Game): View | undefined => (game as unknown as { view?: View }).view;
type Drawn = { readonly pictures: number; readonly shaders: { readonly asked: number; readonly here: number } };
const waits = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); });
const seen = new WeakMap<Game, Promise<Across | null>>();
/** Asked for when the theatre is built, while he still plays elsewhere: what stops the picture for a moment stops it there. Null: it does not come, and the shot stays black */
export const across = (place: Game): Promise<Across | null> => {
  /* (it stands where the city has that block, whatever place he is in) */ const game = seat(place).city; let a = seen.get(game); if (!a) seen.set(game, (a = galleryFall({ phone: matchMedia('(pointer: coarse)').matches }).then((f) => new Across(game, f)).catch((e: unknown) => { console.warn('the fall seen from across the canyon does not come:', e); return null; }))); return a;
};

export class Across {
  /** the cut is over, and this is what is seen */ shown = false; private gone = false; private readonly hidden: [Object3D, number][] = [];
  constructor(private readonly game: Game, private readonly fall: GalleryFall) {}
  /** all of it can be drawn. Shown before that, the house and the city are missing from the picture */ ready = false; private making: Promise<void> | null = null;
  /** Its shaders, made between the pictures. Asked for by a beat that is played in this place: before the place has been drawn, nothing is made (pages/one/stage.ts) */
  makes(): Promise<void> {
    return (this.making ??= (async () => { const v = view(this.game); if (v) { for (let i = 0; i < 200 && !v.ready; i++) await waits(50); await waits(100); await v.makes(this.fall.group); await this.once(); } })());
  }
  /** Asked for by the scene itself, whose lamps may be others than those he played with: once more with these, and then it is `ready` */
  async readies(): Promise<void> { await this.makes(); await this.once(); this.ready = true; }
  /** Then drawn for good, too small to be seen and under the floor, until nothing more is asked for: the towers still asked for theirs in the first picture, and came a second after the house */
  private async once(): Promise<void> {
    const { group } = this.fall, { scene, screen } = this.game as unknown as { scene: Game['scene']; screen?: Drawn }; if (!screen || this.shown || this.gone) return; const culled = new Set<Object3D>();
    group.traverse((o) => { if (o.frustumCulled) { culled.add(o); o.frustumCulled = false; } }); group.scale.setScalar(1e-5); group.position.set(0, -3, 0); scene.add(group);
    for (let asked = -1, since = screen.pictures, i = 0; i < 1000 && !this.shown && !this.gone; i++) { const { shaders: s, pictures: n } = screen; if (s.asked !== asked || s.here < s.asked) { asked = s.asked; since = n; } else if (n >= since + 3) break; await waits(16); }
    for (const o of culled) o.frustumCulled = true; group.scale.setScalar(1); group.position.set(0, 0, 0); if (!this.shown) scene.remove(group);
  }
  /** `AHEAD` before the cut */
  begin(): void { this.fall.begin(); }
  tick(dt: number): void { this.fall.tick(dt); }
  /** the cut: nothing of the theatre is left in the picture, and the eye opens for the new one at once */
  cut(): void { if (this.shown) return; this.shown = true; const { scene } = this.game; /* (all that is drawn, and not the lamps among it: with other lamps the city's shaders are made anew, and the towers came a second late) */ scene.traverse((o) => { if ('material' in o && o.layers.mask) { this.hidden.push([o, o.layers.mask]); o.layers.mask = 0; } }); scene.add(this.fall.group); this.clear(); view(this.game)?.anew(); }
  draw(dt: number): void { this.fall.frame(dt); this.age += dt; this.clear(); }
  private age = 0; private thick: number | null = null;
  /** The mission's own air is five times as thick so far down: house and dust both went under in orange. Here is none of it, for the recording brings its own haze */
  private clear(): void { const t = view(this.game)?.light.air?.haze?.thick; if (!t || !this.shown) return; this.thick ??= t.value as number; t.value = 0; }
  /** The recording is made for one lens. This one stands where that one does and sees a part of its picture: the falling house, which was small at the tower's
   *  edge, and coming nearer very slowly. Upright the width decides: the whole house, and its dust above it */
  lens(): Lens {
    const { eye, look } = this.fall.lens, tall = this.game.camera.aspect < 1, near = Math.min(1, this.age / 8);
    return { eye, look: { yaw: look.yaw + 0.015, pitch: look.pitch - (tall ? 0.01 : 0.115 + 0.015 * near) }, fov: tall ? 52 - 2 * near : 31 - 3 * near, hero: false };
  }
  stop(): void { const t = view(this.game)?.light.air?.haze?.thick; if (t && this.thick !== null) t.value = this.thick; this.gone = true; this.fall.stop(); for (const [o, mask] of this.hidden.splice(0)) o.layers.mask = mask; this.shown = false; seen.delete(this.game); }
}

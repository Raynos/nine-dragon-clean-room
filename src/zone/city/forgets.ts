// What three keeps of things that have gone. It has a list of everything it has ever drawn, and from there it holds the thing, its shapes, its pictures and all that
// stands beside it. Giving back a shape's buffers doesn't take the thing off that list, only its material's end does, and most materials here are everybody's. So
// each district he had walked away from stayed in memory whole, and so did each city he had left (23 December 2026).
import type * as THREE from 'three/webgpu';
import { isOnce } from '../../look/painted-once';

interface Kept { readonly object: THREE.Object3D; readonly scene: unknown; dispose(): void }
const keptBy = (renderer: unknown): ReadonlySet<Kept> => (renderer as { _objects?: { _renderObjects?: Set<Kept> } })._objects?._renderObjects ?? new Set();
const under = (o: THREE.Object3D, top: THREE.Object3D): boolean => { for (let x: THREE.Object3D | null = o; x; x = x.parent) if (x === top) return true; return false; };

/** `top` has gone, with all that hangs on it. Say so while it still hangs there. Whoever shows it again pays for it again */
export function forgets(renderer: unknown, top: THREE.Object3D): void { for (const k of [...keptBy(renderer)]) if (under(k.object, top)) k.dispose(); }
/** a whole scene has gone, also what was drawn in it and had left it already */
export function forgetsScene(renderer: unknown, scene: THREE.Scene): void { for (const k of [...keptBy(renderer)]) if (k.scene === scene) k.dispose(); }

/** What was drawn in that scene and hangs there no more, for a place that rests until his next visit: whoever is made anew at each visit would pile up there. What only
 *  waits outside the scene, such as a fighter's body, gets its shaders anew when it comes back: name those in `keeps` */
export function forgetsLoose(renderer: unknown, scene: THREE.Scene, keeps: Iterable<THREE.Object3D> = []): void { const but = [...keeps]; for (const k of [...keptBy(renderer)]) if (k.scene === scene && !under(k.object, scene) && !but.some((b) => under(k.object, b))) k.dispose(); }

/** three gives up a thing without giving up its shape. At Red Door 59 MB of shapes of 45 people who stood in no scene still lay on a phone's chip, and their painted faces with them: those of mission 1,
 *  those of its films, and enemies kept for later (measured in a simulated phone, 25 December 2026). Whoever gets up again is sent once more. Not a shape that somebody still wears, nor one whose corners the page has given up (src/draw/uploaded.ts) */
function offChip(gone: readonly THREE.Object3D[], still: ReadonlySet<Kept>): void {
  const of = (o: THREE.Object3D): THREE.BufferGeometry | undefined => (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined, worn = new Set([...still].map((k) => of(k.object)));
  for (const g of new Set(gone.map(of))) if (g && !worn.has(g) && [g.index, ...Object.values(g.attributes)].every((a) => !a || !a.array || a.array.length)) g.dispose();
}
/** s: what has hung nowhere in the scene for so long doesn't come back. (If it does, three lists it again) */ export const LOOSE = 30;
/** s: and so long when three's list is longer than CROWD already */ export const HASTE = 8, CROWD = 1800, /** so many of those who wait stay listed then, the last to have come. (In mission 19, of 2,618 things 537 were the 24 bodies kept for the next man of their kind, 24 December 2026.
 *  They are kept all the same: only what three knows of them goes, and is made anew when one of them gets up) */ READY = 8, /** s between two looks at the list, and while it is longer than CROWD */ SELDOM = 5, OFTEN = 1;
/** Render entries per busy check, enough to return a large crowd in several small batches. */
const HIDDEN_BATCH = 96;
/** The same while he walks about, for everybody who takes something out and says no more about it (whoever knows that it is for good says so: src/draw/ends.ts). Ask now and then */
export class Loose {
  private hidden = new WeakMap<Kept, number>();
  private since = new Map<THREE.Object3D, number>(); private last = -Infinity;
  /** Is it time to look again? With 1,600 things listed, one step onto Dragon Gate Square brought 900 more in 7 s, and a look every 5 s came too late (mission 15, 25 December 2026) */
  due(renderer: unknown, now: number): boolean { if (now - this.last < (keptBy(renderer).size > CROWD ? OFTEN : SELDOM)) return false; this.last = now; return true; }
  tick(renderer: unknown, scene: THREE.Scene, now: number, /** wait outside the scene for their turn */ waits: Iterable<THREE.Object3D> = [], /** a phone: their shapes leave the chip as well */ phone = false): void {
    /* (the sky: three draws it by itself, so it hangs nowhere, and thrown out it was black for two pictures while its shader was made again) */ const sky = (renderer as { _background?: { get(scene: THREE.Scene): { backgroundMesh?: THREE.Object3D } } })._background?.get(scene).backgroundMesh;
    const all = keptBy(renderer), full = all.size > CROWD, wait = full ? HASTE : LOOSE, ready = full ? [...waits].slice(-READY) : waits, stay = new Set(sky ? [...ready, sky] : ready), had = this.since, next = new Map<THREE.Object3D, number>(), gone: Kept[] = [];
    // A hidden face still hangs from the scene. After the old stair at Red Door
    // 1,337 entries were hidden, but only 66 had left the scene entirely.
    const covered: { entry: Kept; since: number }[] = [];
    for (const k of all) {
      if (k.scene !== scene) continue;
      let top = k.object, hidden = false;
      while (top.parent && !stay.has(top)) {
        if (top.visible === false) hidden = true;
        top = top.parent;
      }
      if (top === scene && hidden) {
        const since = this.hidden.get(k) ?? now;
        this.hidden.set(k, since);
        if (full && now - since >= HASTE) covered.push({ entry: k, since });
        continue;
      }
      this.hidden.delete(k);
      if (top === scene || top === sky) continue;
      const t = had.get(top) ?? now;
      next.set(top, t);
      // Time in the ready pool counts if someone else takes that place.
      if (now - t >= wait && !stay.has(top)) gone.push(k);
    }
    for (const k of gone) k.dispose();
    this.since = next;
    if (phone && gone.length) offChip(gone.map(k => k.object), all);
    // A returning actor still owns its geometry, materials and painted face.
    // Only retire the oldest render entries still needed to relieve pressure.
    const excess = Math.min(all.size - CROWD, HIDDEN_BATCH, covered.length);
    if (excess > 0) {
      covered.sort((a,b) => a.since - b.since);
      for (let i = 0; i < excess; i++) covered[i]!.entry.dispose();
    }
  }
}

/** Can it go off the chip? A sheet painted once can: who comes back has a new one painted (src/look/painted-once.ts). Not one whose canvas somebody else gave up, nor a compressed one: those have ways of their own (src/look/let-go.ts) */
const again = (t: THREE.Texture): boolean => isOnce(t) || !(t as THREE.CompressedTexture).isCompressedTexture && !(t as THREE.DataTexture).isDataTexture && ((t.image as { width?: number } | null)?.width ?? 0) > 0;
/** The materials of these things that nothing else in the scene wears are given back, and their pictures go with them. One that is everybody's and just isn't worn here
 *  is made anew when it comes back */
export function undresses(things: readonly THREE.Object3D[], scene: THREE.Scene): THREE.Material[] {
  const by = (o: THREE.Object3D): THREE.Material[] => [(o as THREE.Mesh).material ?? []].flat(), worn = new Set<THREE.Material>(); for (const t of things) t.traverse((o) => { for (const m of by(o)) worn.add(m); });
  const still = new Set<unknown>(), of = (m: THREE.Material): THREE.Texture[] => Object.values(m).filter((x): x is THREE.Texture => !!(x as THREE.Texture | null)?.isTexture);
  scene.traverse((o) => { for (const m of by(o)) { worn.delete(m); for (const t of of(m)) still.add(t); } });
  /* (three keeps a material's pictures when the material goes. East Cliff's sheet of signs, 22 MB, was made anew at each visit and the old one stayed until the page next cleared up) */
  for (const m of worn) { m.dispose(); for (const t of of(m)) if (!still.has(t) && again(t)) t.dispose(); } return [...worn];
}

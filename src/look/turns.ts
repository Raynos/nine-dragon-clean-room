// Whose shader is made when. On a first visit the graphics chip builds each one for about 0.4 s, eight at a time, and before that the page writes its text: 122 of them were
// 7.7 of the 17.5 s from Play to the first step (24 December 2026). None are twins, and a short one takes hardly less time than a long one: only their NUMBER counts.
//
//   gate.mode = 'over'     while the place is still being built: only what lies over the whole picture (its shade, its glow, its smoothing), which needs nothing of the place
//   gate.mode = 'first'    under the cover: only what the first view can't do without goes through (`first`): he himself, the ground, the walls, what is solid and lit
//   gate.mode = 'slow'     while he walks: whatever is new waits its turn, one thing every few pictures, the nearest and largest first
//                          and of what needs no new shader, no more than ROOM bytes of shapes a picture
//   gate.mode = 'all'      whatever comes goes through at once: missions' places, journeys
//
// What waits isn't in the picture. It is held back before three.js has looked at it, so it costs nothing: no text, no buffers. Only what is NEW waits. A thing whose material was
// already drawn on a thing of the same make goes through at once, for its shader is there.
import * as THREE from 'three/webgpu';
import { full, takes } from '../core/breath';
import { uploadSize } from '../draw/upload-size';
import { isHouse } from './towers/facades';

export type Mode = 'over' | 'first' | 'slow' | 'all';
/** pictures from one new thing to the next while he walks */ export const EVERY = 3;
/** bytes of new shapes the graphics card gets in one picture while he walks: a street once came with 12 MB in one. One thing goes through however large it is */ export const ROOM = 2e6;
/** pictures a new shader steps back for a body or a kit that is put together (core/breath.ts) */ const POLITE = 8;
/** ms since the last picture that asked for a part. Fewer than 120 more
 * admission turns may ever run once the camera has turned away. */
const UNSEEN = 1000;
/** Lit and solid, and yet nobody misses them in the first second. (Not the street's people: they were in it, and the square stood empty in his first picture. One shader is enough for all of them, 24 December 2026) */
const LATER = /^(Bills|Prints|StreetPrints|washing|leaves|old bronze|eye shade)/;

/** the outermost thing it hangs in below the scene; null: it is in no scene, and lies over the whole picture */
const top = (o: THREE.Object3D): THREE.Object3D | null => { let at = o; while (at.parent) { if ((at.parent as THREE.Scene).isScene) return at; at = at.parent; } return null; };
export const within = (o: THREE.Object3D, whom: THREE.Object3D | null | undefined): boolean => { for (let at: THREE.Object3D | null = o; whom && at; at = at.parent) if (at === whom) return true; return false; };
/** can the first view not do without it? `person`: is it part of somebody */
export function first(o: THREE.Object3D, m: THREE.Material, him: THREE.Object3D | null | undefined, person: boolean): boolean {
  const root = top(o);
  // The soles are transparent and positioned in the shader. Their shared quad
  // ranks hundreds of metres from the square even when it is under his feet.
  if (!root || within(o, him) || m.name === 'crowd, floor shade' || m.name === 'wet footfalls' || m.name === 'harbour, sky' || m.name === 'harbour, hills' || m.name === 'harbour, opposite bank') return true;
  // The first view looks through the hanging clothes and the trees. They appeared a second into the walk on a phone.
  if (m.name === 'Dragon Gate, paper carp' || (root.name === 'dragon-gate' && (m.name === 'leaves' || m.name === 'washing'))) return true;
  const lit = !!(m as { isMeshStandardMaterial?: boolean; isMeshStandardNodeMaterial?: boolean }).isMeshStandardNodeMaterial || !!(m as { isMeshStandardMaterial?: boolean }).isMeshStandardMaterial;
  return (lit || isHouse(o)) && !m.transparent && !person && !LATER.test(m.name);
}

/** what a shader is written for besides its material: how the thing is made. Two things alike in this share theirs */
export function make(o: THREE.Object3D): string {
  const m = o as THREE.Mesh & { isInstancedMesh?: boolean; isBatchedMesh?: boolean; isSkinnedMesh?: boolean; isSprite?: boolean; isPoints?: boolean; count?: number }, g = m.geometry as THREE.BufferGeometry | undefined;
  // Three sizes the skinning matrix array from the actual armature.
  // The people beside the gate and Ho in his car wear the same material,
  // but one needs 36 bones and the other 58. Their programs differ.
  const skin = m.isSkinnedMesh ? 's' + ((m as THREE.SkinnedMesh).skeleton?.bones.length ?? 0) : '';
  return `${m.isInstancedMesh ? 'i' : ''}${m.isBatchedMesh ? 'b' : ''}${skin}${m.isSprite ? 'p' : ''}${m.isPoints ? 'o' : ''}${m.receiveShadow ? 'r' : ''}${g ? Object.keys(g.attributes).sort().join() : ''}${g?.morphAttributes && Object.keys(g.morphAttributes).length ? 'm' : ''}`;
}

const sent = new WeakSet<object>();
/** bytes the graphics card doesn't have yet of its shape */
export function weighs(o: THREE.Object3D): number {
  return uploadSize(o, sent, false);
}

const ball = new THREE.Sphere();
/** the smaller, the sooner: how far its nearest side is from him, and less for what is large */
export function rank(o: THREE.Object3D, him: THREE.Vector3Like): number {
  const m = o as THREE.Mesh & { boundingSphere?: THREE.Sphere | null }, size = m.boundingSphere ?? m.geometry?.boundingSphere; if (!size || !(size.radius >= 0)) return 0;
  ball.copy(size).applyMatrix4(o.matrixWorld); return Math.max(0, ball.center.distanceTo(him) - ball.radius) - Math.min(ball.radius, 20) * 0.2;
}

export class Gate {
  mode: Mode = 'all';
  /** A shader has won the next turn. */ preparing?: () => void;
  /** he himself */ him: () => THREE.Object3D | null | undefined = () => null;
  /** whom a thing belongs to (ready.ts) */ constructor(private readonly personOf: (o: THREE.Object3D) => THREE.Object3D | null, private readonly every = EVERY) {}
  // A depth pass uses the original material to select a shape but only
  // builds a shadow program. Drawing an unseen market into a shadow must
  // not claim its whole set of colour programs is already linked.
  private readonly depth = new WeakSet<THREE.Object3D>();
  private readonly through = new WeakSet<THREE.Object3D>(); private readonly known = new WeakMap<THREE.Material, Set<string>>();
  /** what waits, and in which picture and when (ms) it was last wanted */ private readonly waiting = new Map<THREE.Object3D, { m: THREE.Material; depth: boolean; last: number; t: number }>();
  private picture = 0; private due = 0; private open = false; private room = 0; private polite = 0;
  // Drop the references too. The absent piece may be a retired costume or
  // a child of a pooled body. A new request for it still goes through lets().
  private forget(now: number): void {
    for (const [o, w] of this.waiting) if (now - w.t >= UNSEEN) {
      if (o.id === this.next) this.reserved = 0;
      this.waiting.delete(o);
    }
  }
  get held(): number { if (this.waiting.size) this.forget(performance.now()); return this.waiting.size; }
  /** A figure and the street wait for exactly the same outstanding pieces. */
  lacks(person: THREE.Object3D): boolean {
    if (!this.waiting.size) return false;
    const now = performance.now();
    for (const [o, w] of this.waiting) {
      if (now - w.t >= UNSEEN) this.waiting.delete(o);
      else if (within(o, person)) return true;
    }
    return false;
  }

  /** One picture drawn in another mode */
  as(mode: Mode, draws: () => void): void { const was = this.mode; this.mode = mode; try { draws(); } finally { this.mode = was; } }
  /** Is it drawn now? Asked for everything in every picture, before three.js looks at it */
  lets(o: THREE.Object3D, m: THREE.Material, depth = false): boolean {
    if (this.through.has(o) || (depth && this.depth.has(o))) return true;
    if (this.mode !== 'all' && (!this.knows(o, m, depth) || !this.fits(o)) && !(this.mode === 'over' && (m.name === 'harbour, sky' || !top(o))) && !(this.mode === 'first' && first(o, m, this.him(), !!this.personOf(o)))) {
      this.opens();
      const w = this.waiting.get(o), t = performance.now();
      if (w) {
        // Within one picture the colour request wins in either order.
        if (!depth || w.depth || w.last !== this.picture) { w.m = m; w.depth = depth; w.last = this.picture; w.t = t; }
      } else this.waiting.set(o, { m, depth, last: this.picture, t });
      return false;
    }
    this.goes(o, m, depth); return true;
  }
  private opens(): void { if (!this.open) { this.open = true; void Promise.resolve().then(() => this.ends()); } }
  // Small shapes can arrive before the same large wall every frame. Reserve its upload on the next frame.
  private reserved = 0; private next = -1; private blocked = false;
  private fits(o: THREE.Object3D): boolean {
    if (this.mode !== 'slow') return true;
    if (o.id === this.next) this.reserved = 0;
    const n = weighs(o), used = this.room + this.reserved;
    if (n && used && used + n > ROOM) { this.blocked = true; return false; }
    if (n) { this.room += n; this.opens(); }
    return true;
  }
  private reserve(now: number): void {
    this.reserved = 0; this.next = -1;
    if (!this.blocked) return;
    this.blocked = false;
    for (const [o, w] of this.waiting) {
      if (w.last !== now || !this.knows(o, w.m, w.depth)) continue;
      const n = weighs(o);
      if (n) { this.next = o.id; this.reserved = n; return; }
    }
  }
  private knows(o: THREE.Object3D, m: THREE.Material, depth: boolean): boolean {
    const known = this.known.get(m);
    if (!known) return false;
    const shape = make(o);
    return known.has(shape) || (depth && known.has('depth:' + shape));
  }
  private goes(o: THREE.Object3D, m: THREE.Material, depth: boolean): void {
    if (depth) this.depth.add(o); else this.through.add(o);
    if (!depth || this.waiting.get(o)?.depth) this.waiting.delete(o);
    uploadSize(o, sent, true);
    let known = this.known.get(m);
    if (!known) this.known.set(m, (known = new Set()));
    known.add((depth ? 'depth:' : '') + make(o));
  }
  /** a picture is drawn in one go, so this comes right after it: who is next? */
  private ends(): void {
    this.open = false; this.room = 0; const now = this.picture++; this.reserve(now); for (const [o, w] of this.waiting) if (now - w.last > 120) this.waiting.delete(o);
    if (this.mode !== 'slow' || now < this.due) return; if (full() && this.polite++ < POLITE) return; this.polite = 0; this.due = now + this.every; const at = new THREE.Vector3().setFromMatrixPosition(this.him()?.matrixWorld ?? new THREE.Matrix4());
    let best: THREE.Object3D | null = null, least = Infinity; for (const [o, w] of this.waiting) if (w.last === now && !this.knows(o, w.m, w.depth)) { const r = rank(o, at); if (r < least) { least = r; best = o; } }
    if (best) {
      const { m, depth } = this.waiting.get(best)!;
      this.goes(best, m, depth);
      takes();
      if (!depth) this.preparing?.();
    }
  }
}

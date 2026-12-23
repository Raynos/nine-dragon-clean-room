// What the first picture of a place does not need comes after the cover has lifted. three.js writes the shader of a thing in the picture it is first
// drawn in, 5 to 60 ms each: 307 of them in the market and 2.6 s in which nothing moves, half of them only for the mirror in the wet floor (22 December 2026).
//
//   under the cover   only what `first` says yes to is written, at once; everything else is left out of the picture and asks again in the next one
//   after it          whatever has no shader yet is written between the pictures, SLICE ms after each: what he sees before the mirror, the near before the far.
//                     Only what stands right before the lens (AT_ONCE) is written at once: nobody runs against a wall that is not there
//
// Shadows and the pictures over the whole screen are written at once as ever: they are cheap, and a sun's shadow is drawn only now and then.
import * as THREE from 'three/webgpu';

/** ms of writing after each picture; where the pictures come slowly anyway, this part of the time between two */
export const SLICE = 6; const SHARE = 0.3;
/** m from the lens */
const AT_ONCE = 12;
/** three's RenderObject, as far as it is needed here */
export interface Item { object: THREE.Object3D; material: THREE.Material; scene: THREE.Object3D; camera: THREE.Camera; initialCacheKey: number; _sourceMaterial?: unknown }
interface Nodes {
  get(item: Item): { nodeBuilderState?: unknown }; nodeBuilderCache: Map<number, unknown>; needsRefresh(item: Item): number;
  getForRender(item: Item, rests?: (() => Promise<void>) | null): unknown; getForRenderAsync(item: Item, rests: () => Promise<void>): Promise<unknown>;
}
interface Pipelines { updateForRender(item: Item): void }
export interface Drawing { _nodes: Nodes; _pipelines: Pipelines; _currentRenderContext: unknown; getRenderTarget(): unknown; setRenderTarget(t: unknown): void; getMRT(): unknown; setMRT(m: unknown): void; contextNode: unknown; /** three is in the middle of a shader of its own (compileAsync), and the renderer stands as that one needs it */ _precompilationState?: unknown }
/** what three reads from the renderer and the material while it writes. (A see-through sheet with two sides is drawn twice, and its `side` is another one each time) */
interface State { target: unknown; mrt: unknown; context: unknown; into: unknown; side: THREE.Side }
interface Waiting { item: Item; mirror: boolean; far: number }
const ball = new THREE.Sphere(), eyeAt = new THREE.Vector3();
/** m from the lens to the nearest a thing can be. Not to its own middle: a whole street's walls are one thing, and its middle may lie anywhere */
export function awayFrom(o: THREE.Object3D, eye: THREE.Camera): number { const x = (o as THREE.Mesh).geometry; eyeAt.setFromMatrixPosition(eye.matrixWorld); if (!x) return 0; if (!x.boundingSphere) x.computeBoundingSphere(); return Math.max(0, ball.copy(x.boundingSphere!).applyMatrix4(o.matrixWorld).distanceToPoint(eyeAt)); }

export class Later {
  /** under the cover: does the first picture need that thing? null: the cover has lifted */ private first: ((o: THREE.Object3D) => boolean) | null = null;
  /** only what stands in this one waits, seen by this lens or in the mirror; everything else three.js draws is written at once */ private scene: THREE.Object3D | null = null; private eye: THREE.Camera | null = null;
  private queue: Waiting[] = []; private readonly asked = new Set<Item>(); /** written, and since how many pictures: his other parts have to know of it until it has been drawn once more. Whoever has gone out of the picture meanwhile holds nobody up */ private readonly done = new Map<Item, number>(); private readonly out = new WeakSet<Item>(); /** how the renderer stood in the picture it was left out of */ private readonly states = new WeakMap<Item, State>(); private slice = SLICE; private drew = 0; private busy = false; private skipped = 0; private last = 0;
  /** `holds`: a thing he sees is on its way (true) or has its shader (false). A person is shown whole or not at all, so somebody has to know */
  constructor(private readonly renderer: Drawing, private readonly holds: (o: THREE.Object3D, yes: boolean) => void, private readonly rests: () => Promise<void> = () => new Promise((done) => { requestAnimationFrame(() => setTimeout(done)); }), /** does it belong to somebody? He comes whole or not at all */ private readonly person: (o: THREE.Object3D) => boolean = () => false) {
    const nodes = renderer._nodes, lines = renderer._pipelines, needs = nodes.needsRefresh, update = lines.updateForRender, { out } = this;
    nodes.needsRefresh = (item) => { if (this.waits(item)) { out.add(item); return 0; } out.delete(item); return needs.call(nodes, item); };
    // A geometry may be thrown away while its thing still waits (a district's wall gets a better order of triangles). three then writes the shader there and then to see which attributes it has,
    // in no picture at all: without the picture's extra outputs, and everything with the same key got it and stayed black (22 December 2026). So also then it is written as its picture needs it
    const write = nodes.getForRender; nodes.getForRender = (item, rest = null) => {
      const s = rest || nodes.get(item).nodeBuilderState !== undefined ? undefined : this.states.get(item); if (!s || renderer.getRenderTarget() === s.target) return write.call(nodes, item, rest);
      const own = this.state(item); this.sets(item, s); try { return write.call(nodes, item, rest); } finally { this.sets(item, own); }
    };
    lines.updateForRender = (item) => { if (!out.has(item)) update.call(lines, item); };
  }
  /** it is left out of the picture that is being drawn */
  leaves(item: Item): boolean { return this.out.has(item); }
  /** The cover is on: from now only what `first` says yes to. What still waited belongs to the place he has left */
  covers(scene: THREE.Object3D, eye: THREE.Camera, first: (o: THREE.Object3D) => boolean): void { this.drops(); this.scene = scene; this.eye = eye; this.first = first; }
  /** It lifts: the rest comes */
  lifts(): void { this.first = null; }
  private drops(): void { this.queue = []; for (const x of [...this.asked]) this.lets(x); for (const x of [...this.done.keys()]) this.frees(x); }
  private lets(x: Item): void { if (this.asked.delete(x)) this.done.set(x, 0); }
  private frees(x: Item): void { if (this.done.delete(x) && x.camera === this.eye) this.holds(x.object, false); }
  /** so many wait for their shader. Under the cover: so many the last picture left out */
  get left(): number { return this.first ? this.skipped : this.asked.size; }
  /** the cover is on, and that place is under it */
  hides(scene: THREE.Object3D): boolean { return !!this.first && this.scene === scene; }
  /** of those, the ones in the mirror */
  get mirrored(): number { let n = 0; for (const x of this.asked) if (x.camera !== this.eye) n++; return n; }
  /** Once a picture, before it */
  picture(): void { const t = performance.now(); if (this.drew) this.slice = Math.max(SLICE, Math.min(40, (t - this.drew) * SHARE)); this.drew = t; this.skipped = this.last; this.last = 0; for (const [x, n] of [...this.done]) if (n > 1) this.frees(x); else this.done.set(x, n + 1); }

  private waits(item: Item): boolean {
    const { eye, asked } = this; if (item.scene !== this.scene || !(item.camera as THREE.PerspectiveCamera).isPerspectiveCamera || item._sourceMaterial) return false;
    const nodes = this.renderer._nodes; if (nodes.get(item).nodeBuilderState !== undefined || nodes.nodeBuilderCache.has(item.initialCacheKey)) { this.lets(item); return false; }
    const mirror = item.camera !== eye; if (this.first) { if (!mirror && this.first(item.object)) return false; this.last++; this.remembers(item); return true; }
    if (!asked.has(item) && !this.done.has(item)) {
      const far = awayFrom(item.object, item.camera); if (!mirror && far < AT_ONCE && !this.person(item.object)) return false; this.remembers(item); asked.add(item); if (!mirror) this.holds(item.object, true);
      this.queue.push({ item, mirror, far }); void this.works();
    }
    return true;
  }
  private remembers(item: Item): void { if (!this.states.has(item)) this.states.set(item, this.state(item)); }
  private state(item: Item): State { const r = this.renderer; return { target: r.getRenderTarget(), mrt: r.getMRT(), context: r.contextNode, into: r._currentRenderContext, side: item.material.side }; }
  private sets(item: Item, s: State): void { const r = this.renderer; r.setRenderTarget(s.target); r.setMRT(s.mrt); r.contextNode = s.context; r._currentRenderContext = s.into; item.material.side = s.side; }
  /** One after the other. three.js reads the target it writes for from the renderer: so it stands there for each slice, and the page's own again between them. Never
   *  while compileAsync is in the middle of one of its own, or one would put the other's target back */
  private async works(): Promise<void> {
    if (this.busy) return; this.busy = true; const r = this.renderer; let from = 0;
    from = await this.next();
    while (this.queue.length) {
      let best = 0; for (let i = 1; i < this.queue.length; i++) { const a = this.queue[i]!, b = this.queue[best]!; if (a.mirror === b.mirror ? a.far < b.far : b.mirror) best = i; }
      const w = this.queue.splice(best, 1)[0]!; let own: State | null = null;
      const on = (): void => { own = this.state(w.item); this.sets(w.item, this.states.get(w.item)!); }, off = (): void => { if (own) this.sets(w.item, own); own = null; };
      on(); try { await r._nodes.getForRenderAsync(w.item, async () => { if (performance.now() - from <= this.slice) return; off(); from = await this.next(); on(); }); } catch (e) { console.warn('a shader is not written:', e); } finally { off(); this.lets(w.item); }
      if (performance.now() - from > this.slice) from = await this.next();
    }
    this.busy = false;
  }
  private async next(): Promise<number> { do await this.rests(); while (this.renderer._precompilationState); return performance.now(); }
}

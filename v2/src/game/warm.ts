// Behind the title everything the game may ever show is drawn once, so that no shader is built in play: each one held
// the frame for up to a third of a second, always at the worst moment (the first foe, the first blow, the first shot).
import type * as THREE from 'three/webgpu';

type Held = { o: THREE.Object3D; visible: boolean; culled: boolean };
const lit = (o: THREE.Object3D): boolean => { let is = false; o.traverse((x) => { is ||= (x as THREE.Light).isLight === true; }); return is; };

export class WarmUp {
  private readonly held = new Map<THREE.Object3D, Held>();
  private stock: THREE.Object3D | null = null;
  /** `make`: one of everything that is only built when it is first needed */
  constructor(private readonly scene: THREE.Scene, private readonly make: () => THREE.Object3D) {}

  /** before each picture behind the title; what has come into the scene since the last is taken too */
  show(): void {
    if (!this.stock) { this.stock = this.make(); this.scene.add(this.stock); }
    this.scene.traverse((o) => {
      if (this.held.has(o)) return;
      // (never a lamp: one more light in the scene is another shader for everything in it)
      if (!o.visible && lit(o)) return;
      const h: Held = { o, visible: o.visible, culled: o.frustumCulled };
      this.held.set(o, h);
      o.frustumCulled = false;
      // whoever owns it hides it again every frame: it remembers that, and is drawn all the same
      Object.defineProperty(o, 'visible', { configurable: true, enumerable: true, get: () => true, set: (v: boolean) => { h.visible = v; } });
    });
  }
  /** everything as its owner has it */
  done(): void {
    for (const { o, visible, culled } of this.held.values()) { Object.defineProperty(o, 'visible', { configurable: true, enumerable: true, writable: true, value: visible }); o.frustumCulled = culled; }
    this.held.clear();
    if (this.stock) this.scene.remove(this.stock);
    this.stock = null;
  }
}

// The page's own copy of what lies on the graphics chip. three keeps every shape twice, in the page and there, and looks at the first one only to send it. Whatever
// stands still and is read by nobody else is given up here once it has been sent: a third of what a district held.
//
//   const sent = new Uploaded(renderer);  sent.add(geometry);  // nobody changes it from now on, and nobody asks it for a corner
//   sent.tick();                                               // now and then
//
// Such a geometry can't be sent a second time: after its `dispose` it is gone.
import type * as THREE from 'three/webgpu';
import { frees } from '../core/frees';

interface Sent { _attributes?: { has(a: object): boolean; get(a: object): { version?: number } } | null }
/** Nobody looks at the points of this one again. What it is made of goes, whoever still holds it. (three asks later on for its kind and its count, and keeps the second as a number of its own) */
export function empties(g: THREE.BufferGeometry, /** its lists may belong to other shapes too */ shared = false): void { for (const a of [g.index, ...Object.values(g.attributes)] as (THREE.BufferAttribute | null)[]) if (a?.array.length) { const was = a.array; (a as { array: THREE.TypedArray }).array = new (was.constructor as new (n: number) => THREE.TypedArray)(0); if (!shared) frees(was); } }
export class Uploaded {
  private waits: THREE.BufferGeometry[] = [];
  constructor(private readonly renderer: unknown) {}
  add(...all: THREE.BufferGeometry[]): void { this.waitsFor(all); }
  /** the same for whatever may have its lists in common with other shapes: those are only let go here */ private readonly common = new WeakSet<THREE.BufferGeometry>(); shares(...all: THREE.BufferGeometry[]): void { for (const g of all) this.common.add(g); this.waitsFor(all); }
  private waitsFor(all: readonly THREE.BufferGeometry[]): void { for (const g of all) { this.waits.push(g); g.addEventListener('dispose', this.gone); } }
  /** (what nobody ever saw would wait here for good, with all its corners) */
  private readonly gone = ({ target }: { target: THREE.BufferGeometry }): void => { target.removeEventListener('dispose', this.gone); this.waits = this.waits.filter((g) => g !== target); };
  /** gives up all that has been sent since; what nobody has seen yet waits on */
  tick(): void {
    const on = (this.renderer as Sent)._attributes; if (!on || !this.waits.length) return;
    this.waits = this.waits.filter((g) => {
      const all = [g.index, ...Object.values(g.attributes)].filter((a) => a !== null) as THREE.BufferAttribute[]; if (!all.every((a) => on.has(a) && on.get(a).version === a.version)) return true;
      empties(g, this.common.has(g)); return false;
    });
  }
  /** how many are still to be sent */ get left(): number { return this.waits.length; }
}

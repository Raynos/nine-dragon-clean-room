// The page's own copy of what lies on the graphics chip. three keeps every shape twice, in the page and there, and looks at the first one only to send it. Whatever
// stands still and is read by nobody else is given up here once it has been sent: a third of what a district held.
//
//   const sent = new Uploaded(renderer);  sent.add(geometry);  // nobody changes it from now on, and nobody asks it for a corner
//   sent.tick();                                               // now and then
//
// Such a geometry can't be sent a second time: after its `dispose` it is gone.
import type * as THREE from 'three/webgpu';
import { frees } from '../core/frees';

/** who gave how much of the page's copy up (bytes), by the name it was asked for under */ export const GIVEN = new Map<string, number>();
/** What stands in its place: an empty list of the same kind, for three asks for that later on. While one builds the game it says so when somebody reads a number out of it, where the site would go on with `undefined` */
function none(was: THREE.TypedArray, who: string): THREE.TypedArray {
  GIVEN.set(who, (GIVEN.get(who) ?? 0) + was.byteLength); const empty = new (was.constructor as new (n: number) => THREE.TypedArray)(0); if (!import.meta.env.DEV) return empty;
  return new Proxy(empty, { get(of, key) { if (typeof key === 'string' && /^\d+$/.test(key)) throw new Error(`the page has given this list up once it was on the graphics chip (${who}): nobody can read number ${key} of it. Whoever has to takes it out of src/draw/uploaded.ts's hands`); const v = Reflect.get(of, key, of) as unknown; return typeof v === 'function' && key !== 'constructor' ? (v as () => unknown).bind(of) : v; } });
}
interface Sent { _attributes?: { has(a: object): boolean; get(a: object): { version?: number } } | null }
/** Nobody looks at the points of this one again. What it is made of goes, whoever still holds it. (three asks later on for its kind and its count, and keeps the second as a number of its own) */
export function empties(g: THREE.BufferGeometry, /** its lists may belong to other shapes too */ shared = false, who = g.name || 'a shape'): void { for (const a of [g.index, ...Object.values(g.attributes)] as (THREE.BufferAttribute | null)[]) if (a?.array.length) { const was = a.array; (a as { array: THREE.TypedArray }).array = none(was, who); if (!shared) frees(was, 'upload'); } }
/** The same list by list, for a shape some of whose lists are still written: gives up those of `all` that are on the chip as they are now, and says which are not there yet */
export function gives(renderer: unknown, all: readonly THREE.BufferAttribute[], who = 'a list'): THREE.BufferAttribute[] {
  const on = (renderer as Sent)._attributes; if (!on) return [...all];
  return all.filter((a) => { const was = a.array; if (!was.length) return false; if (!on.has(a) || on.get(a).version !== a.version) return true; (a as { array: THREE.TypedArray }).array = none(was, who); frees(was, 'upload'); return false; });
}
export class Uploaded {
  private waits: THREE.BufferGeometry[] = [];
  constructor(private readonly renderer: unknown) {}
  add(...all: THREE.BufferGeometry[]): void { this.waitsFor(all); }
  /** the same for whatever may have its lists in common with other shapes: those are only let go here */ private readonly common = new WeakSet<THREE.BufferGeometry>(); shares(...all: THREE.BufferGeometry[]): void { for (const g of all) this.common.add(g); this.waitsFor(all); }
  private waitsFor(all: readonly THREE.BufferGeometry[]): void { for (const g of all) { this.waits.push(g); g.addEventListener('dispose', this.gone); } }
  /** Of a shape that is still written: all but the lists named in `keeps` */ private readonly lists = new Map<THREE.BufferGeometry, { all: THREE.BufferAttribute[]; who: string }>();
  allBut(g: THREE.BufferGeometry, keeps: readonly string[], who: string): void { this.lists.set(g, { all: [['index', g.index] as const, ...Object.entries(g.attributes)].flatMap(([name, a]) => (a && !keeps.includes(name) ? [a as THREE.BufferAttribute] : [])), who }); g.addEventListener('dispose', this.gone); }
  /** (what nobody ever saw would wait here for good, with all its corners) */
  private readonly gone = ({ target }: { target: THREE.BufferGeometry }): void => { target.removeEventListener('dispose', this.gone); this.waits = this.waits.filter((g) => g !== target); this.lists.delete(target); };
  /** gives up all that has been sent since; what nobody has seen yet waits on */
  tick(): void {
    const on = (this.renderer as Sent)._attributes; if (!on) return; for (const [g, l] of this.lists) if (!(l.all = gives(this.renderer, l.all, l.who)).length) this.lists.delete(g); if (!this.waits.length) return;
    this.waits = this.waits.filter((g) => {
      const all = [g.index, ...Object.values(g.attributes)].filter((a) => a !== null) as THREE.BufferAttribute[]; if (!all.every((a) => on.has(a) && on.get(a).version === a.version)) return true;
      empties(g, this.common.has(g)); return false;
    });
  }
  /** how many are still to be sent */ get left(): number { return this.waits.length; }
}

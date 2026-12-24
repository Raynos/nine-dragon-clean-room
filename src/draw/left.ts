// Nothing uses this file: what it does the city had already (Loose in src/zone/city/forgets.ts), and this would throw out the spare fighters too. It can go.
// Bodies that were taken out of the scene and are kept for later (a mission's guards, made beforehand) stay on three's list of all it has ever drawn, each with some 14
// entries. A mission that is over never asks for them again, and whoever plays several in one sitting had 2,504 on that list in the eighth and 2,693 in the nineteenth
// (24 December 2026). Here they leave the list: only once it is long, and only those who were away already when a mission ended. The guards who stand ready for the one he plays now stay
// on it, for whoever comes back from outside the list holds a picture up by 20 to 80 ms: three writes him down anew. His shapes stay with the graphics card all the time.
import type * as THREE from 'three/webgpu';

/** from so many on some go, until it is so many again (`SHORT`). The city by itself never had more than 1,797 (steady.ts) */
export const LONG = 1700, SHORT = 1500;
/** pictures from one look at the list to the next: ten seconds */
export const EVERY = 600;
/** so many things leave in one picture */
export const FEW = 6;

interface Entry { readonly object: THREE.Object3D }
export class Left {
  private n = 0; /** who was away at the last look, and those of them whose mission is over */ private away = new Set<THREE.Object3D>(); private past = new Set<THREE.Object3D>(); private readonly goes: THREE.Object3D[] = []; private was: number | null = null;
  /** `over`: how many missions are over */
  constructor(private readonly list: () => Iterable<Entry> & { readonly size: number } | undefined, private readonly over: () => number) {}
  /** once a picture, after it */
  draw(): void {
    for (let i = 0; i < FEW && this.goes.length; i++) { const o = this.goes.pop()!; if (!inScene(o)) (o as unknown as THREE.EventDispatcher<{ dispose: object }>).dispatchEvent({ type: 'dispose' }); }
    if (++this.n % EVERY || this.goes.length) return; const all = this.list(); if (!all) return;
    const now = new Map<THREE.Object3D, number>(); for (const { object } of all) { const n = now.get(object); if (n) now.set(object, n + 1); else if (!inScene(object)) now.set(object, 1); }
    const over = this.over(); if (over !== (this.was ??= over)) { this.was = over; for (const o of this.away) this.past.add(o); } this.away = new Set(now.keys()); for (const o of this.past) if (!now.has(o)) this.past.delete(o);
    if (all.size < LONG) return; let left: number = all.size; for (const o of this.past) { if (left <= SHORT) break; left -= now.get(o)!; this.goes.unshift(o); this.past.delete(o); }
  }
}
/** (a mesh that hangs on nothing at all is one of three's own, for what lies over the whole picture: it is drawn all the time) */
function inScene(o: THREE.Object3D): boolean { if (!o.parent) return true; let top = o; while (top.parent) top = top.parent; return !!(top as THREE.Scene).isScene; }

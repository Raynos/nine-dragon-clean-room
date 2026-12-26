// The dressed walls along the missions' ways (wall.ts), written into the two meshes that hold whatever is near him (near.ts), and what is flat on them into a third: one draw more, however many there are.
// Fine up to NEAR, coarse up to FAR, and beyond that the wall is as bare as it was. The next form is written before the last one goes, so nothing is ever missing for a picture.
import * as THREE from 'three/webgpu';
import { between } from '../core/breath';
import type { Near } from './near';
import { dressing, plans, type Field } from './wall';

/** m from the eye to the field's nearest point */ const NEAR = 9, FAR = 42, KEEPS = 1.12, /** m he goes until it is asked anew */ STEP = 1; /** far from every number of the city and of my other things */ const FIRST = 5_000_000;
const WHITE = new THREE.Vector4(1, 1, 1, 0);
/** what hangs on a wall its district's own lamps shine on gets that light too: the goods' colours are roots of half of it (cloth.ts) */ const brighter = (g: THREE.BufferGeometry, by: number): void => { const a = g.getAttribute('aHue').array as Uint8Array, k = Math.sqrt(by); for (let i = 0; i < a.length; i++) if (i % 4 < 3) a[i] = Math.min(255, a[i]! * k); };
/** the same for papers: what glows itself stays as it is */ const shines = (g: THREE.BufferGeometry, by: number): void => { const a = g.getAttribute('aInk').array as Uint8Array, h = g.getAttribute('aHow').array as Uint8Array; for (let i = 0; i < a.length; i++) if (i % 4 < 3 && !h[i - i % 4]) a[i] = Math.min(255, a[i]! * by); };
interface Wall { f: Field; no: number; at: THREE.Matrix4; /** the form it has now, 0 or 1; -1: none */ is: number; /** the one it should have */ wants: number }

export class Walls {
  private readonly all: Wall[]; private readonly was = new THREE.Vector3(1e9, 0, 0); private works: Promise<void> | null = null; private ended = false; /** walls that found no room */ full = 0; /** a fault between two pictures, said at the next one */ private broke: Error | null = null;
  constructor(private readonly cloth: Near, private readonly solid: Near, private readonly flat: Near, fields: readonly Field[]) {
    this.all = fields.filter((f) => plans(f).length).map((f, i) => { const [x, z] = f.out; return { f, no: FIRST + i * 2, at: new THREE.Matrix4().makeBasis(new THREE.Vector3(z, 0, -x), new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, 0, z)).setPosition(...f.at), is: -1, wants: -1 }; });
  }
  draw(eye: THREE.Vector3): void {
    if (this.broke) throw this.broke; if (eye.distanceToSquared(this.was) < STEP * STEP) return; this.was.copy(eye); let any = false;
    for (const w of this.all) { const { at, out: [nx, nz], wide, high } = w.f, x = eye.x - at[0], z = eye.z - at[2], u = x * nz - z * nx, o = x * nx + z * nz, y = eye.y - at[1], d = Math.hypot(Math.max(0, -u, u - wide), Math.max(0, -y, y - high), o); w.wants = o < 0 ? -1 : d < NEAR * (w.is === 0 ? KEEPS : 1) ? 0 : d < FAR * (w.is >= 0 ? KEEPS : 1) ? 1 : -1; any ||= w.wants !== w.is; }
    if (any) this.works ??= between(this.working()).catch((e: unknown) => { this.broke = e as Error; }).finally(() => { this.works = null; });
  }
  private *working(): Generator<undefined, void> {
    for (let w = this.next(); w; w = this.next()) {
      const to = w.wants, no = w.no + to; if (to >= 0) {
        const { tin, goods, prints } = yield* dressing(w.f, to as 0 | 1); yield; const s = tin.triangles ? tin.build() : null; yield; const c = goods.triangles ? goods.build() : null, f = prints.triangles ? prints.build() : null; yield; if (this.ended) return; const by = w.f.lit ?? 1, dyes = by === 1 ? [WHITE, WHITE] : [new THREE.Vector4(by, by, by, 1e9), WHITE]; if (c && by !== 1) brighter(c, by); if (f && by !== 1) shines(f, by);
        const put = (!s || this.solid.puts(no, s, w.at, dyes)) && (!c || this.cloth.puts(no, c, w.at, dyes)) && (!f || this.flat.puts(no, f, w.at, dyes)); s?.dispose(); c?.dispose(); f?.dispose(); if (!put) { this.gone(no); this.full++; w.wants = w.is; continue; }
      }
      if (w.is >= 0) { this.gone(w.no + w.is); } w.is = to; yield;
    }
  }
  private gone(no: number): void { this.solid.drops(no); this.cloth.drops(no); this.flat.drops(no); }
  /** what goes comes first, for it makes room; then the nearest */
  private next(): Wall | undefined { let best: Wall | undefined; for (const w of this.all) if (w.wants !== w.is && (!best || (w.wants < 0 ? 9 : 1 - w.wants) > (best.wants < 0 ? 9 : 1 - best.wants))) best = w; return best; }
  /** for whoever measures */ get stats(): { walls: number; near: number; far: number; full: number } { return { walls: this.all.length, near: this.all.filter((w) => w.is === 0).length, far: this.all.filter((w) => w.is === 1).length, full: this.full }; }
  end(): void { this.ended = true; }
}

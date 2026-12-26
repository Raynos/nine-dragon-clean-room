// What the stalls, tents, awnings, crates, washing and signs of the city really draw, triangle by triangle, for whoever sets people beside them. Their cloths reach farther than the plain boxes that one bumps into:
// the back cloth of a street stall hangs 0.9 m behind its middle, and its box ends at 0.36 m. The forms come from the painter itself (src/zone/city/painters/things.ts), so a change there is seen here.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three/webgpu';
import now from '../../pages/city/now.json';
import type { Packed } from '../../src/page/city-file';
import { drawnOf } from '../../src/page/drawn';
import { sellsAt } from '../../src/things/lamps';
import { ringThings, type Placed } from '../../src/things/ring';
import { EVERY } from '../../src/zone/city/district';
import { paints, Painted, type Site } from '../../src/zone/city/painted';
import painter, { Things } from '../../src/zone/city/painters/things';
import { undress } from '../../src/zone/city/undress';

type At = { readonly x: number; readonly y: number; readonly z: number };
/** the city's own file, where the tests have it (tools/films.mjs) */ export const FILE = `.vite/films/${now.file.split('/').pop()!}`;
/** m over the floor: a body from its ankles to its head */ const LOW = 0.12, HIGH = 1.8;
/** m, a square of the ground plan; m, no thing reaches farther from its middle */ const SQUARE = 4, REACH = 12;
export interface Close { /** m from the middle of the body to what is drawn, 9 if nothing is near */ m: number; no: number; kind: string }

export class DrawnThings {
  private readonly squares = new Map<string, Placed[]>(); private readonly made = new Map<number, Float32Array>(); private readonly forms = new Map<string, { at: Float32Array; index: ArrayLike<number> }[]>(); private readonly things: Things;
  readonly file: Packed; count = 0;
  private constructor(file: Packed) { this.file = file; const plain = (): THREE.Material => new THREE.MeshBasicMaterial(); this.things = new Things({ scene: new THREE.Scene(), phone: false }, { cloth: plain(), solid: plain(), nearCloth: plain(), nearSolid: plain(), papers: plain() }); }
  static async of(path = FILE): Promise<DrawnThings> {
    const file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed; undress(file, EVERY); const all: Placed[] = [], is = new DrawnThings(file);
    await new Painted({ drawn: file.drawn, palette: file.palette }, drawnOf(file.drawn).solids, { there: () => () => true, again() { /* nobody draws the rest */ } }, [paints({ kinds: [...painter.kinds, 'sign'], opens: () => ({ stands: (_, l) => { all.push(...l); }, near() { /* nor from near by */ } }) })]).opens({} as Site);
    for (const p of [...all, ...ringThings()]) { const k = is.square(p.x, p.z), l = is.squares.get(k); if (l) l.push(p); else is.squares.set(k, [p]); is.count++; } return is;
  }
  private square(x: number, z: number, i = 0, k = 0): string { return `${Math.floor(x / SQUARE) + i},${Math.floor(z / SQUARE) + k}`; }
  /** its near form, corner by corner, where it stands */
  private trianglesOf(p: Placed): Float32Array {
    const had = this.made.get(p.no); if (had) return had; const out: number[] = [], v = new THREE.Vector3(), lays = (at: ArrayLike<number>, index: ArrayLike<number>, by: THREE.Matrix4): void => { for (let i = 0; i < index.length; i++) { v.set(at[index[i]! * 3]!, at[index[i]! * 3 + 1]!, at[index[i]! * 3 + 2]!).applyMatrix4(by); out.push(v.x, v.y, v.z); } };
    if (p.kind === 'sign') { const g = new THREE.BoxGeometry(p.l, p.h, p.w), q = p.rot ? new THREE.Quaternion(p.rot.x, p.rot.y, p.rot.z, p.rot.w) : new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.yaw); lays(g.getAttribute('position').array, g.index!.array, new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(1, 1, 1))); g.dispose(); }
    else {
      const t = this.things as unknown as { puts(p: Placed): void; by: Map<number, { at: THREE.Matrix4 }>; closeOf(p: Placed): Generator<undefined, { cloth: THREE.BufferGeometry | null; solid: THREE.BufferGeometry | null }> }; if (!t.by.has(p.no)) t.puts(p);
      const go = t.closeOf(p); let step = go.next(); while (!step.done) step = go.next(); for (const g of [step.value.cloth, step.value.solid]) if (g) lays(g.getAttribute('position').array, g.index!.array, t.by.get(p.no)!.at);
    }
    const all = new Float32Array(out); this.made.set(p.no, all); return all;
  }
  /** What is drawn nearest to a body that stands here, up to `most` m from its middle */
  nearest(at: At, most = 1.2, but?: (p: Placed) => boolean): Close {
    let best: Close = { m: 9, no: -1, kind: '' };
    for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) for (const p of this.squares.get(this.square(at.x, at.z, i, k)) ?? []) {
      const reach = Math.min(REACH, Math.hypot(p.l, p.w) / 2 + 1.2); if (Math.hypot(p.x - at.x, p.z - at.z) > reach + most || p.y - p.h / 2 - 1 - (p.rot ? p.l / 2 : 0) > at.y + HIGH || p.y + p.h / 2 + 2.4 + (p.rot ? p.l / 2 : 0) < at.y || but?.(p)) continue;
      const m = near(this.trianglesOf(p), at, Math.min(most, best.m)); if (m < best.m) best = { m, no: p.no, kind: p.kind === 'sign' ? 'sign' : `${p.kind}${sellsAt(p.no, p.kind) ? '' : ', shut or no stall'}` };
    }
    return best;
  }
}

/** m, in the ground plan, from there to the nearest of the triangles, only as much of each as lies between ankles and head; `most` if none is nearer */
function near(t: Float32Array, at: At, most: number): number {
  const lo = at.y + LOW, hi = at.y + HIGH; let best = most;
  for (let i = 0; i < t.length; i += 9) {
    const y0 = t[i + 1]!, y1 = t[i + 4]!, y2 = t[i + 7]!; if ((y0 < lo && y1 < lo && y2 < lo) || (y0 > hi && y1 > hi && y2 > hi)) continue;
    const xs = [t[i]!, t[i + 3]!, t[i + 6]!] as const, zs = [t[i + 2]!, t[i + 5]!, t[i + 8]!] as const; if (Math.min(...xs) > at.x + best || Math.max(...xs) < at.x - best || Math.min(...zs) > at.z + best || Math.max(...zs) < at.z - best) continue;
    let poly: [number, number, number][] = [[xs[0], y0, zs[0]], [xs[1], y1, zs[1]], [xs[2], y2, zs[2]]];
    for (const [edge, side] of [[lo, 1], [hi, -1]] as const) { const kept: typeof poly = []; poly.forEach((a, k) => { const b = poly[(k + 1) % poly.length]!, da = (a[1] - edge) * side, db = (b[1] - edge) * side; if (da >= 0) kept.push(a); if (da >= 0 !== db >= 0) { const u = da / (da - db); kept.push([a[0] + (b[0] - a[0]) * u, edge, a[2] + (b[2] - a[2]) * u]); } }); poly = kept; }
    if (!poly.length) continue; let left = 0, right = 0, area = 0;
    poly.forEach((a, k) => { const b = poly[(k + 1) % poly.length]!, ex = b[0] - a[0], ez = b[2] - a[2], long = ex * ex + ez * ez, u = long ? Math.min(1, Math.max(0, ((at.x - a[0]) * ex + (at.z - a[2]) * ez) / long)) : 0, turn = ex * (at.z - a[2]) - ez * (at.x - a[0]); best = Math.min(best, Math.hypot(a[0] + ex * u - at.x, a[2] + ez * u - at.z)); if (turn > 0) left++; else if (turn < 0) right++; area += a[0] * b[2] - b[0] * a[2]; });
    if (Math.abs(area) > 1e-5 && (!left || !right)) return 0;
  }
  return best;
}

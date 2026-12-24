// The things on the plain city's roofs as he sees them from near by (roof-shapes.ts), and the clothes on their lines.
//
//   const near = new RoofNear(skin, rows, { phone });   near.group into the city's scene;   near.draw(eye, dt) once a picture
//
// The plain boxes (roofs.ts) stay where they are and lie inside of these, so there is nothing to hide and nothing he could fall through while it comes in. The things of one
// CELL are one piece in one set of buffers, in the districts' own material: a worker draws it, and at most one comes in in a picture. In at IN metres, out at OUT.
// Whoever flies fast has none made: he would be past it before it came. It throws no shade in the sun's picture; the plain boxes do.
import * as THREE from 'three/webgpu';
import { SharedMeshes } from '../../draw/shared';
import { whole } from '../../look/far/cells';
import { Shape } from '../../look/parts/shape';
import { plain } from '../../look/things/make';
import { roofsDrawn } from './shapes';
import type { RoofRow } from './roofs';

const /** m, a cell along x and z, and upwards */ CELL = 14, FLOOR = 10, IN = 25, OUT = 32, /** triangles of all of it together */ MOST = 80_000, /** m/s */ FAST = 28, /** of its things, so far out they reach */ REACH = 2.5;
interface Cell { id: string; rows: RoofRow[]; low: THREE.Vector3; high: THREE.Vector3; is: 'away' | 'asked' | 'made' | 'in' | 'broken'; made: THREE.BufferGeometry | null; many: number }
export function cellsOf(rows: readonly RoofRow[]): Cell[] {
  const all = new Map<string, Cell>();
  for (const r of rows) { const [, x, y, z] = r, id = [Math.floor(x / CELL), Math.floor(y / FLOOR), Math.floor(z / CELL)].join(' '); let c = all.get(id); if (!c) all.set(id, (c = { id, rows: [], low: new THREE.Vector3(Infinity, Infinity, Infinity), high: new THREE.Vector3(-Infinity, -Infinity, -Infinity), is: 'away', made: null, many: 0 })); c.rows.push(r); c.low.min(new THREE.Vector3(x - REACH, y, z - REACH)); c.high.max(new THREE.Vector3(x + REACH, y + 3, z + REACH)); }
  return [...all.values()];
}
const far = (e: THREE.Vector3, { low, high }: Cell): number => Math.hypot(Math.max(low.x - e.x, 0, e.x - high.x), Math.max(low.y - e.y, 0, e.y - high.y), Math.max(low.z - e.z, 0, e.z - high.z));
export class RoofNear {
  readonly group = new THREE.Group(); private readonly pieces: SharedMeshes; private readonly cells: Cell[]; private readonly was = new THREE.Vector3(Infinity, 0, 0); private pace = 0; private many = 0; private ended = false; private clothes: THREE.BufferGeometry | null = null;
  constructor(skin: THREE.Material, rows: readonly RoofRow[], private readonly o: { phone: boolean; draws?: typeof roofsDrawn }) {
    const part = o.phone ? .4 : 1; this.cells = cellsOf(rows); this.group.name = 'roofs, near'; this.pieces = new SharedMeshes(skin, { name: 'roofs, near', vertices: 170_000 * part, indices: 330_000 * part, pieces: 32 }); this.group.add(this.pieces.group);
    // (one speck that is always there: its buffers and its shader are made while the loading screen still stands before the picture)
    const s = new Shape(); s.box([0, -9, 0], [.01, -8.99, .01], plain([0, 0, 0])); this.takes('speck', whole(s.build()));
  }
  /** `by`: the districts' washing material, once there is anything to wear it */
  async hangs(rows: readonly RoofRow[], by: () => Promise<THREE.Material>): Promise<void> {
    const g = await (this.o.draws ?? roofsDrawn)(rows, 'clothes', this.o.phone); if (this.ended || !g.index?.count) return; const m = new THREE.Mesh(g, await by()); m.name = 'washing on the roofs'; m.matrixAutoUpdate = false; m.receiveShadow = true; this.clothes = g; if (!this.ended) this.group.add(m);
  }
  private takes(id: string, g: THREE.BufferGeometry): void { this.pieces.add(id, g, new THREE.Matrix4()); for (const m of this.pieces.group.children) { m.castShadow = false; m.receiveShadow = true; } }
  private drops(c: Cell): void { if (c.is === 'in') { this.pieces.remove(c.id); this.many -= c.many; } if (c.is !== 'asked') c.is = 'away'; c.made = null; }
  draw(eye: THREE.Vector3, dt: number): void {
    const by = eye.distanceTo(this.was); this.was.copy(eye); if (dt > 0 && Number.isFinite(by)) this.pace += (Math.min(by / dt, 200) - this.pace) * Math.min(1, dt * 6); const k = this.o.phone ? .6 : 1; let best: Cell | null = null, least = Infinity, last: Cell | null = null, most = 0;
    for (const c of this.cells) { if (c.is === 'broken') continue; const d = far(eye, c); if (d > OUT * k) { if (c.is === 'in' || c.is === 'made') this.drops(c); continue; } if (c.is === 'in') { if (d > most) { most = d; last = c; } } else if (d < IN * k && c.is !== 'asked' && d < least) { least = d; best = c; } }
    if (!best) return;
    if (best.is === 'away') { if (this.pace > FAST) return; const c = best; c.is = 'asked'; (this.o.draws ?? roofsDrawn)(c.rows, 'things', this.o.phone).then((g) => { c.made = g; c.many = g.index!.count / 3; c.is = 'made'; }, (e: unknown) => { console.warn('the things on a roof stay plain:', e); c.is = 'broken'; }); return; }
    if (this.many + best.many > MOST * k) { if (last && most > least + 3) this.drops(last); return; }
    this.takes(best.id, best.made!); best.made = null; best.is = 'in'; this.many += best.many;
  }
  /** pieces and triangles that are in, for whoever measures */
  get stats(): { pieces: number; triangles: number } { return { pieces: this.cells.filter((c) => c.is === 'in').length, triangles: this.many }; }
  end(): void { this.ended = true; this.pieces.dispose(); this.clothes?.dispose(); this.group.removeFromParent(); }
}

// What lies about in a place to be found, out of the art catalogue (src/look/catalogue/finds.ts): chests that stand open once they are his, boxes, parcels,
// and beside each viewpoint a telescope that looks where he will look. One mesh for all, made anew when a chest opens. Each stands on the floor that is
// there; where that is not in yet, it is asked again. A telescope needs floor all round and no wall: where it has neither side there is none.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import type { Physics } from '../core/physics';
import { FINDS, bronze, openFinds, type FindsName } from '../look/catalogue/finds';
import { telescope } from '../look/catalogue/telescope';
import { Green } from '../look/green/green';

export interface Lying { id: string; look: FindsName; at: Vec; /** its front (rad): 0 looks along +z */ facing: number }
export interface Post { at: Vec; /** where he looks from there (rad) */ out: number }
interface Stands { x: number; y: number; z: number; turn: number }

/** m: how far beside him the telescope stands, and how far before him (at an edge a little behind him); what it needs round it, its post; his feet from what lies before him */
const SCOPE = { aside: .85, on: [.1, -.35], room: .42, hx: .2, hy: .75 } as const, GAP = .12;
export const awayOf = (look: FindsName, least: number): number => Math.max(least, FINDS[look].size[2]! / 2 + GAP);

/** the floor there, from a little over it; null: none within a step */
const floor = (p: Physics, x: number, y: number, z: number): number | null => { const h = p.below(x, y + .6, z, 1.1); return h && h.ny > .9 ? y + .6 - h.t : null; };
/** where a telescope can stand at that viewpoint, first on his left, where the lens does not look over it; null: nowhere. Undefined: its floor is not in yet */
export function scopeAt(p: Physics, { at, out }: Post, others: readonly Vec[] = []): Stands | null | undefined {
  const under = floor(p, at.x, at.y, at.z); if (under === null) return undefined; const x = Math.sin(out), z = Math.cos(out);
  for (const on of SCOPE.on) for (const side of [-1, 1]) {
    const s = { x: at.x - z * side * SCOPE.aside + x * on, y: under, z: at.z + x * side * SCOPE.aside + z * on };
    const level = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => { const f = floor(p, s.x + a! * SCOPE.room, under, s.z + b! * SCOPE.room); return f !== null && Math.abs(f - under) < .04; });
    const dx = s.x - at.x, dz = s.z - at.z, d = Math.hypot(dx, dz), free = [.3, .9, 1.5].every((up) => !p.cast(at.x, under + up, at.z, dx / d, 0, dz / d, d + SCOPE.room));
    if (level && free && others.every((o) => Math.hypot(o.x - s.x, o.z - s.z) > 1 || Math.abs(o.y - s.y) > 2)) return { ...s, turn: out + Math.PI };
  }
  return null;
}

export class Laid {
  readonly group = new THREE.Group(); triangles = 0;
  private readonly meshes: THREE.Mesh[] = []; private brass: THREE.Material | null = null; private late = 0; private readonly scopes: (Stands | null | undefined)[]; private readonly floors: (number | null)[]; private readonly bodies: ReturnType<Physics['addStatic']>[] = [];
  private constructor(private readonly props: Awaited<ReturnType<typeof openFinds>>, private readonly phys: Physics, private readonly things: readonly Lying[], private readonly posts: readonly Post[], private readonly isOpen: (id: string) => boolean) { this.group.name = 'finds of the catalogue'; this.scopes = posts.map(() => undefined); this.floors = things.map(() => null); this.feels(); this.lays(); }
  /** Nothing of the catalogue in the place: null, and nothing is fetched. (A chest is asked for open as well: only what is named comes, and the first one he opened took all finds of the place with it) */
  static async of(phys: Physics, things: readonly Lying[], posts: readonly Post[], isOpen: (id: string) => boolean): Promise<Laid | null> { return things.length || posts.length ? new Laid(await openFinds(...things.flatMap((q) => (q.look === 'iron-chest' ? [q.look, 'iron-chest-open' as const] : [q.look])), ...(posts.length ? ['telescope' as const] : [])), phys, things, posts, isOpen) : null; }
  /** asks for each floor that was not there yet; whether one has come */
  private feels(): boolean {
    let more = false; this.things.forEach(({ at }, i) => { if (this.floors[i] === null && (this.floors[i] = floor(this.phys, at.x, at.y, at.z)) !== null) more = true; });
    this.posts.forEach((p, i) => {
      if (this.scopes[i] !== undefined) return; const s = this.scopes[i] = scopeAt(this.phys, p, this.things.map((t) => t.at)); if (!s) return; more = true;
      this.bodies.push(this.phys.addStatic([{ x: s.x, y: s.y + SCOPE.hy, z: s.z, hx: SCOPE.hx, hy: SCOPE.hy, hz: SCOPE.hx, floor:'metal' }]));
    }); return more;
  }
  /** makes the mesh from what is known now */
  lays(): void {
    const g = new Green(); this.triangles = 0; const put = (name: FindsName, x: number, y: number, z: number, turn: number): void => g.at([x, y, z], turn * 180 / Math.PI, () => { this.triangles += this.props.put(g, name); });
    this.things.forEach(({ id, look, at, facing }, i) => {
      // (the open chest is .17 m deeper, for its lid leans back: its body stays where it was)
      const open = look === 'iron-chest' && this.isOpen(id), back = open ? .085 : 0; put(open ? 'iron-chest-open' : look, at.x - Math.sin(facing) * back, this.floors[i] ?? at.y, at.z - Math.cos(facing) * back, facing);
    });
    const all = this.triangles, h = new Green();
    for (const s of this.scopes) if (s) h.at([s.x, s.y, s.z], s.turn * 180 / Math.PI, () => { this.triangles += telescope(h, this.props); });
    this.drops(); if (all) this.lies(this.props.mesh(g)); if (this.triangles > all) { const m = new THREE.Mesh(h.build(), this.brass ??= bronze(this.props.picture)); m.name = 'telescopes'; m.castShadow = m.receiveShadow = true; this.lies(m); }
  }
  tick(dt: number): void { if ((this.late += dt) < 1 || this.scopes.every((s) => s !== undefined) && this.floors.every((f) => f !== null)) return; this.late = 0; if (this.feels()) this.lays(); }
  private lies(m: THREE.Mesh): void { this.meshes.push(m); this.group.add(m); }
  private drops(): void { for (const m of this.meshes.splice(0)) { m.removeFromParent(); m.geometry.dispose(); } }
  end(): void { this.drops(); this.brass?.dispose(); this.group.removeFromParent(); for (const b of this.bodies.splice(0)) this.phys.world.removeRigidBody(b); }
}

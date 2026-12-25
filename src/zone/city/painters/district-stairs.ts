// The lane "districts" in the hook (../painted.ts): real steps on the open stairs that the districts draw themselves, all by one function (src/districts/station-road/stair.ts) out of a
// stair.json each. Over their boxes, which stay, it lays worn nosings, stringers, bolts and dirt (src/look/near/stairs.ts): all of it close by him, less farther off, nothing beyond.
// It signs for none of the plain city's parts: those steps are the lane "surfaces'".
//
// The steps of a cube of CELL are one piece, all pieces are one draw (src/draw/one-mesh.ts), in the districts' own material. At most one piece is made in a picture, the nearest first, and
// none for whoever flies fast. A stair's list is fetched when he comes within COMES of it. `?near=no` leaves it out.
import * as THREE from 'three/webgpu';
import { OneMesh } from '../../../draw/one-mesh';
import { Reach } from '../../../draw/reach';
import { whole } from '../../../look/far/cells';
import { side, sidesOf, tread, treads, type Side, type Tread } from '../../../look/near/stairs';
import { spot, steps as even } from '../../../look/near/wear';
import { Shape, type Paint, type V3 } from '../../../look/parts/shape';
import { plain } from '../../../look/things/make';
import { away, CARDS } from '../district';
import { paints, type Painter, type Site } from '../painted';

const /** m */ CELL = 4.5, COMES = 45, /** he has to go so far before it is reckoned anew */ STEP = .25, /** m/s */ FAST = 22;
/** m: in and out of the whole form and of the cheap one; and triangles of all of it together */
const DESK = { fine: [8, 10], less: [25, 28], most: 80_000 } as const, PHONE = { fine: [0, 0], less: [13, 16], most: 24_000 } as const;
type Level = 0 | 1 | 2;
export interface Cube { id: string; at: THREE.Vector3; steps: Tread[]; sides: Side[]; is: Level; many: number; /** triangles of each form, once it was made */ cost?: Partial<Record<1 | 2, number>> }

const IRON: Paint = { scan: 'metal-flaking', tint: [1.5, 1.35, 1.25], wet: .5, grime: .55 };
/** The angle iron on the edge of a step, over the kit's thin one: rust only at both ends, and where feet go, up on one side and down on the other, worn down to the bare steel, brightest on the edge itself.
 *  Bare steel has no scan: it is a smooth metal */
export function bare(s: Shape, t: Tread): void {
  const W = t.w / 2 - .012, up = t.h / 2 + .0065, out = t.l / 2 + .0065, xs = even(-W, W, 8), tracks = t.w > 1.6 ? [-W * .42, W * .42] : [0], feet = (x: number): number => tracks.reduce((q, a) => Math.max(q, spot(x, 0, [a, 0], Math.min(.72, W * .8))), 0), old = (t.no * 7919 % 97) / 97;
  const steel = (k: number, lip: number): Paint => { const q = Math.min(1, Math.max(0, (k - .3) / .6)), m = q * q * (3 - 2 * q) * (.7 + .3 * lip), c = (a: number, b: number): number => a + (b - a) * m; return { scan: 'plain', tint: [c(.13, .172), c(.085, .172), c(.06, .17)], metal: c(.1, .5), wet: c(.35, .55), grime: c(.5, .2) }; };
  s.at([0, 0, 0], t.down > 0 ? 90 : -90, () => {
    // (each piece wears one scan: rust, or steel)
    for (let i = 0; i + 1 < xs.length; i++) {
      const a = xs[i]!, b = xs[i + 1]!, k = feet((a + b) / 2) + (old - .5) * .12, rust = k < .3, by = (x: number, lip: number): Paint => (rust ? IRON : steel(feet(x), lip)), row = (n: V3, y: number, z: number, lip: number): [number, number] => [s.point([a, y, z], n, a + old * 5, z + y, by(a, lip)), s.point([b, y, z], n, b + old * 5, z + y, by(b, lip))];
      const strip = ([p, q]: [number, number], [u, v]: [number, number]): void => { s.tri(p, q, v); s.tri(p, v, u); }, T: V3 = [0, 1, 0], F: V3 = [0, 0, 1], E: V3 = [0, .7071, .7071];
      strip(row(T, up, out - .004, .8), row(T, up, out - .045, .1)); strip(row(E, up - .004, out, 1), row(E, up, out - .004, 1)); strip(row(F, up - .034, out, .1), row(F, up - .004, out, .8));
    }
  });
}

/** the steps of one list by cubes. A box there: x, y, z, length, height, width, degrees, kind; 2 is a step */
export function cubesOf(id: string, boxes: readonly (readonly number[])[]): Cube[] {
  const all = new Map<string, Cube>(), steps = boxes.flatMap(([x, y, z, l, h, w, yaw, kind], no) => (kind === 2 ? [{ no, x: x!, y: y!, z: z!, l: l!, h: h!, w: w!, yaw: yaw! * Math.PI / 180, tint: 0x99907e, surface: 0 }] : []));
  const cubeAt = (at: V3): Cube => { const n = at.map((v) => Math.floor(v / CELL)), key = `${id} ${n.join(' ')}`; let c = all.get(key); if (!c) all.set(key, (c = { id: key, at: new THREE.Vector3(...n.map((v) => (v + .5) * CELL)), steps: [], sides: [], is: 0, many: 0 })); return c; };
  const found = treads(steps); for (const t of found) cubeAt([t.x, t.y, t.z]).steps.push(t); for (const q of sidesOf(found)) cubeAt(q.a).sides.push(q);
  return [...all.values()];
}
export function drawnAt(c: Cube, level: 1 | 2): Shape { const s = new Shape(); for (const t of c.steps) s.at([t.x, t.y, t.z], t.yaw * 180 / Math.PI, () => { tread(s, t, { phone: level === 1, open: true }); if (level === 2) bare(s, t); }); for (const q of c.sides) side(s, q, level === 1); return s; }
/** which form a cube is to have, so far off: it keeps the one it has a little longer, so that nothing flickers at an edge */
export function wants(is: Level, d: number, { fine, less }: { fine: readonly [number, number]; less: readonly [number, number] }): Level { return d < fine[is === 2 ? 1 : 0] ? 2 : d < less[is ? 1 : 0] ? 1 : 0; }

const LISTS = import.meta.glob<{ boxes: number[][] }>('../../../districts/*/stair.json', { import: 'default' }), pathOf = (id: string): string => `../../../districts/${id}/stair.json`;
/** whose list it is, where a district has none of its own */ const LENT: Readonly<Record<string, string>> = { 'temple-stair-low': 'temple-stair' };

class DistrictStairs implements Painter {
  private readonly cubes = new Reach<Cube>(); /** those that have a form */ private readonly shown = new Set<Cube>(); private readonly asked = new Set<string>(); private readonly one: OneMesh; private readonly o: typeof DESK | typeof PHONE; private readonly was = new THREE.Vector3(Infinity, 0, 0); /** where he was when it was last reckoned, and whether something is still to be made */ private readonly looked = new THREE.Vector3(Infinity, 0, 0); private due = true; private pace = 0; private many = 0; private clock = 0;
  /** for the tools */ readonly told = { cubes: 0, fine: 0, less: 0, triangles: 0, slowest: 0, moved: 0, /** how often the cubes were asked, and how many pieces were made */ looks: 0, made: 0, mesh: null as THREE.Object3D | null };
  constructor(private readonly site: Site) {
    this.o = site.phone ? PHONE : DESK; this.one = new OneMesh(site.skin, { vertices: this.o.most * 2, indices: this.o.most * 3, name: 'district stairs, near' }); this.told.mesh = this.one.mesh; site.scene.add(this.one.mesh); (globalThis as { districtStairs?: unknown }).districtStairs = this.told;
    // (one speck that is always there: buffers and shader are made while the cover still lies over the picture)
    const s = new Shape(); s.box([0, -9, 0], [.01, -8.99, .01], plain([0, 0, 0])); this.one.put('speck', whole(s.build()));
  }
  stands(): void { /* (nothing of the plain city's) */ }
  near(): void { /* (nothing of the plain city's) */ }
  private fetches(eye: THREE.Vector3): void {
    for (const c of CARDS) { const id = LENT[c.id] ?? c.id, get = LISTS[pathOf(id)]; if (!get || this.asked.has(id) || away(eye, c.box) > COMES) continue; this.asked.add(id); get().then((list) => { for (const q of cubesOf(id, list.boxes)) this.cubes.add(q); this.due = true; }, (e: unknown) => { console.warn(`the steps of ${id} stay plain:`, e); }); }
  }
  draw(eye: THREE.Vector3, dt: number): void {
    const by = eye.distanceTo(this.was); this.was.copy(eye); if (dt > 0 && Number.isFinite(by)) this.pace += (Math.min(by / dt, 200) - this.pace) * Math.min(1, dt * 6); if ((this.clock -= dt) <= 0) { this.clock = .5; this.fetches(eye); }
    // (whoever stands still, with all of it there, costs nothing: neither the list nor the cubes that stand are asked)
    if (!this.due && eye.distanceToSquared(this.looked) < STEP * STEP) return; this.looked.copy(eye); this.due = false; this.told.looks++;
    let best: Cube | null = null, least = Infinity, to: Level = 0; const h = CELL / 2, { less } = this.o;
    const asks = (c: Cube): void => {
      const d = Math.hypot(Math.max(0, Math.abs(c.at.x - eye.x) - h), Math.max(0, Math.abs(c.at.y - eye.y) - h), Math.max(0, Math.abs(c.at.z - eye.z) - h)), want = wants(c.is, d, this.o); if (want === c.is) return;
      if (!want) { this.one.drop(c.id); this.many -= c.many; c.many = 0; c.is = 0; this.shown.delete(c); return; }
      // (one that did not fit is known by its size, and not made again until there is room for it)
      const cost = c.cost?.[want]; if (cost && this.many - c.many + cost > this.o.most) return; if (d < least) { least = d; best = c; to = want; }
    };
    for (const c of this.shown) asks(c); this.cubes.near(eye, less[0] + CELL, (c) => { if (!c.is) asks(c); });
    if (best) { this.due = true; if (this.pace <= FAST) this.makes(best, to as 1 | 2); }
    let fine = 0; for (const c of this.shown) if (c.is === 2) fine++; Object.assign(this.told, { cubes: this.cubes.size, fine, less: this.shown.size - fine, triangles: this.many, moved: this.one.moved });
  }
  private makes(c: Cube, to: 1 | 2): void {
    const t = performance.now(), s = drawnAt(c, to), many = s.triangles; (c.cost ??= {})[to] = many; this.told.made++; if (this.many - c.many + many > this.o.most) return;
    if (!this.one.put(c.id, whole(s.build()))) { c.cost[to] = Infinity; return; } this.many += many - c.many; c.many = many; c.is = to; this.shown.add(c); this.told.slowest = Math.max(this.told.slowest, performance.now() - t);
  }
  end(): void { this.one.dispose(); this.cubes.clear(); this.shown.clear(); }
}
export default paints({ kinds: [], over: true, opens: (site) => (new URLSearchParams(location.search).get('near') === 'no' ? { stands() { /* nothing */ }, near() { /* nothing */ } } : new DistrictStairs(site)) });

// The lane "surfaces" in the hook (../painted.ts): over the plain city's steps, posts and rails it lays what they lack as boxes, close by him only (src/look/near/stairs.ts). The boxes stay.
//
// What stands in a cube of CELL is one piece in one set of buffers, in the plain city's own material and light (src/look/near/as-plain.ts). They are made one after the other, the nearest first, for PAUSE ms of a picture; whoever flies fast has none made.
// `?near=no` leaves it out, as it does the near material (src/look/near/slot.ts).
import * as THREE from 'three/webgpu';
import { SharedMeshes } from '../../../draw/shared';
import { asPlain } from '../../../look/near/as-plain';
import { ASIDE } from '../../../look/near/wet';
import { postEnds, railCap, side, sidesOf, tread, treads, type Piece } from '../../../look/near/stairs';
import { Shape } from '../../../look/parts/shape';
import { p, plain } from '../../../look/things/make';
import { paints, type Painter, type Part, type Site } from '../painted';

const /** m */ CELL = 4.5, IN = 15, OUT = 20, /** triangles of all of it together */ MOST = 90_000, /** m/s */ FAST = 22, /** ms a picture, for all of it together */ PAUSE = 2, /** m: what lies round him is gathered anew when he has gone so far */ STEP = 4;
interface Cube { id: string; at: THREE.Vector3; draws: ((s: Shape) => void)[]; is: 'away' | 'in'; many: number }
/** One cell of the city: its parts as it was told them, and its cubes once they are laid, which is when he comes near */
interface Cell { parts: readonly Part[]; cubes: Cube[] | null; box: THREE.Box3 }
const Q = new THREE.Quaternion(), UP = new THREE.Vector3(), AT = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), ZERO = new THREE.Matrix4();

/** a stringer's grey-brown iron */ const PLATE = p('metal-shutter', [.62, .5, .42]);
/** what is laid over these parts, each with the place it belongs to */
type Done = { at: THREE.Vector3; draw(s: Shape): void }[];
export function laid(parts: readonly Part[], phone: boolean): Done { const out: Done = []; for (const _ of laying(parts, phone, out)); return out; }
/** the same in goes, each a few ms at most: it stops wherever it may */
export function* laying(parts: readonly Part[], phone: boolean, out: Done): Generator<void> {
  const o = { phone, plain: true, open: true }, all = parts.filter((q) => q.kind === 'step'), add = (q: Piece, draw: (s: Shape) => void): void => { out.push({ at: new THREE.Vector3(q.x, q.y, q.z), draw }); }, lean = (q: Piece): THREE.Quaternion => (q.rot ? new THREE.Quaternion(q.rot.x, q.rot.y, q.rot.z, q.rot.w) : new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), q.yaw));
  const found = treads(all); yield; for (const t of found) add(t, (s) => s.at([t.x, t.y, t.z], t.yaw * 180 / Math.PI, () => tread(s, t, o)));
  yield;
  // (the stringers from corner to corner, so that they close where a stair turns)
  for (const q of sidesOf(found)) out.push({ at: new THREE.Vector3(...q.a), draw: (s) => side(s, q, phone, PLATE) });
  let n = 0; for (const q of parts) {
    if (n++ % 400 === 0) yield;
    // (a post is a bar on end: its own x is what is up)
    if (q.kind === 'rail post' && q.l < 1.7) { const turn = lean(q), up = UP.set(1, 0, 0).applyQuaternion(turn).y; if (Math.abs(up) > .9) { turn.multiply(Q.setFromAxisAngle(Z, up > 0 ? -Math.PI / 2 : Math.PI / 2)); add(q, (s) => s.at([q.x, q.y, q.z], 0, () => postEnds(s, q, o), turn)); } }
    if (q.kind === 'rail' && q.h > .055 && q.h < .09 && q.w < .09 && q.l > .5) { const turn = lean(q); if (Math.abs(UP.set(1, 0, 0).applyQuaternion(turn).y) < .85) add(q, (s) => s.at([q.x, q.y, q.z], 0, () => railCap(s, q, o), turn)); }
  }
}

class Laid implements Painter {
  private readonly pieces: SharedMeshes; private readonly cells = new Map<string, Cell>(); private many = 0; private pace = 0; /** the piece that is being drawn, a few steps in each picture; its shape is closed in one picture, gets its colours in the next and goes to the chip in a third */ private making: { cube: Cube; shape: Shape; next: number; closed: THREE.BufferGeometry | null; built: THREE.BufferGeometry | null } | null = null; private readonly was = new THREE.Vector3(Infinity, 0, 0); private readonly k: number;
  /** for the tools: how much of it there is, and the most time it took of one picture (ms), and at which step */ readonly told = { in: 0, triangles: 0, slowest: 0, at: '', steps: {} as Record<string, number>, group: null as THREE.Object3D | null };
  constructor(private readonly site: Site) {
    this.k = site.phone ? .65 : 1; const part = site.phone ? .4 : 1; this.pieces = new SharedMeshes(site.plain, { name: 'stairs, near', vertices: 190_000 * part, indices: 270_000 * part, pieces: 320 }); this.pieces.group.name = 'stairs, near'; this.told.group = this.pieces.group; site.scene.add(this.pieces.group); (globalThis as { nearStairs?: unknown }).nearStairs = this.told;
    // (one speck that is always there: buffers and shader are made while the cover still lies over the picture)
    const s = new Shape(); s.box([0, -9, 0], [.01, -8.99, .01], plain([0, 0, 0])); this.takes('speck', this.colours(s.build()));
  }
  /** The cubes within reach of where he was last, and the cells there that are not laid yet: in each picture only these are looked at, not all of the city's */
  private round: Cube[] = []; private waits: string[] = []; private readonly from = new THREE.Vector3(Infinity, 0, 0); private readonly inside = new Set<Cube>();
  private gathers(eye: THREE.Vector3): void {
    this.from.copy(eye); this.round = []; this.waits = []; const r = OUT + STEP + CELL;
    for (const [id, c] of this.cells) if (c.box.distanceToPoint(eye) < r) { if (c.cubes) for (const q of c.cubes) { if (q.at.distanceTo(eye) < r + CELL) this.round.push(q); } else this.waits.push(id); }
    /* (what he left behind in a jump goes at once) */ const here = new Set(this.round); for (const c of [...this.inside]) if (!here.has(c)) this.drops(c);
  }
  private takes(id: string, g: THREE.BufferGeometry): void { this.pieces.add(id, g, ZERO); for (const m of this.pieces.group.children) { m.castShadow = false; m.receiveShadow = true; } }
  private colours(g: THREE.BufferGeometry): THREE.BufferGeometry { return asPlain(g, this.site.palette ?? [0x808080]); }
  private drops(c: Cube): void { if (this.making?.cube === c) this.making = null; if (c.is === 'in') { this.pieces.remove(c.id); this.many -= c.many; this.inside.delete(c); } c.is = 'away'; }
  /** Said for every cell of the city at the start, and for all of a district's as it comes or goes: so nothing is reckoned here, and where its stairs are the same as before nothing changes */
  stands(of: string, parts: readonly Part[]): void {
    const was = this.cells.get(of); if (was && was.parts.length === parts.length && was.parts.every((p, i) => p === parts[i])) return;
    if (was?.cubes) for (const c of was.cubes) this.drops(c); this.from.setScalar(Infinity); if (!parts.length) { this.cells.delete(of); return; }
    const box = new THREE.Box3(); for (const p of parts) { const h = Math.hypot(p.l, p.h, p.w) / 2; box.expandByPoint(AT.set(p.x - h, p.y - h, p.z - h)); box.expandByPoint(AT.set(p.x + h, p.y + h, p.z + h)); } this.cells.set(of, { parts, cubes: null, box });
  }
  /** the cell that is being laid, a go in each picture */ private laying: { of: string; cell: Cell; out: Done; goes: Generator<void>; done: boolean } | null = null;
  private lays(since: number): void {
    if (!this.laying) { const of = this.waits.shift()!, cell = this.cells.get(of)!, out: Done = []; this.laying = { of, cell, out, goes: laying(cell.parts, this.site.phone, out), done: false }; }
    const l = this.laying, { of, cell, out } = l; if (!l.done) { do l.done = !!l.goes.next().done; while (!l.done && performance.now() - since < PAUSE / 2); return; } this.laying = null; if (this.cells.get(of) !== cell) return; /* (told anew meanwhile) */
    const cubes = new Map<string, Cube>(); for (const { at, draw } of out) { const n = [at.x, at.y, at.z].map((v) => Math.floor(v / CELL)), id = `${of} ${n.join(' ')}`; let c = cubes.get(id); if (!c) cubes.set(id, (c = { id, at: new THREE.Vector3(...n.map((v) => (v + .5) * CELL)), draws: [], is: 'away', many: 0 })); c.draws.push(draw); }
    cell.cubes = [...cubes.values()]; this.from.setScalar(Infinity);
  }
  near(): void { /* (nearer than any cell of the city: draw() goes by the metre) */ }
  draw(eye: THREE.Vector3, dt: number): void {
    const by = eye.distanceTo(this.was); this.was.copy(eye); if (dt > 0 && Number.isFinite(by)) this.pace += (Math.min(by / dt, 200) - this.pace) * Math.min(1, dt * 6);
    const t = performance.now(); let best: Cube | null = null, least = IN * this.k, inside = 0;
    if (!(eye.distanceTo(this.from) < STEP)) this.gathers(eye);
    for (const c of this.round) { const h = CELL / 2, d = Math.hypot(Math.max(0, Math.abs(c.at.x - eye.x) - h), Math.max(0, Math.abs(c.at.y - eye.y) - h), Math.max(0, Math.abs(c.at.z - eye.z) - h)); if (c.is === 'in') { inside++; if (d > OUT * this.k) this.drops(c); } else if (d < least) { least = d; best = c; } }
    this.told.in = inside; this.told.triangles = this.many; if (this.pace > FAST) return;
    /* (one cell a picture, between two pieces) */ if ((this.waits.length || this.laying) && !this.making) { this.lays(t); this.notes('lays', t); return; }
    if (!this.making && (!best || this.many > MOST * (this.site.phone ? .4 : 1))) return;
    const doing = !this.making ? 'draws' : this.making.built ? 'to the chip' : this.making.closed ? 'colours' : this.making.next >= this.making.cube.draws.length ? 'closes' : 'draws'; this.goesOn((this.making ??= { cube: best!, shape: new Shape(), next: 0, closed: null, built: null }), t); this.notes(doing, t);
  }
  private notes(doing: string, since: number): void { const took = performance.now() - since; this.told.steps[doing] = Math.max(this.told.steps[doing] ?? 0, took); if (took > this.told.slowest) { this.told.slowest = took; this.told.at = doing; } }
  private goesOn(m: NonNullable<Laid['making']>, since: number): void {
    const { cube, shape } = m; if (m.built) { this.takes(cube.id, m.built); cube.is = 'in'; this.inside.add(cube); this.many += cube.many; this.making = null; return; }
    if (m.next >= cube.draws.length) { cube.many = shape.triangles; if (m.closed) m.built = this.colours(m.closed); else if (cube.many) m.closed = shape.build(); else { /* (nothing to see in it) */ this.making = null; for (const c of this.cells.values()) if (c.cubes?.includes(cube)) c.cubes.splice(c.cubes.indexOf(cube), 1); this.from.setScalar(Infinity); } return; }
    do cube.draws[m.next++]!(shape); while (m.next < cube.draws.length && performance.now() - since < PAUSE);
  }
  end(): void { this.site.scene.remove(this.pieces.group); for (const c of [...this.inside]) this.drops(c); this.cells.clear(); this.round = []; this.waits = []; this.laying = null; }
}

export default paints({ kinds: ['step', 'rail', 'rail post'], over: true, opens: (site) => (ASIDE || new URLSearchParams(location.search).get('near') === 'no' ? { stands() { /* nothing */ }, near() { /* nothing */ } } : new Laid(site)) });

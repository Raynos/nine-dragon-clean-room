// Rapier world: fixed bodies of static colliders, one for each building in each 64 m cell, kinematic character capsules, ray and
// shape queries. No renderer, no DOM: the tests run it as it is.
import RAPIER from '@dimforge/rapier3d-compat';
import { M } from '../metrics';
import { freeAt, type CanvasSpan } from './canvas-roof';
import type { CellId } from './space';
import { worldStamp, type StampCollider } from './world-stamp';

export const G_WORLD = 0x0001;
export const G_PLAYER = 0x0002;
export const G_ENEMY = 0x0004;
export const G_DEBRIS = 0x0008;
export const G_PLATFORM = 0x0010;
/** what is only seen, and would hide the hero from a lens behind it (an awning's cloth, a shutter): nothing meets it, and only a camera asks for it */
export const G_VEIL = 0x0020;
/** Fixed camera stops such as a station canopy. These also matter from a moving car. */
export const G_SHELL = 0x0040;
/** unseen, over the rail of a deadly drop: holds the hero on foot, and only from the side with the floor (`edgesFor`) */
export const G_EDGE = 0x0080;
export const groups = (member: number, filter: number) => ((member << 16) | filter) >>> 0;

/** what a step on it sounds like (src/audio/body-sounds.ts). Left out: stone */
export type Floor = 'stone' | 'wood' | 'metal' | 'tile' | 'wet' | 'dirt';
export interface Quat { x: number; y: number; z: number; w: number }
/** a solid box: its middle, its half sizes, and any turn (none: upright) */
export interface BoxCol { x: number; y: number; z: number; hx: number; hy: number; hz: number; rot?: Quat; floor?: Floor; /** tensioned cloth over the support */ canvasSpan?: CanvasSpan; /** not a wall but what stands unseen over a rail at a deadly drop: he on foot is held by it, and nobody and nothing else: no rope, no umbrella, no lens, no shot. On which side of its own z the drop is; from there he comes through */ edge?: 1 | -1; /** not a box but this: eight corners in the box's own frame, x, y and z of each, -x before +x, then y, then z, every side flat and the whole of it bulging (a stone of an arch). The box is still what it fits in */ hull?: readonly number[]; /** drawn from afar, and in nobody's way: a district hides it and draws nothing there */ hollow?: true; /** the building it is part of, which has a body of its own in each cell; none: the cell's */ of?: string; /** the storey of a drawn room it stands in for while that is not in (core/rooms.ts), or the rooms that are cut out of it (zone/city/cut.ts) */ room?: string; /** the other way round: it is there only once that room is open */ since?: true; /** the whole block it is a piece of: the windows on its wall are counted along that, and a district hides both or neither */ was?: Pick<BoxCol, 'x' | 'y' | 'z' | 'hx' | 'hy' | 'hz' | 'rot'> }
/** solid triangles, wound counter-clockwise seen from outside */
export interface TriCol { verts: ArrayLike<number>; idx: ArrayLike<number>; floor?: Floor }
export interface Veil extends BoxCol { fixed?: boolean }
export interface CellGeo { boxes: readonly BoxCol[]; tris?: TriCol; veils?: readonly Veil[] }

/** a turn of `a` radians about one axis */
export const turn = (axis: 'x' | 'y' | 'z', a: number): Quat => ({ x: 0, y: 0, z: 0, w: Math.cos(a / 2), [axis]: Math.sin(a / 2) });

export interface RayHit { t: number; nx: number; ny: number; nz: number; collider: RAPIER.Collider; /** left out: stone */ floor?: Floor; /** loose fraction of cloth over this floor */ canvas?: number }
export interface Capsule { body: RAPIER.RigidBody; collider: RAPIER.Collider; halfH: number; radius: number; /** Rest on the same moving floor across ticks. */ restOnDeck?: boolean }

const rad = (deg: number) => (deg * Math.PI) / 180;
const NO_TURN: Quat = { x: 0, y: 0, z: 0, w: 1 };
/** the body of a building in a cell, or of what one of its rooms opens or shuts */ const SINCE = '+', keyOf = (of: string, room?: string, since?: true): string => (room ? `${of}#${room}${since ? SINCE : ''}` : of);
/** a capsule this much thinner than the body feels its way about, so what the body brushes does not count; and it is lifted this far off the ground */
const THIN = 0.02, LIFT = 0.1, /** under a ceiling lower than this over his head no step is taken (m) */ LOW = 0.1;

/** Told once more what it is already, a solid or a body still counts as changed, and in the next step the library goes through all there are: 0.8 ms with the city's 55,000, in every step in
 *  which a ride said again that its gate is open. Here only what changes is passed on */
let once = false;
function onlyOnce(): void {
  if (once) return; once = true;
  for (const p of [RAPIER.Collider.prototype, RAPIER.RigidBody.prototype] as { setEnabled(on: boolean): void; isEnabled(): boolean }[]) { const was = p.setEnabled; p.setEnabled = function (on) { if (this.isEnabled() !== on) was.call(this, on); }; }
}

/** A solid put on a body that has been off since before the last step is there all the same: the library switches off only those the body has at that moment. So a cell that came in over several
 *  pictures after its rooms had opened kept the uncut wall before them, unseen. Said once more, it goes for all of them */
function keepsOff(bodies: Iterable<RAPIER.RigidBody>): void { for (const b of bodies) if (!b.isEnabled()) { b.setEnabled(true); b.setEnabled(false); } }

// Concurrent init calls can each install a different Wasm instance. Objects
// allocated in the first instance must never be freed through the second.
let ready: ReturnType<typeof RAPIER.init> | undefined;
export class Physics {
  world!: RAPIER.World;
  cc!: RAPIER.KinematicCharacterController;
  /** what is in, a body for each building: '' is the ground and whatever belongs to no building */
  private cells = new Map<CellId, Map<string, RAPIER.RigidBody>>();
  /** storeys of rooms that are in, whose plain blocks are out of the way; and buildings that are gone for good */
  private readonly open = new Set<string>();
  private readonly gone = new Set<string>();
  /** cells that are being put in, a few solids at a time */
  private coming = new Map<CellId, Map<string, RAPIER.RigidBody>>();
  /** bodies of cells that have gone, still to be taken apart */
  private readonly leaving: RAPIER.RigidBody[] = [];
  /** each cell's world stamp, taken when its colliders were first built (project/archive/v1/SAVES.md) */
  private stamps = new Map<CellId, string>();
  private ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  private balls = new Map<number, RAPIER.Ball>();
  /** what is not stone. Rapier hands back the same object for a collider as long as it is in, and nobody has to take it out of here */
  private readonly floors = new WeakMap<RAPIER.Collider, Floor | { floor: Floor; span: CanvasSpan }>();

  /** its engine is there, without a world yet */
  static async ready(): Promise<void> { await (ready ??= RAPIER.init().then(onlyOnce).catch(error => { ready = undefined; throw error; })); }
  static async create(): Promise<Physics> {
    await Physics.ready();
    const p = new Physics();
    p.world = new RAPIER.World({ x: 0, y: -30, z: 0 });
    p.world.timestep = M.tick;
    // Rapier's own step ends by walking every collider in the world to look for pieces of soft bodies. There are none
    // here, the city has thousands of colliders, and what we add and remove ourselves is already on its lists.
    (p.world as unknown as { mapNewSoftBodies: () => void }).mapNewSoftBodies = () => {};
    p.cc = p.world.createCharacterController(M.bodySkin);
    p.cc.enableAutostep(M.stepHeight, M.stepDepth, false);
    p.cc.enableSnapToGround(M.groundSnap);
    p.cc.setMaxSlopeClimbAngle(rad(M.slopeClimb));
    p.cc.setMinSlopeSlideAngle(rad(M.slopeSlide));
    p.cc.setSlideEnabled(true);
    p.cc.setApplyImpulsesToDynamicBodies(true);
    p.cc.setUp({ x: 0, y: 1, z: 0 });
    return p;
  }

  private addBoxes(body: RAPIER.RigidBody, boxes: readonly Veil[], g: number) { for (const b of boxes) this.addBox(body, b, g); }
  private addBox(body: RAPIER.RigidBody, b: Veil, g: number) {
    if (b.hollow) return;
    // (a hull with no body to it comes back as null: then the box it fits in)
    const d = ((b.hull && RAPIER.ColliderDesc.convexHull(new Float32Array(b.hull))) ?? RAPIER.ColliderDesc.cuboid(Math.max(0.02, b.hx), Math.max(0.02, b.hy), Math.max(0.02, b.hz))).setTranslation(b.x, b.y, b.z)
      .setCollisionGroups(b.edge ? groups(G_EDGE, 0xffff) : g === groups(G_VEIL, 0xffff) && b.fixed ? groups(G_SHELL, 0xffff) : g);
    if (b.rot) d.setRotation(b.rot);
    const c = this.world.createCollider(d, body);
    if (b.canvasSpan) this.floors.set(c, { floor: b.floor ?? 'stone', span: b.canvasSpan });
    else this.like(c, b.floor);
    if (b.edge) { this.edgeX = Infinity; const q = b.rot ?? { x: 0, y: 0, z: 0, w: 1 }; this.edges.push({ c, body, x: b.x, z: b.z, nx: 2 * (q.x * q.z + q.w * q.y) * b.edge, nz: (1 - 2 * (q.x * q.x + q.y * q.y)) * b.edge, r: Math.hypot(b.hx, b.hz), half: b.hx, low: b.y - b.hy, top: b.y + b.hy, on: true }); }
  }
  private edges: { c: RAPIER.Collider; body: RAPIER.RigidBody; x: number; z: number; nx: number; nz: number; r: number; half: number; low: number; top: number; on: boolean; /** it was opened with `eases`, and has not closed since */ eases?: boolean }[] = [];
  private readonly nearEdges: (typeof this.edges)[number][] = [];
  private edgeX = Infinity;
  private edgeZ = 0;
  /** so many railings ride along with something, and hold him alone too. Who made them says when (src/one/m1/rails.ts) */ riding = 0;
  /** what holds a hero on foot at `p`: walls, floors and the unseen edges over rails. An edge that has him on the side of its drop lets him in */
  edgesFor(p: { x: number; z: number }): number {
    if (!this.edges.length && !this.riding) return G_WORLD | G_PLATFORM;
    // The exact test below reaches 3 m beyond each rail. Allow another 4 m each way for him to move before we look through the whole city again.
    if (Math.abs(p.x - this.edgeX) > 4 || Math.abs(p.z - this.edgeZ) > 4) {
      this.edgeX = p.x; this.edgeZ = p.z; this.nearEdges.length = 0;
      for (const e of this.edges) {
        if (Math.abs(p.x - e.x) <= e.r + 7 && Math.abs(p.z - e.z) <= e.r + 7) this.nearEdges.push(e);
        else e.eases = false;
      }
    }
    for (const e of this.nearEdges) {
      const x = p.x - e.x, z = p.z - e.z; if (Math.hypot(x, z) > e.r + 3) { e.eases = false; continue; }
      // (one that the roof of mission 1 had opened closes only once he is clear of it: closing on him, it held him fast in the middle of it. All others close at once: on a narrow ledge he is never clear of them, and went over)
      const in_ = -(x * e.nx + z * e.nz), clear = in_ > 0.4 || Math.abs(x * e.nz - z * e.nx) > e.half + 0.35;
      const gap = this.gapAt(e); if (gap?.eases) e.eases = true; const on = !gap && in_ > 0 && (!e.eases || clear); if (on) e.eases = false; if (on !== e.on) { e.on = on; e.c.setCollisionGroups(groups(on ? G_EDGE : 0, 0xffff)); }
    }
    return G_WORLD | G_PLATFORM | G_EDGE;
  }
  private readonly gaps = new Set<{ x: number; y: number; z: number; r: number; eases: boolean }>();
  /** every edge that comes within `r` m of that point, the whole of it, lets him through on foot, until what this gives back is called: for a leap that a story asks for. `eases`: it doesn't close on him afterwards, only once he is clear of it */
  opens({ x, y, z }: { x: number; y: number; z: number }, r: number, eases = false): () => void { const gap = { x, y, z, r, eases }; this.gaps.add(gap); return () => { this.gaps.delete(gap); }; }
  private gapAt(e: (typeof this.edges)[number]): { eases: boolean } | null {
    for (const g of this.gaps) { const x = g.x - e.x, z = g.z - e.z, along = Math.max(0, Math.abs(x * e.nz - z * e.nx) - e.half), up = Math.max(0, e.low - g.y, g.y - e.top); if (Math.hypot(along, x * e.nx + z * e.nz, up) < g.r) return g; }
    return null;
  }
  /** does the way from `a` to a place to stand at `b` lead over such an edge, from its floor to its drop? (Whoever pulls himself up on a wall's top is not moved but put there: no edge would stop him) */
  overEdge(a: { x: number; z: number }, b: { x: number; y: number; z: number }): boolean {
    return this.edges.some((e) => {
      if (this.gapAt(e)) return false;
      const from = (a.x - e.x) * e.nx + (a.z - e.z) * e.nz, to = (b.x - e.x) * e.nx + (b.z - e.z) * e.nz; if (from >= 0 || to < 0 || b.y > e.top || b.y + 1.7 < e.low) return false;
      const k = from / (from - to), x = a.x + (b.x - a.x) * k - e.x, z = a.z + (b.z - a.z) * k - e.z; return Math.abs(x * e.nz - z * e.nx) < e.half;
    });
  }
  /** takes a body out of the world, and its edges out of the list */
  removeBody(body: RAPIER.RigidBody): void {
    const count = this.edges.length;
    this.edges = this.edges.filter((e) => e.body !== body);
    if (this.edges.length !== count) { this.edgeX = Infinity; this.nearEdges.length = 0; }
    this.world.removeRigidBody(body);
  }

  private like(c: RAPIER.Collider, floor?: Floor) { if (floor && floor !== 'stone') this.floors.set(c, floor); }

  /** static geometry on one fixed body of its own */
  addStatic(boxes: readonly BoxCol[], tris?: TriCol): RAPIER.RigidBody {
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    const g = groups(G_WORLD, 0xffff);
    this.addBoxes(body, boxes, g);
    if (tris) this.addTris(body, tris);
    return body;
  }
  /** drawn and not solid: only the lens keeps out of it. For what comes and goes with a district; a place's own are in its cells */
  addVeils(boxes: readonly Veil[]): RAPIER.RigidBody { const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed()); this.addBoxes(body, boxes, groups(G_VEIL, 0xffff)); return body; }
  private addTris(body: RAPIER.RigidBody, tris: TriCol) {
    if (!tris.idx.length) return;
    // without the flag a body trips over the edge between two flat triangles
    const d = RAPIER.ColliderDesc.trimesh(new Float32Array(tris.verts), new Uint32Array(tris.idx), RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES).setCollisionGroups(groups(G_WORLD, 0xffff));
    this.like(this.world.createCollider(d, body), tris.floor);
  }

  /** a moving piece of ground (train car, lift): placed by hand, in the platform group */
  platform(boxes: readonly BoxCol[]): RAPIER.RigidBody {
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -900, 0));
    this.addBoxes(body, boxes, groups(G_PLATFORM, 0xffff)); this.platforms.set(body, boxes);
    return body;
  }
  /** every platform here, with what it is made of */
  readonly platforms = new Map<RAPIER.RigidBody, readonly BoxCol[]>();
  /** what somebody still calls a platform by, from a world this one has taken over from */
  private readonly called = new Map<RAPIER.RigidBody, RAPIER.RigidBody>();
  /** These platforms of another world stand here too, where they stood there. Whoever moves one by its old name moves this one (pages/one/kept.ts: the place stayed, its world is new) */
  carries(from: Physics, which: Iterable<RAPIER.RigidBody>): void {
    for (const old of which) {
      const boxes = from.platforms.get(old); if (!boxes) continue; const now = this.platform(boxes), t = old.translation(); this.movePlatform(now, t.x, t.y, t.z, old.rotation());
      this.called.set(old, now); for (const [name, is] of from.called) if (is === old) this.called.set(name, now);
    }
  }
  /** platforms are placed, not driven: a body with velocity makes the character controller add its own
   *  (late, intermittent) carry on top of ours */
  movePlatform(body: RAPIER.RigidBody, x: number, y: number, z: number, rot: Quat = NO_TURN) {
    body = this.called.get(body) ?? body;
    body.setTranslation({ x, y, z }, false);
    body.setRotation(rot, false);
  }

  addCell(id: CellId, geo: CellGeo) {
    for (const _ of this.addingCell(id, geo, Infinity));
  }
  /** The same, so many solids at a time: it stops after every `step` of them. The cell is there when it has run to its end. A solid takes 3 to 5 millionths of a second to make and as long again in the next step(). */
  *addingCell(id: CellId, geo: CellGeo, step: number): Generator<void> {
    if (this.cells.has(id)) return;
    if (this.coming.has(id)) this.removeCell(id);
    const bodies = new Map<string, RAPIER.RigidBody>(), g = groups(G_WORLD, 0xffff);
    const bodyOf = (of = '', room?: string, since?: true) => { const key = keyOf(of, room, since); let b = bodies.get(key); if (!b) { bodies.set(key, (b = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed()))); if (room && this.open.has(room) === !since) b.setEnabled(false); } return b; };
    this.coming.set(id, bodies);
    let n = 0;
    for (const b of geo.boxes) { if (b.of && this.gone.has(b.of)) continue; this.addBox(bodyOf(b.of, b.room, b.since), b, g); if (++n % step === 0) { keepsOff(bodies.values()); yield; if (this.coming.get(id) !== bodies) return; } }
    // (all the land of a cell is one collider: 2,000 triangles take about 1.6 ms, and cannot be cut up without edges to trip on)
    if (geo.tris) { if (n && step !== Infinity) { yield; if (this.coming.get(id) !== bodies) return; } this.addTris(bodyOf(), geo.tris); }
    bodyOf(); keepsOff(bodies.values());
    this.coming.delete(id);
    this.cells.set(id, bodies);
    // a cell is generated from its id and the seed (never from the hero or the save), so its stamp is the
    // same on every boot of this build and differs the moment a change moves anything solid in it
    if (!this.stamps.has(id)) this.stamps.set(id, this.computeStamp(id)!);
    // (after the stamp, which is of what is solid)
    if (geo.veils?.length) this.addBoxes(bodyOf(), geo.veils, groups(G_VEIL, 0xffff));
  }
  /** `slowly`: it is not there any more, but its bodies go bit by bit, as sweep() is called. For cells far behind */
  removeCell(id: CellId, slowly = false) {
    for (const from of [this.cells, this.coming]) {
      for (const body of from.get(id)?.values() ?? []) if (slowly) this.leaving.push(body); else this.world.removeRigidBody(body);
      from.delete(id);
    }
  }
  /** take apart what removeCell left, so many solids at most: about 0.0015 ms each */
  sweep(most: number) {
    for (let body = this.leaving.at(-1); body && most > 0; body = this.leaving.at(-1)) {
      for (let n = body.numColliders(); n > 0 && most > 0; n--, most--) this.world.removeCollider(body.collider(n - 1), false);
      if (body.numColliders()) return;
      this.leaving.pop(); most--; this.bare(body);
    }
  }
  /** Removes a body that has no solids left. The library's own way looks through every solid there is for some that went with it: in the city that
   *  is 60,000, 10 to 50 ms for each building of a cell that he leaves behind */
  private bare(body: RAPIER.RigidBody): void {
    const { bodies, islands, colliders, softBodies, impulseJoints, multibodyJoints } = this.world, { raw, map } = bodies as unknown as { raw?: { remove(...a: unknown[]): void }; map?: { delete(handle: number): void } };
    if (!raw || !map) { this.world.removeRigidBody(body); return; }
    const { handle } = body; raw.remove(handle, islands.raw, colliders.raw, softBodies.raw, impulseJoints.raw, multibodyJoints.raw); map.delete(handle);
  }
  /** One building's solids, out of every cell that is in, at once: it has fallen, or been taken away. A cell that comes in later comes without it */
  removeBuilding(of: string) {
    this.gone.add(of);
    for (const from of [this.cells, this.coming]) for (const bodies of from.values()) for (const [key, body] of bodies) if (key === of || key.startsWith(`${of}#`)) { this.world.removeRigidBody(body); bodies.delete(key); }
  }
  isGone(of: string): boolean { return this.gone.has(of); }
  /** it stands again: in the cells that come in from now on. addBuilding: in one that is in */
  restoreBuilding(of: string) { this.gone.delete(of); }
  addBuilding(id: CellId, of: string, boxes: readonly BoxCol[]) {
    const bodies = this.cells.get(id); if (!bodies) return;
    for (const b of boxes) if (b.of === of) {
      const key = keyOf(of, b.room, b.since); let body = bodies.get(key);
      if (!body) { bodies.set(key, (body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed()))); if (b.room && this.open.has(b.room) === !b.since) body.setEnabled(false); }
      this.addBox(body, b, groups(G_WORLD, 0xffff));
    }
    keepsOff(bodies.values());
  }
  /** the plain blocks a room's storey stands in for: out of the way while it is in. And what is left of a block that rooms are cut out of (`since`): there from now on */
  openRoom(room: string, open: boolean) {
    if (open) this.open.add(room); else this.open.delete(room);
    for (const from of [this.cells, this.coming]) for (const bodies of from.values()) for (const [key, body] of bodies) if (key.endsWith(`#${room}`)) body.setEnabled(!open); else if (key.endsWith(`#${room}${SINCE}`)) body.setEnabled(open);
  }
  /** is this block not there now? What is drawn asks the same */
  absent(b: BoxCol): boolean { return (!!b.of && this.gone.has(b.of)) || (!!b.room && this.open.has(b.room) === !b.since); }
  /** what is left in the physics of all that was ever put in: for tests and the page's corner */
  get counts(): { cells: number; bodies: number; solids: number; leaving: number } {
    let bodies = 0; for (const c of this.cells.values()) bodies += c.size;
    return { cells: this.cells.size, bodies, solids: this.world.colliders.len(), leaving: this.leaving.length };
  }
  hasCell(id: CellId) { return this.cells.has(id); }
  loadedCells(): CellId[] { return [...this.cells.keys()]; }
  bodiesOf(id: CellId): number[] { return [...this.cells.get(id)?.values() ?? []].map((b) => b.handle); }

  /** The world stamp of a cell, or null before it was first built. A save records the stamp of its cell. */
  stamp(id: CellId): string | null { return this.stamps.get(id) ?? null; }
  /** Hashes the cell's own bodies and nothing else: the hero, foes, rides and gates have bodies of their own. */
  computeStamp(id: CellId): string | null {
    const bodies = this.cells.get(id);
    if (!bodies) return null;
    return worldStamp({ colliders: { forEach(f: (c: StampCollider) => void) { for (const body of bodies.values()) for (let i = 0; i < body.numColliders(); i++) f(body.collider(i)); } } });
  }

  /** Make queries see colliders added since the last step (a zero-length step: nothing moves). Never after
   *  movePlatform: a step of no length loses a moved platform to every query. A real step() finds it. */
  refreshQueries() {
    this.world.timestep = 0;
    this.world.step();
    this.world.timestep = M.tick;
  }

  capsule(x: number, y: number, z: number, halfH: number, radius: number, member: number, filter: number): Capsule {
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y, z));
    const collider = this.world.createCollider(RAPIER.ColliderDesc.capsule(halfH, radius).setCollisionGroups(groups(member, filter)), body);
    return { body, collider, halfH, radius };
  }
  removeCapsule(c: Capsule) {
    this.world.removeRigidBody(c.body);
  }

  private mv = { x: 0, y: 0, z: 0 };
  /** move a kinematic capsule with collide-and-slide. Returns grounded. Result delta in out. */
  move(c: Capsule, dx: number, dy: number, dz: number, out: { x: number; y: number; z: number }, filter = groups(G_PLAYER, G_WORLD | G_PLATFORM)): boolean {
    this.mv.x = dx; this.mv.y = dy; this.mv.z = dz; this.feelAs(c);
    this.cc.computeColliderMovement(c.collider, this.mv, undefined, filter);
    const m = this.cc.computedMovement(), grounded = this.cc.computedGrounded();
    const t = c.body.translation();
    out.x = m.x; out.y = m.y; out.z = m.z;
    // Rapier's snap can push a body pressed into a corner a hand's width through the floor (0.21). So a drop
    // the snap made is held to what a ball inside the feet finds under them.
    if (m.y < Math.min(dy, 0) - 1e-4) {
      const in_ = 0.02, free = this.sweepBall(c.radius - in_, t.x + m.x, t.y - c.halfH, t.z + m.z, 0, -1, 0, in_ - m.y, filter & 0xffff);
      out.y = -Math.min(-m.y, Math.max(0, free - in_));
    }
    const want = Math.hypot(dx, dz), mask = filter & 0xffff, gap = M.bodySkin + THIN;
    let on = grounded, mine = false;
    if (dy === 0 && want > 1e-5) {
      // Something is in the way of a body on the ground. Rapier stops dead, or creeps, where a wall meets ground that leans
      // into it, so the way along the wall is worked out here as well, and the better of the two is taken.
      if ((Math.hypot(out.x - dx, out.z - dz) > want * 0.02 || this.inside(t.x + out.x, t.y + out.y, t.z + out.z, mask)) && this.slide(c, dx, dz, out, mask)) mine = on = true;
      // Running downhill it loses the ground for a tick or two, and a body that is not on the ground cannot jump or turn.
      if (!on) {
        const r = c.radius - THIN, under = this.ballDown(r, t.x + out.x, t.y + out.y - c.halfH, t.z + out.z, M.groundSnap, mask);
        if (under && under.normal1.y >= Math.cos(rad(M.slopeClimb))) { out.y -= Math.max(0, under.time_of_impact - gap / under.normal1.y); on = true; }
      }
    }
    // Come to rest on the edge of a step it may say "in the air" for ever: what stops a fall and can be stood on is ground
    else if (dy < 0 && out.y > dy * 0.5) on = true;
    if (dy === 0 && out.y > 0.08 && this.tooHigh(c, t, out, mask)) { out.x = out.y = out.z = 0; on = true; }
    // It also ends inside a wall now and then, by a hand's width. Then only as far as the wall.
    if (!mine && Math.hypot(out.x, out.z) > 1e-5 && this.inside(t.x + out.x, t.y + out.y, t.z + out.z, mask) && !this.inside(t.x, t.y, t.z, mask)) {
      const l = Math.hypot(out.x, out.z), hit = this.sweepThin(t.x, t.y, t.z, out.x / l, 0, out.z / l, l, mask), n = hit?.normal1,
        k = n ? Math.max(0, hit!.time_of_impact - gap / Math.max(0.1, -(out.x * n.x + out.z * n.z) / l)) / l : 1;
      out.x *= k; out.z *= k;
    }
    // At 252.8 m the controller can snap down 0.003 mm on every tick while
    // its float32 capsule stays at exactly the same height. Do not add that
    // same step to the passenger's double precision feet over and over.
    if (c.restOnDeck && on && want === 0 && dy === 0 && out.y !== 0 && Math.fround(t.y + out.y) === t.y) out.y = 0;
    this.aim(c, out);
    return on && this.held(c.radius, t.x + out.x, t.y + out.y - c.halfH, t.z + out.z, mask);
  }
  /**
   * Along the walls that stop a body on the ground, over the ground as it leans. A little lifted, so that the ground
   * itself is never in the way; along each wall in turn, two at most; and down again. True, with the move in `out`, when
   * it gets on better than what `out` held, or that ended inside a wall.
   */
  private slide(c: Capsule, dx: number, dz: number, out: { x: number; y: number; z: number }, filter: number): boolean {
    const t = c.body.translation(), steep = Math.cos(rad(M.slopeClimb)), gap = M.bodySkin + THIN;
    const floor = this.ballDown(c.radius - THIN, t.x, t.y - c.halfH, t.z, M.groundSnap, filter);
    if (!floor || floor.normal1.y < steep) return false;
    const up = this.sweepThin(t.x, t.y, t.z, 0, 1, 0, LIFT, filter), lift = up ? Math.max(0, up.time_of_impact - 0.01) : LIFT;
    if (lift < 0.02) return false;
    let x = 0, y = lift, z = 0, wx = dx, wz = dz, back = 0, free = 0; const { x: fx, y: fy, z: fz } = floor.normal1;
    for (let i = 0; i < 3; i++) {
      const l = Math.hypot(wx, wz); if (l < 1e-6) break;
      // (as Rapier has it: the speed is over the ground, so a climb is slower seen from above)
      const rise = -(fx * wx + fz * wz) / fy, k = i ? 1 : 1 / Math.hypot(1, rise / l), far = Math.hypot(wx * k, rise * k, wz * k), ux = (wx * k) / far, uy = (rise * k) / far, uz = (wz * k) / far;
      const hit = this.sweepThin(t.x + x, t.y + y, t.z + z, ux, uy, uz, far + 1, filter);
      // how far to where the gap to the wall is the usual one, or, on the way along it, a hair less
      const n = hit?.normal1, h = n ? Math.hypot(n.x, n.z) : 0, into = n ? -(ux * n.x + uy * n.y + uz * n.z) : 0;
      const go = hit && into > 1e-3 ? Math.min(far, Math.max(0, hit.time_of_impact - (i ? gap - 0.003 : gap) / into)) : far;
      x += ux * go; y += uy * go; z += uz * go;
      if (go >= far - 1e-6) { if (!i) free = k; break; }
      if (!n || h < 0.2) break; // a roof or a floor: Rapier's business
      // (Rapier leaves a body nearer to a wall than it likes, and it would creep in: a little way back out)
      const nx = n.x / h, nz = n.z / h, near = Math.min(0.01, Math.max(0, gap - 0.004 - hit!.time_of_impact * into));
      x += nx * near; z += nz * near; back += near * (nx * dx + nz * dz);
      const left = 1 - go / far, ax = wx * k * left, az = wz * k * left, against = ax * nx + az * nz;
      wx = ax - nx * against; wz = az - nz * against;
      if (wx * dx + wz * dz <= 0) break; // the second wall would turn them round: a corner
    }
    if (free) {
      // Nothing in the way after all. Uphill Rapier takes a climb off his step twice, and is left to it. When he gets less than that
      // he is stuck on nothing: nearer to the floor or to a wall than Rapier likes, it lets nobody start, nor go along a wall that he
      // leans on by a degree or two. Then he goes, and what lies beside him, which no sweep ahead can see, holds him off as it should.
      if (out.x * dx + out.z * dz > 0.9 * free * free * (dx * dx + dz * dz) && !this.inside(t.x + out.x, t.y + out.y, t.z + out.z, filter)) return false;
      const l = Math.hypot(dx, dz);
      for (const side of [1, -1]) {
        const sx = (-dz / l) * side, sz = (dx / l) * side, hit = this.sweepThin(t.x + x, t.y + y, t.z + z, sx, 0, sz, gap, filter), n = hit?.normal1, h = n ? Math.hypot(n.x, n.z) : 0;
        if (!n || h < 0.2) continue;
        const off = Math.min(0.01, Math.max(0, gap - 0.003 + hit!.time_of_impact * (sx * n.x + sz * n.z)));
        x += (n.x / h) * off; z += (n.z / h) * off;
      }
    }
    const down = this.sweepThin(t.x + x, t.y + y, t.z + z, 0, -1, 0, lift + M.groundSnap, filter);
    if (!down || down.normal1.y < steep) return false;
    // (as far off the ground as they were: Rapier lets a walker down a hair, and two centimetres more would be a higher step climbed)
    y -= down.time_of_impact - Math.min(gap / down.normal1.y, Math.max(0.025, floor.time_of_impact));
    // Rapier's is kept only when it got clearly farther the way they push: it went up a step
    const mine = x * dx + z * dz - back, theirs = out.x * dx + out.z * dz, all = dx * dx + dz * dz;
    if (!free && theirs > mine + all * 0.1 && !this.inside(t.x + out.x, t.y + out.y, t.z + out.z, filter)) return false;
    // (asked from a little higher: the sweep down has seen to the floor, and right over a slab as long as a street, on a slope, Rapier says "inside" of a body that is not)
    const over = Math.min(0.03, lift); if (this.inside(t.x + x, t.y + y + over, t.z + z, filter) && !this.inside(t.x, t.y + over, t.z, filter)) return false;
    out.x = x; out.y = y; out.z = z;
    return true;
  }
  private readonly near = new RAPIER.Capsule(M.bodyHalfHeight, M.bodyRadius - 0.004);
  private readonly thin = new RAPIER.Capsule(M.bodyHalfHeight, M.bodyRadius - THIN);
  /** the two shapes that feel the way are as tall as this body is now (one that slides under a shutter is low: a tall one would find the floor in him) */
  private feelAs(c: Capsule): void { this.near.halfHeight = this.thin.halfHeight = c.halfH; }
  private inside(x: number, y: number, z: number, filter: number): boolean {
    return !!this.world.intersectionWithShape({ x, y, z }, NO_TURN, this.near, undefined, groups(0xffff, filter));
  }
  private sweepThin(x: number, y: number, z: number, vx: number, vy: number, vz: number, max: number, filter: number): RAPIER.ColliderShapeCastHit | null {
    return this.world.castShape({ x, y, z }, NO_TURN, { x: vx, y: vy, z: vz }, this.thin, 0, max, false, undefined, groups(0xffff, filter));
  }
  /**
   * Rapier says "grounded" of a body pressed flat against a wall or wedged between two, and would hold it there
   * for ever. Ground is what can be stood on: under the feet, or a lip beside them that ends below the hips (the
   * far edge of a jump that only just made it). (x, y, z) is the middle of the feet's round.
   */
  private held(r: number, x: number, y: number, z: number, filter: number): boolean {
    const flat = Math.cos(rad(M.slopeSlide)), up = M.stepHeight;
    const under = this.ballDown(r - 0.02, x, y, z, 0.2, filter);
    if (under && under.normal1.y >= flat) return true;
    // is there a top to it, a hand in from where it touches? (a ray that starts in a wall says 0)
    const topped = (lip: RAPIER.ColliderShapeCastHit | null): boolean => {
      if (!lip) return false;
      const dx = lip.witness1.x - x, dz = lip.witness1.z - z, k = 1 + 0.05 / Math.max(0.01, Math.hypot(dx, dz));
      const top = this.cast(x + dx * k, y + up, z + dz * k, 0, -1, 0, up + r + 0.1, filter);
      return top !== null && top.t > 1e-3 && top.ny >= flat;
    };
    // (the wide ball finds nothing but the wall for somebody on the edge of a stair beside one: the thin one has the edge)
    return topped(this.ballDown(r + M.bodySkin + 0.02, x, y + up, z, up + 0.2, filter)) || topped(under);
  }
  private ballDown(r: number, x: number, y: number, z: number, max: number, filter: number): RAPIER.ColliderShapeCastHit | null {
    return this.world.castShape({ x, y, z }, NO_TURN, { x: 0, y: -1, z: 0 }, this.ball(r), 0, max, false, undefined, groups(0xffff, filter));
  }
  /**
   * Up onto a step the controller refused, for a body on the ground pushing along the unit direction (dx, dz).
   * Its own autostep is a toss-up once the step is taller than the capsule's round foot is deep: half of all
   * 0.4 m steps stop a walker dead. So: straight up, over the step by a body's radius and the least tread (no
   * slope too steep to climb leaves that room), and down onto it. True, with the move in `out`, when it is there.
   * Under a low ceiling only as high as it lets him, and over the step by so much less: a stair under the next floor's slab
   * has a hand's width less over his head than the highest step wants, and his step is a third of that. And whoever stands
   * a little inside a rail is put beside it first: every look from in there says "in the way" at once.
   */
  stepUp(c: Capsule, dx: number, dz: number, out: { x: number; y: number; z: number }, filter = G_WORLD | G_PLATFORM): boolean {
    const at = c.body.translation(), most = M.stepHeight + M.bodySkin; this.feelAs(c);
    const off = this.beside(at, filter); if (!off) return false;
    const t = { x: at.x + off.x, y: at.y, z: at.z + off.z }, roof = this.sweepThin(t.x, t.y, t.z, 0, 1, 0, most, filter), lift = roof ? roof.time_of_impact - 0.01 : most;
    if (lift < LOW) return false;
    const room = (M.bodyRadius + M.stepDepth) * (lift / most);
    const wall = this.sweepThin(t.x, t.y + lift, t.z, dx, 0, dz, room, filter);
    if (wall) {
      // held against a wall beside the stair: up along the wall, then
      const n = wall.normal1, h = Math.hypot(n.x, n.z); if (h < 0.7) return false;
      const by = (dx * n.x + dz * n.z) / h, ax = dx - (n.x / h) * by, az = dz - (n.z / h) * by, l = Math.hypot(ax, az);
      if (l < 0.3) return false;
      dx = ax / l; dz = az / l;
      if (this.sweepThin(t.x, t.y + lift, t.z, dx, 0, dz, room, filter)) return false;
    }
    const x = dx * M.stepDepth, z = dz * M.stepDepth;
    // (the thin capsule's foot is 2 cm up inside the real one)
    // (at a corner the look ahead can slip by: then he hangs in the thing already, and nothing lies under him that he could step on)
    const down = this.sweepThin(t.x + x, t.y + lift, t.z + z, 0, -1, 0, lift, filter)?.time_of_impact ?? lift; if (down < 0.002) return false;
    const rise = lift - down + THIN; if (rise < 0.05) return false;
    const to = { x: off.x + x, y: rise, z: off.z + z }; if (this.tooHigh(c, at, to, filter)) return false;
    out.x = to.x; out.y = to.y; out.z = to.z;
    this.aim(c, out);
    return true;
  }
  /**
   * Would he stand on something higher than a step? His foot is round: at a corner, or in the gap between two posts, it finds hold on
   * an edge up to 0.3 m above its lowest point, so he came up less than a step and rested on a thing twice as high; the next step
   * took him onto it. What counts is how high the thing is that carries him, seen from where his feet were.
   */
  private tooHigh(c: Capsule, from: { x: number; y: number; z: number }, by: { x: number; y: number; z: number }, filter: number): boolean {
    const x = from.x + by.x, y = from.y + by.y - c.halfH, z = from.z + by.z, feet = from.y - c.halfH - c.radius, up = M.stepHeight;
    // (nothing right under him: then it is an edge beside him that he hangs on, and the wide ball of held() finds it)
    const under = this.ballDown(c.radius - THIN, x, y, z, 0.15, filter) ?? this.ballDown(c.radius + M.bodySkin + 0.02, x, y + up, z, up + 0.2, filter);
    return !!under && (under.time_of_impact < 1e-4 ? by.y > up : under.witness1.y - feet > up + 0.05);
  }
  /** how far he has to be moved, level, to stand beside a wall or a rail and not a little in it: mostly not at all. Null: there is no such place near */
  private beside(p: { x: number; y: number; z: number }, filter: number): { x: number; z: number } | null {
    let x = 0, z = 0;
    for (let i = 0; i < 6; i++) {
      const hit = this.sweepThin(p.x + x, p.y, p.z + z, 0, 1, 0, 0.01, filter), n = hit?.normal1, h = n ? Math.hypot(n.x, n.z) : 0;
      if (!n || hit!.time_of_impact > 1e-4 || h < 0.7) return { x, z };
      x += (n.x / h) * THIN; z += (n.z / h) * THIN;
    }
    return null;
  }
  /** where the capsule is by the next step, from where it is now (move() does this itself) */
  private aim(c: Capsule, by: { x: number; y: number; z: number }) {
    const t = c.body.translation();
    c.body.setNextKinematicTranslation({ x: t.x + by.x, y: t.y + by.y, z: t.z + by.z });
  }
  teleport(c: Capsule, x: number, y: number, z: number) {
    c.body.setTranslation({ x, y, z }, true);
    c.body.setNextKinematicTranslation({ x, y, z });
    // or the next move would start from the old place: a collider follows its body only when told, or at a step
    this.world.propagateModifiedBodyPositionsToColliders();
  }

  /** ray against world (and optionally other groups). dir must be normalised. */
  cast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, filter = G_WORLD | G_PLATFORM, exclude?: RAPIER.Collider): RayHit | null {
    this.ray.origin.x = ox; this.ray.origin.y = oy; this.ray.origin.z = oz;
    this.ray.dir.x = dx; this.ray.dir.y = dy; this.ray.dir.z = dz;
    const hit = this.world.castRayAndGetNormal(this.ray, max, true, undefined, groups(0xffff, filter), exclude);
    if (!hit) return null;
    const floor = this.floors.get(hit.collider), at = { t: hit.timeOfImpact, nx: hit.normal.x, ny: hit.normal.y, nz: hit.normal.z, collider: hit.collider };
    if (typeof floor === 'object') return { ...at, floor: floor.floor, canvas: freeAt(floor.span, ox + dx*at.t, oz + dz*at.t) };
    return floor ? { ...at, floor } : at;
  }

  /**
   * What is straight under a point, for points that stand on round numbers. Rapier counts in 32 bits: 200 m out, two
   * boxes that touch can end up a hair apart, and a ray down the line between them falls through the floor. So it looks
   * a hair to both sides as well: a higher floor on both is a seam, or the edge between two steps, and the lower of them
   * is what he stands on; on one alone it is the edge of something.
   */
  below(x: number, y: number, z: number, max: number): RayHit | null {
    const h = this.cast(x, y, z, 0, -1, 0, max), a = this.cast(x + 0.003, y, z + 0.002, 0, -1, 0, max);
    if (!a || (h && a.t > h.t - 0.01)) return h;
    const b = this.cast(x - 0.003, y, z - 0.002, 0, -1, 0, max);
    if (!b) return h;
    const low = a.t > b.t ? a : b;
    return !h || low.t < h.t ? low : h;
  }

  /** does a ball here touch something solid? (A sweep that starts inside a wall and goes out of it finds nothing.) */
  holds(r: number, p: { x: number; y: number; z: number }, filter = G_WORLD | G_PLATFORM): boolean { return !!this.world.intersectionWithShape(p, NO_TURN, this.ball(r), undefined, groups(0xffff, filter)); }
  private ball(r: number): RAPIER.Ball {
    let b = this.balls.get(r);
    if (!b) this.balls.set(r, (b = new RAPIER.Ball(r)));
    return b;
  }
  /**
   * How far a ball can travel from (ox, oy, oz) along a unit direction before it touches something solid, at
   * most `max`. Unlike a ray it has a size, so what it clears the lens clears too. A ball that starts
   * touching may leave; one pushed deeper in goes nowhere.
   */
  sweepBall(radius: number, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, filter = G_WORLD | G_PLATFORM): number {
    if (max <= 0) return 0;
    const ball = this.ball(radius);
    const hit = this.world.castShape({ x: ox, y: oy, z: oz }, NO_TURN, { x: dx, y: dy, z: dz }, ball, 0, max, false, undefined, groups(0xffff, filter));
    return hit ? Math.min(max, hit.time_of_impact) : max;
  }

  step() {
    this.world.step();
  }
}

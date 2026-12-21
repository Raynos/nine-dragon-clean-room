// Rapier world: one fixed body of static colliders per 64 m cell, kinematic character capsules, ray and
// shape queries. No renderer, no DOM: the tests run it as it is.
import RAPIER from '@dimforge/rapier3d-compat';
import { M } from '../metrics';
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
export const groups = (member: number, filter: number) => ((member << 16) | filter) >>> 0;

export interface Quat { x: number; y: number; z: number; w: number }
/** a solid box: its middle, its half sizes, and any turn (none: upright) */
export interface BoxCol { x: number; y: number; z: number; hx: number; hy: number; hz: number; rot?: Quat }
/** solid triangles, wound counter-clockwise seen from outside */
export interface TriCol { verts: ArrayLike<number>; idx: ArrayLike<number> }
export interface Veil extends BoxCol { fixed?: boolean }
export interface CellGeo { boxes: readonly BoxCol[]; tris?: TriCol; veils?: readonly Veil[] }

/** a turn of `a` radians about one axis */
export const turn = (axis: 'x' | 'y' | 'z', a: number): Quat => ({ x: 0, y: 0, z: 0, w: Math.cos(a / 2), [axis]: Math.sin(a / 2) });

export interface RayHit { t: number; nx: number; ny: number; nz: number; collider: RAPIER.Collider }
export interface Capsule { body: RAPIER.RigidBody; collider: RAPIER.Collider; halfH: number; radius: number }

const rad = (deg: number) => (deg * Math.PI) / 180;
const NO_TURN: Quat = { x: 0, y: 0, z: 0, w: 1 };

// Concurrent init calls can each install a different Wasm instance. Objects
// allocated in the first instance must never be freed through the second.
let ready: ReturnType<typeof RAPIER.init> | undefined;
export class Physics {
  world!: RAPIER.World;
  cc!: RAPIER.KinematicCharacterController;
  private cells = new Map<CellId, RAPIER.RigidBody>();
  /** each cell's world stamp, taken when its colliders were first built (project/archive/v1/SAVES.md) */
  private stamps = new Map<CellId, string>();
  private ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  private balls = new Map<number, RAPIER.Ball>();

  static async create(): Promise<Physics> {
    await (ready ??= RAPIER.init().catch(error => { ready = undefined; throw error; }));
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

  private addBoxes(body: RAPIER.RigidBody, boxes: readonly Veil[], g: number) {
    for (const b of boxes) {
      const d = RAPIER.ColliderDesc.cuboid(Math.max(0.02, b.hx), Math.max(0.02, b.hy), Math.max(0.02, b.hz)).setTranslation(b.x, b.y, b.z)
        .setCollisionGroups(g === groups(G_VEIL, 0xffff) && b.fixed ? groups(G_SHELL, 0xffff) : g);
      if (b.rot) d.setRotation(b.rot);
      this.world.createCollider(d, body);
    }
  }

  /** static geometry on one fixed body of its own */
  addStatic(boxes: readonly BoxCol[], tris?: TriCol): RAPIER.RigidBody {
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    const g = groups(G_WORLD, 0xffff);
    this.addBoxes(body, boxes, g);
    if (tris && tris.idx.length) {
      // without the flag a body trips over the edge between two flat triangles
      const d = RAPIER.ColliderDesc.trimesh(new Float32Array(tris.verts), new Uint32Array(tris.idx), RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES).setCollisionGroups(g);
      this.world.createCollider(d, body);
    }
    return body;
  }

  /** a moving piece of ground (train car, lift): placed by hand, in the platform group */
  platform(boxes: readonly BoxCol[]): RAPIER.RigidBody {
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -900, 0));
    this.addBoxes(body, boxes, groups(G_PLATFORM, 0xffff));
    return body;
  }
  /** platforms are placed, not driven: a body with velocity makes the character controller add its own
   *  (late, intermittent) carry on top of ours */
  movePlatform(body: RAPIER.RigidBody, x: number, y: number, z: number, rot: Quat = NO_TURN) {
    body.setTranslation({ x, y, z }, false);
    body.setRotation(rot, false);
  }

  addCell(id: CellId, geo: CellGeo) {
    if (this.cells.has(id)) return;
    const body = this.addStatic(geo.boxes, geo.tris);
    this.cells.set(id, body);
    // a cell is generated from its id and the seed (never from the hero or the save), so its stamp is the
    // same on every boot of this build and differs the moment a change moves anything solid in it
    if (!this.stamps.has(id)) this.stamps.set(id, this.computeStamp(id)!);
    // (after the stamp, which is of what is solid)
    if (geo.veils?.length) this.addBoxes(body, geo.veils, groups(G_VEIL, 0xffff));
  }
  removeCell(id: CellId) {
    const body = this.cells.get(id);
    if (!body) return;
    this.world.removeRigidBody(body);
    this.cells.delete(id);
  }
  hasCell(id: CellId) { return this.cells.has(id); }
  loadedCells(): CellId[] { return [...this.cells.keys()]; }

  /** The world stamp of a cell, or null before it was first built. A save records the stamp of its cell. */
  stamp(id: CellId): string | null { return this.stamps.get(id) ?? null; }
  /** Hashes the cell's own body and nothing else: the hero, foes, rides and gates have bodies of their own. */
  computeStamp(id: CellId): string | null {
    const body = this.cells.get(id);
    if (!body) return null;
    return worldStamp({ colliders: { forEach(f: (c: StampCollider) => void) { for (let i = 0; i < body.numColliders(); i++) f(body.collider(i)); } } });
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
    this.mv.x = dx; this.mv.y = dy; this.mv.z = dz;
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
    this.aim(c, out);
    return grounded && this.held(c.radius, t.x + out.x, t.y + out.y - c.halfH, t.z + out.z, filter & 0xffff);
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
    const lip = this.ballDown(r + M.bodySkin + 0.02, x, y + up, z, up + 0.2, filter);
    if (!lip) return false;
    // is there a top to it, a hand in from where it touches? (a ray that starts in a wall says 0)
    const dx = lip.witness1.x - x, dz = lip.witness1.z - z, k = 1 + 0.05 / Math.max(0.01, Math.hypot(dx, dz));
    const top = this.cast(x + dx * k, y + up, z + dz * k, 0, -1, 0, up + r + 0.1, filter);
    return top !== null && top.t > 1e-3 && top.ny >= flat;
  }
  private ballDown(r: number, x: number, y: number, z: number, max: number, filter: number): RAPIER.ColliderShapeCastHit | null {
    return this.world.castShape({ x, y, z }, NO_TURN, { x: 0, y: -1, z: 0 }, this.ball(r), 0, max, false, undefined, groups(0xffff, filter));
  }
  /**
   * Up onto a step the controller refused, for a body on the ground pushing along the unit direction (dx, dz).
   * Its own autostep is a toss-up once the step is taller than the capsule's round foot is deep: half of all
   * 0.4 m steps stop a walker dead. So: straight up, over the step by a body's radius and the least tread (no
   * slope too steep to climb leaves that room), and down onto it. True, with the move in `out`, when it is there.
   */
  stepUp(c: Capsule, dx: number, dz: number, out: { x: number; y: number; z: number }, filter = G_WORLD | G_PLATFORM): boolean {
    const t = c.body.translation(), g = groups(0xffff, filter), lift = M.stepHeight + M.bodySkin;
    // a hair thin, so the walls it brushes do not count
    this.thin ??= new RAPIER.Capsule(M.bodyHalfHeight, M.bodyRadius - 0.02);
    const free = (x: number, y: number, z: number, vx: number, vy: number, vz: number, max: number) =>
      this.world.castShape({ x, y, z }, NO_TURN, { x: vx, y: vy, z: vz }, this.thin!, 0, max, false, undefined, g)?.time_of_impact ?? max;
    if (free(t.x, t.y, t.z, 0, 1, 0, lift) < lift) return false;
    const room = M.bodyRadius + M.stepDepth;
    if (free(t.x, t.y + lift, t.z, dx, 0, dz, room) < room) return false;
    const x = dx * M.stepDepth, z = dz * M.stepDepth;
    // (the thin capsule's foot is 2 cm up inside the real one)
    const rise = lift - free(t.x + x, t.y + lift, t.z + z, 0, -1, 0, lift) + 0.02;
    if (rise < 0.05) return false;
    out.x = x; out.y = rise; out.z = z;
    this.aim(c, out);
    return true;
  }
  private thin: RAPIER.Capsule | null = null;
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
    return { t: hit.timeOfImpact, nx: hit.normal.x, ny: hit.normal.y, nz: hit.normal.z, collider: hit.collider };
  }

  /**
   * What is straight under a point, for points that stand on round numbers. Rapier counts in 32 bits: 200 m out, two
   * boxes that touch can end up a hair apart, and a ray down the line between them falls through the floor. So it looks
   * a hair to both sides as well: the same, higher floor on both is a seam; on one alone it is the edge of something.
   */
  below(x: number, y: number, z: number, max: number): RayHit | null {
    const h = this.cast(x, y, z, 0, -1, 0, max), a = this.cast(x + 0.003, y, z + 0.002, 0, -1, 0, max);
    if (!a || (h && a.t > h.t - 0.01)) return h;
    const b = this.cast(x - 0.003, y, z - 0.002, 0, -1, 0, max);
    return b && Math.abs(a.t - b.t) < 0.01 ? a : h;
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

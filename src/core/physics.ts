// Rapier world: static level colliders, kinematic character capsules, ray / shape queries.
import RAPIER from '@dimforge/rapier3d-compat';
import type { LevelBuild, BoxCol, TriCol } from '../world/ctx';
import { worldStamp, type StampCollider } from './world-stamp';

export const G_WORLD = 0x0001;
export const G_PLAYER = 0x0002;
export const G_ENEMY = 0x0004;
export const G_DEBRIS = 0x0008;
export const G_PLATFORM = 0x0010;
export const groups = (member: number, filter: number) => ((member << 16) | filter) >>> 0;

export interface RayHit { t: number; nx: number; ny: number; nz: number; collider: RAPIER.Collider; }
export interface Capsule { body: RAPIER.RigidBody; collider: RAPIER.Collider; halfH: number; radius: number; }

export class Physics {
  world!: RAPIER.World;
  cc!: RAPIER.KinematicCharacterController;
  private levelBodies = new Map<number, RAPIER.RigidBody>();
  /** the shafts and wells every level shares (addBase) */
  private baseBody: RAPIER.RigidBody | null = null;
  /** each city level's world stamp, taken when its colliders were first built (docs/SAVES.md) */
  private stamps = new Map<number, string>();
  private ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  R = RAPIER;

  static async create(): Promise<Physics> {
    await RAPIER.init();
    const p = new Physics();
    p.world = new RAPIER.World({ x: 0, y: -30, z: 0 });
    p.world.timestep = 1 / 60;
    p.cc = p.world.createCharacterController(0.03);
    p.cc.enableAutostep(0.5, 0.15, false);
    p.cc.enableSnapToGround(0.35);
    p.cc.setMaxSlopeClimbAngle((52 * Math.PI) / 180);
    p.cc.setMinSlopeSlideAngle((62 * Math.PI) / 180);
    p.cc.setSlideEnabled(true);
    p.cc.setApplyImpulsesToDynamicBodies(true);
    p.cc.setUp({ x: 0, y: 1, z: 0 });
    return p;
  }

  /** static geometry: boxes + one trimesh, attached to a single fixed body */
  addStatic(boxes: BoxCol[], tris?: TriCol): RAPIER.RigidBody {
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    const g = groups(G_WORLD, 0xffff);
    for (const b of boxes) {
      const d = RAPIER.ColliderDesc.cuboid(Math.max(0.02, b.hx), Math.max(0.02, b.hy), Math.max(0.02, b.hz)).setTranslation(b.x, b.y, b.z).setCollisionGroups(g);
      if (b.rotY) d.setRotation({ x: 0, y: Math.sin(b.rotY / 2), z: 0, w: Math.cos(b.rotY / 2) });
      this.world.createCollider(d, body);
    }
    if (tris && tris.idx.length) {
      const d = RAPIER.ColliderDesc.trimesh(new Float32Array(tris.verts), new Uint32Array(tris.idx)).setCollisionGroups(g);
      this.world.createCollider(d, body);
    }
    return body;
  }

  /** a moving piece of ground (train car, lift): kinematic, in the platform group */
  platform(boxes: BoxCol[]): RAPIER.RigidBody {
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -900, 0));
    const g = groups(G_PLATFORM, 0xffff);
    for (const b of boxes) {
      const d = RAPIER.ColliderDesc.cuboid(Math.max(0.02, b.hx), Math.max(0.02, b.hy), Math.max(0.02, b.hz)).setTranslation(b.x, b.y, b.z).setCollisionGroups(g);
      if (b.rotY) d.setRotation({ x: 0, y: Math.sin(b.rotY / 2), z: 0, w: Math.cos(b.rotY / 2) });
      this.world.createCollider(d, body);
    }
    return body;
  }
  /** platforms are placed, not driven: a body with velocity makes the character controller add its own
   *  (late, intermittent) carry on top of ours */
  movePlatform(body: RAPIER.RigidBody, x: number, y: number, z: number, yaw: number, _snap = false) {
    body.setTranslation({ x, y, z }, false);
    body.setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, false);
  }

  /** the geometry shared by every level (the shafts): part of every level's stamp */
  addBase(boxes: BoxCol[], tris?: TriCol): RAPIER.RigidBody {
    this.baseBody = this.addStatic(boxes, tris);
    return this.baseBody;
  }

  addLevel(b: LevelBuild) {
    if (this.levelBodies.has(b.level)) return;
    const body = this.addStatic(b.colliders, b.tris);
    this.levelBodies.set(b.level, body);
    // The level is generated from its number alone (never from the hero or the save), so its stamp is
    // the same on every boot of this build and differs the moment a remaster moves anything solid.
    if (!this.stamps.has(b.level)) this.stamps.set(b.level, this.computeStamp(b.level)!);
  }
  /** The world stamp of a city level (its colliders plus the shared shafts), or null before it was built. */
  stamp(level: number): string | null {
    return this.stamps.get(level) ?? null;
  }
  /**
   * Hashes the level's own fixed body and the shared shafts, nothing else: the Courier, mobs, rides
   * (fixed bodies moved by hand) and quest gates live on bodies of their own and never enter it.
   */
  computeStamp(level: number): string | null {
    const body = this.levelBodies.get(level);
    if (!body) return null;
    const bodies = [this.baseBody, body];
    const colliders = {
      forEach(f: (c: StampCollider) => void) {
        for (const b of bodies) if (b) for (let i = 0; i < b.numColliders(); i++) f(b.collider(i));
      },
    };
    return worldStamp({ colliders });
  }
  /** Make queries see colliders added since the last step (a zero-length step: nothing moves). */
  refreshQueries() {
    const dt = this.world.timestep;
    this.world.timestep = 0;
    this.world.step();
    this.world.timestep = dt;
  }
  removeLevel(level: number) {
    const body = this.levelBodies.get(level);
    if (!body) return;
    this.world.removeRigidBody(body);
    this.levelBodies.delete(level);
  }
  hasLevel(level: number) {
    return this.levelBodies.has(level);
  }
  loadedLevels(): number[] {
    return [...this.levelBodies.keys()];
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
    const m = this.cc.computedMovement();
    out.x = m.x; out.y = m.y; out.z = m.z;
    const t = c.body.translation();
    c.body.setNextKinematicTranslation({ x: t.x + m.x, y: t.y + m.y, z: t.z + m.z });
    return this.cc.computedGrounded();
  }
  teleport(c: Capsule, x: number, y: number, z: number) {
    c.body.setTranslation({ x, y, z }, true);
    c.body.setNextKinematicTranslation({ x, y, z });
  }

  /** ray against world (and optionally other groups). dir must be normalised. */
  cast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, filter = G_WORLD | G_PLATFORM, exclude?: RAPIER.Collider): RayHit | null {
    this.ray.origin.x = ox; this.ray.origin.y = oy; this.ray.origin.z = oz;
    this.ray.dir.x = dx; this.ray.dir.y = dy; this.ray.dir.z = dz;
    const hit = this.world.castRayAndGetNormal(this.ray, max, true, undefined, groups(0xffff, filter), exclude);
    if (!hit) return null;
    return { t: hit.timeOfImpact, nx: hit.normal.x, ny: hit.normal.y, nz: hit.normal.z, collider: hit.collider };
  }

  step() {
    this.world.step();
  }
}

// Puts a person together: skeleton, body, clothes, materials, cloth and the
// animator, behind create() and update().
import * as THREE from 'three/webgpu';
import { Geo } from './geo';
import { buildRig, sockets as socketSpecs, type Rig } from './skeleton';
import { makeBody, buildTorso, buildLimb, buildHand, type Body } from './body';
import { resolveParams, TIERS, type BodyParams, type FaceParams, type Tier } from './params';
import { MAT } from './geo';
import { ss } from './rng';
import { ClothGeo, ClothGPU } from './cloth';
import { ClothSim, type Capsule, type Frame } from './clothsim';
import { heroMaterial, type HeroUniforms } from './materials';
import { COURIER_OUTFIT, SWORD, bracers, boots, coatUpper, hat, sashBelt, scabbard, scarf, skirt, sleeves, swordGeo, trousers, type Outfit, type Wardrobe } from './garments';

export interface HeroParts { skin: THREE.SkinnedMesh; gear: THREE.SkinnedMesh | null }

const _s = new THREE.Vector3(), _q = new THREE.Quaternion();

export class Hero {
  readonly group = new THREE.Group();
  readonly bones: THREE.Bone[] = [];
  readonly skeleton: THREE.Skeleton;
  readonly sockets: Record<string, THREE.Object3D> = {};
  readonly meshes: THREE.Object3D[] = [];
  triangles = 0;
  readonly sim = new ClothSim();
  readonly sheets: { slot: number; patch: number }[] = [];
  readonly uniforms: HeroUniforms[] = [];
  clothGPU: ClothGPU | null = null;
  clothRows: number[] = [];
  sword: THREE.Mesh | null = null;
  wind = new THREE.Vector3();
  private caps: { cap: Capsule; a: THREE.Bone; b: THREE.Bone }[] = [];
  private frames = new Map<number, Frame>();
  private lastPos = new THREE.Vector3(1e9, 0, 0);

  constructor(readonly rig: Rig, readonly body: Body, readonly tier: Tier) {
    for (let i = 0; i < rig.names.length; i++) {
      const b = new THREE.Bone();
      b.name = rig.names[i];
      b.position.copy(rig.localPos[i]); b.quaternion.copy(rig.localQ[i]);
      this.bones.push(b);
      if (rig.parent[i] >= 0) this.bones[rig.parent[i]].add(b); else this.group.add(b);
    }
    this.group.updateMatrixWorld(true);
    this.skeleton = new THREE.Skeleton(this.bones);
    for (const [name, s] of Object.entries(socketSpecs(rig))) {
      const o = new THREE.Object3D();
      o.name = 'socket:' + name; o.position.copy(s.pos); o.quaternion.copy(s.q);
      this.bones[rig.id[s.bone]].add(o);
      this.sockets[name] = o;
    }
  }

  /** Where the sword hangs: in the scabbard or in the right hand. */
  setWeapon(where: 'sheathed' | 'drawn') {
    if (!this.sword) return;
    const s = this.body.s;
    if (where === 'drawn') { this.sockets.gripR.add(this.sword); this.sword.position.set(0, 0, 0); this.sword.quaternion.identity(); }
    else { this.sockets.sheath.add(this.sword); this.sword.position.set(0, -SWORD.guard * s - 0.004, 0); this.sword.quaternion.identity(); }
  }

  private cap(a: string, b: string, r: number, group: number) {
    const A = this.bones[this.rig.id[a]], Bn = this.bones[this.rig.id[b]];
    const cap: Capsule = { a: new THREE.Vector3(), b: new THREE.Vector3(), r, group };
    this.caps.push({ cap, a: A, b: Bn }); this.sim.caps.push(cap);
  }

  /** Advance one frame. */
  update(dt: number, floorY = -1e9) {
    const s = this.body.s;
    if (!this.caps.length && this.sim.patches.length) {
      for (const sd of ['L', 'R']) { this.cap('thigh' + sd, 'shin' + sd, 0.092 * s, 1); this.cap('shin' + sd, 'foot' + sd, 0.066 * s, 1); }
      this.cap('hips', 'spine', 0.15 * s, 2); this.cap('spine', 'neck', 0.135 * s, 2); this.cap('hips', 'hips', 0.17 * s, 2);
      for (const sd of ['L', 'R']) this.cap('thigh' + sd, 'shin' + sd, 0.11 * s, 2);
    }
    this.group.updateMatrixWorld(true);
    for (const c of this.caps) { c.cap.a.setFromMatrixPosition(c.a.matrixWorld); c.cap.b.setFromMatrixPosition(c.b.matrixWorld); }
    if (!this.sim.patches.length || !this.clothGPU) return;
    const jumped = this.lastPos.distanceToSquared(this.group.position) > 4;
    this.lastPos.copy(this.group.position);
    this.sim.update(dt, (bone) => {
      let f = this.frames.get(bone);
      if (!f) { f = { pos: new THREE.Vector3(), q: new THREE.Quaternion() }; this.frames.set(bone, f); }
      this.bones[bone].matrixWorld.decompose(f.pos, f.q, _s);
      // the cloth rides the bone's turn away from rest, not its rest frame
      f.q.multiply(_q.copy(this.rig.restQ[bone]).invert());
      return f;
    }, this.wind, floorY, jumped);
    _q.copy(this.group.quaternion).invert();
    for (const sh of this.sheets) this.clothGPU.write(this.sim.patches[sh.patch], this.clothRowOf(sh.slot), this.group.position, _q);
  }
  private clothRowOf(slot: number) { return this.clothRows[slot]; }

  addSkinned(geo: Geo, material: THREE.Material, name: string): THREE.SkinnedMesh {
    const mesh = new THREE.SkinnedMesh(geo.toGeometry(), material);
    mesh.name = name;
    mesh.bind(this.skeleton, new THREE.Matrix4());
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.group.add(mesh);
    this.meshes.push(mesh);
    this.triangles += geo.tris;
    return mesh;
  }
}

export interface CreateOptions { bare?: boolean; outfit?: Outfit }

/** A stand-in head until head.ts lands: skull and neck as one tube. */
function blockHead(g: Geo, B: Body) {
  const M = B.rig.m, hk = M.hk, id = B.rig.id, m0 = g.mark(), rings: any[] = [];
  const ys = [-0.16, -0.1, -0.06, -0.04, -0.01, 0.03, 0.07, 0.11, 0.14, 0.158, 0.166];
  const rx = [0.058, 0.056, 0.058, 0.066, 0.072, 0.075, 0.077, 0.072, 0.056, 0.034, 0.01];
  const rz = [0.058, 0.056, 0.07, 0.085, 0.092, 0.097, 0.1, 0.094, 0.074, 0.045, 0.012];
  ys.forEach((y, i) => rings.push({ c: new THREE.Vector3(0, M.headY + y * hk, (y < -0.05 ? -0.02 : 0.008) * hk), q: new THREE.Quaternion(), rx: rx[i] * hk, rz: rz[i] * hk, v: y }));
  g.tube(rings, 20, { mat: MAT.skin, skin: (_r, _i, _a, p, o) => { const t = ss(M.headY - 0.07 * hk, M.headY - 0.01 * hk, p.y); o.add(id.neck, 1 - t).add(id.head, t); },
    col: (_r, _i, _a, o) => { o[0] = B.skinTone[0]; o[1] = B.skinTone[1]; o[2] = B.skinTone[2]; }, cap1: true });
  g.smooth(m0);
}

export function create(params: Partial<Omit<BodyParams, 'face'>> & { face?: Partial<FaceParams> } = {}, seed = 1, tier: Tier = 'hero', opts: CreateOptions = {}): Hero {
  const p = resolveParams(params, seed), T = TIERS[tier];
  const out = opts.outfit ?? COURIER_OUTFIT;
  const rig = buildRig(p, opts.bare ? 0 : out.boots.sole, T.fingers);
  const body = makeBody(rig, p, T.q);
  const hero = new Hero(rig, body, tier);
  const skin = new Geo(), gear = new Geo(), cloth = new ClothGeo();
  const W: Wardrobe = { B: body, gear, cloth, sim: hero.sim, sheets: hero.sheets, out };
  blockHead(skin, body);
  for (const sd of ['L', 'R'] as const) buildHand(skin, body, sd);
  if (opts.bare) {
    buildTorso(skin, body);
    for (const sd of ['L', 'R'] as const) { buildLimb(skin, body, 'arm', sd, 0, 2); buildLimb(skin, body, 'leg', sd, 0, 2); }
  } else {
    for (const sd of ['L', 'R'] as const) buildLimb(skin, body, 'arm', sd, Math.min(1.8, out.coat.sleeve - 0.1), 2);
    trousers(W); boots(W); coatUpper(W); sleeves(W);
    if (out.bracers) bracers(W);
    sashBelt(W); skirt(W);
    if (out.scarf) scarf(W);
    if (out.hat) hat(W);
    if (out.sword) {
      const sp = socketSpecs(rig).sheath, hb = rig.id.hips;
      scabbard(W, sp.pos.clone().applyQuaternion(rig.restQ[hb]).add(rig.restPos[hb]), rig.restQ[hb].clone().multiply(sp.q));
    }
  }
  const mats = heroMaterial({});
  hero.uniforms.push(mats.uniforms);
  hero.addSkinned(skin, mats.material, 'skin');
  if (gear.tris) hero.addSkinned(gear, mats.material, 'gear');
  if (cloth.tris) {
    hero.clothGPU = new ClothGPU(cloth.cols, cloth.rows);
    hero.clothRows = cloth.row0;
    const cm = heroMaterial({ cloth: hero.clothGPU });
    hero.uniforms.push(cm.uniforms);
    const mesh = new THREE.Mesh(cloth.toGeometry(), cm.material);
    mesh.name = 'cloth'; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    hero.group.add(mesh); hero.meshes.push(mesh); hero.triangles += cloth.tris;
  }
  if (out.sword && !opts.bare) {
    const sg = swordGeo(body.s);
    const sm = new THREE.Mesh(sg.toGeometry(), mats.material);
    sm.name = 'sword'; sm.castShadow = true;
    hero.sword = sm; hero.triangles += sg.tris; hero.meshes.push(sm);
    hero.setWeapon('sheathed');
  }
  hero.update(0);
  return hero;
}

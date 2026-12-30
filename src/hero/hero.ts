// Puts a person together: skeleton, body, clothes, materials, cloth and the
// animator, behind create() and update().
import { ROOM, onceDrawn, seldomMoved } from './sight';
import { hairUnder } from './cuts';
import * as THREE from 'three/webgpu';
import { atOnce } from '../core/breath';
import { roadKit } from './road-kit';
import { seatedGrip } from './jian';
import { Geo, MAT } from './geo';
import { layHand } from './hand-print';
import { buildRig, sockets as socketSpecs, type Rig } from './skeleton';
import { BARE_TONE, BODY_TINT, makeBody, buildTorso, buildLimb, buildHand, type Body } from './body';
import { resolveParams, TIERS, type BodyParams, type FaceParams, type Tier } from './params';
import { bareArm, bareLeg } from './bare';
import { bareChest } from './chest';
import { ClothGeo, ClothGPU } from './cloth';
import { ClothSim, type Capsule, type Frame } from './clothsim';
import { tableOf } from '../faces/few';
import { movesOf } from '../faces/own';
import { heroMaterial, shadeMaterial, type HeroUniforms } from './materials';
import { Animator } from './anim/animator';
import { SASH } from './anim/stow';
import { idleState, type GroundProbe, type HeroState } from './state';
import { UmbrellaFrame } from './umbrella';
import { buildHead, MORPHS, type HeadMarks, type HeadWorn } from './head';
import { faceTexture } from './facetex';
import { gangWork } from './gang';
import { mask } from './opera';
import { tradePieces } from './trades';
import { COURIER_OUTFIT, besideJacket, bracers, boots, coatUpper, hat, hood, sashBelt, scabbard, scarf, skirt, sleeves, swordGeo, trousers, type Outfit, type Wardrobe } from './garments';

const _s = new THREE.Vector3(), _q = new THREE.Quaternion();
type Deck = { x: number; y: number; z: number; yaw: number };

/** The names create() gives its sockets. */
export type SocketName = 'gripR' | 'gripL' | 'hook' | 'sheath' | 'back' | 'head';

/** m a unit of slope: how far over the treads of a stair he rides on their edges */ const RIDES = 0.25;
let turns = 0;
export class Hero {
  /** Add this to the scene. update() places and turns it. */
  readonly group = new THREE.Group();
  readonly bones: THREE.Bone[] = [];
  readonly skeleton: THREE.Skeleton;
  /** Attachment points that ride the bones: parent weapons, the hook line or effects to them. */
  readonly sockets = {} as Record<SocketName, THREE.Object3D>;
  readonly meshes: THREE.Object3D[] = [];
  /** First-person cuts of the courier's indexed gear. Looking down,
   * show the whole coat and skirt, stopping short of the scarf. */
  cuffs = 0;
  coat = 0;
  skirt = 0;
  /** The shell and its eye lamps occupy a suffix of the same indexed draw. */
  mask: { geometry: THREE.BufferGeometry; start: number } | null = null;
  wearMask(on: boolean): void {
    if (this.mask) this.mask.geometry.setDrawRange(0, on ? Infinity : this.mask.start);
  }
  /** Half-open vertex ranges for the pieces that can be dyed while worn. */
  readonly costume: { part: 'boots' | 'coat' | 'bracers' | 'hat' | 'scabbard'; mesh: 'gear' | 'skin' | 'cloth'; first: number; end: number }[] = [];
  /** the shape of the straw hat he wears: brim.ts cuts it */ brim: Outfit['hat'] = null;
  triangles = 0;
  readonly sim = new ClothSim();
  readonly sheets: { slot: number; patch: number }[] = [];
  readonly uniforms: HeroUniforms[] = [];
  clothGPU: ClothGPU | null = null;
  clothRows: number[] = [];
  private laid = false;
  sword: THREE.Mesh | null = null;
  umbrella: (THREE.Mesh & { frame: UmbrellaFrame }) | null = null;
  /** The head mesh; its morphTargetInfluences are the face (MORPHS order). */
  head: THREE.SkinnedMesh | null = null;
  /** Resting lip seam in the head bone's frame. Fitted faces provide
   * their own measurement when they replace the sculpted head. */
  lip?: THREE.Vector3;
  mouth(out = new THREE.Vector3()): THREE.Vector3 {
    const { marks, rig } = this;
    if (this.lip) out.copy(this.lip);
    else out.set(0, marks?.yM ?? -.0185, marks?.zL ?? .0995).multiplyScalar(rig.m.hk);
    return out.applyMatrix4(this.bones[rig.id.head].matrixWorld);
  }
  readonly anim: Animator;
  /** Ground height under a world point; set it once, or leave null for flat ground at the feet. */
  ground: GroundProbe | null = null;
  readonly wind = new THREE.Vector3();
  /** round his hips, in the group's space: with this out of the picture nothing of him is drawn (sight.ts) */
  readonly ball = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), ROOM);
  /** CPU milliseconds the last update took. */
  lastMs = 0;
  /** A light of its own over all of it (r, g, b, as bright as wanted): a hit's flash, the glow of a blow that is coming. Black is none. */
  readonly lit = new THREE.Color(0, 0, 0);
  /** How hard the lights it wears flare, 0 (their steady glow) to 1: a visor, the moment before a blow. */
  readonly neon = { value: 0 };
  /** how far it has gone out of the picture (fade) */
  readonly gone = { value: 0 };
  private armedShown: boolean | null = null;
  /** A short-lived offer to a visitor. Work, the umbrella and authored
   * gestures always take priority over an outstretched empty hand. */
  idleHand?: NonNullable<HeroState['contact']> & {
    /** Stow or draw on the free hand. Null keeps the blade in its sheath. */
    sword?: { name:'sheathe' | 'draw'; t:number } | null;
  };
  private rest = idleState();
  private st: HeroState = idleState();
  /** For the renderer, at the same instant as the current bones. */
  get grounded(): boolean { return this.st.grounded; }
  /** he is on a lift: his height is the lift's, and only the rest of the step onto it is still softened. (All of it softened, he hung a hand's breadth over its floor all the way down) */ lifted = false;
  private visY = NaN; private wasY = 0; private lower = 0;
  private caps: { cap: Capsule; a: THREE.Bone; b: THREE.Bone; offA?: THREE.Vector3; offB?: THREE.Vector3 }[] = [];
  private frames = new Map<number, Frame>();
  private lastPos = new THREE.Vector3(1e9, 0, 0);

  constructor(readonly rig: Rig, readonly body: Body, readonly tier: Tier, seed = 1, readonly marks: HeadMarks | null = null) {
    for (let i = 0; i < rig.names.length; i++) {
      const b = new THREE.Bone();
      b.name = rig.names[i];
      b.position.copy(rig.localPos[i]); b.quaternion.copy(rig.localQ[i]);
      this.bones.push(b);
      if (rig.parent[i] >= 0) this.bones[rig.parent[i]].add(b); else this.group.add(b);
    }
    this.group.updateMatrixWorld(true);
    this.skeleton = new THREE.Skeleton(this.bones);
    const specs = socketSpecs(rig);
    for (const [name, s] of Object.entries(specs)) {
      const o = new THREE.Object3D();
      o.name = 'socket:' + name; o.position.copy(s.pos); o.quaternion.copy(s.q);
      this.bones[rig.id[s.bone]].add(o);
      this.sockets[name as SocketName] = o;
    }
    this.anim = new Animator(rig, specs, seed, marks?.lidClose ?? 0.8); this.ball.radius = ROOM * Math.max(1, body.s);
  }

  /** Where the sword hangs: in the scabbard or in the right hand. update() calls this from the state. */
  setWeapon(where: 'sheathed' | 'drawn') {
    if (!this.sword) return;
    const s = this.body.s;
    if (where === 'drawn') { this.sockets.gripR.add(this.sword); this.sword.position.set(0, 0, 0); }
    else { this.sockets.sheath.add(this.sword); this.sword.position.set(0, seatedGrip(s), 0); }
    // The jian has two edges. Seat it with the one his knuckles face
    // toward his body so the grip keeps its roll as it changes sockets.
    if (where === 'sheathed') this.sword.quaternion.set(0, 1, 0, 0);
    else this.sword.quaternion.identity();
  }

  /** A capsule between two bones, or between two points given in person space at rest that ride on those bones. */
  private cap(a: string, b: string, r: number, group: number, atA?: THREE.Vector3, atB?: THREE.Vector3) {
    const cap: Capsule = { a: new THREE.Vector3(), b: new THREE.Vector3(), r, group };
    const ia = this.rig.id[a], ib = this.rig.id[b];
    const local = (p: THREE.Vector3 | undefined, i: number) => p && p.clone().sub(this.rig.restPos[i]).applyQuaternion(this.rig.restQ[i].clone().invert());
    this.caps.push({ cap, a: this.bones[ia], b: this.bones[ib], offA: local(atA, ia), offB: local(atB, ib) }); this.sim.caps.push(cap);
  }

  /**
   * Out of the picture and back, 0 (here) to 1 (gone): the body goes dark and thins out where it lies or stands, at its own
   * size. Past the half of it it throws no shadow. Hide the group yourself at 1.
   */
  fade(k: number) {
    const was = this.gone.value;
    if (k === was) return;
    this.gone.value = k;
    if ((k > 0.02) !== (was > 0.02) || (k > 0.5) !== (was > 0.5)) for (const m of this.meshes) {
      if (m.name === 'eyeShade') m.visible = k <= 0.02; else if (this.shadows) m.castShadow = k <= 0.5;
    }
  }
  /** Carry the stair filter with both feet. Deck motion must not look like a step. */
  carried(from: Deck, to: Deck) {
    this.visY += to.y - from.y;
    this.anim.carried(from, to);
  }
  /** it throws shadows at all (set false by whoever takes them away for good) */
  shadows = true;
  /** How he carries himself between blows from now on (`HeroState.stance`), for whoever does not draw him; null: as ever */
  carries(stance: string | null): void { this.st.stance = stance; }
  /**
   * Advance one frame: place the body where `state` says, animate it, move its cloth.
   * Call once a frame with the frame's dt. With no state it idles where it stands.
   */
  /** moves only in some pictures (standing.ts `idle`): his clothes then take one step and do not make up for what was left out, which would cost as much as before */
  calm = false; /** s since his limbs last moved, and the count of pictures (each begins with another, so that not all move in the same) */ private owed = 0; private turn = turns++;
  update(dt: number, state: HeroState | null = null) {
    const t0 = performance.now(), left = state ?? this.rest;
    // (far off or out of the picture he only goes on, and his limbs follow a little later. A blow, a shove and a load are never left out)
    this.owed += dt; if (this.laid && !left.blow && !left.contact && !left.load && !left.clip) { const every = seldomMoved(left.pos, this.group.parent?.matrixWorld); if (every > 1 && ++this.turn % every) { this.group.position.set(left.pos.x, left.carried ? left.pos.y : Number.isNaN(this.visY) ? left.pos.y : this.visY, left.pos.z); this.group.rotation.set(0, left.facing, 0); this.lastMs = 0; return; } }
    const calm = this.calm || this.owed > dt * 1.5; dt = Math.min(0.15, this.owed); this.owed = 0;
    const s = this.body.s, src = state ?? this.rest, st = this.st;
    // stairs arrive as jumps in height; the eye gets a ramp
    if (this.lifted) this.visY += src.pos.y - this.wasY; this.wasY = src.pos.y;
    // A planned drop has a measured instant of contact. Running the
    // stair ramp over it leaves the boots hovering through the impact.
    const alighting = (st.mode === 'glide' && src.grounded) || this.anim.landsFromJump(src);
    this.visY = Number.isNaN(this.visY) || !src.grounded || src.carried || alighting || src.landsIn !== undefined || Math.abs(src.pos.y - this.visY) > 0.6 ? src.pos.y : this.visY + (src.pos.y - this.visY) * (1 - Math.exp(-16 * dt));
    // (down a stair that ramp trails a hand's length over him, and his round body rides on the edges, another hand over the treads: his legs did not reach them)
    // (only while he goes: once he stands, the hips see to it)
    // The ramp above trails a body in steady descent by dt/(exp(k·dt)−1)
    // seconds. Using the continuous 1/k here put his hips 7 cm lower
    // than intended when the picture rate dropped to thirty.
    const down = src.grounded ? Math.max(0, -(this.ground?.rise?.() ?? 0)) : 0, goes = Math.hypot(src.vel.x, src.vel.z);
    const lag = down && dt > 0 ? dt / Math.expm1(16 * dt) : 1 / 16;
    const low = down * (Math.min(6, goes) * lag + RIDES * Math.min(1, goes));
    this.lower += (low - this.lower) * (1 - Math.exp(-12 * dt));
    Object.assign(st, src); st.pos = { x: src.pos.x, y: this.visY - this.lower, z: src.pos.z };
    st.floorIn = src.floorIn;
    st.breathing = src.breathing;
    // A wall measured along the sword belongs to that pose and facing.
    // Reusing it at a counter pushes an empty palm off the dish.
    st.elbowRoom = src.elbowRoom;
    // (what is left out of a state stays as it last was; these are for now only)
    // The rack authors two-handed constraints only while wielding a pole.
    // Letting the last one persist overrides later attacks and speaking hands.
    st.action = src.action;
    st.pole = src.pole; st.clip = src.clip ?? null; st.contact = src.contact; st.opponent = src.opponent; st.load = src.load ?? null; st.landsIn = src.landsIn;
    st.speak = src.speak ?? 0; st.listen = src.listen ?? 0; st.stare = src.stare ?? 0; st.blow = src.blow ?? null;
    if (this.idleHand && this.anim.closing < 0 && !alighting && !this.lifted && st.grounded && st.mode === 'move'
      && !st.contact && !st.pole && !st.action && !st.clip && !st.blow && !st.load && !st.carry && !st.rope && !st.tied && !st.stance) {
      if (st.armed && this.idleHand.sword !== undefined) {
        st.action = this.idleHand.sword;
        st.armed = false;
        // A low rail can stop a sword, but his open palm clears it.
        // This is a copy of the state. The next strike still uses the rail.
        st.elbowRoom = undefined;
      }
      if (this.idleHand.weight > 0) st.contact = this.idleHand;
    }
    this.group.position.set(st.pos.x, st.pos.y, st.pos.z);
    this.group.rotation.set(0, st.facing, 0);
    this.anim.update(dt, st, this.ground);
    const S = this.anim.S;
    for (let i = 0; i < this.bones.length; i++) this.bones[i].quaternion.copy(S.localQ[i]);
    this.bones[0].position.copy(S.hipsPos); this.ball.center.copy(S.hipsPos);
    if (this.head?.morphTargetInfluences) { const w = this.anim.face.weights, inf = this.head.morphTargetInfluences; for (let i = 0; i < w.length; i++) inf[i] = w[i]; }
    if (this.armedShown !== this.anim.swordInHand) { this.armedShown = this.anim.swordInHand; this.setWeapon(this.armedShown ? 'drawn' : 'sheathed'); }
    if (this.umbrella) {
      const { umbrella: u, closing, hooked } = this.anim, m = this.umbrella;
      const hand = closing >= 0 ? closing < SASH.transfer ? 'gripR' : closing < SASH.hooked ? 'gripL' : null
        : u > .02 || this.anim.divingGrip ? 'gripR' : null;
      const on = hand ? this.sockets[hand] : this.bones[this.rig.id.hips];
      if ((hooked || hand) && m.parent !== on) {
        on.add(m);
        if (hand) {
          m.position.set(0,hand === 'gripL' ? SASH.grip*s : 0,0);
          m.quaternion.identity();
        } else {
          m.quaternion.copy(SASH.hang);
          m.position.set(0,SASH.grip,0).applyQuaternion(SASH.hang).add(SASH.palm).multiplyScalar(s);
        }
      }
      if (hand && u > 0) m.frame.update(dt, u, st.vel, st.facing);
      else if (m.visible) m.frame.stow();
      m.visible = !!hand || hooked;
    }
    for (const u of this.uniforms) u.glow.value = st.edgeGlow ?? 0;
    if (st.wind) this.wind.set(st.wind.x, st.wind.y, st.wind.z); else this.wind.set(0, 0, 0);
    this.sim.flying = st.mode === 'glide' || st.mode === 'dive';
    if (!this.caps.length && this.sim.patches.length) {
      // a skirt's thigh starts a hand below the hip: in the crease of a bent hip a real leg gives, and a capsule would not
      // (and is as thick as this body's own: on a heavy man a thigh of the usual girth lets his trousers through his coat)
      const P = this.rig.restPos, id = this.rig.id, thigh = Math.max(0.092 * s, this.body.limbRadius('leg', 0.5) + 0.02 * s);
      for (const sd of ['L', 'R']) { this.cap('thigh' + sd, 'shin' + sd, thigh, 1, P[id['thigh' + sd]].clone().lerp(P[id['shin' + sd]], 0.24)); this.cap('shin' + sd, 'foot' + sd, 0.066 * s, 1); }
      this.cap('hips', 'spine', 0.15 * s, 2); this.cap('spine', 'neck', 0.135 * s, 2); this.cap('hips', 'hips', 0.17 * s, 2);
      for (const sd of ['L', 'R']) this.cap('thigh' + sd, 'shin' + sd, 0.11 * s, 2);
      // the pelvis under a coat's skirt: two bars across it, as wide and as deep as the trousers there. A bent or
      // leaning body turns its seat out through a skirt that hangs, unless the skirt is told where the seat is.
      const M = this.rig.m, skin = 0.012 * s;
      for (const y of [M.hipY + 0.01 * s, M.hipY + 0.085 * s]) {
        const t = this.body.torso(y), r = (t.f + t.b) / 2 + 0.016 - skin, hw = Math.max(0.005, t.w + 0.016 - skin - r), z = t.cz + (t.f - t.b) / 2;
        this.cap('hips', 'hips', r, 1, new THREE.Vector3(-hw, y, z), new THREE.Vector3(hw, y, z));
      }
    }
    this.group.updateMatrixWorld(true);
    for (const c of this.caps) {
      if (c.offA) c.cap.a.copy(c.offA).applyMatrix4(c.a.matrixWorld); else c.cap.a.setFromMatrixPosition(c.a.matrixWorld);
      if (c.offB) c.cap.b.copy(c.offB).applyMatrix4(c.b.matrixWorld); else c.cap.b.setFromMatrixPosition(c.b.matrixWorld);
    }
    if (this.sim.patches.length && this.clothGPU) {
      const floorY = this.ground ? this.ground(st.pos.x, st.pos.z, st.pos.y) : st.grounded ? st.pos.y : -1e9;
      const jumped = this.lastPos.distanceToSquared(this.group.position) > 4;
      // seated, a coat's skirt and a scarf's tail lie on the seat behind its edge
      this.sim.seat = st.mode === 'sit' ? { x: st.pos.x, y: st.pos.y + (st.seat ?? 0.46), z: st.pos.z, fx: Math.sin(st.facing), fz: Math.cos(st.facing), front: 0.13 * s } : null;
      this.lastPos.copy(this.group.position);
      const steps = this.sim.update(calm ? Math.min(dt, 1 / 60) : dt, (bone) => {
        let f = this.frames.get(bone);
        if (!f) { f = { pos: new THREE.Vector3(), q: new THREE.Quaternion() }; this.frames.set(bone, f); }
        this.bones[bone].matrixWorld.decompose(f.pos, f.q, _s);
        // the cloth rides the bone's turn away from rest, not its rest frame
        f.q.multiply(_q.copy(this.rig.restQ[bone]).invert());
        return f;
      }, this.wind, floorY, jumped);
      // (a picture between two steps of the cloth, as on a fast screen or in slow motion: it stays as it lay on him, or he would run out of his coat)
      const lay = steps || jumped || !this.laid; this.laid = true;
      _q.copy(this.group.quaternion).invert();
      if (lay) for (const sh of this.sheets) this.clothGPU.write(this.sim.patches[sh.patch], this.clothRows[sh.slot], this.group.position, _q);
    }
    this.lastMs = performance.now() - t0;
  }

  addSkinned(geo: Geo, material: THREE.Material, name: string, morphs?: HeadWorn['morphs'], morphNormals?: HeadWorn['morphNormals']): THREE.SkinnedMesh {
    const bg = geo.toGeometry();
    if (morphs) {
      bg.morphAttributes.position = morphs.map(tableOf);
      if (morphNormals) bg.morphAttributes.normal = morphNormals.map(tableOf);
      bg.morphTargetsRelative = true;
    }
    const mesh = new THREE.SkinnedMesh(bg, material);
    mesh.name = name;
    mesh.bind(this.skeleton, new THREE.Matrix4());
    mesh.castShadow = mesh.receiveShadow = true;
    onceDrawn(mesh, this.ball);
    mesh.userData.lit = this.lit; mesh.userData.neon = this.neon; mesh.userData.gone = this.gone;
    this.group.add(mesh);
    this.meshes.push(mesh);
    this.triangles += geo.tris;
    return mesh;
  }
}

export interface CreateOptions {
  /** The body alone, no clothes: the base every person shares. */
  bare?: boolean;
  /** Keep every phalanx on a close hand prop, even at a crowd mesh density. */
  fingers?: boolean;
  outfit?: Outfit;
  /** The face already painted (by `faceTexture` with the same params, seed and tier, in a worker say): create() then paints none. */
  face?: THREE.Texture;
  /** Skin, clothes and what is held as one mesh, not two: a draw less for somebody of whom there are many. */
  oneBody?: boolean;
  /** Reserve alternative fittings on the worn mesh before upload. */
  fittings?: (wardrobe: Wardrobe) => void;
  /**
   * The head already built (by `buildHead` on a body of the same params and seed, with the same tier's `normals` and the same
   * hair, in a worker say): create() then builds none. A head that has crossed from a worker has lost the functions in its
   * marks (sdf, uvOf, uvAt, hairline), which only the face's paint calls: so `head` from a worker needs `face` as well.
   * Its `geo` and `shade` must be `Geo` objects again by then (their arrays cross as they are; their methods do not).
   */
  head?: HeadWorn;
  /** A guard may already have his everyday clothes from the tailor. */
  uniform?: (w: Wardrobe) => (() => void) | undefined;
}

/**
 * Make a person. `params` fixes what you name and the seed fills in the rest, so the same pair is always the
 * same person. `tier` sets mesh density: 'hero' and 'heroPhone' for the Courier, 'npc' and 'npcPhone' for townsfolk.
 */
export const create = (...who: Who): Hero => atOnce(creating(...who));
/** as create() takes it */ export type Who = [params?: Partial<Omit<BodyParams, 'face'>> & { face?: Partial<FaceParams> }, seed?: number, tier?: Tier, opts?: CreateOptions];
/** The same in steps, for somebody who is only needed in a moment: `await between(creating(...))` (core/breath.ts). In one go he takes a picture 25 to 33 ms */
export function* creating(...[params = {}, seed = 1, tier = 'hero', opts = {}]: Who): Generator<undefined, Hero> {
  const p = resolveParams(params, seed), T = TIERS[tier];
  const out = opts.outfit ?? COURIER_OUTFIT;
  const rig = buildRig(p, opts.bare ? 0 : out.boots.sole, T.fingers || !!opts.fingers);
  const courier = !opts.bare && out === COURIER_OUTFIT && (tier === 'hero' || tier === 'heroPhone');
  const body = makeBody(rig, p, T.q, courier ? 0.25 : 1);
  const head = opts.head ?? buildHead(body, { normals: tier === 'hero' || tier === 'heroPhone', hair: opts.bare ? undefined : hairUnder(out), courier });
  if (!opts.face && typeof head.marks.uvOf !== 'function') throw new Error('a head built elsewhere has lost the functions the face is painted with: give `face` too');
  yield; const hero = new Hero(rig, body, tier, seed, head.marks);
  hero.anim.stoop = p.stoop ?? Math.min(1, Math.max(0, (p.age - 58) / 26));
  // a long coat on a woman's frame: the skirt hangs from hips that are wider than the shoulders the arms hang from
  { const c = (opts.outfit ?? COURIER_OUTFIT).coat; hero.anim.armOut = !c ? 0 : c.hem < 0.48 ? 0.11 * p.sex : c.hem < 0.85 ? besideJacket(body, c) : 0; }
  const skin = new Geo(), gear = new Geo(), cloth = new ClothGeo();
  const W: Wardrobe = { B: body, gear, cloth, sim: hero.sim, sheets: hero.sheets, out,
    courier };
  // (a machine's arm is the same arm in metal: gang.ts)
  const chrome = opts.bare ? null : out.chrome ?? null, metal = (sd: 'L' | 'R'): boolean => !!chrome && sd === 'R';
  for (const sd of ['L', 'R'] as const) {
    yield; const from = skin.verts;
    const glove = opts.bare || (out.gloveOn && out.gloveOn !== sd) ? null : out.gloves ?? null;
    if (opts.bare || !out.mitts) buildHand(skin, body, sd, metal(sd) ? MAT.metal : glove ? (out.silkGloves ? MAT.silk : MAT.leather) : MAT.skin, glove);
    if (courier) layHand(skin,from,sd==='L' ? 1 : -1,rig.m.hand/.189);
    if (glove && out.silkGloves && !metal(sd)) for (let v = from; v < skin.verts; v++) { const k = (skin.col[v * 4 + 1] / body.skinTone[1]) * 1.3; for (let i = 0; i < 3; i++) skin.col[v * 4 + i] = glove[i] * k; }
    if (metal(sd)) for (let v = from; v < skin.verts; v++) for (let i = 0; i < 3; i++) skin.col[v * 4 + i] = chrome!.col[i];
  }
  if (opts.bare) {
    buildTorso(skin, body);
    for (const sd of ['L', 'R'] as const) { buildLimb(skin, body, 'arm', sd, 0, 2); buildLimb(skin, body, 'leg', sd, 0, 2); }
  } else {
    yield; if (out.legs) for (const sd of ['L', 'R'] as const) bareLeg(skin, body, sd, out.legs.end - 0.12, body.skinTone.map((v) => v * BODY_TINT) as [number, number, number]);
    // (sleeves torn off at the shoulder: the whole arm is seen)
    const torn = !courier && !out.gloves && out.coat.sleeve < 0.6;
    // (a glove goes up under a long sleeve; with short ones the forearm over it is bare)
    const sleeved = (sd: 'L' | 'R'): boolean => !!out.gloves && out.coat.sleeve > 1.2 && (out.gloveOn ?? sd) === sd;
    if (out.stripped) bareChest(skin, body, out.stripped === true ? null : out.stripped);
    else for (const sd of ['L', 'R'] as const) { if (metal(sd)) buildLimb(skin, body, 'arm', sd, Math.min(1.8, out.coat.sleeve - 0.1), 2, MAT.metal, chrome!.col); else if (torn) bareArm(skin, body, sd, body.skinTone.map((v) => v * BODY_TINT) as [number, number, number], null, out.coat.sleeve - 0.12, 12, 12); else buildLimb(skin, body, 'arm', sd, Math.min(1.8, out.coat.sleeve - 0.1), 2, sleeved(sd) ? MAT.leather : MAT.skin, sleeved(sd) ? out.gloves! : undefined); }
    const piece = function* (part: Hero['costume'][number]['part'], ...draws: (() => void)[]): Generator<undefined, void> {
      const a = gear.verts, b = cloth.col.length / 4;
      for (const draw of draws) { yield; draw(); }
      if (!out.sword) return;
      const offset = opts.oneBody ? skin.verts : 0;
      if (gear.verts > a) hero.costume.push({ part, mesh: opts.oneBody ? 'skin' : 'gear', first: offset + a, end: offset + gear.verts });
      if (cloth.col.length > b * 4) hero.costume.push({ part, mesh: 'cloth', first: b, end: cloth.col.length / 4 });
    };
    yield;
    let start = 0, collar = 0;
    const issue = opts.uniform?.(W);
    if (!issue) {
      trousers(W);
      yield* piece('boots', () => boots(W));
      start = collar = gear.idx.length;
      if (!out.stripped) yield* piece('coat', () => { coatUpper(W); collar = gear.idx.length; }, () => sleeves(W, ['L']), () => sleeves(W, ['R']));
    }
    if (out.bracers) yield* piece('bracers', () => bracers(W));
    if (courier && !opts.oneBody) {
      // Keep dye ranges and vertices in the same order. The chest can
      // cross the eyes in a tumble, so draw its triangles after the limbs.
      const chest = gear.idx.splice(start,collar-start);
      hero.cuffs = gear.idx.length;
      for (const i of chest) gear.idx.push(i);
    }
    yield; sashBelt(W);
    if (W.courier) roadKit(W);
    if (!out.stripped) yield* piece('coat', () => skirt(W));
    if (hero.cuffs) { hero.coat = gear.idx.length; hero.skirt = cloth.idx.length; }
    yield; if (out.scarf) scarf(W);
    if (out.hat) { yield* piece('hat', () => hat(W)); hero.brim = out.hat; }
    if (out.hood) hood(W);
    yield; yield* gangWork(W, issue);
    yield; tradePieces(W);
    // (skinned into the hands: this says that both have something in them, and are no empty hands)
    if (out.held === 'knives') for (const on of [hero.sockets.gripL, hero.sockets.gripR]) { const held = new THREE.Object3D(); held.name = 'held'; on.add(held); }
    hero.anim.carry = out.held === 'longgun' || out.held === 'smg' || out.held === 'guandao' || out.held === 'beam' ? 'long' : out.held === 'vibro' || out.held === 'butterfly' || out.held === 'knives' || out.held === 'dart' || out.held === 'sabre' ? 'blade' : out.held ?? null;
    if (out.sword) {
      const sp = socketSpecs(rig).sheath, hb = rig.id.hips;
      yield* piece('scabbard', () => scabbard(W, sp.pos.clone().applyQuaternion(rig.restQ[hb]).add(rig.restPos[hb]), rig.restQ[hb].clone().multiply(sp.q)));
    }
  }
  // Keep the mask last, after the flags, weapons and clothing. A broken
  // mask then exposes the real animated face without swapping any meshes.
  yield; const beforeMask = gear.idx.length;
  if (!opts.bare && out.mask) mask(W);
  const maskIndices = gear.idx.length - beforeMask;
  const mats = heroMaterial({ courier: W.courier });
  hero.uniforms.push(mats.uniforms);
  if (opts.oneBody && gear.tris) { join(skin, gear); gear.idx.length = 0; }
  const wornGeo = gear.tris ? gear : skin;
  const maskStart = wornGeo.idx.length - maskIndices;
  if (opts.fittings) opts.fittings({ ...W, gear: wornGeo });
  // (a man with his arms bare to the shoulder has the skin of them painted: veins, hair, sun)
  const armsBare = !opts.bare && !opts.oneBody && (!!out.stripped || (!courier && !out.gloves && out.coat.sleeve < 0.6)), bareMat = armsBare ? heroMaterial({ arm: true }) : mats;
  if (armsBare) { hero.uniforms.push(bareMat.uniforms); for (const g of [skin, gear]) for (let v = 0; v < g.verts; v++) if (g.mat[v] === MAT.skin) for (let i = 0; i < 3; i++) g.col[v * 4 + i] *= BARE_TONE[i]; }
  yield; const bodyMesh = hero.addSkinned(skin, bareMat.material, 'skin'); bodyMesh.userData.own = bareMat.uniforms;
  if (armsBare) bodyMesh.userData.tone = BARE_TONE;
  // the head is its own mesh: it alone carries the face's morph targets and painted map
  yield; const face = opts.face ?? faceTexture(head.marks, p, out.hair, T.faceTex, seed, courier);
  const hm = face ? heroMaterial({ face, shares: true, hair: true, brim: W.courier ? rig.m.H + rig.m.sole - .11 * rig.m.hk : undefined }) : mats;
  hm.uniforms.hairBody.value = 1 - 0.45 * head.marks.thin;
  if (face) hero.uniforms.push(hm.uniforms);
  hero.head = hero.addSkinned(head.geo, hm.material, 'head', head.morphs, head.morphNormals);
  // (the painted face leaves the graphics card with the head's shape, when a place goes or a real face is put on; it comes back if it is drawn again)
  if (face) leavesWith(hero.head.geometry, face);
  yield; if (head.shade && face) { const sh = hero.addSkinned(head.shade, shadeMaterial(), 'eyeShade'); sh.castShadow = sh.receiveShadow = false; sh.renderOrder = 2; }
  yield; const worn = gear.tris ? hero.addSkinned(gear, mats.material, 'gear') : bodyMesh; if (worn !== bodyMesh) worn.userData.own = mats.uniforms; hero.head.userData.own = hm.uniforms;
  /* (three writes the numbers of a face's moves into the key of its shader, so it made one anew for every head: here they are read from the mesh, as the finished heads do it. The shadow is the resting
     face's: a lip goes a centimetre at most) */ if (face && hero.head.morphTargetInfluences) { yield; const moves = movesOf(hero.head.geometry, hero.head.matrix); hero.head.userData.moves = moves; hero.head.morphTargetInfluences = moves.much as unknown as number[]; }
  // (skin that lies in the clothes' mesh was warmed with the rest: it says so too, or a finished head dyes it yellower than the neck)
  if (armsBare) worn.userData.tone = BARE_TONE;
  if (maskIndices) hero.mask = { geometry: worn.geometry, start: maskStart };
  if (cloth.tris) {
    yield; // the cloth is worked hardest on the one the camera sits behind; a face in the crowd gets one look a step
    if (tier !== 'hero') { hero.sim.passes = 3; if (tier !== 'heroPhone') hero.sim.parts = 1; }
    hero.clothGPU = new ClothGPU(cloth.cols, cloth.rows);
    hero.clothRows = cloth.row0;
    const cm = heroMaterial({ cloth: true, courier: W.courier });
    hero.uniforms.push(cm.uniforms);
    const mesh = new THREE.Mesh(cloth.toGeometry(), cm.material); mesh.userData.own = cm.uniforms; mesh.userData.mine = hero.clothGPU.mine;
    leavesWith(mesh.geometry, hero.clothGPU.tex);
    mesh.name = 'cloth'; mesh.castShadow = mesh.receiveShadow = true; onceDrawn(mesh, hero.ball); mesh.userData.lit = hero.lit; mesh.userData.neon = hero.neon; mesh.userData.gone = hero.gone;
    hero.group.add(mesh); hero.meshes.push(mesh); hero.triangles += cloth.tris;
  }
  if (out.sword && !opts.bare) {
    const sg = swordGeo(body.s);
    const sm = new THREE.Mesh(sg.toGeometry(), mats.material);
    sm.name = 'sword'; sm.userData.own = mats.uniforms; sm.castShadow = true;
    hero.sword = sm; hero.triangles += sg.tris; hero.meshes.push(sm);
    hero.setWeapon('sheathed');
    const frame = new UmbrellaFrame(body.s, tier === 'heroPhone');
    const um = Object.assign(new THREE.Mesh(frame.geometry, mats.material), { frame });
    um.name = 'umbrella'; um.userData.own = mats.uniforms; um.castShadow = true; um.visible = false;
    hero.umbrella = um; hero.sockets.gripR.add(um); hero.meshes.push(um);
  }
  // skin: older is drier and more mottled; a brim or a hood keeps the rain off a face
  for (const u of hero.uniforms) { u.age.value = Math.min(1, Math.max(0, (p.age - 30) / 48)); }
  if (face && !opts.bare && (out.hat || out.hood)) hm.uniforms.skinWet.value = 0.12;
  hero.update(0);
  return hero;
}

/** (by itself out here: a listener made in create() would keep all that create() had in its hands, clothes and head as they were built, 3 MB a body for as long as he stands) */
function leavesWith(g: THREE.BufferGeometry, map: THREE.Texture): void { g.addEventListener('dispose', () => { map.dispose(); }); }

/** all of `b` into `a` */
function join(a: Geo, b: Geo) {
  const base = a.verts;
  for (const k of ['pos', 'nrm', 'uv', 'uv1', 'col', 'si', 'sw', 'mat'] as const) { const to = a[k], from = b[k]; for (let i = 0; i < from.length; i++) to.push(from[i]); }
  for (const i of b.idx) a.idx.push(base + i);
}

export { MORPHS };

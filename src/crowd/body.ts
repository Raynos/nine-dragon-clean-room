// Somebody near by, whole, in one draw. The hero kit's animator moves them and the street's jobs bend their arms (town/jobs.ts);
// every bone of everybody goes into one picture, a row each, which one shader reads. Cheaper than a skeleton of three.js's
// own: nothing is walked through and nothing is uploaded one by one.
import { FREES } from '../core/frees';
import { gives } from '../draw/uploaded';
import * as THREE from 'three/webgpu';
import { If, attribute, int, ivec2, normalGeometry, normalLocal, normalize, positionGeometry, smoothstep, textureLoad, uniform, vec3, vec4 } from 'three/tsl';
import { Animator } from '../hero/anim/animator';
import { heroMaterial, STREET_WATER } from '../hero/materials';
import { catchesLight, openings, scatters, shadeOpenings } from './skin-light';
import { MAT } from '../hero/geo';
import { resolveParams } from '../hero/params';
import { buildRig, sockets, type Rig } from '../hero/skeleton';
import type { GroundProbe, HeroState } from '../hero/state';
import { givesWay } from '../town/clearing';
import { armRoom, mannerOf, type Dye } from '../town/clothes';
import { Doll, LOOP, modeOf, work, type Job } from '../town/jobs';
import { bend, carry, gait, stance, type Bend, type Pose } from './poses';
import type { LookId } from '../town/looks';
import { sunPrint, tailorLight, threads } from '../town/stitching';
import type { TrueHead } from './true-head';
import type { Cast, Cut, Wanted } from './cut';
import { liteMaterial } from './lite';
import { dayAir, skyLight } from './sky';
import { clothed } from './cloth';
import { placed } from '../look/before';
import { endless } from '../core/ends';
import { Feeling, SMILE } from './feeling';
import { Knuckles } from './knuckles';

/* eslint-disable @typescript-eslint/no-explicit-any */
/** s from one job to the next */
/** From here on somebody is small in the picture and has the smallest mesh (m, as a common lens would see them; 6.4 is some 300 pixels).
 * Off until it is measured whether triangles are what a body costs. Set it before the first frame */
export const THIN = { from: Infinity };
/** from so near on somebody has the light shader, if there is one (as metres before a common lens: view.ts) */
const PLAIN = 6;
const TURN = 0.45;
/** what moves farthest in a pose; faster than so many m/s it is quick; and s until somebody counts as calm again */
const ENDS = ['handL', 'handR', 'head'] as const, QUICK = 0.5, CALMS = 0.6;

/** the bones of everybody who has a body: three texels a bone, a row a person; and below them all once more, as they were a frame ago (before.ts) */
export class Bones {
  readonly data: Float32Array;
  readonly picture: THREE.DataTexture;
  constructor(readonly wide: number, readonly rows: number) {
    this.data = new Float32Array(wide * 3 * rows * 4 * 2);
    this.picture = new THREE.DataTexture(this.data, wide * 3, rows * 2, THREE.RGBAFormat, THREE.FloatType);
    this.picture.minFilter = this.picture.magFilter = THREE.NearestFilter;
  }
  /** what is there now becomes what was there: once a frame, before anybody moves */
  turnOver(): void { this.data.copyWithin(this.data.length / 2, 0, this.data.length / 2); }
  /** somebody new in that row: they were never anywhere else */
  anew(row: number): void { const w = this.wide * 12; this.data.copyWithin(this.data.length / 2 + row * w, row * w, (row + 1) * w); }
  /** a bone's turn and place, away from its rest */
  set(row: number, bone: number, q: THREE.Quaternion, x: number, y: number, z: number): void {
    const o = (row * this.wide + bone) * 12, d = this.data, { x: a, y: b, z: c, w } = q;
    d[o] = 1 - 2 * (b * b + c * c); d[o + 1] = 2 * (a * b - c * w); d[o + 2] = 2 * (a * c + b * w); d[o + 3] = x;
    d[o + 4] = 2 * (a * b + c * w); d[o + 5] = 1 - 2 * (a * a + c * c); d[o + 6] = 2 * (b * c - a * w); d[o + 7] = y;
    d[o + 8] = 2 * (a * c - b * w); d[o + 9] = 2 * (b * c + a * w); d[o + 10] = 1 - 2 * (a * a + b * b); d[o + 11] = z;
  }
}

/** what the one shader reads from whoever is being drawn */
interface Mine { threads: THREE.Vector4; age: number; skinWet: number; water?: THREE.Vector4; face: THREE.Texture; row: number; feeling: THREE.Vector4; openings: THREE.Vector4; /** the shadow of what is over them: how dark, and from which height up (m) */ under: THREE.Vector2 }
const of = (o: THREE.Object3D | null | undefined): Mine | undefined => o?.userData.mine as Mine | undefined;
interface Asked { value: unknown; isNode?: boolean; onObjectUpdate(f: (frame: { object: THREE.Object3D }) => unknown): unknown; getChildren(): Iterable<Asked> }
/** every node of a shader once. (three's own `traverse` goes down a shared branch each time it meets it: 300 ms for this skin, in the middle of the first talk) */
function each(from: Asked, f: (n: Asked) => void, seen: Set<Asked>): void { if (seen.has(from)) return; seen.add(from); f(from); for (const n of from.getChildren()) each(n, f, seen); }

/** Four fields kept in the material number by keepFeeling. Apply them
 * before the bones turn the head, on the near mesh alone. */
function expression(f: any): any {
  const p: any = positionGeometry.toVar('streetExpression');
  const word: any = attribute('mat', 'float').fract().mul(1048576);
  If(word.greaterThan(0), () => {
    const fields: any = word.div(vec4(1, 16, 256, 4096)).floor().mod(16).div(vec4(2250, 4750, 2250, 3800));
    const side = p.x.sign(), smile = f.x.add(side.mul(f.w).mul(.45)), lift = f.y.add(side.mul(f.w).mul(.6));
    const { corner, cheek } = SMILE;
    const pull: any = vec3(...corner).mul(fields.x).add(vec3(...cheek).mul(fields.y)).mul(smile.max(0));
    const brow = fields.z.mul(lift);
    const x = pull.x.add(brow.min(0).mul(.28)).mul(side);
    const y = pull.y.add(fields.x.mul(smile.min(0)).mul(5.2 / 5.8)).add(brow).add(fields.w.mul(f.z));
    const z = pull.z.sub(brow.mul(.11));
    p.addAssign(vec3(x, y, z));
  });
  return p;
}

/** one material for all of them. `face`: any one of their faces. `light`: by night cloth is as dark as it is dyed and has the sky's edge; by day the old street's warm light thrown back; in the sun nothing but the scene's own light */
export function skinOf(bones: Bones, face: THREE.Texture, light: 'night' | 'day' | 'sun' = 'day', /** for six metres and more (lite.ts) */ lite = false): THREE.Material {
  const { material: whole, uniforms: u } = heroMaterial({ face, hair: true, resident: true }), m = lite ? liteMaterial({ face, wet: STREET_WATER, skinWet: u.skinWet }) : whole; m.name = lite ? 'crowd, far' : 'crowd, near';
  clothed(m, light === 'night');
  if (light === 'night') skyLight(m, true); else if (light === 'day') tailorLight(m); else { sunPrint(m); dayAir(m); }
  const bone: any = attribute('aBones', 'uvec4'), weight: any = attribute('aWeights', 'vec4');
  const row: any = uniform(0, 'int').onObjectUpdate(({ object }) => of(object)?.row ?? 0);
  const one = (b: any, k: number, was: number): any => textureLoad(bones.picture, ivec2(int(b).mul(3).add(k), row.add(was)));
  const at = (k: number, was = 0): any => one(bone.x, k, was).mul(weight.x).add(one(bone.y, k, was).mul(weight.y)).add(one(bone.z, k, was).mul(weight.z)).add(one(bone.w, k, was).mul(weight.w));
  const neutral = new THREE.Vector4(0, 0, 0, 0), feeling = uniform(neutral).onObjectUpdate(({ object }) => of(object)?.feeling ?? neutral);
  let point: any;
  m.positionNode = placed(() => {
    point = lite ? positionGeometry : expression(feeling);
    const a = at(0).toVar(), b = at(1).toVar(), c = at(2).toVar(), n: any = normalGeometry, p: any = vec4(point, 1);
    (normalLocal as any).assign(normalize(vec3(a.xyz.dot(n), b.xyz.dot(n), c.xyz.dot(n))));
    return vec3(a.dot(p), b.dot(p), c.dot(p));
  }, () => { const p: any = vec4(point, 1), w = bones.rows; return vec3(at(0, w).dot(p), at(1, w).dot(p), at(2, w).dot(p)); });
  const own = u as unknown as Record<'age' | 'skinWet', Asked>;
  own.age.onObjectUpdate(({ object }) => of(object)?.age ?? 0);
  // (their own sunshade or hat keeps the sun off head and shoulders; the shadow on the ground knows nothing of that)
  const over: any = uniform(new THREE.Vector2(0, 9)).onObjectUpdate(({ object }) => of(object)?.under ?? new THREE.Vector2(0, 9)), straw: any = smoothstep(0.3, 0.5, attribute('mat', 'float').sub(3).abs());
  if (light === 'sun') m.colorNode = (m.colorNode as any).mul(smoothstep(over.y, over.y.add(0.16), positionGeometry.y).mul(over.x).mul(straw).oneMinus());
  own.skinWet.onObjectUpdate(({ object }) => of(object)?.skinWet ?? 1);
  const seen = new Set<Asked>(); for (const part of Object.values(m) as (Asked | null | undefined)[]) if (part?.isNode) each(part, (n) => { if (n.value === face) n.onObjectUpdate(({ object }) => of(object)?.face ?? face); }, seen);
  if (light === 'night') catchesLight(m, over);
  if (!lite) {
    shadeOpenings(m, uniform(neutral).onObjectUpdate(({ object }) => of(object)?.openings ?? neutral));
    scatters(m);
  }
  return givesWay(m, 'body');
}

function geometry(idx: THREE.BufferAttribute, colour: THREE.BufferAttribute, parts: Record<string, THREE.BufferAttribute>): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(parts)) g.setAttribute(name, a);
  g.setAttribute('color', colour); g.setIndex(idx);
  // (arms out, and somebody sitting on a low wall)
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.3);
  return g;
}

/** A body's lists as a phone keeps them, in the page and on its chip: which way a point looks and how much each bone has of it in a byte each, which bones in a byte, and the triangles in two. A third less of each
 *  body, and a pool of them waits by the square whom nobody has seen yet (25 December 2026). The colours stay as they are: a dye can be brighter than 1 */
export function small(b: Pick<Cut, 'nrm' | 'weights' | 'bones' | 'mat' | 'idx' | 'far' | 'small'>): { normal: THREE.BufferAttribute; aWeights: THREE.BufferAttribute; aBones: THREE.BufferAttribute; tris(idx: Uint32Array): THREE.BufferAttribute } {
  const n = b.mat.length, way = new Int8Array(n * 4), of = new Uint8Array(n * 4), few = n < 65536; for (let v = 0; v < n; v++) for (let k = 0; k < 3; k++) way[v * 4 + k] = Math.round(b.nrm[v * 3 + k]! * 127);
  /* (what rounding takes goes to the heaviest: together they stay 1, or the body shrinks towards the ground) */ for (let v = 0; v < n; v++) { let left = 255, most = 0; for (let k = 0; k < 4; k++) { const w = Math.round(b.weights[v * 4 + k]! * 255); of[v * 4 + k] = w; left -= w; if (w > of[v * 4 + most]!) most = k; } of[v * 4 + most]! += left; }
  const out = { normal: new THREE.BufferAttribute(way, 4, true), aWeights: new THREE.BufferAttribute(of, 4, true), aBones: new THREE.BufferAttribute(Uint8Array.from(b.bones), 4), tris: (idx: Uint32Array) => new THREE.BufferAttribute(few ? Uint16Array.from(idx) : idx, 1) };
  return out;
}

export class Body {
  readonly group = new THREE.Group();
  private readonly feeling = new Feeling();
  private readonly moves = new THREE.Vector4(0, 0, 0, 0);
  private readonly openings = new THREE.Vector4(0, 0, .31, .075);
  private readonly lidClose: number;
  readonly st: HeroState = { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move' };
  who: string | null = null;
  /** seconds since they were last moved */
  due = 0; /** pictures until their next pose, while they stand */ waits = 0; /** s that they still count as quick: a hand or the head went faster than QUICK (m/s) from one pose to the next */ quick = 0;
  job: Job | null = null;
  fresh = true;
  readonly look: LookId;
  /** the name it was cut under */
  readonly key: string;
  /** over the job, what their hands and head do */
  pose: Pose | Bend | null = null;
  /** At a counter the last bend over the work comes after the animator's glance. */
  serving = false;
  private yaw = 0;
  private pitch = 0;
  /** how they hold themselves, whatever they do: only the night's people have it. 0 to 1, theirs alone */
  private readonly own: boolean; private readonly habit: number;
  private readonly near: THREE.Mesh; private readonly far: THREE.Mesh; private readonly small: THREE.Mesh;
  readonly doll: Doll;
  private readonly fingers: Knuckles;
  readonly rig: Rig; readonly anim: Animator; /** a finished head in place of their own */ head: TrueHead | null = null; private readonly skull: readonly [number, number]; private readonly inverse: THREE.Quaternion[];
  private readonly colour: THREE.BufferAttribute; private readonly dyes: Float32Array;
  private plain = false; private now: Job | null = null; private full = 0; private t: number; private readonly haste: number;

  /** the colours of whoever has this body now */ worn: Dye | null = null;
  constructor(readonly o: Wanted, c: Cast, private readonly bones: Bones, readonly row: number, face: THREE.Texture, private readonly whole: THREE.Material, /** past six metres */ private readonly light = whole) {
    const p = resolveParams(o.params, o.seed), rig = (this.rig = buildRig(p, o.outfit.boots.sole, false)), b = c.body;
    this.look = o.look; this.key = o.key; this.own = o.arms !== undefined; this.habit = (row * 0.618 + 0.13) % 1; this.t = row * 7.31; this.haste = 0.86 + ((row * 0.618) % 1) * 0.3; this.doll = new Doll(rig); this.inverse = rig.restQ.map((q) => q.clone().invert());
    this.lidClose = c.lidClose;
    this.anim = new Animator(rig, sockets(rig), o.seed, c.lidClose);
    this.fingers = new Knuckles(rig);
    this.anim.armOut = armRoom(o.outfit) * (o.arms ?? 1); this.anim.stoop = Math.min(1, Math.max(0, (p.age - 58) / 26)); this.anim.street = mannerOf(o.seed, p.age);
    this.skull = b.head; this.colour = new THREE.BufferAttribute(b.col, 4); this.dyes = b.dye;
    const f = (a: Float32Array | Uint16Array, n: number): THREE.BufferAttribute => new THREE.BufferAttribute(a, n);
    const few = FREES.phone ? small(b) : null, parts = { position: f(b.pos, 3), normal: few?.normal ?? f(b.nrm, 3), uv: f(b.uv, 2), uv1: f(b.uv1, 2), mat: f(b.mat, 1), aBones: few?.aBones ?? f(b.bones, 4), aWeights: few?.aWeights ?? f(b.weights, 4) };
    const mine: Mine = { threads: threads(o.look), age: Math.min(1, Math.max(0, (p.age - 30) / 48)), skinWet: o.outfit.hat ? 0.12 : 1, face, row, feeling: this.moves, openings: this.openings, under: new THREE.Vector2() };
    this.shaded = (umbrella, water) => { mine.water = water; const tall = rig.m.H; if (umbrella) mine.under.set(0.56, 0.66 * tall); else if (o.outfit.hat) mine.under.set(0.5, 0.84 * tall); else mine.under.set(0, 9); };
    const mesh = (idx: Uint32Array, name: string, material: THREE.Material): THREE.Mesh => {
      const m = new THREE.Mesh(geometry(few?.tris(idx) ?? new THREE.BufferAttribute(idx, 1), this.colour, parts), material);
      m.userData.mine = mine; m.name = name; m.receiveShadow = true; this.group.add(m);
      return m;
    };
    this.near = mesh(b.idx, 'resident', whole); this.far = mesh(b.far, 'resident far', light); this.small = mesh(b.small, 'resident small', light);
    this.group.visible = false;
  }
  /** under a sunshade, or not */ readonly shaded: (umbrella: boolean, water?: THREE.Vector4) => void;
  /** Whoever wanted something of its corners has had it (`bare`, `mottle`): on a phone the page gives up its own copy of them, each list once it has been drawn from. Its colours are written again for the next one
   *  who has this body, and `tone` reads where its skin is: those stay */
  settles(): void {
    if (!FREES.phone) return; const { position, normal, uv, uv1, aBones, aWeights } = this.near.geometry.attributes; let six = [position, normal, uv, uv1, aBones, aWeights] as THREE.BufferAttribute[];
    for (const m of [this.near, this.far, this.small]) { const was = m.onAfterRender; m.onAfterRender = (r) => { six = gives(r, six); if (!gives(r, [m.geometry.index!]).length && !six.length) m.onAfterRender = was; }; }
  }
  /** without their own head, hair, and all that hangs on it: somebody's finished one takes its place */
  bare(): void {
    const [from, end] = this.skull, { aBones, aWeights } = this.near.geometry.attributes, own = (v: number): boolean => { if (v >= from && v < end) return true; for (let k = 0; k < 4; k++) if (aBones.getComponent(v, k) === this.rig.id.head && aWeights.getComponent(v, k) > 0.5) return true; return false; };
    for (const m of [this.near, this.far, this.small]) { const all = m.geometry.index!.array; m.geometry.setIndex(new THREE.BufferAttribute(Uint32Array.from(all).filter((_, i, a) => !own(a[i - (i % 3)])), 1)); }
  }
  /** the colour of their skin (linear), as it is on their hands */
  get tone(): readonly [number, number, number] { const { mat } = this.near.geometry.attributes, c = this.colour.array; let v = 0; while (v < mat.count && mat.getX(v) !== MAT.skin) v++; if (v >= mat.count) { endless('a body without skin', mat.count); return [.3, .2, .14]; } return [c[v * 4], c[v * 4 + 1], c[v * 4 + 2]]; }
  /** old skin is uneven: patches a few centimetres wide, so much lighter or darker, the dark ones a little redder */
  mottle(by: number, /** and all of it so much more of each colour */ tone: readonly number[] = [1, 1, 1]): void {
    const { mat, position: p } = this.near.geometry.attributes, c = this.colour.array as Float32Array;
    for (let v = 0; v < mat.count; v++) if (mat.getX(v) === MAT.skin) {
      const x = p.getX(v), y = p.getY(v), z = p.getZ(v), k = by * (Math.sin(x * 71 + y * 43) + Math.sin(y * 97 - z * 61 + 2) + Math.sin(z * 83 + x * 37 + 4)) / 2;
      c[v * 4] *= tone[0] * (1 + k * 0.7); c[v * 4 + 1] *= tone[1] * (1 + k * 1.2); c[v * 4 + 2] *= tone[2] * (1 + k * 1.2);
    }
    this.colour.needsUpdate = true;
  }
  /** how a bone is turned and moved away from its rest, in their own space */
  turned(bone: 'chest' | 'neck' | 'head', to: THREE.Matrix4): THREE.Matrix4 {
    const { doll, rig } = this, i = rig.id[bone]; _q.copy(doll.wq[i]).multiply(this.inverse[i]);
    return to.makeRotationFromQuaternion(_q).setPosition(_v.copy(rig.restPos[i]).applyQuaternion(_q).negate().add(doll.wp[i]));
  }
  /** what every point of them is coloured now, four numbers each */
  get colours(): ArrayLike<number> { return this.colour.array; }
  /** the triangles they are drawn with now */
  get triangles(): number { return (this.near.visible ? this.near : this.small.visible ? this.small : this.far).geometry.index!.count / 3; }

  /** what they wear, in somebody's colours */
  dye(d: Dye): void {
    this.worn = d;
    const { dyes, colour } = this, to = colour.array as Float32Array;
    for (let i = 0; i < dyes.length; i += 4) {
      const v = dyes[i] * 4, c = dyes[i + 1], t = dyes[i + 2], l = dyes[i + 3];
      for (let k = 0; k < 3; k++) to[v + k] = d.coat[k] * c + d.trim[k] * t + d.legs[k] * l;
    }
    colour.needsUpdate = true;
  }
  /** handed to somebody else: they are already at whatever that person does */
  give(who: string, job: Job | null, dye: Dye): void { this.who = who; this.job = this.now = job; this.full = 1; this.fresh = true; this.due = this.yaw = this.pitch = 0; this.dye(dye); }
  /** who is close is cut finer, who is small in the picture coarser. `near`: metres, as a common lens would see them */
  close(yes: boolean, near = 0): void {
    // (with a margin, so that nobody at the border changes to and fro)
    if (near < PLAIN * 0.92) this.plain = false; else if (near > PLAIN) this.plain = true;
    this.near.material = this.far.material = this.small.material = this.plain ? this.light : this.whole;
    const small = !yes && near > (this.small.visible ? THIN.from * 0.9 : THIN.from); this.near.visible = yes; this.small.visible = small; this.far.visible = !yes && !small;
  }
  put(x: number, y: number, z: number, facing: number): void { this.group.position.set(x, y, z); this.group.rotation.y = facing; }

  /** from the pose before: how they stood when it changed, and how far they are from it (0 to 1) */ private was: Pose | Bend | null = null; private last: THREE.Quaternion[] | null = null; private turns = 0; private readonly lastHips = new THREE.Vector3(); private readonly drawnHips = new THREE.Vector3(); private readonly drawn: THREE.Quaternion[] = [];
  /** Between two poses: where each bone was in the last picture, and where the pose has it, seven numbers a bone; and in how many pictures it is there (0: it is) */
  private readonly ends = ENDS.map(() => new THREE.Vector3()); private from: Float32Array | null = null; private to: Float32Array | null = null; private steps = 0; private step = 0;
  /** one picture further on the way to their pose. Whatever they hold hangs on the same bones (things.ts) */
  glides(/** every second step between is enough: they are far off */ rare = false): void {
    if (!this.steps) return; const { doll: { wq, wp }, from, to } = this, k = ++this.step / this.steps, last = this.step >= this.steps; if (rare && !last && this.step & 1) return;
    for (let i = 0, n = wq.length, o = 0; i < n; i++, o += 7) {
      const a = from!, b = to!, near = last || a[o] * b[o] + a[o + 1] * b[o + 1] + a[o + 2] * b[o + 2] + a[o + 3] * b[o + 3] >= 0 ? 1 : -1, w = last ? 0 : 1 - k, e = last ? 1 : k * near;
      wq[i].set(a[o] * w + b[o] * e, a[o + 1] * w + b[o + 1] * e, a[o + 2] * w + b[o + 2] * e, a[o + 3] * w + b[o + 3] * e).normalize(); wp[i].set(a[o + 4] * w + b[o + 4] * (1 - w), a[o + 5] * w + b[o + 5] * (1 - w), a[o + 6] * w + b[o + 6] * (1 - w));
    }
    if (last) this.steps = 0; this.lays();
  }
  private keeps(to: Float32Array): void { const { wq, wp } = this.doll; for (let i = 0, o = 0; i < wq.length; i++, o += 7) { const q = wq[i], p = wp[i]; to[o] = q.x; to[o + 1] = q.y; to[o + 2] = q.z; to[o + 3] = q.w; to[o + 4] = p.x; to[o + 5] = p.y; to[o + 6] = p.z; } }
  /** the bones into the picture */
  private lays(): void {
    const { doll, rig, bones, row } = this;
    for (let i = 0; i < doll.wq.length; i++) {
      _q.copy(doll.wq[i]).multiply(this.inverse[i]);
      _v.copy(rig.restPos[i]).applyQuaternion(_q).negate().add(doll.wp[i]);
      bones.set(row, i, _q, _v.x, _v.y, _v.z);
    }
    this.fingers.lay(bones, row, doll, this.inverse);
  }
  /** Look up from the work without moving either hand. Aim from this frame's
   *  bent head, then use the eyes for the remainder (§8.1). */
  private glance(dt: number): void {
    const { doll: d, st, rig: { id, localPos } } = this, at = st.lookAt;
    let yaw = 0, pitch = 0, meets = false;
    if (at) {
      const s = Math.sin(st.facing), c = Math.cos(st.facing), x = at.x - st.pos.x, z = at.z - st.pos.z;
      _customer.set(x * c - z * s, at.y - st.pos.y, x * s + z * c);
      if (_customer.z > 0) {
        d.solve();
        _v.copy(_customer).sub(d.wp[id.head]).applyQuaternion(_q.copy(d.wq[id.head]).invert());
        yaw = limit(Math.atan2(_v.x, _v.z) * .86, .8);
        pitch = limit(-Math.atan2(_v.y, Math.hypot(_v.x, _v.z)) * .86, .8);
        meets = true;
      }
    }
    const k = Math.min(1, dt * 6);
    this.yaw += (yaw - this.yaw) * k;
    this.pitch += (pitch - this.pitch) * k;
    d.q[id.neck].multiply(_q.setFromEuler(_turn.set(this.pitch * .35, this.yaw * .35, 0, 'YXZ')));
    d.q[id.head].multiply(_q.setFromEuler(_turn.set(this.pitch * .65, this.yaw * .65, 0, 'YXZ')));
    if (!meets) return;
    d.solve();
    const l = localPos[id.eyeL], r = localPos[id.eyeR];
    _v.copy(_customer).sub(d.wp[id.head]).applyQuaternion(_q.copy(d.wq[id.head]).invert()).addScaledVector(l, -.5).addScaledVector(r, -.5);
    const around = limit(.8 * Math.atan2(_v.x, _v.z), .4), down = limit(-.8 * Math.atan2(_v.y, Math.hypot(_v.x, _v.z)), .4);
    const focus = Math.atan2(.5 * l.distanceTo(r), Math.max(3, _v.length()));
    d.q[id.eyeL].setFromEuler(_turn.set(down, around - focus, 0, 'YXZ'));
    d.q[id.eyeR].setFromEuler(_turn.set(down, around + focus, 0, 'YXZ'));
  }
  /** A step of their pose, and its bones into the picture. `steps`: they get there in so many pictures, this one and the next (glides) */
  update(dt: number, ground: GroundProbe | null, steps = 1, afterPose?: Bend): void {
    const { st, anim, doll, rig, bones, row } = this, anew = this.fresh;
    if (steps > 1 && !anew) this.keeps(this.from ??= new Float32Array(doll.wq.length * 7));
    if (this.to) doll.stale();
    st.mode = modeOf(this.job);
    const asked = st.face;
    if (!asked && !st.talk && !st.speak && !st.listen) {
      st.face = this.feeling.at(this.t, dt, this.pose, this.job, !!st.lookAt, this.serving, this.habit, anew, st.stare);
    }
    // (whoever is handed a body stands, walks or sits there already: nobody settles down as they come into sight)
    if (this.fresh) { for (let i = 0; i < 12; i++) anim.update(0.05, st, ground); this.fresh = false; }
    anim.update(dt, st, ground);
    st.face = asked;
    const f = anim.face.cur;
    this.moves.set(f.smile + (f.smileL + f.smileR) * .5 - .88 * f.frown,
      f.browUp + (f.browUpL + f.browUpR) * .5 - .64 * f.browDown + .46 * f.browSad,
      f.squint + .3 * f.smile, (f.smileL - f.smileR + f.browUpL - f.browUpR) * .69);
    this.t += dt * this.haste;
    if (this.now !== this.job && (this.full = Math.max(0, this.full - dt / TURN)) === 0) this.now = this.job;
    else if (this.now === this.job) this.full = Math.min(1, this.full + dt / TURN);
    const { S } = anim;
    doll.set(S.localQ, S.hipsPos);
    if (this.now) {
      const k = this.full * this.full * (3 - 2 * this.full);
      doll.solve(); work(doll, this.now, this.t % LOOP);
      if (k < 1) for (let i = 0; i < doll.q.length; i++) doll.q[i].copy(_q.copy(S.localQ[i]).slerp(doll.q[i], k));
      if (k < 1) doll.hips.copy(_v.copy(S.hipsPos).lerp(doll.hips, k));
    }
    doll.solve();
    const pace = Math.hypot(st.vel.x, st.vel.z);
    if (this.own && !this.now && pace > 0.4) gait(doll, this.habit, anim.stoop);
    if (this.own && !this.now && pace < 0.05) stance(doll, this.habit, this.t, this.pose);
    if (this.own) { carry(doll, this.habit, this.t, this.pose); doll.solve(); }
    // (one pose goes over into the next: from the one they had a moment ago)
    if (this.pose !== this.was) { this.was = this.pose; this.last = anew || !this.drawn.length ? null : this.drawn.map((q) => q.clone()); this.lastHips.copy(this.drawnHips); this.turns = 0; }
    if (this.pose) { if (typeof this.pose === 'function') this.pose(doll, this.t); else bend(doll, this.pose, this.t, this.habit); }
    if (afterPose) { doll.solve(); afterPose(doll, this.t); }
    if (this.last) { this.turns += dt / OVER; if (this.turns >= 1) this.last = null; else { const k = this.turns * this.turns * (3 - 2 * this.turns); for (let i = 0; i < doll.q.length; i++) doll.q[i].copy(_q.copy(this.last[i]).slerp(doll.q[i], k)); doll.hips.copy(_v.copy(this.lastHips).lerp(doll.hips, k)); } }
    if (this.own) { doll.q.forEach((q, i) => { (this.drawn[i] ??= new THREE.Quaternion()).copy(q); }); this.drawnHips.copy(doll.hips); }
    if (this.serving && (st.lookAt || Math.abs(this.yaw) + Math.abs(this.pitch) > .001)) this.glance(dt);
    openings(this.openings, anim.face, this.lidClose, doll.q[rig.id.eyeL], doll.q[rig.id.eyeR]);
    doll.solve(); this.steps = this.step = 0;
    this.quick = Math.max(0, this.quick - dt); for (const [k, b] of ENDS.entries()) { const p = doll.wp[rig.id[b]], w = this.ends[k]; if (!anew && dt > 0 && p.distanceTo(w) > QUICK * dt) this.quick = CALMS; w.copy(p); }
    if (steps > 1 && !anew) { this.keeps(this.to ??= new Float32Array(doll.wq.length * 7)); this.steps = steps; this.glides(); } else this.lays();
    if (anew) bones.anew(row);
    this.head?.follow(dt);
  }
}
const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), /** s from one pose to the next */ OVER = 0.28;
const _customer = new THREE.Vector3(), _turn = new THREE.Euler();
const limit = (angle: number, max: number): number => Math.min(max, Math.max(-max, angle));

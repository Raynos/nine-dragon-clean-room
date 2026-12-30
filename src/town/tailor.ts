// Makes the parts of a person that take long: the head, the painted face, and the same person as a figure for far off with
// every clip it can play. All of it is numbers, so it is done in a worker (tailor-worker.ts) while the city loads, or, where
// there is none, here. A head takes 20 to 40 ms, a face map 60 and a figure 30 on a good computer; a phone has none to spare.
import { hairUnder, isCut } from '../hero/cuts';
import { skinDetails, stain } from '../crowd/complexion';
import * as THREE from 'three/webgpu';
import { Animator } from '../hero/anim/animator';
import { makeBody } from '../hero/body';
import { ClothGeo } from '../hero/cloth';
import { ClothSim } from '../hero/clothsim';
import { faceTexture } from '../hero/facetex';
import * as wear from '../hero/garments';
import { Geo, Skin } from '../hero/geo';
import { workwear } from '../hero/workwear';
import { buildHead, type HeadMarks } from '../hero/head';
import { resolveParams, TIERS, type BodyParams, type Tier } from '../hero/params';
import type { Who } from '../heads/file';
import { buildRig, sockets, type Rig } from '../hero/skeleton';
import { CLIPS, FRAMES, START, type Clip, type Figure } from './clips';
import { armRoom, dyed, mannerOf, type RGB } from './clothes';
import { headFor } from '../heads/heads';
import { quick } from './faces';
import { Doll, holdUp, JOBS, LOOP, modeOf, work, type Job } from './jobs';
import { PROPS, usedBy, type Prop } from './props';

/** who it is: what create() is given */
export interface Order { key: string; params: NonNullable<Parameters<typeof resolveParams>[0]>; variation?: number; seed: number; tier: Tier; outfit: wear.Outfit; /** the hero's own head (hero/hero.ts) */ courier?: boolean; /** another head goes over this one: its face is painted small */ covered?: boolean; /** the file its head is in (heads/): fetched before it is made */ heads?: string; /** a figure too, with these in hand now and then */ figure?: readonly Prop[]; /** px: their face is painted no larger than this */ face?: number;
  /** A tile of the market skin atlas for a guard in a talk or fight. */ complexion?: number }
/** px along a side of the painted face */
export const faceSize = (o: Pick<Order, 'covered' | 'face' | 'tier'>): number => Math.min(o.face ?? Infinity, o.covered ? 256 : TIERS[o.tier].faceTex);
/** the head as numbers; `marks` without its functions, which do not cross from a worker */
export interface Made { key: string; head: { geo: Cut; shade: Cut | null; morphs: Float32Array[]; normals?: Float32Array[] | null; marks: Partial<HeadMarks>; verts: number }; face: ImageBitmap | null; figure: Figure | null }
type Cut = Record<'pos' | 'nrm' | 'uv' | 'uv1' | 'col' | 'si' | 'sw' | 'mat' | 'idx', number[]>;

export function tailor(o: Order, { street = false } = {}): Made {
  const p = resolveParams(o.params, o.seed), T = TIERS[o.tier], rig = buildRig(p, o.outfit.boots.sole, T.fingers), kept = headFor(o as Who), h = kept ?? buildHead(makeBody(rig, p, T.q), { normals: T.fingers, hair: hairUnder(o.outfit), courier: o.courier, street });
  const tex = faceTexture(kept || (T.fingers && !o.covered) ? h.marks : quick(h.marks), p, o.outfit.hair, faceSize(o), o.seed, o.courier, /* (nobody in the street looks as if they had just been crying) */ isCut(o.outfit.hair.cut) ? 0.0022 : undefined), cv = tex?.image as OffscreenCanvas | undefined;
  const marks = Object.fromEntries(Object.entries(h.marks).filter(([, v]) => typeof v !== 'function')) as Partial<HeadMarks>;
  return { key: o.key, head: { geo: cutOf(h.geo), shade: h.shade && cutOf(h.shade), morphs: h.morphs, normals: h.morphNormals, marks, verts: h.verts }, face: cv?.transferToImageBitmap?.() ?? null, figure: o.figure ? cutFigure(p, rig, o, h.marks.lidClose) : null };
}
const cutOf = (g: Geo): Cut => ({ pos: g.pos, nrm: g.nrm, uv: g.uv, uv1: g.uv1, col: g.col, si: g.si, sw: g.sw, mat: g.mat, idx: g.idx });

/** Beneath a helmet the face has the same detail a market resident has.
 * Eyes, hair and teeth keep their own paint. The worker still sends just
 * one finished texture. */
export async function prepared(o: Order): Promise<Made> {
  const tile = o.complexion, loading = tile == null ? null : skinDetails();
  const m = tailor(o);
  if (tile != null && loading && m.face) {
    const map = await loading, { geo, marks } = m.head;
    if (map) m.face = stain(map, tile, m.face, marks, { head: [0, geo.mat.length], mat: geo.mat, col: geo.col });
  }
  return m;
}

function cutFigure(p: BodyParams, rig: Rig, o: Order, lidClose: number): Figure {
  const bones = reduced(rig.names);
  return { ...figure(rig, p, o.outfit, bones, o.figure!), ...bake(rig, o.seed, lidClose, bones, o.figure!, o.outfit, p.age), tall: rig.m.H + rig.m.sole };
}

/** how fine the limbs are (hero/params.ts, TIERS: the street's bodies have 0.34 and 0.5) */
const FINE = 0.16;
/** every clip through the kit's own animator, frame by frame, as one matrix a bone */
function bake(rig: Rig, seed: number, lidClose: number, bones: number[], props: readonly Prop[], outfit: wear.Outfit, age: number): { pic: Float32Array; wide: number; step: Figure['step'] } {
  const anim = new Animator(rig, sockets(rig), seed, lidClose), step: Figure['step'] = {}, own = Math.max(...bones) + 1, many = own + props.length, W = many * 3, px = new Float32Array(W * FRAMES * 4), doll = new Doll(rig), keep = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), inv = rig.restQ.map((r) => r.clone().invert());
  anim.armOut = armRoom(outfit);
  anim.stoop = Math.min(1, Math.max(0, (age - 58) / 26));
  anim.street = mannerOf(seed, age);
  const put = (row: number, to: number): void => { const e = m.makeRotationFromQuaternion(q).elements; for (let r = 0; r < 3; r++) px.set([e[r], e[4 + r], e[8 + r], [keep.x, keep.y, keep.z][r]], (row * W + to * 3 + r) * 4); };
  const write = (row: number, clip: Clip, t: number): void => {
    bones.forEach((to, i) => {
      if (bones.indexOf(to) !== i) return;
      q.copy(doll.wq[i]).multiply(inv[i]);
      keep.copy(rig.restPos[i]).applyQuaternion(q).negate().add(doll.wp[i]);
      put(row, to);
    });
    // (a prop that is not in use stays all zeros: nothing of it is left to draw)
    props.forEach((p, k) => { if (usedBy(p, clip)) { PROPS[p].at(doll, t, keep, q); put(row, own + k); } });
  };
  for (const clip of Object.keys(CLIPS) as Clip[]) {
    const { n, pace } = CLIPS[clip], job = (JOBS as readonly string[]).includes(clip) ? (clip as Job) : null, st = { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: pace }, grounded: true, mode: modeOf(clip), action: null as { name: 'nod'; t: number } | null };
    const tick = (dt: number): void => { st.pos.z += pace * dt; anim.update(dt, st, null); }, take = (t: number): void => { doll.set(anim.S.localQ, anim.S.hipsPos); doll.solve(); if (job) work(doll, job, t); if (clip === 'shade' || clip === 'shaded') holdUp(doll); };
    for (let i = 0; i < 24; i++) tick(1 / 30);
    if (!pace) for (let f = 0; f < n; f++) { const dt = LOOP / n; if (clip === 'nod') st.action = { name: 'nod', t: (f / n) * 0.7 }; tick(clip === 'nod' ? 0.7 / n : dt); take(f * dt); write(START[clip] + f, clip, f * dt); }
    else {
      // a whole stride, each frame the nearest to its place in it
      const dt = 1 / 60, near = new Float32Array(n).fill(2), from = st.pos.z; let round = 0, was = anim.phase;
      for (let i = 0; i < 180 && round < 1; i++) {
        tick(dt); round += (anim.phase - was + 1) % 1; was = anim.phase;
        const at = Math.min(1, round) * n, f = Math.floor(at) % n, off = at - Math.floor(at);
        if (off < near[f]) { near[f] = off; const t = (f / n) * LOOP; take(t); for (let g = f; g < n && (g === f || near[g] === 2); g++) write(START[clip] + g, clip, t); }
      }
      step[clip] = (st.pos.z - from) / Math.max(0.2, round);
    }
  }
  return { pic: px, wide: W, step };
}

/** fingers go with the hand, and what moves in a face with the head */
export function reduced(names: readonly string[]): number[] {
  const keep = /^(hips|spine|chest|neck|head|clav[LR]|arm[LR]|fore[LR]|hand[LR]|thigh[LR]|shin[LR]|foot[LR]|toe[LR])$/, at = new Map<string, number>();
  for (const n of names) if (keep.test(n)) at.set(n, at.size);
  return names.map((n) => at.get(n) ?? at.get(n.startsWith('twist') ? 'fore' + n.slice(-1) : /^(th|mi)[LR]/.test(n) ? 'hand' + n[2] : 'head')!);
}

/** the body again, in about a thousand triangles */
function figure(rig: Rig, p: BodyParams, out: wear.Outfit, bones: number[], props: readonly Prop[]): { parts: Figure['parts']; index: Uint32Array; tris: number } {
  const B = makeBody(rig, p, FINE), g = new Geo(), W: wear.Wardrobe = { B, gear: g, cloth: new ClothGeo(), sim: new ClothSim(), sheets: [], out }, id = rig.id, sk = new Skin(), v = new THREE.Vector3(), tone = B.skinTone;
  wear.trousers(W); wear.boots(W); wear.coatUpper(W); wear.sleeves(W); wear.skirt(W); workwear(W);
  const blob = (bone: number, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, col: number[], nu: number, nv: number, y0 = -1): void => {
    sk.clear(); sk.add(bone, 1);
    g.grid(nu, nv, (i, j) => { const b = Math.asin(y0) + ((Math.PI / 2 - Math.asin(y0)) * i) / nv, a = (j / nu) * Math.PI * 2; return g.vert(v.set(cx + Math.sin(a) * Math.cos(b) * rx, cy + Math.sin(b) * ry, cz + Math.cos(a) * Math.cos(b) * rz), sk, 0, 0, 0, col); });
  };
  const k = rig.m.hk, top = rig.m.H + rig.m.sole, z = rig.restPos[id.head].z + 0.01, hair = out.hair.col.map((c) => c * 0.7);
  blob(id.head, 0, top - 0.115 * k, z + 0.012, 0.072 * k, 0.112 * k, 0.086 * k, tone, 8, 6);
  blob(id.head, 0, top - 0.155 * k, z + 0.1 * k, 0.012 * k, 0.02 * k, 0.016 * k, tone, 4, 2);
  blob(id.neck, 0, (rig.restPos[id.neck].y + rig.restPos[id.head].y) / 2, rig.restPos[id.neck].z, 0.052 * k, 0.1 * k, 0.052 * k, tone, 6, 3);
  if (out.hair.style !== 'bald') blob(id.head, 0, top - 0.095 * k, z - 0.012, 0.083 * k, 0.105 * k, 0.096 * k, hair, 8, 4, -0.15);
  if (out.hair.style === 'long') blob(id.head, 0, top - 0.19 * k, z - 0.062 * k, 0.07 * k, 0.12 * k, 0.04 * k, hair, 6, 3);
  if (out.hair.style === 'bun') blob(id.head, 0, top - 0.02 * k, z - 0.09 * k, 0.035 * k, 0.035 * k, 0.035 * k, hair, 6, 3);
  if (out.hat) { const b = g.verts, { radius: r, height } = out.hat; sk.clear(); sk.add(id.head, 1); const tip = g.vert(v.set(0, top + height - 0.02, z), sk, 0, 0, 0, out.hat.col); for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 2; g.vert(v.set(Math.sin(a) * r, top - 0.035, z + Math.cos(a) * r), sk, 0, 0, 0, out.hat.col.map((c) => c * 0.85)); } for (let i = 0; i < 10; i++) { g.tri(tip, b + 1 + i, b + 2 + i); g.tri(tip, b + 2 + i, b + 1 + i); } }
  for (const side of ['L', 'R'] as const) { const a = rig.restPos[id['hand' + side]], f = v.copy(rig.restPos[id['fore' + side]]).sub(a).normalize().multiplyScalar(-0.06); blob(id['hand' + side], a.x + f.x, a.y + f.y, a.z + f.z, 0.032, 0.062, 0.04, tone, 5, 3); }
  // the coat's skirt, from the sheet the kit hangs, turning with the thighs under it
  const skirt = W.sim.patches.find((x) => x.spec.name === 'skirt')?.spec;
  if (skirt) {
    const { cols, rows, rest, ride } = skirt, u = (n: number, m: number, c: number): number => Math.round((n * (c - 1)) / m);
    g.grid(10, 3, (i, j) => { const at = u(i, 3, rows) * cols + u(j, 10, cols), w = ride?.map((r) => r.w[at] * 0.75) ?? [0, 0]; sk.clear(); sk.add(skirt.bone, Math.max(0.05, 1 - w[0] - w[1])); ride?.forEach((r, n) => { if (w[n] > 0) sk.add(r.bone, w[n]); }); return g.vert(v.set(rest[at * 3], rest[at * 3 + 1], rest[at * 3 + 2]), sk, 0, 0, 0, i === 3 ? out.coat.trim : out.coat.col); }, true);
  }
  const held = g.verts, own = Math.max(...bones) + 1;
  props.forEach((p, n) => { const made = PROPS[p].make(), at = made.attributes.position, c = made.attributes.color, b = g.verts; sk.clear(); sk.add(0, 1); for (let i = 0; i < at.count; i++) g.vert(v.fromBufferAttribute(at, i), sk, n, 0, 0, [c.getX(i), c.getY(i), c.getZ(i)]); for (let i = 0; i < at.count; i += 3) g.tri(b + i, b + i + 1, b + i + 2); });
  return partsOf(g, bones, held, own);
}
/** a shape as a figure's parts: two bones to a point, and its dyes apart from its colours. From vertex `held` on it is what they hold, on bones from `own` on */
export function partsOf(g: Geo, bones: readonly number[], held = Infinity, own = 0): { parts: Figure['parts']; index: Uint32Array; tris: number } {
  const nv = g.verts, src = new THREE.BufferGeometry();
  src.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3)); src.setIndex(g.idx); src.computeVertexNormals();
  const bone = new Float32Array(nv * 3), dye = new Float32Array(nv * 3), col = new Float32Array(nv * 3);
  for (let i = 0; i < nv; i++) {
    const paint = [g.col[i * 4], g.col[i * 4 + 1], g.col[i * 4 + 2]] as RGB, d = i < held ? dyed(...paint) : null, w = new Map<number, number>();
    for (let j = 0; j < 4; j++) { const b = bones[g.si[i * 4 + j]]; w.set(b, (w.get(b) ?? 0) + g.sw[i * 4 + j]); }
    if (i >= held) { w.clear(); w.set(own + g.uv[i * 2], 1); }
    const [a, b] = [...w].sort((x, y) => y[1] - x[1]);
    bone.set([a[0], b?.[0] ?? a[0], b ? a[1] / (a[1] + b[1]) : 1], i * 3);
    if (d) dye.set(d, i * 3); else col.set(paint, i * 3);
  }
  const of = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): Float32Array => a.array as Float32Array;
  return { parts: { position: of(src.attributes.position), normal: of(src.attributes.normal), aBone: bone, aDye: dye, color: col }, index: new Uint32Array(g.idx), tris: g.tris };
}

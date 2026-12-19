// Draws the people. The nearest few are real bodies from the hero kit, handed from one passer-by to the next while nobody
// looks closely; everybody else is a plain figure in the same colours, all of them in three draws. The quests' own people
// come first and keep a body of their own. Stalls are stand-ins until the look lane builds them.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Vec } from '../core/hook';
import { angDiff, hash2, hashStr } from '../core/rng';
import type { FacePose } from '../hero/anim/face';
import { create, type Hero } from '../hero/hero';
import type { HeadMarks } from '../hero/head';
import { TIERS } from '../hero/params';
import { townOutfit } from '../hero/outfits';
import type { HeroState } from '../hero/state';
import type { Live } from './crowd';
import { blank, gridding, paint, quick } from './faces';
import { STALL } from './ground';
import { Shared } from './shared';
import type { StreetVoiceId } from './lines';
import type { Stall } from './plan';

/** bodies at once, theirs included; and a body goes no farther off than this (m) */
export const BODIES = { phone: 12, desktop: 16 } as const;
const REACH = 34;
/** a quest person's own body is begun when they are this near, long before it is seen (m) */
const AHEAD = 90;
/** the layer that mirrors skip: look/kit.ts's, by value, so that the street does not bring the look's code with it */
export const LAYER_SMALL = 1;
/** ms a frame for work that can be cut up */
const SLICE = 3;
/** who has a body keeps it until somebody else is this much nearer (m) */
const KEEP = 4;
/** plain figures at most */
const MOST = 160;

/** View.warm: builds the shaders of the whole scene, or of one thing in it */
export type Warm = (only?: THREE.Object3D) => Promise<void>;

/** the top of a head, in metres: over the feet, and in front of them (an old back bends) */
export interface Crown { up: number; out: number }
const _c = new THREE.Vector3();
export function crownOf(h: Hero): Crown { const p = h.sockets.head.getWorldPosition(_c).sub(h.group.position), a = h.group.rotation.y; return { up: p.y, out: p.x * Math.sin(a) + p.z * Math.cos(a) }; }

/** Somebody to draw. `key` is who they are: the same body every time. */
export interface Figure {
  key: string; pos: Vec; facing: number;
  /** m/s along `facing` */
  pace: number;
  /** what they look at */
  look?: Vec | null;
  /** HeroState's */
  talk?: number; face?: FacePose | null; action?: HeroState['action'];
  /** who they are, when the street may not choose: 0 man to 1 woman, and years */
  sex?: number; age?: number; /** m */ height?: number;
}

/** the people behind the voices (lines.ts, STREET_VOICES) */
const CAST: Record<StreetVoiceId, { sex: number; age: number }> = {
  bun: { sex: 0, age: 52 }, skewer: { sex: 1, age: 34 }, tout: { sex: 0, age: 45 }, granny: { sex: 1, age: 78 }, tiles: { sex: 0, age: 66 }, shop: { sex: 1, age: 22 }, porter: { sex: 0, age: 28 }, station: { sex: 1, age: 30 },
};
/** the street's bodies, in the order they are made */
const BODY: readonly StreetVoiceId[] = ['shop', 'granny', 'porter', 'bun', 'tiles', 'skewer', 'shop', 'granny', 'porter', 'tiles', 'skewer', 'bun', 'shop', 'porter', 'granny', 'tiles'];
const seedOf = (i: number): number => 211 + i * 37;

interface Shown { pos: Vec; facing: number; vel: Vec }
interface Body { hero: Hero; st: HeroState; who: string | null; voice: StreetVoiceId | null; /** frames since it was handed over: hidden for the first, so the cloth is at rest */ age: number }

export class TownView {
  readonly group = new THREE.Group();
  /** ms the last body took to make, and how many there are */
  made = 0; slowest = 0;
  private readonly pool: Body[] = [];
  private readonly shared = new Shared();
  private readonly own = new Map<string, Body>();
  private readonly shown = new Map<string, Shown>();
  private readonly robe: THREE.InstancedMesh;
  private readonly head: THREE.InstancedMesh;
  private readonly foot: THREE.InstancedMesh;
  private readonly coats: THREE.Color[];
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly p = new THREE.Vector3();
  private readonly s = new THREE.Vector3();

  constructor(scene: THREE.Scene, private readonly tier: 'phone' | 'desktop') {
    const cloth = new THREE.MeshStandardNodeMaterial({ roughness: 0.95 }), skin = new THREE.MeshStandardNodeMaterial({ roughness: 0.8, vertexColors: true });
    const dark = new THREE.MeshBasicNodeMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false });
    this.robe = new THREE.InstancedMesh(robe(), cloth, MOST);
    this.head = new THREE.InstancedMesh(head(), skin, MOST);
    this.foot = new THREE.InstancedMesh(new THREE.CircleGeometry(0.36, 14).rotateX(-Math.PI / 2).translate(0, 0.03, 0), dark, MOST);
    for (const x of [this.robe, this.head, this.foot]) { x.count = 0; x.frustumCulled = false; this.group.add(x); this.unmirrored(x); }
    this.robe.castShadow = this.head.castShadow = tier === 'desktop';
    // (there before the first draw, or the material is made without it)
    this.robe.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3);
    this.coats = BODY.map((v, i) => new THREE.Color(...townOutfit(seedOf(i), CAST[v].age).coat.col).multiplyScalar(1.6));
    scene.add(this.group);
  }
  /** where the top of somebody's head is, for a name to hang over: their own body's, or the plain figure's */
  crown(key: string): Crown {
    const b = this.own.get(key) ?? this.pool.find((x) => x.who === key);
    return b && b.hero.group.visible ? crownOf(b.hero) : { up: this.tall.get(key) ?? FIGURE, out: 0 };
  }
  private readonly tall = new Map<string, number>();
  get bodies(): number { return this.pool.length + this.own.size; }

  stalls(list: readonly Stall[]): void {
    if (!list.length) return;
    const wood = new THREE.InstancedMesh(stall(), new THREE.MeshStandardNodeMaterial({ roughness: 0.85, vertexColors: true }), list.length);
    const roof = new THREE.InstancedMesh(canopy(), new THREE.MeshStandardNodeMaterial({ roughness: 0.9, side: THREE.DoubleSide }), list.length);
    list.forEach((s, i) => {
      this.m.compose(this.p.set(s.x, s.y, s.z), this.q.setFromAxisAngle(UP, s.face), this.s.set(1, 1, 1));
      wood.setMatrixAt(i, this.m); roof.setMatrixAt(i, this.m);
      roof.setColorAt(i, new THREE.Color(CANVAS[Math.floor(s.seed * CANVAS.length)]));
    });
    for (const x of [wood, roof]) { x.castShadow = this.tier === 'desktop'; x.receiveShadow = true; x.computeBoundingSphere(); this.group.add(x); this.unmirrored(x); }
  }

  /** Once a frame. `talk`: the street's speaker, what their face does, and who listens to them */
  draw(dt: number, eye: Vec, street: Iterable<Live>, yours: readonly Figure[], talk: { speaker: Live | null; party: readonly Live[]; face: FacePose | null; loud: number }): void {
    const all: { f: Figure; voice: StreetVoiceId | null; near: number }[] = yours.map((f) => ({ f, voice: null, near: -1000 + gap(f.pos, eye) }));
    const has = new Set(this.pool.map((b) => b.who));
    for (const a of street) {
      const key = a.who.id, d = gap(a.pos, eye), speaks = talk.speaker === a, s = talk.speaker;
      all.push({ voice: a.who.voice, near: d - (has.has(key) ? KEEP : 0) - (speaks ? 8 : 0), f: {
        key, pos: a.pos, facing: a.facing, pace: Math.hypot(a.vel.x, a.vel.z), action: a.act,
        look: a.look ?? (s && !speaks && talk.party.includes(a) ? { x: s.pos.x, y: s.pos.y + 1.5, z: s.pos.z } : null),
        ...(speaks && { face: talk.face, talk: talk.loud }),
      } });
    }
    all.sort((a, b) => a.near - b.near);
    const seen = new Set(all.map((x) => x.f.key));
    for (const k of this.shown.keys()) if (!seen.has(k)) this.shown.delete(k);

    // ---- who gets a body: the nearest, theirs before ours
    const most = BODIES[this.tier], want = all.filter((x) => x.f.key && gap(x.f.pos, eye) < REACH).slice(0, most), bodied = new Set(want.map((x) => x.f.key));
    for (const b of this.pool) if (b.who && !bodied.has(b.who)) b.who = null;
    const next = this.warm && !this.busy && yours.find((f) => !this.own.has(f.key) && gap(f.pos, eye) < AHEAD);
    if (next) void this.ahead(next);
    const got = new Map<string, Body>();
    for (const x of want) {
      const { key } = x.f;
      let b = x.voice ? this.pool.find((k) => k.who === key) : this.own.get(key);
      if (!b && x.voice) { b = this.pool.find((k) => !k.who && k.voice === x.voice) ?? this.pool.find((k) => !k.who); if (b) { b.who = key; b.age = 0; } }
      if (b) got.set(key, b);
    }

    // ---- everybody, where they are now
    let n = 0;
    for (const { f, voice, near } of all) {
      const s = this.place(f, dt), b = got.get(f.key), seed = hashStr(f.key), look = voice ? lookOf(voice, seed) : -1;
      if (b && b.age++ > 0) { this.move(b, s, f, dt); b.hero.group.visible = true; }
      else {
        if (b) this.move(b, s, f, dt);
        if (n >= MOST || near > 140) continue;
        const tall = f.height ? f.height / FIGURE : (voice === 'granny' ? 0.92 : 0.96) + 0.09 * hash2(seed, 5), sway = f.pace > 0.3 ? Math.abs(Math.sin((s.pos.x + s.pos.z) * 2.1)) * 0.03 : 0;
        this.m.compose(this.p.set(s.pos.x, s.pos.y + sway, s.pos.z), this.q.setFromAxisAngle(UP, s.facing), this.s.set(tall, tall, tall));
        for (const x of [this.robe, this.head, this.foot]) x.setMatrixAt(n, this.m);
        this.tall.set(f.key, tall * FIGURE);
        this.robe.setColorAt(n, look >= 0 ? this.coats[look] : GREY);
        n++;
      }
    }
    for (const b of [...this.pool, ...this.own.values()]) if (![...got.values()].includes(b)) b.hero.group.visible = false;
    for (const x of [this.robe, this.head, this.foot]) { x.count = n; x.instanceMatrix.needsUpdate = true; }
    this.robe.instanceColor!.needsUpdate = true;
  }

  /** between ticks they go on as they were going; the far ones are thought about only now and then */
  private place(f: Figure, dt: number): Shown {
    let s = this.shown.get(f.key);
    if (!s || gap(s.pos, f.pos) > 4) this.shown.set(f.key, (s = { pos: { ...f.pos }, facing: f.facing, vel: { x: 0, y: 0, z: 0 } }));
    const k = 1 - Math.exp(-11 * dt), x = s.pos.x, z = s.pos.z;
    s.pos.x += Math.sin(f.facing) * f.pace * dt * 0.92; s.pos.z += Math.cos(f.facing) * f.pace * dt * 0.92;
    for (const a of ['x', 'y', 'z'] as const) s.pos[a] += (f.pos[a] - s.pos[a]) * k;
    s.facing += angDiff(s.facing, f.facing) * k;
    if (dt > 0) { const e = 1 - Math.exp(-14 * dt); s.vel.x += ((s.pos.x - x) / dt - s.vel.x) * e; s.vel.z += ((s.pos.z - z) / dt - s.vel.z) * e; }
    return s;
  }
  private move(b: Body, s: Shown, f: Figure, dt: number): void {
    const { st } = b, walks = f.pace > 0.2 && b.age > 1;
    Object.assign(st.pos, s.pos);
    st.facing = s.facing;
    st.vel.x = walks ? s.vel.x : 0; st.vel.z = walks ? s.vel.z : 0;
    st.lookAt = f.look ?? null;
    st.action = f.action ?? null; st.talk = f.talk ?? 0; st.face = f.face ?? null;
    b.hero.update(dt, st);
  }
  /**
   * Every body there will ever be, all in the scene and to be seen, so that one warm() of the page's View pays for all of
   * them behind the loading screen; then `ready` hides them. A body made while somebody plays costs a phone frames.
   */
  async make(yours: readonly Figure[], warm: Warm): Promise<void> {
    const breath = (): Promise<void> => new Promise((go) => { setTimeout(go); });
    this.warm = warm;
    for (let i = this.pool.length; i < BODIES[this.tier]; i++) { const { b, paint } = this.body(null); paint(quick(b.hero.marks!)); this.pool.push(b); await breath(); }
    for (const f of yours) if (!this.own.has(f.key)) { const { b, paint } = this.body(f); paint(quick(b.hero.marks!)); this.own.set(f.key, b); await breath(); }
    for (const x of [this.robe, this.head, this.foot]) x.count = 1;
  }
  ready(): void { for (const b of [...this.pool, ...this.own.values()]) b.hero.group.visible = false; }
  /** A phone's wet ground does not mirror people: it would draw each of them twice, and build their shaders twice */
  private unmirrored(o: THREE.Object3D): void { if (this.tier === 'phone') o.traverse((x) => x.layers.set(LAYER_SMALL)); }
  private warm: Warm | null = null;
  private busy = false;
  /** Somebody of the quests' comes near whose body is not there yet: made over many frames, a piece in each, and shown when all of it is ready. One at a time. */
  private async ahead(f: Figure): Promise<void> {
    const frame = (): Promise<void> => new Promise((go) => { requestAnimationFrame(() => go()); }), rest = async (): Promise<void> => { for (let i = 0; i < 6; i++) await frame(); };
    this.busy = true;
    await rest();
    const { b, paint } = this.body(f);
    b.hero.group.visible = false;
    const grid = gridding(b.hero.marks!);
    for (let r = grid.next(); ; ) {
      await frame();
      for (const from = performance.now(); !r.done && performance.now() - from < SLICE; ) r = grid.next();
      if (r.done) { await rest(); paint(r.value); break; }
    }
    await rest(); await this.warm!(b.hero.group);
    this.own.set(f.key, b);
    await rest();
    this.busy = false;
  }
  /** one of the street's, or somebody's own; and the painting of their face, for a later frame */
  private body(f: Figure | null): { b: Body; paint: (m: HeadMarks) => void } {
    const from = performance.now(), i = this.pool.length, voice = f ? null : BODY[i], seed = f ? 1 + (hashStr(f.key) % 100000) : seedOf(i), is = voice ? CAST[voice] : { sex: f!.sex, age: f!.age, height: f!.height }, tier = this.tier === 'phone' ? 'npcPhone' : 'npc';
    const params = Object.fromEntries(Object.entries(is).filter(([, v]) => v !== undefined)), outfit = townOutfit(seed, is.age ?? 35), face = blank(), hero = create(params, seed, tier, { outfit, face });
    const painted = (m: HeadMarks): void => paint(face, m, hero.body.p, outfit.hair, TIERS[tier].faceTex, seed);
    this.shared.dress(hero);
    const b: Body = { hero, who: f?.key ?? null, voice, age: 0, st: { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move' } };
    // (a phone has one shadow map, for the hero and the near walls)
    if (this.tier === 'phone') hero.group.traverse((o) => { o.castShadow = false; });
    this.unmirrored(hero.group);
    this.group.add(hero.group);
    this.made = performance.now() - from;
    this.slowest = Math.max(this.slowest, this.made);
    return { b, paint: painted };
  }
}

/** how tall the plain figure is made (m) */
const FIGURE = 1.72;
const UP = new THREE.Vector3(0, 1, 0), GREY = new THREE.Color(0x4a4d52);
const CANVAS = [0x8c2f24, 0x2f5d62, 0x9a6a24, 0x3f4f3a, 0x5b3a57];
const gap = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** the body somebody would have, so that the plain figure wears its coat */
const lookOf = (voice: StreetVoiceId, seed: number): number => { const l = BODY.flatMap((v, i) => (v === voice ? [i] : [])); return l.length ? l[seed % l.length] : seed % BODY.length; };

function tint(g: THREE.BufferGeometry, c: number): THREE.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g, k = new THREE.Color(c), full = new Float32Array(out.attributes.position.count * 3);
  for (let i = 0; i < full.length; i += 3) k.toArray(full, i);
  out.setAttribute('color', new THREE.BufferAttribute(full, 3));
  return out;
}
/** a coat with somebody in it: 1.45 m to the shoulders' top */
function robe(): THREE.BufferGeometry {
  const at = (pts: [number, number][], sides: number): THREE.BufferGeometry => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), sides);
  const trunk = at([[0.17, 0.02], [0.2, 0.5], [0.17, 0.95], [0.21, 1.28], [0.17, 1.4], [0.06, 1.46]], 10).scale(1.15, 1, 0.8);
  const arm = (k: 1 | -1) => new THREE.CapsuleGeometry(0.055, 0.5, 2, 6).rotateZ(k * 0.1).translate(k * 0.27, 1.06, 0.02);
  return mergeGeometries([trunk, arm(1), arm(-1)].map((g) => g.toNonIndexed()))!;
}
function head(): THREE.BufferGeometry {
  return mergeGeometries([tint(new THREE.SphereGeometry(0.105, 10, 8).scale(0.9, 1.12, 1).translate(0, 1.58, 0.015), 0xa9795a), tint(new THREE.SphereGeometry(0.118, 10, 6, 0, Math.PI * 2, 0, 1.75).rotateX(-0.35).translate(0, 1.595, -0.005), 0x17130f)])!;
}
/** counter, two posts and a few things on it, from the back (z 0) out */
function stall(): THREE.BufferGeometry {
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: number): THREE.BufferGeometry => tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
  const { long, high, deep, canopy: top } = STALL, pot = (x: number): THREE.BufferGeometry => tint(new THREE.CylinderGeometry(0.2, 0.18, 0.2, 10).translate(x, high + 0.1, deep - 0.28), 0xb08a55);
  return mergeGeometries([box(long, high - 0.06, 0.5, 0, (high - 0.06) / 2, deep - 0.27, 0x4d3a2a), box(long + 0.1, 0.06, 0.6, 0, high - 0.03, deep - 0.28, 0x7a5c3d), ...[-1, 1].map((k) => box(0.06, top, 0.06, (k * long) / 2, top / 2, deep - 0.02, 0x3a2d22)), pot(-0.5), pot(0), box(0.5, 0.12, 0.32, 0.52, high + 0.06, deep - 0.28, 0x8a3b2a)])!;
}
function canopy(): THREE.BufferGeometry {
  const { long, canopy: top, reach } = STALL;
  return new THREE.PlaneGeometry(long + 0.5, reach + 0.1, 1, 1).rotateX(-Math.PI / 2 + 0.14).translate(0, top + 0.05, reach / 2);
}

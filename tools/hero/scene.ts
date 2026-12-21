// Plays a scene from plain data (scene-data.ts) on the viewer's stage: walks
// the actors, aims heads and eyes, runs gestures, drives each mouth from its
// voice line, solves each shot for the screen it is on, and lights the faces.
// Everything is a function of scene time, stepped at a fixed rate, so a clip
// shot frame by frame is the same every run.
import * as THREE from 'three/webgpu';
import { create, type Hero } from '../../src/hero/hero';
import type { Tier } from '../../src/hero/params';
import type { HeroState } from '../../src/hero/state';
import type { FacePose } from '../../src/hero/anim/face';
import { ACTIONS } from '../../src/hero/anim/clips';
import { analyseSpeech, decodeWav, sampleMouth, type MouthTrack as Heard } from '../../src/hero/anim/lipsync';
import { mouthTrack } from '../../src/audio/voices/files';
import { MOUTH, mouthAt, mouthPose, type MouthTrack } from '../../src/scene/mouth';
import { aim, axes, between, frameShot, isTall, type Pose, type Subject } from '../../src/scene/shot';
import { PARTS, type P3, type Part } from '../../src/scene/data';
import { clamp, rng, ss } from '../../src/hero/rng';
import { CAST } from '../../src/hero/cast';
import type { SceneData, Shot, Target } from './scene-data';
import type { Stage } from './stage';

const RAD = Math.PI / 180;
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const MOUTH_KEYS = ['jaw', 'wide', 'round', 'press', 'fv'] as const;

class Actor {
  readonly st: HeroState;
  readonly pos = new THREE.Vector3(); readonly vel = new THREE.Vector3();
  facing = 0; goal: [number, number] | null = null; speed = 0;
  turn: Target | null = null; look: Target | null = null; eyes: Target | null | undefined;
  act: { name: keyof typeof ACTIONS; t0: number } | null = null;
  feel: FacePose = {}; readonly face: FacePose = {};
  readonly idx = { moves: 0, turns: 0, looks: 0, gestures: 0, faces: 0 };
  readonly head = new THREE.Vector3(); readonly chest = new THREE.Vector3(); readonly hips = new THREE.Vector3(); readonly fwd = new THREE.Vector3();
  constructor(readonly id: string, readonly hero: Hero) {
    this.st = { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', sprinting: false, armed: false, action: null, lookAt: null, gaze: null, face: this.face, talk: 0 };
  }
  /** Read where the body's parts are now. */
  read() {
    const h = this.hero, id = h.rig.id;
    h.group.updateMatrixWorld(true);
    this.head.setFromMatrixPosition(h.bones[id.head].matrixWorld);
    this.chest.setFromMatrixPosition(h.bones[id.chest].matrixWorld);
    this.hips.setFromMatrixPosition(h.bones[id.hips].matrixWorld);
    this.fwd.set(0, 0, 1).transformDirection(h.bones[id.head].matrixWorld);
  }
}

export interface Cue { file: string; at: number; who: string; text: string; length: number; subs: [number, number, string][] }

export class ScenePlay {
  t = 0;
  readonly actors: Record<string, Actor> = {};
  /** Mouth tracks baked from the words (tools/voice), and, where one is missing, measured from the sound alone. */
  readonly tracks: Record<string, MouthTrack> = {};
  readonly heard: Record<string, Heard> = {};
  private readonly mouth = mouthPose();
  readonly lengths: Record<string, number> = {};
  readonly rain: THREE.LineSegments;
  private shot = -1; private shotT = 0; private cut = true;
  private readonly centre = new THREE.Vector3(); private camYaw = 0;
  /** each thing in frame, as the lens has caught up with it */
  private readonly seen: P3[] = [];
  private readonly lightAz = { key: 0, rimA: 0, rimB: 0 };
  private readonly _a = new THREE.Vector3(); private readonly _b = new THREE.Vector3();
  private rainBase: Float32Array;
  private fill0 = 22;

  constructor(readonly data: SceneData, readonly stage: Stage, tier: Tier, given: Record<string, Hero> = {}) {
    for (const [id, c] of Object.entries(data.cast)) {
      const role = CAST[c.role];
      const hero = given[id] ?? create(role.params, role.seed, tier, { outfit: role.outfit });
      hero.ground = (x, z) => stage.ground(x, z);
      if (!hero.group.parent) stage.scene.add(hero.group);
      this.actors[id] = new Actor(id, hero);
    }
    // rain: streaks that fall round whoever the shot is about. Their place is a function of time alone.
    const n = 1500, r = rng(77), base = (this.rainBase = new Float32Array(n * 4));
    for (let i = 0; i < n; i++) { base[i * 4] = r() * 14; base[i * 4 + 1] = r() * 9; base[i * 4 + 2] = r() * 14; base[i * 4 + 3] = 8.5 + r() * 4; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    const m = new THREE.LineBasicNodeMaterial({ color: 0x8fa3b8, transparent: true, opacity: 0.22, depthWrite: false });
    this.rain = new THREE.LineSegments(g, m);
    this.rain.frustumCulled = false;
    this.fill0 = stage.lights.fill.intensity;
    stage.scene.add(this.rain);
    this.reset();
  }

  /** Fetch each voice line and measure it for the mouth. */
  async load(base = '/__voice/') {
    await Promise.all(this.data.lines.map(async (l) => {
      try { this.tracks[l.id] = await mouthTrack(l.id, l.take); this.lengths[l.id] = this.tracks[l.id].length; return; } catch { /* not baked: listen instead */ }
      try {
        const res = await fetch(base + l.file);
        if (!res.ok) return;
        const { pcm, rate } = decodeWav(await res.arrayBuffer());
        this.heard[l.id] = analyseSpeech(pcm, rate);
        this.lengths[l.id] = pcm.length / rate;
      } catch { /* no voice: the scene still plays, mouths shut */ }
    }));
  }
  get cues(): Cue[] { return this.data.lines.map((l) => ({ file: l.file, at: l.at, who: l.who, text: l.text, length: this.lengths[l.id] ?? 3, subs: l.subs })); }
  /** The line on screen now, if any. */
  subtitle(): string { for (const l of this.data.lines) for (const [a, b, text] of l.subs) if (this.t >= l.at + a - 0.08 && this.t < l.at + b + 0.25) return text; return ''; }

  reset() {
    this.t = 0; this.shot = 0; this.shotT = 0; this.cut = true;
    for (const [id, a] of Object.entries(this.actors)) {
      const c = this.data.cast[id];
      a.pos.set(c.at[0], this.stage.ground(c.at[0], c.at[1]), c.at[1]); a.facing = c.facing; a.goal = null; a.speed = 0;
      a.vel.set(Math.sin(c.facing), 0, Math.cos(c.facing)).multiplyScalar(c.speed ?? 0);
      a.turn = a.look = null; a.eyes = undefined; a.act = null; a.feel = {};
      for (const k of Object.keys(a.idx) as (keyof Actor['idx'])[]) a.idx[k] = 0;
      for (const k of Object.keys(a.face) as (keyof FacePose)[]) delete a.face[k];
    }
    // settle the bodies where they start, cloth hanging, before the first frame
    for (let i = 0; i < 90; i++) this.stepActors(1 / 60, true);
    for (const a of Object.values(this.actors)) a.read();
  }

  private point(tg: Target, out: THREE.Vector3): THREE.Vector3 {
    if (typeof tg !== 'string') return out.set(tg[0], tg[1], tg[2]);
    const [who, part] = tg.split(':'), a = this.actors[who], k = a.hero.rig.m.H / 1.75;
    if (part === 'feet') return out.copy(a.pos);
    if (part === 'hips') return out.copy(a.hips);
    if (part === 'chest') return out.copy(a.chest);
    out.copy(a.head); out.y += (part === 'top' ? 0.27 : 0.085) * k;
    if (part === 'eyes') out.addScaledVector(a.fwd, 0.08 * k);
    return out;
  }

  private stepActors(dt: number, hold = false) {
    const D = this.data, t = this.t;
    for (const [id, a] of Object.entries(this.actors)) {
      if (!hold) {
        const due = <T extends { t: number }>(list: T[] | undefined, key: keyof Actor['idx'], on: (e: T) => void) => { while (list && a.idx[key] < list.length && list[a.idx[key]].t <= t) on(list[a.idx[key]++]); };
        due(D.moves[id], 'moves', (e) => { a.goal = e.to; a.speed = e.speed; });
        due(D.turns[id], 'turns', (e) => { a.turn = e.to; });
        due(D.looks[id], 'looks', (e) => { a.look = e.at; a.eyes = e.eyes; });
        due(D.gestures[id], 'gestures', (e) => { a.act = { name: e.name, t0: e.t }; });
        due(D.faces[id], 'faces', (e) => { a.feel = e.pose; });
      }
      // walk: speed up, and slow so as to stop on the mark
      let wx = 0, wz = 0;
      if (a.goal && !hold) {
        const dx = a.goal[0] - a.pos.x, dz = a.goal[1] - a.pos.z, d = Math.hypot(dx, dz);
        if (d < 0.04) a.goal = null;
        else { const v = Math.min(a.speed, Math.sqrt(2 * 7 * d) + 0.15); wx = (dx / d) * v; wz = (dz / d) * v; }
      } else if (hold) { wx = a.vel.x; wz = a.vel.z; }
      a.vel.x = damp(a.vel.x, wx, 9, dt); a.vel.z = damp(a.vel.z, wz, 9, dt);
      if (!hold) { a.pos.x += a.vel.x * dt; a.pos.z += a.vel.z * dt; }
      a.pos.y = this.stage.ground(a.pos.x, a.pos.z);
      const sp = Math.hypot(a.vel.x, a.vel.z);
      if (sp > 0.35) a.facing += wrap(Math.atan2(a.vel.x, a.vel.z) - a.facing) * (1 - Math.exp(-9 * dt));
      else if (a.turn) { const p = this.point(a.turn, this._a); a.facing += wrap(Math.atan2(p.x - a.pos.x, p.z - a.pos.z) - a.facing) * (1 - Math.exp(-4 * dt)); }
      const s = a.st;
      s.pos.x = a.pos.x; s.pos.y = a.pos.y; s.pos.z = a.pos.z; s.vel.x = a.vel.x; s.vel.z = a.vel.z; s.facing = a.facing; s.sprinting = false;
      s.lookAt = a.look ? this.point(a.look, this._a).clone() : null;
      const eyes = a.eyes === undefined ? a.look : a.eyes;
      s.gaze = eyes ? this.point(eyes, this._b).clone() : null;
      if (a.act) { const at = t - a.act.t0; if (at > ACTIONS[a.act.name].dur) { a.act = null; s.action = null; } else s.action = { name: a.act.name, t: at }; } else s.action = null;
      // the face: the feeling of the moment, and the mouth of the line being spoken
      for (const k of Object.keys(a.face) as (keyof FacePose)[]) delete a.face[k];
      Object.assign(a.face, a.feel);
      for (const l of D.lines) {
        const tr = this.tracks[l.id], hd = this.heard[l.id];
        if (l.who !== id || (!tr && !hd) || t < l.at - 0.1 || t > l.at + (this.lengths[l.id] ?? 0)) continue;
        let loud = 0;
        if (tr) { const m = mouthAt(tr, t - l.at, this.mouth); for (const c of MOUTH) a.face[c] = m[c]; loud = clamp(m.jaw * 1.6, 0, 1); }
        else loud = sampleMouth(hd, t - l.at, a.face);
        // a smile narrows as the mouth works; brows lift a little on the loud beats
        if (a.face.smile) a.face.smile *= 1 - 0.35 * loud;
        a.face.browUp = (a.face.browUp ?? 0) + 0.18 * ss(0.55, 0.95, loud);
      }
      a.hero.update(dt, s);
    }
  }

  /** Advance the scene by dt. */
  step(dt: number) {
    this.stepActors(dt);
    for (const a of Object.values(this.actors)) a.read();
    this.t += dt;
    const S = this.data.shots;
    let i = this.shot < 0 ? 0 : this.shot;
    while (i + 1 < S.length && S[i + 1].t <= this.t) i++;
    if (i !== this.shot) { this.shot = i; this.cut = true; }
    this.shotT = this.t - S[i].t;
  }
  get done() { return this.t >= this.data.length; }
  get shotName() { return this.data.shots[Math.max(0, this.shot)].name; }

  /** The game's follow camera behind an actor (src/camera.ts numbers), for taking and giving back control. */
  private followCam(who: string, tall: boolean, dt: number): Pose {
    const a = this.actors[who], boom = (tall ? 5.1 : 4.3) * 1.028, shoulder = tall ? 0 : 0.62, pivot = tall ? 1.72 : 1.5, p = -0.1;
    this.camYaw = this.cut ? a.facing : this.camYaw + wrap(a.facing - this.camYaw) * (1 - Math.exp(-2.5 * dt));
    const s = Math.sin(this.camYaw), c = Math.cos(this.camYaw), y = a.hero.group.position.y;
    const lx = -shoulder, lz = -Math.cos(p) * boom;
    const eye = { x: a.pos.x + lx * c + lz * s, y: y + pivot - Math.sin(p) * boom, z: a.pos.z - lx * s + lz * c };
    return { eye, ...aim(eye, { x: a.pos.x + lx * c + 10 * Math.cos(p) * s, y: y + pivot + Math.sin(p) * 10, z: a.pos.z - lx * s + 10 * Math.cos(p) * c }), roll: 0, fov: tall ? 74 : 52 };
  }

  /** Place the camera and the lights for this moment, on a screen of this shape. The lens is the scene engine's (src/scene/shot.ts): one solver for the viewer and the game. */
  frame(cam: THREE.PerspectiveCamera, aspect: number, dt: number) {
    const tall = isTall(aspect), base = this.data.shots[this.shot < 0 ? 0 : this.shot];
    const sh: Shot = tall && base.tall ? { ...base, ...base.tall } : base;
    const next = this.data.shots[this.shot + 1], len = (next ? next.t : this.data.length) - base.t, u = clamp(this.shotT / len, 0, 1), e = ss(0, 1, u);
    // What must be in frame. The lens closes on a walker at the shot's rate, so it sees where they were a moment ago.
    const k = this.cut ? 1 : sh.track === 0 ? 0 : 1 - Math.exp(-(sh.track ?? 2) * dt);
    if (this.cut) this.seen.length = 0;
    const subjects: Subject[] = sh.frame.map((tg, i) => {
      const p = this.point(tg, this._a), part = typeof tg === 'string' ? (tg.split(':')[1] as Part) : null;
      const at = (this.seen[i] ??= { x: p.x, y: p.y, z: p.z });
      at.x += (p.x - at.x) * k; at.y += (p.y - at.y) * k; at.z += (p.z - at.z) * k;
      return { at, r: part ? PARTS[part].r : 0.1, face: part === 'eyes' || part === 'head' || part === 'top' };
    });
    const from = sh.from && (sh.to ? { x: sh.from[0] + (sh.to[0] - sh.from[0]) * e, y: sh.from[1] + (sh.to[1] - sh.from[1]) * e, z: sh.from[2] + (sh.to[2] - sh.from[2]) * e } : { x: sh.from[0], y: sh.from[1], z: sh.from[2] });
    const { pose: solved, centre } = frameShot(subjects, { az: (sh.az + (sh.orbit ?? 0) * u) * RAD, el: sh.el * RAD, fov: sh.fov, fill: sh.fill ?? 0.6, push: 1 + ((sh.push ?? 1) - 1) * e, lead: sh.lead ?? [0, 0], from }, aspect);
    this.centre.set(centre.x, centre.y, centre.z);
    let pose = solved;
    if (sh.follow) {
      const w = sh.follow.from ? 1 - ss(sh.follow.from[0], sh.follow.from[1], this.shotT) : sh.follow.into ? ss(sh.follow.into[0], sh.follow.into[1], this.shotT) : 0;
      pose = between(solved, this.followCam(sh.follow.who, tall, dt), w);
    }
    // a camera held by a person: it breathes
    const tt = this.t, hh = 0.0035, pos = pose.eye, f = axes(pose.yaw + hh * (Math.sin(tt * 1.1 + 2) + 0.5 * Math.sin(tt * 2.3)), pose.pitch + hh * (Math.sin(tt * 1.3) + 0.5 * Math.sin(tt * 2.9 + 1))).f;
    cam.fov = pose.fov; cam.aspect = aspect; cam.position.set(pos.x, pos.y, pos.z); cam.up.set(0, 1, 0); cam.lookAt(pos.x + f.x, pos.y + f.y, pos.z + f.z);
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();

    // light: a key from the lens side, a wet rim from behind each shoulder. Set at the cut, so shadows hold still.
    if (this.cut) {
      const camAz = Math.atan2(pos.x - this.centre.x, pos.z - this.centre.z), kz = (sh.key ?? 55) * RAD, side = Math.sign(kz) || 1;
      this.lightAz.key = camAz + kz; this.lightAz.rimA = camAz + side * -150 * RAD; this.lightAz.rimB = camAz + side * 128 * RAD;
    }
    const L = this.stage.lights, C = this.centre, put = (l: THREE.SpotLight, a: number, e: number, d: number) => {
      l.position.set(C.x + Math.sin(a) * Math.cos(e) * d, C.y + Math.sin(e) * d, C.z + Math.cos(a) * Math.cos(e) * d); l.target.position.copy(C);
    };
    put(L.key, this.lightAz.key, 0.6, 8);
    L.fill.intensity = this.fill0 * (sh.soft ?? 1); put(L.rimA, this.lightAz.rimA, 0.42, 7.5); put(L.rimB, this.lightAz.rimB, 0.5, 7.5);
    L.fill.position.set(C.x + Math.sin(this.lightAz.key - 1.6 * Math.sign(sh.key ?? 55)) * 2.6, C.y + 0.1, C.z + Math.cos(this.lightAz.key - 1.6 * Math.sign(sh.key ?? 55)) * 2.6);

    // rain round the subject
    const P = (this.rain.geometry.getAttribute('position') as THREE.BufferAttribute), arr = P.array as Float32Array, B = this.rainBase;
    const cx = C.x, cz = C.z, m = (x: number, n: number) => ((x % n) + n) % n;
    for (let i = 0, n = B.length / 4; i < n; i++) {
      const v = B[i * 4 + 3], x = cx + m(B[i * 4] - cx, 14) - 7, z = cz + m(B[i * 4 + 2] - cz, 14) - 7, y = 9 - m(B[i * 4 + 1] + tt * v, 9) - 0.2 + C.y * 0.5;
      const len = v * 0.022;
      arr[i * 6] = x; arr[i * 6 + 1] = y; arr[i * 6 + 2] = z; arr[i * 6 + 3] = x + len * 0.12; arr[i * 6 + 4] = y + len; arr[i * 6 + 5] = z + len * 0.05;
    }
    P.needsUpdate = true;
    this.cut = false;
  }
}

export { MOUTH_KEYS };

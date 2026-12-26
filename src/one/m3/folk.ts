// Mission 3's people who do not fight: Yun, Mrs Peng, the young family at the gate, Kang off his step, and the street under its umbrellas.
import * as THREE from 'three/webgpu';
import type { Extra, Game, Lens } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import { FloorShade } from '../../crowd/floor-shade';
import type { Pose } from '../../crowd/poses';
import { SHOPS, SKY } from '../../crowd/sky';
import { Things, type Thing } from '../../crowd/things';
import { CrowdView, type Live } from '../../crowd/view';
import { HER, nightDye, nightRoster } from '../../crowd/wardrobe';
import type { GangRole } from '../../hero/gang';
import type { Outfit, RGB } from '../../hero/garments';
import { mirrored } from '../../town/figures';
import type { StreetVoiceId } from '../../town/lines';
import { says } from '../cabin';
import { partsOf, type Parts } from '../../yard/parts';
import { headed, Standing } from '../standing';
import { KANG } from './kang-look';
import { YUN } from './yun-look';
import { shares } from '../../zone/people';
import { groundAt } from '../../look/terrace/stair';
import { downTo } from './gate';
import { sign } from '../../look/terrace/signs';
import { beforeTalk } from '../../game/talk-view';
import { BAREHEADED } from '../../zone/shops/noodle-man';

const DARK: RGB = [0.014, 0.012, 0.012], GREY: RGB = [0.2, 0.2, 0.21], LEGS: RGB = [0.04, 0.045, 0.06], BOOT: RGB = [0.04, 0.03, 0.025];
const plain = (coat: RGB, hem: number, legs: RGB, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem, flare: 0.08, sleeve: 1.8, sash: null, belt: null }, trousers: legs, boots: { col: BOOT, top: 1.2, sole: 0.016 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
/** (the looks they have in the kit's rooms, src/kit/people.ts) */
export const ROLES = {
  yun: YUN,
  peng: { seed: 61, params: { height: 1.56, build: 0.3, muscle: -0.2, sex: 1, age: 63, skin: 0.4 }, outfit: plain([0.24, 0.05, 0.07], 0.66, LEGS, { col: GREY, style: 'bun' }) },
  mother: { seed: 74, params: { height: 1.62, build: -0.2, muscle: 0, sex: 1, age: 29, skin: 0.39 }, outfit: plain([0.2, 0.22, 0.26], 0.6, LEGS, { col: DARK, style: 'long' }) },
  father: { seed: 77, params: { height: 1.73, build: 0.05, muscle: 0.2, sex: 0, age: 32, skin: 0.44 }, outfit: plain([0.05, 0.1, 0.14], 0.74, LEGS, { col: DARK, style: 'short' }) },
  boy: { seed: 71, params: { height: 1.3, build: -0.7, muscle: -0.3, sex: 0, age: 10, skin: 0.42, headScale: 1.16 }, outfit: plain([0.3, 0.2, 0.05], 0.76, LEGS, { col: DARK, style: 'short' }) },
  /** the last one who tried, and the two who bring him down (the climb) */
  big: { seed: 88, params: { height: 1.98, build: 1, muscle: 1, sex: 0, age: 38, skin: 0.47 }, outfit: plain([0.1, 0.05, 0.035], 0.7, LEGS, { col: DARK, style: 'short' }, { wraps: [0.4, 0.36, 0.28] }) },
  left: { seed: 91, params: { height: 1.7, build: 0.2, muscle: 0.7, sex: 0, age: 30, skin: 0.55 }, outfit: plain([0.05, 0.07, 0.08], 0.72, LEGS, { col: DARK, style: 'short' }) },
  /** the noodle man: one man wherever one meets him, here without his cap */ right: BAREHEADED,
  kang: KANG,
} satisfies Record<string, GangRole>;
export type Who = keyof typeof ROLES;
/** whose finished head is whose (src/faces/heads). The skin tones above are theirs, for the hands */
const HEADS: Partial<Record<Who, string>> = { kang: 'kang', yun: 'yun', peng: 'tea-seller', mother: 'carrier', father: 'father', boy: 'boy', big: 'watchman', left: 'left', right: 'cook' };

// ---------------------------------------------------------------- what Kang has in his hands
const IRON = new THREE.MeshStandardNodeMaterial({ color: 0x3b3d41, roughness: 0.5, metalness: 0.7 }), CLOTH = new THREE.MeshStandardNodeMaterial({ color: 0x0d0d10, roughness: 0.8 }), CANE = new THREE.MeshStandardNodeMaterial({ color: 0x3a2417, roughness: 0.55 });
/** a round thing in a hand, up out of the fist (m, for somebody 1.75 m tall) */
const rod = (from: number, to: number, thick: number, end: number, m: THREE.Material): THREE.Mesh => { const mesh = new THREE.Mesh(new THREE.CylinderGeometry(end, thick, to - from, 14), m); mesh.position.y = (from + to) / 2; mesh.castShadow = true; return mesh; };
const HOLDS = {
  bar: () => rod(-0.24, 0.92, 0.019, 0.019, IRON),
  /** a doorman's, black, steel-ribbed, big enough for a family; furled, its point down */
  umbrella: () => { const g = new THREE.Group(); g.add(rod(-0.92, 0.12, 0.012, 0.012, IRON), rod(-0.86, -0.12, 0.018, 0.052, CLOTH), rod(-0.12, -0.02, 0.05, 0.02, CLOTH)); const hook = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 8, 16, Math.PI), CANE); hook.position.set(0.05, 0.12, 0); g.add(hook); return g; },
  ticket: () => { const t = sign('ticket', [0, 0.07, 0.03]); t.rotation.z = Math.PI / 2; return t; },
} satisfies Record<string, () => THREE.Object3D>;
export type Held = keyof typeof HOLDS;

/** Everybody of ours in one place, made when first asked for. Whoever is not wanted in a beat is far away */
export class Folk implements Extra {
  private readonly all = new Map<Who, Standing>(); private readonly shown = new Set<Who>(); private follows: { s: Standing; far: number; side: number } | null = null; private talk: string | null = null; private readonly high: (z: number, x: number) => number;
  private parry = -1;
  constructor(readonly game: Game, high?: (z: number, x: number) => number) { this.high = high ?? (game.id === 'gate' ? downTo : groundAt); game.extras.add(this); }
  /** `high`: the ground they walk on, by how far out (z) and how far aside, if it is not the old stair's */ static of(game: Game, high?: (z: number, x: number) => number): Folk { let f = folks.get(game); if (!f) folks.set(game, (f = new Folk(game, high))); return f; }
  get(who: Who, parts?: Parts): Standing {
    let s = this.all.get(who); if (s) return s;
    s = new Standing(this.game.scene, ROLES[who], { x: 0, z: 0, facing: 0 }, { parts }); s.looks = () => this.game.hero.pos; s.speaks = () => this.talk !== null && says(this.talk, this.game.line) === who; this.all.set(who, s); if (who === 'kang') this.holds('kang', 'bar'); 
    // the edge against the dark, and in a talk the weak warm light from the lens's side: without it the wall behind them is lighter than their faces. Again for the head, which comes later
    const { group } = s.body, head = HEADS[who], lit = () => { this.game.light.edge?.on(group); }; lit(); if (head) void headed(s.body, head).then(lit); return s;
  }
  /** They are made now, one after the other, for a later beat: head and face by the worker, their shaders between the pictures. Made in the picture they first stand in, they are a jolt of half a second */
  async readies(...who: Who[]): Promise<void> {
    const { view } = this.game as unknown as { view?: { makes?(o: THREE.Object3D): Promise<void> } };
    for (const w of who) {
      if (this.all.has(w)) continue; const parts = await partsOf(ROLES[w]); if (this.all.has(w) || folks.get(this.game) !== this) continue;
      const { group } = this.get(w, parts).body; group.visible = this.shown.has(w); await view?.makes?.(group);
    }
  }
  private readonly things = new Map<string, THREE.Object3D>();
  /** that in his right hand, or in his left; null: nothing */
  holds(who: Who, what: Held | null, hand: 'gripR' | 'gripL' = 'gripR'): void {
    /* (made first: Kang comes with his bar in it) */ const { body } = this.get(who), key = `${who} ${hand}`, was = this.things.get(key); if ((was?.userData.what ?? null) === what) return; was?.removeFromParent(); this.things.delete(key); if (!what) return;
    const o = HOLDS[what](); o.userData.what = what; /* (what is called so has a fist round it: hero/anim/pose.ts, emptyHands. A ticket lies between his fingers) */ o.name = what === 'ticket' ? what : 'held'; o.scale.setScalar(body.body.s); body.sockets[hand].add(o); this.things.set(key, o);
  }
  private stick: THREE.Object3D | null = null;
  /** Kang's bar stands against the wall there, for as long as he wants both hands: its foot at `x`, `z`, its head on the wall `back` m behind. Null: he has it again */
  leans(at: { x: number; z: number; back: number } | null): void {
    this.stick?.removeFromParent(); this.stick = null; this.holds('kang', at ? null : 'bar'); if (!at) return;
    const o = new THREE.Group(), bar = HOLDS.bar(), long = 1.16; bar.position.y = long / 2; o.add(bar); o.position.set(at.x, this.high(at.z, at.x), at.z); o.rotation.set(-Math.asin(Math.min(0.9, at.back / long)), 0, 0); this.game.scene.add(o); this.stick = o;
  }
  /** he stands there now */
  put(who: Who, x: number, z: number, facing: number, y = this.high(z, x)): Standing { const s = this.get(who); s.put(x, z, facing); s.pos.y = y; s.body.group.visible = true; this.shown.add(who); if (this.follows?.s === s) this.follows = null; return s; }
  has(who: Who): boolean { return this.shown.has(who); }
  /** only these stay */
  only(...who: Who[]): void { for (const [w, s] of this.all) if (!who.includes(w)) { this.shown.delete(w); s.body.group.visible = false; if (this.follows?.s === s) this.follows = null; } }
  /** walks after him, so far behind and so far to the side (m). Null: stays where he is */
  after(who: Who | null, far = 1.8, side = 0.8): void { this.follows = who && { s: this.get(who), far, side }; }
  /** whose hands and mouths go with which talk */
  talks(id: string | null): void { /* (a talk that is broken off leaves him his bar) */ if (id === null && this.stick) this.leans(null); this.talk = id === null ? null : `m3/${id}`; }
  /** his bar comes up, and something meets it */
  stops(who: Who): void { this.parry = 0; const s = this.get(who); s.st.armed = false; }
  tick(dt: number): void {
    if (this.follows) { const { s, far, side } = this.follows, h = this.game.hero.pos, d = Math.hypot(h.x - s.pos.x, h.z - s.pos.z), up = this.game.id === 'gate' ? 1 : Math.sign(h.z - s.pos.z) || 1; if (d > far + 0.5) s.goes(Math.max(-3.2, Math.min(3.2, h.x + side)), h.z + (up < 0 ? -1 : 1) * -far, Math.atan2(h.x - s.pos.x, h.z - s.pos.z), Math.min(4.4, 1.2 + d * 0.7)); }
    for (const who of this.shown) { const s = this.all.get(who)!; s.tick(dt); s.pos.y += (this.high(s.pos.z, s.pos.x) - s.pos.y) * Math.min(1, dt * 14); }
    if (this.parry >= 0) { this.parry += dt; if (this.parry > 0.6) this.parry = -1; }
  }
  /** The lens has a meter, and in the dark hall it opened so far that the street outside was burnt white. In there it goes off (one.ts `indoors`); outside it may do most of what it wants, at the gate less */
  private opens(dt: number): void {
    if (this.game.id === 'door') { const l = this.game.light as unknown as { indoors?: number }, e = this.game.camera.position, to = e.x > -1.5 && e.x < 6.2 && e.z < 0 && e.z > -10.5 ? 1 : 0; l.indoors = (l.indoors ?? 0) + Math.sign(to - (l.indoors ?? 0)) * Math.min(Math.abs(to - (l.indoors ?? 0)), dt * 3); return; }
    const light = this.game.light as unknown as { indoors?: number; dark?: { tone: { eye?: { value: number } } } }, eye = light.dark?.tone.eye; if (!eye || light.indoors === undefined) return;
    const to = this.game.id !== 'gate' && this.game.camera.position.z < 1.2 ? 1 : 0, was = light.indoors; if (was === 0) eye.value = this.game.id === 'gate' ? 0.6 : 0.86;
    light.indoors = was + Math.sign(to - was) * Math.min(Math.abs(to - was), dt * 3);
  }
  draw(dt: number): void {
    this.opens(dt);
    // (beside him in the doorway the lens has a wall at its back and comes so near to Kang that his cap fills the foot of the picture: then he is not drawn)
    if (this.shown.has('kang')) { const { pos, body } = this.get('kang'), e = this.game.camera.position; body.group.visible = !this.game.fight.fighting || Math.hypot(pos.x - e.x, pos.y + 1.75 - e.y, pos.z - e.z) > 1.15; }
    for (const who of this.shown) { const s = this.all.get(who)!; if (who === 'kang') s.st.action = this.parry >= 0 ? { name: 'parry', t: this.parry } : null; s.draw(dt); } }
  stop(): void { this.stick?.removeFromParent(); for (const s of this.all.values()) s.stop(); folks.delete(this.game); this.game.extras.delete(this); }
}
const folks = new WeakMap<Game, Folk>();

/** On an upright screen: how wide the lens is, how far from the middle between the two, how much lower it looks (their words stand at the foot of the picture), and how far round it may go (rad) */
const TALL = { fov: 50, off: 2.9, lower: 0.32, round: 1.25 } as const;
/** The lens beside two who talk: `off` metres off the line between them, on that side, so high. In a picture that is higher than wide the two would stand outside on either
 *  side of it: there the lens goes round behind the first one's shoulder until both are in it */
export function beside(a: Vec, b: Vec, o: { off?: number; side?: 1 | -1; high?: number; look?: number; fov?: number; aspect?: number } = {}): Lens {
  const { off = 2.5, side = 1, high = 1.45, look = 1.4, fov = 40, aspect = 16 / 9 } = o; if (aspect < 1) return over(a, b, { side, high, look, aspect });
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
  const eye = { x: m.x + (dz / d) * off * side - (dx / d) * 0.5, y: m.y + high, z: m.z - (dx / d) * off * side - (dz / d) * 0.5 }, x = m.x - eye.x, z = m.z - eye.z;
  return { eye, look: { yaw: Math.atan2(-x, -z), pitch: Math.atan2(m.y + look - eye.y, Math.hypot(x, z)) }, fov, near: 0.08 };
}

function over(a: Vec, b: Vec, { side, high, look, aspect }: { side: number; high: number; look: number; aspect: number }): Lens {
  const { fov, off } = TALL, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, wide = Math.tan(fov * Math.PI / 360) * aspect; let round = 0;
  // (the nearer one may be cut a little at his far shoulder)
  for (const fits = (): boolean => { const x = d / 2 * Math.cos(round), z = d / 2 * Math.sin(round); return x + 0.16 < (off - z) * wide && x + 0.24 < (off + z) * wide; }; round < TALL.round && !fits();) round += 0.05;
  const c = Math.cos(round) * off * side, s = Math.sin(round) * off, m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 }, eye = { x: m.x + uz * c - ux * s, y: m.y + high + 0.1, z: m.z - ux * c - uz * s }, x = m.x - eye.x, z = m.z - eye.z;
  return { eye, look: { yaw: Math.atan2(-x, -z), pitch: Math.atan2(m.y + look - TALL.lower - eye.y, Math.hypot(x, z)) }, fov, near: 0.08 };
}

// ---------------------------------------------------------------- the street
interface Stands { x: number; z: number; pose: Pose; holds: readonly Thing[]; who: StreetVoiceId; child: boolean; /** whom he talks to: he stands turned half to them, half to the door */ to?: { x: number; z: number } }
const VOICES: readonly StreetVoiceId[] = ['shop', 'porter', 'granny', 'tiles', 'bun', 'skewer'];
/** On the upper flight, along both walls, and nobody in the middle: they know what happens to people up there. They stand as people wait: by twos and threes under one
 *  umbrella or close about it, somebody alone against the wall, and steps with nobody. [x, z, pose, whom he turns to (his place in the list), a child] */
const WAIT: readonly (readonly [number, number, Pose, number?, true?])[] = [
  [-3.5, 4.1, 'umbrella', 1], [-2.75, 4.65, 'listen', 0], [-3.55, 5.35, 'fold', 0], [-3.85, 7.9, 'pockets'], [-3.2, 9.35, 'umbrella', 5], [-3.75, 10.1, 'talk', 4], [-2.65, 10.2, 'umbrella', 5, true], [-3.8, 12.3, 'umbrella'], [-3.0, 12.95, 'phone'],
  [3.7, 3.9, 'fold'], [3.1, 5.7, 'umbrella', 11], [3.75, 6.35, 'talk', 10], [2.7, 6.75, 'hip', 11], [3.85, 8.6, 'cup'], [3.3, 9.9, 'umbrella'], [3.8, 11.35, 'listen', 16], [3.05, 11.7, 'umbrella', 15], [2.6, 12.75, 'pockets', 16, true], [3.7, 13.1, 'umbrella'],
];
const rowOf = (all: typeof WAIT): Stands[] => all.map(([x, z, pose, to, child], i) => ({ x, z, pose, holds: pose === 'umbrella' ? ['umbrella'] : [], who: VOICES[i % VOICES.length], child: !!child, to: to === undefined ? undefined : { x: all[to]![0], z: all[to]![1] } })), ROW: readonly Stands[] = rowOf(WAIT);
/** On Red Door's terrace: they keep clear of the steps, on either side of them, as people do who know what comes down there */
export const ON_TERRACE: readonly Stands[] = rowOf([[-3.3, 2.7, 'listen', 1], [-2.7, 3.4, 'talk', 0], [-4.6, 3.1, 'fold'], [3.1, 2.6, 'hip', 4], [3.8, 3.1, 'talk', 3], [2.9, 3.9, 'pockets'], [-3.9, 5, 'cup'], [4.7, 4.3, 'listen', 5, true]]);
class One implements Live {
  readonly who: Live['who']; readonly pos: Vec; readonly vel: Vec = { x: 0, y: 0, z: 0 }; facing: number; doing: Live['doing'] = 'stand'; look: Vec | null = null; far = 0; readonly idle = true; act: Live['act'] = null; job: Live['job'] = null; pose: Pose | null; holds: readonly Thing[]; own: RGB;
  constructor(i: number, s: Stands, high = groundAt) {
    this.who = { id: `stair/${i}`, role: 'watcher', kind: s.child ? 'child' : undefined, voice: s.who, seed: 1210 + i * 17, pace: 0, stops: [], walks: [] };
    this.pos = { x: s.x, y: high(s.z), z: s.z }; const n = s.to ? Math.hypot(s.to.x - s.x, s.to.z - s.z) || 1 : 1; this.facing = s.to ? Math.atan2((s.to.x - s.x) / n - s.x * 0.1, (s.to.z - s.z) / n - 0.35) : Math.atan2(-s.x * (0.5 + hash2(i, 9)), -1.2 - hash2(i, 4) * 2); this.pose = s.pose; this.holds = s.holds; this.own = ([[0.02, 0.02, 0.024], [0.09, 0.012, 0.014], [0.015, 0.035, 0.06], [0.05, 0.045, 0.03]] as RGB[])[i % 4];
  }
}
export interface Street extends Extra { /** the queue goes in; or they are all there again */ gone(yes: boolean): void; /** nobody of them stands within `r` m of these spots: somebody else does, `who` says. None: as they were */ room(who: string, at: readonly Vec[], r?: number): void }
const streets = new WeakMap<THREE.Scene, Promise<Street>>();
/** the people on the last thirty steps. One crowd for the place, whoever asks */
export function street(game: Game, /** another row than the stair's, and the ground under it */ o: { row?: readonly Stands[]; high?: (z: number) => number } = {}): Promise<Street> {
  let s = streets.get(game.scene); if (s) return s;
  s = (async () => {
    const view = new CrowdView(game.scene, game.camera, { bodies: 12, roster: nightRoster(24).filter((o) => o.key !== HER), most: 32, dye: nightDye, night: true, shade: new FloorShade(), things: new Things(56) }), low = game.id === 'roofs-fallen', /* (after the fall they stand on the lower flight) */ down = (z: number): number => (low ? 21 + (z - 3.9) * 0.7 : z), row = o.row ?? ROW, high = o.high ?? groundAt, all = row.map((q, i) => new One(i, low ? { ...q, z: down(q.z), to: q.to && { x: q.to.x, z: down(q.to.z) } } : q, high)); view.group.name = 'people'; await view.make();
    const rooms = new Map<string, { at: readonly Vec[]; r: number }>(), free = (p: { pos: Vec }): boolean => { for (const { at, r } of rooms.values()) if (at.some((q) => Math.hypot(p.pos.x - q.x, p.pos.z - q.z) < r)) return false; return true; }; let clock = 0, away = false, more: (() => readonly Live[]) | null = null;
    // whoever stands before the lens, or with his umbrella between it and him, isn't drawn: a picture without him in it is worth nothing
    const out = new Set<One>(), seen = (): One[] => {
      const e = game.camera.position, h = game.hero.pos, d = { x: h.x - e.x, y: h.y + 1.1 - e.y, z: h.z - e.z }, l = d.x * d.x + d.y * d.y + d.z * d.z || 1;
      return all.filter((p) => { if (!free(p)) return false; const top = p.pose === 'umbrella', r = { x: p.pos.x - e.x, y: p.pos.y + 1 - e.y, z: p.pos.z - e.z }, k = Math.min(0.9, Math.max(0, (r.x * d.x + r.z * d.z) / (d.x * d.x + d.z * d.z || 1))), y = r.y - d.y * k, far = Math.hypot(r.x - d.x * k, r.z - d.z * k), is = out.has(p); const hit = beforeTalk(p.pos, top) || (l < 400 && far < (top ? 0.95 : 0.5) + (is ? 0.25 : 0) && y > -1.7 && y < 1.4); if (hit) out.add(p); else out.delete(p); return !hit; });
    };
    const it: Street = {
      gone(yes) { away = yes; view.group.visible = !yes; },
      room(who, at, r = 1.5) { if (at.length) rooms.set(who, { at, r }); else rooms.delete(who); },
      tick(dt) { clock += dt; const h = game.hero.pos, him = { x: h.x, y: h.y + 1.4, z: h.z }; for (const [i, p] of all.entries()) { const near = Math.hypot(h.x - p.pos.x, h.z - p.pos.z) < 5, to = row[i]!.to; p.look = near || hash2(i, 5) < 0.3 ? him : to ? { x: to.x, y: high(down(to.z)) + 1.5, z: down(to.z) } : { x: 0, y: low ? 4 : 1.2, z: 0.6 }; } },
      draw(dt) { mirrored.value = -1e6; SHOPS.much.value = 0; SKY.much.value = 0.4; view.draw(dt, clock, game.camera.position, away ? [] : more ? [...seen(), ...more().filter(free)] : seen(), null); },
      nearest() { if (away) return null; const h = game.hero.pos; let d = Infinity; for (const p of all) if (free(p)) d = Math.min(d, Math.hypot(p.pos.x - h.x, p.pos.y - h.y, p.pos.z - h.z)); return d; },
      stop() { view.stop(); game.extras.delete(it); streets.delete(game.scene); shares(game.scene, null); },
    };
    shares(game.scene, { joins(m) { more = m; } });
    game.extras.add(it); return it;
  })();
  streets.set(game.scene, s); return s;
}

// The people of the kit's test rooms as they are drawn: whoever carries, and whoever is carried, on the same body as Ren Tao
// (src/hero). A mission brings its own bodies; what it needs from here is `seat()`, which puts one on another.
//
// Cost: all the bodies of a K7 room together, Ren Tao and four to six others, 1.0 to 1.4 ms in the middle and 2.1 ms one picture in
// twenty (desktop, 22 December, under the timing lock, with other work on the machine); 0.7 ms on the phone tier. 2 to 4 draws a pass each.
import { type BufferAttribute, BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Matrix4, Mesh, MeshStandardNodeMaterial, type Object3D, Quaternion, Vector3 } from 'three/webgpu';
import type { Vec } from '../core/hook';
import { SEAT, type RideHow } from '../hero/anim/loads';
import { COURIER_OUTFIT, type Outfit, type RGB } from '../hero/garments';
import { create, type Hero } from '../hero/hero';
import { COURIER } from '../hero/params';
import type { HeroMode, HeroState } from '../hero/state';
import { Body } from '../page/body';
import type { Climber } from '../move/climber';
import { bodyState } from '../move/body';
import type { Carrier, Person } from './carry';

const plain = (coat: RGB, hem: number, legs: RGB, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({
  coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem, flare: 0.08, sleeve: 1.8, sash: null, belt: null }, trousers: legs, boots: { col: [0.04, 0.03, 0.025], top: 1.2, sole: 0.016 },
  bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, ...more });
const DARK: RGB = [0.014, 0.012, 0.012], GREY: RGB = [0.4, 0.4, 0.42], LEGS: RGB = [0.04, 0.045, 0.06];
type Look = { params: Parameters<typeof create>[0]; seed: number; outfit: Outfit };
const LOOKS: Record<string, Look> = {
  // Yun: short, square, and stronger than anybody in the story. Work clothes, her hair tied back
  yun: { seed: 23, params: { height: 1.66, build: 0.25, muscle: 0.75, sex: 1, age: 26, skin: 0.5 }, outfit: plain([0.16, 0.09, 0.045], 0.72, [0.035, 0.05, 0.045], { col: DARK, style: 'bun' }, { wraps: [0.4, 0.36, 0.28], }) },
  tao: { seed: 1, params: COURIER, outfit: COURIER_OUTFIT },
  granny: { seed: 58, params: { height: 1.5, build: -0.5, muscle: -0.4, sex: 1, age: 78, skin: 0.4 }, outfit: plain([0.07, 0.11, 0.13], 0.62, LEGS, { col: GREY, style: 'bun' }) },
  peng: { seed: 61, params: { height: 1.56, build: 0.3, muscle: -0.2, sex: 1, age: 63, skin: 0.4 }, outfit: plain([0.24, 0.05, 0.07], 0.66, LEGS, { col: [0.2, 0.2, 0.21], style: 'bun' }) },
  lok: { seed: 71, params: { height: 1.3, build: -0.7, muscle: -0.3, sex: 0, age: 10, skin: 0.42, headScale: 1.16 }, outfit: plain([0.3, 0.2, 0.05], 0.76, LEGS, { col: DARK, style: 'short' }) },
  sister: { seed: 72, params: { height: 1.12, build: -0.6, muscle: -0.4, sex: 1, age: 6, skin: 0.4, headScale: 1.24 }, outfit: plain([0.32, 0.06, 0.05], 0.72, LEGS, { col: DARK, style: 'bun' }) },
  mother: { seed: 74, params: { height: 1.62, build: -0.2, muscle: 0, sex: 1, age: 29, skin: 0.4 }, outfit: plain([0.2, 0.22, 0.26], 0.6, LEGS, { col: DARK, style: 'long' }) },
  baby: { seed: 75, params: { height: 0.62, build: -0.2, muscle: -0.4, sex: 1, age: 3, skin: 0.4, headScale: 1.5 }, outfit: plain([0.45, 0.42, 0.36], 0.8, [0.45, 0.42, 0.36], { col: DARK, style: 'short' }) },
  rail: { seed: 81, params: { height: 1.84, build: 0.75, muscle: 0.6, sex: 0, age: 46, skin: 0.46 }, outfit: plain([0.03, 0.07, 0.17], 0.6, LEGS, { col: DARK, style: 'short' }) },
  noodle: { seed: 82, params: { height: 1.68, build: 0.5, muscle: 0.1, sex: 0, age: 52, skin: 0.42 }, outfit: plain([0.3, 0.27, 0.2], 0.66, LEGS, { col: [0.1, 0.1, 0.1], style: 'short' }) },
  laundry: { seed: 73, params: { height: 1.36, build: -0.7, muscle: -0.2, sex: 0, age: 11, skin: 0.44, headScale: 1.14 }, outfit: plain([0.1, 0.17, 0.2], 0.78, LEGS, { col: DARK, style: 'short' }) },
};
export const bodyOf = (id: string, phone = false): Hero => { const l = LOOKS[id] ?? LOOKS.granny; return create(l.params, l.seed, id === 'tao' ? (phone ? 'npcPhone' : 'hero') : phone ? 'npcPhone' : 'npc', { outfit: l.outfit, oneBody: id !== 'tao' }); };

/** The hat off his head, and on again: with somebody on his back they have to wear it, or its brim is in their face. */
const HATS = new WeakMap<Hero, { index: BufferAttribute; from: Map<number, number>; on: boolean; loan: Mesh }>();
export function lendHat(h: Hero, to: Hero | null): void {
  let s = HATS.get(h);
  if (!s) {
    if (!to) return;
    const r = h.costume.find((c) => c.part === 'hat'), mesh = r && h.meshes.find((m) => m.name === r.mesh) as Mesh | undefined, index = mesh?.geometry.index;
    if (!r || !index || !mesh) return;
    const from = new Map<number, number>(), tris: number[] = [];
    for (let i = 0; i < index.count; i++) { const v = index.getX(i); if (v >= r.first && v < r.end) { from.set(i, v); tris.push(v - r.first); } }
    // the same hat by itself, as it sits on a head
    const g = new BufferGeometry(), copy = (name: string, n: number) => { const a = mesh.geometry.getAttribute(name), out = new Float32Array((r.end - r.first) * n); for (let v = r.first; v < r.end; v++) for (let k = 0; k < n; k++) out[(v - r.first) * n + k] = a.getComponent(v, k); g.setAttribute(name, new Float32BufferAttribute(out, n)); };
    copy('position', 3); copy('normal', 3); copy('color', 3); g.setIndex(tris);
    const head = h.rig.id.head; g.applyMatrix4(new Matrix4().compose(h.rig.restPos[head], h.rig.restQ[head], new Vector3(1, 1, 1)).invert());
    const loan = new Mesh(g, new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.85, side: DoubleSide })); loan.castShadow = loan.receiveShadow = true;
    HATS.set(h, s = { index, from, on: true, loan });
  }
  if (s.on !== !to) { s.on = !to; for (const [i, v] of s.from) s.index.setX(i, to ? 0 : v); s.index.needsUpdate = true; }
  const head = to && to.bones[to.rig.id.head];
  if (head) { if (s.loan.parent !== head) head.add(s.loan); } else s.loan.removeFromParent();
}

const _p = new Vector3(), _q = new Quaternion(), _s = new Vector3(), _x = new Vector3();
/** where somebody was while carried. Their feet are still there when they are set down, and have to come along */
const WAS = new WeakMap<Hero, { x: number; y: number; z: number; yaw: number }>();
/** Somebody on their own feet again, at this place: call it before they are first drawn there */
export function setDown(who: Hero, at: Vec, facing: number): void {
  const was = WAS.get(who);
  if (was) { WAS.delete(who); who.carried(was, { ...at, yaw: facing }); }
}
/** where a carried body holds on to him: left hand, right hand, from his chest (left, up, forward, m), and which way the elbow goes */
const GRIPS: Record<RideHow, readonly [readonly number[], readonly number[]]> = {
  onBack: [[-0.05, 0.27, 0.19], [0.05, 0.31, 0.17]], onArmL: [[0.14, 0.12, 0.17], [-0.06, 0.36, -0.13]], onArmR: [[0.06, 0.36, -0.13], [-0.14, 0.12, 0.17]], across: [[0.02, 0.14, 0.2], [-0.1, 0.36, -0.12]],
};
const _none = new Matrix4(), _looks = new Vector3();
/** Puts a carried body on whoever carries it, after that one was drawn. `reach`: the free hand goes out, 0 to 1 */
export function seat(who: Hero, on: Hero, how: RideHow, facing: number, dt: number, reach = 0, wind: Vec | null = null): void {
  // (all this is reckoned in the city's metres. Whoever hangs in a place that lies in the city somewhere else, or turned, is put down in the city for it and hung back: else they were moved once more so far, and sat on nobody)
  const own = who.group?.parent; if (own?.parent) { own.updateWorldMatrix(true, false); if (!own.matrixWorld.equals(_none)) { let all: Object3D = own; while (all.parent) all = all.parent; all.add(who.group); own.getWorldDirection(_looks); seat(who, on, how, facing + Math.atan2(_looks.x, _looks.z), dt, reach, wind); own.attach(who.group); return; } }
  on.bones[on.rig.id.chest].matrixWorld.decompose(_p, _q, _s);
  const at = SEAT[how].at, k = on.rig.m.H / 1.75;
  // (a smaller body sits nearer: its own hips and thighs are thinner)
  const small = Math.min(1, who.rig.m.H / 1.6);
  _x.set(at[0] * k, at[1] * k, at[2] * k * (0.72 + 0.28 * small)).applyQuaternion(_q).add(_p);
  const hold = (g: readonly number[]) => { const v = _s.set(g[0] * k, g[1] * k, g[2] * k).applyQuaternion(_q).add(_p); return { x: v.x, y: v.y, z: v.z, curl: 0.55 }; };
  const [l, r] = GRIPS[how], left = hold(l), right = hold(r);
  // how far the carrier's back leans forward, from the chest's own up
  const up = _s.set(0, 1, 0).applyQuaternion(_q), lean = Math.atan2(up.x * Math.sin(facing) + up.z * Math.cos(facing), up.y);
  const turn = facing + SEAT[how].turn, hips = who.rig.restPos[who.rig.id.hips];
  const pos = { x: _x.x - hips.z * Math.sin(turn), y: _x.y - hips.y, z: _x.z - hips.z * Math.cos(turn) };
  WAS.set(who, { ...pos, yaw: turn });
  who.update(dt, { pos, facing: turn, vel: { x: 0, y: 0, z: 0 }, grounded: false, mode: 'move', sprinting: false, armed: false, load: { how, heavy: 0, tired: 0, lean, reach }, wind: wind ?? undefined, wall: null, lip: null, teeter: false, action: null, lookAt: null, gaze: null, hookTarget: null,
    contact: reach > 0.05 ? { weight: 1, left } : { weight: 1, left, right } } as HeroState);
}
const STILL = { x: 0, y: 0, z: 0 };
const RIDES = (p: Person, i: number): RideHow => (p.how === 'back' ? 'onBack' : p.how === 'front' ? 'across' : i ? 'onArmR' : 'onArmL');

/** Whoever walks here, and whoever is on them. Takes the place of the page's own body. */
export class LadenBody extends Body {
  readonly people = new Map<string, Hero>();
  /** bodies made before the first one is in a scene */
  readonly waiting = new Group();
  /** the free hand of whoever is on his back: 0, or how far it reaches for a hook point */
  private reach = 0;
  private who: Hero;
  /** what a room wants of whoever walks, on top of how he moves: his hands on somebody, down on his heels */
  more: Partial<HeroState> = {};
  private readonly was = { x: 0, z: 0 };
  /** `legs`: another body than Ren Tao's does the walking (Yun) */
  constructor(private readonly phone: boolean, legs = 'tao') { super(phone); this.who = this.hero; if (legs !== 'tao') this.walk(legs); }
  get legs(): Hero { return this.who; }
  override get group(): Hero['group'] { return this.hero.group; }
  /** whose legs they are from now on */
  walk(id: string): void { const next = id === 'tao' ? this.hero : this.person(id); if (next !== this.who) { this.who.group.visible = false; this.who = next; } }
  person(id: string): Hero { let h = id === 'tao' ? this.hero : this.people.get(id); if (!h) { h = bodyOf(id, this.phone); this.people.set(id, h); (this.hero.group.parent ?? this.waiting).add(h.group); } return h; }
  override draw(m: Climber, feet: Vec, dt: number, shown: boolean): void {
    const c = m as Carrier, wind = { x: 0.6, y: m.grounded ? 0 : -m.vel.y * 0.4, z: 0.3 };
    const busy = c.pose;
    // (whoever is not carried now, and whom no room stands somewhere after this, is not here)
    for (const h of this.people.values()) if (h !== this.who) h.group.visible = false;
    const low = c.low, was = this.was;
    // (the Slide: down on his heels with them held against him. The heels go over the floor with him, they are not planted)
    if (low) for (const foot of [this.who.anim.feet.L, this.who.anim.feet.R]) { foot.x += feet.x - was.x; foot.z += feet.z - was.z; foot.fx += feet.x - was.x; foot.fz += feet.z - was.z; }
    was.x = feet.x; was.z = feet.z;
    this.who.update(dt, { ...bodyState(m, feet, { wind }), load: busy, contact: null, ...(low ? { mode: 'cower' as const, vel: STILL } : {}), ...this.more } as HeroState);
    this.who.group.visible = shown && !m.dead;
    this.reach += ((m.zip || (m.hook && m.st === 'climb') ? 1 : 0) - this.reach) * (1 - Math.exp(-10 * dt));
    lendHat(this.hero, c.how === 'back' && this.who === this.hero ? this.person(c.people[0].id) : null);
    for (const [i, p] of c.people.entries()) { const h = this.person(p.id); h.group.visible = this.who.group.visible; seat(h, this.who, RIDES(p, i), m.facing, dt, p.how === 'back' ? this.reach : 0, wind); }
  }
  /** somebody nobody carries, standing or sitting about */
  stand(id: string, at: Vec, facing: number, dt: number, mode: HeroMode = 'move', more: Partial<HeroState> = {}): void {
    const h = this.person(id); h.group.visible = true; setDown(h, at, facing);
    h.update(dt, { pos: at, facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode, load: null, ...more } as HeroState);
  }
}

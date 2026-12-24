// The night fishers before the bank: three bamboo rafts that are poled up the river and drift down again, an iron basket of burning pine over the bow, and cormorants that go in after what comes to
// the light. Each raft's best bird dives, stays under, comes up a few metres off with a fish, and is home again before the raft has gone on far. Where the rafts are and what lies in the water is in
// ../riverside/fishers.ts. They go up and down with the tide, 3 m and more from the kerb. On the far bank a net as wide as a room dips into the river on its boom, and comes up again. Nothing of all
// that is solid. The bank that belongs to it: landing.ts.
import * as THREE from 'three/webgpu';
import { Fn, attribute, cameraPosition, cos, exp, float, length, mix, normalize, positionGeometry, sin, smoothstep, time, uniform, uniformArray, vec2, vec3, fract, hash, floor } from 'three/tsl';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Bend } from '../../crowd/poses';
import type { Live } from '../../crowd/view';
import { lantern } from '../../look/parts/parts';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { ball, plain, soft, turned } from '../../look/things/make';
import type { Doll } from '../../town/jobs';
import type { Hands } from '../../zone/city/district';
import { PAGE } from '../../sound/page';
import { brings } from '../../zone/people';
import { RaftSound } from './rafts-sound';
import { FIRES, LIFT, RAFTS, SPEED, WATER, raft, roundOf } from '../riverside/fishers';
import { LOW, level } from '../riverside/tide';
import { STREET, by, over } from '../riverside/where';
import { bird } from './bird';

type N = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const TAU = Math.PI * 2, BAMBOO: Paint = { scan: 'wood-planks', tint: [.86, .86, .62], grime: .6, wet: .55 }, DARK: Paint = { scan: 'wood-planks', tint: [.7, .55, .35], grime: .6, wet: .4 }, IRON = plain([.03, .027, .025], { metal: .8, wet: .4 }), COAL = plain([1, .3, .05], { glow: .9 }), STRAW: Paint = { scan: 'wood-planks', tint: [1.7, 1.3, .7], grime: .4, wet: .1 };
const SILVER = plain([.6, .66, .7], { metal: .5, wet: 1 });
/** m of a raft; its deck over the water */ const LONG = 4.6, DECK = .15;
/** where the fire hangs: m before the raft's middle, over the water */ const FIRE = { ahead: 2.05, up: 1.5 } as const;

/** The raft: seven canes that bend up at the bow, tied to three across; the fire's pole and basket, two reed baskets, and two or three birds that sit it out */
function body(n: number): Shape {
  const s = new Shape(), half = LONG / 2; for (let i = 0; i < 7; i++) { const x = (i - 3) * .135, l = Math.sin(i * 5.1 + n) * .1; s.tube([[x, .07, -half + l], [x, .06, 0], [x, .08, half * .62], [x * .96, .19, half * .88], [x * .92, .34, half + .12 + l]], .064, BAMBOO, 8, true); for (const z of [-1.5, -.6, .4, 1.1]) s.tube([[x, .06, z + l], [x, .06, z + l + .03]], .069, DARK, 8); }
  for (const z of [-1.75, 0, 1.45]) s.tube([[-.5, .15, z], [.5, .15, z]], .03, DARK, 6, true);
  // the fire: a cane that leans out, a chain, a basket of iron hoops with embers in it
  const f = FIRE.ahead, u = FIRE.up; s.tube([[0, .1, .5], [0, 1, 1.05], [0, u + 1.12, f - .14], [0, u + 1.1, f]], .032, BAMBOO, 7); for (const x of [-1, 1]) s.tube([[0, u + 1.08, f], [x * .27, u + .2, f]], .008, IRON, 4);
  for (const [y, r] of [[-.17, .15], [0, .25], [.2, .3]] as const) s.tube(Array.from({ length: 13 }, (_, i): V3 => [Math.cos(i / 12 * TAU) * r, u + y, f + Math.sin(i / 12 * TAU) * r]), .012, IRON, 4);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, c = Math.cos(a), d = Math.sin(a); s.tube([[c * .05, u - .25, f + d * .05], [c * .2, u - .1, f + d * .2], [c * .3, u + .23, f + d * .3]], .011, IRON, 4); } for (let i = 0; i < 8; i++) ball(s, [Math.cos(i * 2.4) * .13, u - .05 + i % 2 * .09, f + Math.sin(i * 2.4) * .13], .085, COAL, 6);
  // what is caught, and what it is caught in
  for (const [x, z, k] of [[-.2, -.55, 1], [.2, -.2, .82]] as const) { turned(s, [x, .13, z], [[.13 * k, 0], [.2 * k, .16 * k], [.15 * k, .27 * k], [.17 * k, .31 * k]], STRAW, 14); if (k === 1) for (let i = 0; i < 4; i++) soft(s, [x + Math.cos(i * 1.7) * .06, .4, z + Math.sin(i * 1.7) * .05], [.2, .05, .06], SILVER, i, 7); }
  s.at([.36, DECK, .55], 70, () => { bird(s, { wide: n !== 1 }); }); s.at([-.38, DECK, .95], -50, () => { bird(s, { wide: n === 1 }); }); if (n) s.at([-.1, DECK, 1.35], 15, () => { bird(s); });
  return s;
}
const shaped = (draw: (s: Shape) => void): Shape => { const s = new Shape(); draw(s); return s; };
/** his pole: its top at 0 */ const POLE = 3.9, pole = (): Shape => shaped((s) => { s.tube([[0, 0, 0], [.01, -POLE / 2, 0], [0, -POLE, 0]], .02, BAMBOO, 6, true); });

/** s of the diver's round, and where in it what begins */
export const DIVE = { all: 13, goes: 3.6, under: 4.4, up: 7, back: 10.4, home: 11.2 } as const;
export type Doing = 'sits' | 'leaps' | 'under' | 'swims' | 'climbs';
export const does = (t: number): Doing => { const u = ((t % DIVE.all) + DIVE.all) % DIVE.all; return u < DIVE.goes || u >= DIVE.home ? 'sits' : u < DIVE.under ? 'leaps' : u < DIVE.up ? 'under' : u < DIVE.back ? 'swims' : 'climbs'; };
/** where its feet are, from the raft's middle: aside (on the side of the bank he walks on), over the water, ahead */
export function dives(t: number): V3 {
  const u = ((t % DIVE.all) + DIVE.all) % DIVE.all, seat: V3 = [-.42, DECK, 1.62], into: V3 = [-1.25, -.35, 2.5], out: V3 = [-2.05, 0, 2.7], by: V3 = [-.72, 0, 1.5], mixes = (a: V3, b: V3, k: number, hop = 0): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + Math.sin(Math.min(1, k) * Math.PI) * hop, a[2] + (b[2] - a[2]) * k];
  switch (does(u)) { case 'sits': return seat; case 'leaps': return mixes(seat, into, (u - DIVE.goes) / (DIVE.under - DIVE.goes), .55); case 'under': return [out[0], -1.2, out[2]]; case 'swims': return mixes(out, by, (u - DIVE.up) / (DIVE.back - DIVE.up)); case 'climbs': return mixes(by, seat, (u - DIVE.back) / (DIVE.home - DIVE.back), .2); }
}

const p = new THREE.Vector3(), out = new THREE.Vector3();
/** m before him and to his left he holds the pole, and how high each hand is */ const HELD = { ahead: .27, left: .2, top: 1.42, low: .98 } as const;
const push = (t: number): number => Math.sin(t * .9), poles = (n: number): Bend => (d: Doll, t) => { const k = (d.rig.m.H + d.rig.m.sole) / 1.7, y = push(t + n * 2) * .12; d.reach('armL', 'foreL', 'handL', p.set(HELD.left * k, (HELD.top + y) * k, HELD.ahead * k), out.set(.6, -1, -.2)); d.reach('armR', 'foreR', 'handR', p.set((HELD.left - .06) * k, (HELD.low + y) * k, HELD.ahead * k), out.set(-.6, -1, -.2)); };
const COATS = [[.16, .2, .26], [.34, .19, .08], [.14, .2, .13]] as const, COUNT = RAFTS.length, /** shapes of each */ KINDS = 5;

/** All that moves of them: three rafts, their people, and the five shapes of each, and the lift net over there */
export class Rafts {
  readonly movers: { shape: Shape; at(s: number, m: THREE.Matrix4): void }[]; readonly all: readonly Live[]; readonly meshes: THREE.Mesh[];
  private readonly m = Array.from({ length: COUNT * KINDS + 2 }, () => new THREE.Matrix4()); private readonly fires = Array.from({ length: COUNT }, () => new THREE.Vector4(0, -999, 0, 0)); private readonly rings = Array.from({ length: COUNT }, () => new THREE.Vector4(0, -999, 0, 9)); private readonly ringed: N = uniformArray(this.rings);
  private readonly q = new THREE.Quaternion(); private readonly e = new THREE.Euler(0, 0, 0, 'YXZ'); private readonly v = new THREE.Vector3(); private readonly one = new THREE.Vector3(1, 1, 1);
  /** where a bird touched the water in this picture */ wet: Vec | null = null; private readonly water0: N = uniform(LOW); private t = 0; private hour = Date.now() / 1000 / 120 % 24;
  constructor() {
    const shapes = RAFTS.flatMap((_, n) => [body(n), pole(), shaped((s) => { bird(s); }), shaped((s) => { bird(s, { low: true, fish: true }); }), shaped((s) => { bird(s, { fish: true }); })]); shapes.push(shaped(boom), shaped(net)); this.movers = shapes.map((shape, i) => ({ shape, at: (_: number, to: THREE.Matrix4) => { to.copy(this.m[i]!); } }));
    this.all = RAFTS.map((_, n) => ({ who: { id: `river-bank/fisher-${n + 1}`, role: 'watcher', voice: (['tiles', 'porter', 'bun'] as const)[n]!, seed: 7300 + n * 53, pace: 0, stops: [], walks: [] }, pos: { x: 0, y: LOW, z: 0 }, vel: { x: 0, y: 0, z: 0 }, facing: 0, doing: 'stand', look: null, far: 0, idle: true, act: null, job: null, pose: poles(n), holds: [], wears: { coat: [...COATS[n]!], trim: [.09, .06, .04], legs: [.03, .035, .045] }, tall: 1 }));
    this.meshes = typeof document === 'undefined' ? [] : [this.pools(), this.water(), this.drops(), this.flames(), this.embers()]; this.puts(0);
  }
  /** the light each of them carries, `first` its place among the lamps */ carries(hands: Hands, first: number): void { for (const [i, f] of FIRES.entries()) hands.carry(first + i, f.at[0], f.at[1], f.at[2]); }
  /** the net hangs from its boom, over the water or in it at any tide */
  private lifts(water: number): void {
    const q = by(LIFT.z, LIFT.out), yaw = over(LIFT.z), deep = Math.acos(Math.min(.95, Math.max(.02, (water - .3 - STREET - AXLE + HANGS) / REACH))), a = .42 + (deep - .42) * dips(this.t) + Math.sin(this.t * .7) * .006, out = Math.sin(a) * REACH, up = AXLE + Math.cos(a) * REACH, at = FIRES[COUNT]!.at;
    this.m[COUNT * KINDS]!.compose(this.v.set(q.x, STREET + AXLE, q.z), this.q.setFromEuler(this.e.set(a, yaw, 0)), this.one); at[0] = q.x + Math.sin(yaw) * out; at[1] = STREET + up - 1.35; at[2] = q.z + Math.cos(yaw) * out;
    this.m[COUNT * KINDS + 1]!.compose(this.v.set(at[0], STREET + up, at[2]), this.q.setFromEuler(this.e.set(0, yaw + Math.sin(this.t * .5) * .03, 0)), this.one);
  }
  puts(dt: number): void {
    this.t += dt; this.wet = null;  this.hour = (this.hour + dt / 120) % 24; const water = WATER.y ?? level(this.hour), { t } = this; this.lifts(water); this.water0.value = water;
    for (let n = 0; n < COUNT; n++) {
      const r = raft(n, RAFTS[n]!.from * roundOf(n) + t * SPEED), roll = Math.sin(t * .8 + n * 2) * .02, y = water + Math.sin(t * 1.1 + n) * .012, c = Math.cos(r.yaw), s = Math.sin(r.yaw), from = n * KINDS, put = (i: number, x: number, up: number, z: number, yaw = 0, pitch = 0, lean = 0): void => { this.m[from + i]!.compose(this.v.set(r.x + x * c + z * s, y + up, r.z - x * s + z * c), this.q.setFromEuler(this.e.set(pitch, r.yaw + yaw, lean)), this.one); }, away = (i: number): void => { put(i, 0, -60, 0); };
      put(0, 0, 0, 0, 0, 0, roll);
      const man = this.all[n]!, back = -1.35; man.pos.x = r.x + back * s; man.pos.z = r.z + back * c; man.pos.y = y + .13; man.facing = r.yaw; const push1 = push(t + n * 2); put(1, HELD.left - .03 + .03 * push1, .13 + HELD.top + .55 + push1 * .12, back + HELD.ahead + .1, 0, .16, .05);
      const d = t + n * 7.3, doing = does(d), [bx, by, bz] = dives(d), u = d % DIVE.all; for (const i of [2, 3, 4]) away(i); if (doing === 'sits') put(u >= DIVE.home || u < 1.6 ? 4 : 2, bx, by, bz, -1.1); else if (doing === 'leaps') put(2, bx, by, bz, -.8, (u - DIVE.goes) / (DIVE.under - DIVE.goes) * 1.9); else if (doing === 'swims') put(3, bx, by, bz, 2.3); else if (doing === 'climbs') put(4, bx, by, bz, 2.3);
      // (rings where it goes in, and where it comes up)
      const ring = this.rings[n]!, since = u >= DIVE.up ? u - DIVE.up : u - DIVE.under; if (since >= 0 && since < dt * 1.5 + .02) { const q = u >= DIVE.up ? [-2.05, 2.7] : [-1.25, 2.5]; ring.set(r.x + q[0]! * c + q[1]! * s, 0, r.z - q[0]! * s + q[1]! * c, 0); if (dt) this.wet = { x: ring.x, y: water, z: ring.z }; } ring.w = since < 0 ? 9 : since; ring.y = water + .03;
      const f = this.fires[n]!; f.set(r.x + FIRE.ahead * s, y + FIRE.up, r.z + FIRE.ahead * c, n * 3.7); const at = FIRES[n]!.at; at[0] = f.x; at[1] = f.y + .5; at[2] = f.z;
    }
  }
  gone(): void { for (const f of FIRES) f.at[1] = -999; }
  /** Three flames in one draw: each a sheet that turns to the lens, and in it tongues that run upward */
  private flames(): THREE.Mesh {
    const at: N = uniformArray(this.fires), k: N = attribute('own', 'float'), f: N = at.element(k.toInt()), off: N = (cameraPosition as N).sub(f.xyz), side: N = normalize(vec3(off.z, 0, off.x.negate())), g = sheets(COUNT), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }), q: N = positionGeometry;
    m.positionNode = f.xyz.add(side.mul(q.x.mul(1.55))).add(vec3(0, q.y.mul(2.05).add(.78), 0));
    m.colorNode = Fn(() => {
      const t: N = (time as N).add(f.w), y: N = q.y.add(.5).toVar(), x: N = q.x.mul(2.8).add(sin(y.mul(7).sub(t.mul(6.1))).mul(y).mul(.2)).add(sin(y.mul(15).sub(t.mul(11.3))).mul(y).mul(.09)).toVar();
      const tongue = (c: N, wide: N, high: N): N => { const v: N = y.div(high); return smoothstep(1, .25, x.sub(c).abs().div(wide.mul(v.mul(3).clamp(0, 1).mul(.55).add(.45)).mul(float(1).sub(v).max(.001).pow(.75)))).mul(smoothstep(1, .8, v)); };
      const body1: N = tongue(float(0), float(.62), sin(t.mul(8.7)).mul(.1).add(.82)).max(tongue(sin(t.mul(2.3)).mul(.1).sub(.3), float(.34), sin(t.mul(10.9).add(1)).mul(.13).add(.55))).max(tongue(sin(t.mul(2.9)).mul(.1).add(.32), float(.32), sin(t.mul(9.7).add(2)).mul(.13).add(.48))).toVar(), hot: N = body1.mul(float(1).sub(y.mul(1.05))).clamp(0, 1);
      // (its foot is in the basket, not cut off over it)
      return mix(vec3(1, .16, .015), vec3(1, .62, .17), hot).mul(body1).mul(smoothstep(0, .16, y)).mul(smoothstep(.5, .42, q.x.abs())).mul(hot.mul(2.2).add(.5));
    })();
    const mesh = new THREE.Mesh(g, m); mesh.name = 'fires on the rafts'; mesh.frustumCulled = false; mesh.renderOrder = 8; return mesh;
  }
  /** The light of each fire on the water below it: a wide warm pool, broken into strokes by the swell */
  private pools(): THREE.Mesh {
    const f: N = (uniformArray(this.fires) as N).element((attribute('own', 'float') as N).toInt()), q: N = positionGeometry, m = glows(), p: N = vec2(q.x, q.y).mul(11);
    m.positionNode = vec3(f.x.add(q.x.mul(11)), this.water0.add(.02), f.z.add(q.y.mul(11))); const far: N = length(p), t: N = time, stroke: N = sin(p.y.mul(5.1).add(sin(p.x.mul(1.7).add(t.mul(.6))).mul(1.7)).sub(t.mul(1.4))).mul(sin(p.x.mul(3.3).sub(t.mul(.9)).add(p.y.mul(1.9)))).mul(.5).add(.5);
    m.colorNode = vec3(1, .36, .07).mul(exp(far.mul(-.62))).mul(stroke.pow(2).mul(.5).add(.13)).mul(sin(t.mul(9.1).add(f.w)).mul(.06).add(.94)).mul(smoothstep(5.4, 3.4, far)); return sheet('pools of light', sheets(COUNT), m, 6);
  }
  /** embers that go up from the baskets, sway and are gone */
  private embers(): THREE.Mesh {
    const many = 16, own: N = (attribute('own', 'float') as N).toInt(), f: N = (uniformArray(this.fires) as N).element(own.div(many)), k: N = float(own).mul(1.37), turn: N = (time as N).mul(hash(k).mul(.25).add(.4)).add(hash(k.add(9))), s: N = fract(turn), roll: N = k.add(floor(turn).mul(3.1)), q: N = positionGeometry, m = glows();
    const c: N = f.xyz.add((vec3 as N)(sin(s.mul(5).add(hash(roll).mul(6.28))).mul(s).mul(.5).add(hash(roll.add(2)).sub(.5).mul(.35)), s.mul(hash(roll.add(4)).mul(1.8).add(1.5)).add(.3), sin(s.mul(4).add(hash(roll.add(5)).mul(6.28))).mul(s).mul(.5).add(hash(roll.add(6)).sub(.5).mul(.35)))), size: N = float(.035).mul(float(1).sub(s.mul(.6)));
    m.positionNode = facing(c, q, size, size); m.colorNode = vec3(2.2, .75, .16).mul(smoothstep(.5, .1, length(vec2(q.x, q.y)))).mul(smoothstep(1, .55, s)); return sheet('embers', sheets(COUNT * many), m, 9);
  }
  /** what flies up where a bird goes in or comes up: a crown of drops with the fire in them */
  private drops(): THREE.Mesh {
    const many = 26, own: N = (attribute('own', 'float') as N).toInt(), r: N = this.ringed.element(own.div(many)), k: N = float(own).mul(2.13), t: N = r.w, q: N = positionGeometry, m = glows(), a: N = hash(k).mul(6.283), out: N = hash(k.add(1)).mul(1.1).add(.25), up: N = hash(k.add(2)).mul(2.3).add(1.5), y: N = up.mul(t).sub(t.mul(t).mul(4.9)), size: N = hash(k.add(3)).mul(.045).add(.022);
    m.positionNode = facing(r.xyz.add(vec3(a.cos().mul(out.mul(t).add(.1)), y, a.sin().mul(out.mul(t).add(.1)))), q, size, size.mul(2.1)); m.colorNode = vec3(1.5, .92, .5).mul(smoothstep(.5, .1, length(vec2(q.x, q.y)))).mul(smoothstep(-.02, .04, y)).mul(smoothstep(1.2, .9, t)); return sheet('drops of the birds', sheets(COUNT * many), m, 9);
  }
  /** the rings of the divers, in the fire's own colour */
  private water(): THREE.Mesh {
    const at: N = this.ringed, r: N = at.element((attribute('own', 'float') as N).toInt()), q: N = positionGeometry, m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
    m.positionNode = r.xyz.add(vec3(q.x, 0, q.y).mul(8)); const far: N = length(vec2(q.x, q.y)).mul(8), t: N = r.w, wave: N = cos(far.sub(t.mul(.85)).mul(13)).mul(.5).add(.5).pow(3).mul(exp(far.sub(t.mul(.85)).pow(2).mul(-2.6)));
    /* (the side away from the fire is as bright: it is the whole of the ring one is to see) */ const foam: N = smoothstep(.7, .1, far.sub(t.mul(.4)).abs()).mul(sin(q.x.mul(170)).mul(sin(q.y.mul(190))).mul(.5).add(.5)).mul(smoothstep(1.3, .1, t)); m.colorNode = vec3(1.1, .52, .17).mul(wave.mul(smoothstep(3.6, .3, t)).add(foam.mul(.8))).mul(smoothstep(4, 3, far)); const mesh = new THREE.Mesh(sheets(COUNT), m); mesh.name = 'rings of the birds'; mesh.frustumCulled = false; mesh.renderOrder = 7; return mesh;
  }
}

const glows = (): THREE.MeshBasicNodeMaterial => new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
const sheet = (name: string, g: THREE.BufferGeometry, m: THREE.Material, order: number): THREE.Mesh => { const mesh = new THREE.Mesh(g, m); mesh.name = name; mesh.frustumCulled = false; mesh.renderOrder = order; return mesh; };
/** TSL: a square at `c` that faces the lens */
function facing(c: N, q: N, wide: N, high: N): N { const off: N = normalize((cameraPosition as N).sub(c)), side: N = normalize(vec3(off.z, 1e-4, off.x.negate())), top: N = off.cross(side); return c.add(side.mul(q.x.mul(wide))).add(top.mul(q.y.mul(high))); }

/** The lift net: how long its boom is, how high it turns, how far under its tip the net's corners hang, half as wide as it is */ const REACH = 5.2, AXLE = .8, HANGS = 1.75, HALF = 1.6;
/** 0: up in the air, 1: in the water. It stays up a while with what it has caught, goes in, waits, and is hauled out by a man's weight */
export const dips = (t: number): number => { const u = t % 38, soft2 = (k: number): number => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); }; return soft2((u - 14) / 6) - soft2((u - 29) / 5); };
function boom(s: Shape): void { for (const x of [-.85, .85]) s.tube([[x, 0, 0], [x * .45, REACH / 2, .05], [0, REACH, 0]], .055, BAMBOO, 7, true); for (const [y, x] of [[1.3, .66], [2.6, .4]] as const) s.tube([[-x, y, .02], [x, y, .02]], .035, BAMBOO, 6, true); /* the other arm, with stones for a weight */ s.tube([[0, 0, 0], [0, -.55, -1.5]], .06, BAMBOO, 7, true); for (const x of [-.2, .02, .22]) ball(s, [x, -.72, -1.45], .15, plain([.2, .19, .17], { grime: .5 }), 8); }
function net(s: Shape): void {
  const rope = plain([.46, .38, .22], { grime: .2 }), at = (u: number, v: number): V3 => { const x = (u * 2 - 1) * HALF, z = (v * 2 - 1) * HALF; return [x, -HANGS - .75 * (1 - (u * 2 - 1) ** 2) * (1 - (v * 2 - 1) ** 2), z]; }, n = 13;
  for (const x of [-1, 1]) for (const z of [-1, 1]) s.tube([[0, 0, 0], [x * HALF * .45, -.12, z * HALF * .45], [x * HALF * .85, -.75, z * HALF * .85], [x * HALF, -HANGS, z * HALF]], .032, BAMBOO, 6, true);
  for (let i = 0; i <= n; i++) for (const way of [0, 1]) s.tube(Array.from({ length: 9 }, (_, k) => way ? at(i / n, k / 8) : at(k / 8, i / n)), i % n ? .009 : .022, rope, 3);
  for (let i = 0; i < 9; i++) soft(s, [Math.cos(i * 2.4) * .1 * Math.sqrt(i), -HANGS - .66 + i % 3 * .03, Math.sin(i * 2.4) * .1 * Math.sqrt(i)], [.24, .06, .07], SILVER, i, 7); s.tube([[0, 0, 0], [0, -.95, 0]], .008, rope, 4); s.at([0, -1.3, 0], 0, () => { lantern(s, { size: .24, colour: [1, .5, .13] }); }); s.lamps.length = 0;
}
/** so many squares of 1 m, each with its number */
function sheets(n: number): THREE.BufferGeometry { const g = new THREE.BufferGeometry(), at: number[] = [], own: number[] = [], index: number[] = []; for (let i = 0; i < n; i++) { for (const [x, y] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]] as const) { at.push(x, y, 0); own.push(i); } index.push(...[0, 1, 2, 0, 2, 3].map((k) => k + i * 4)); } g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('own', new THREE.Float32BufferAttribute(own, 1)); g.setIndex(index); return g; }

/** its people and its sound, as long as he is near */
export function fishers(game: Pick<Game, 'scene' | 'hero'>, rafts: Rafts): Extra {
  const at = (x: number, z: number): Vec => ({ x, y: LOW - 1, z }), gone = brings(game.scene, { on: 'river-bank', box: { min: at(-86, -70), max: { x: -48, y: LOW + 4, z: 3 } }, wakes: 45, mute: true, now: () => rafts.all }), sound = new RaftSound();
  // (the look moves the rafts: src/districts/river-bank/look.ts)
  return { draw() { const h = game.hero.pos, to = PAGE.audio?.into('ambience'), off = (x: number, y: number, z: number): number => Math.hypot(h.x - x, h.y - y, h.z - z); if (to) sound.plays(to.ctx, to.to, Math.min(...FIRES.map(({ at: [x, y, z] }) => off(x, y, z))), rafts.wet && off(rafts.wet.x, rafts.wet.y, rafts.wet.z)); }, stop() { gone(); sound.stop(); } };
}

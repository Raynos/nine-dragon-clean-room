// What mission 5 brings along on Red Door's roof and into the air before it: the envelopes and Kang's boots on the table, the hole in the cliff he comes out of and the flight from it,
// the company's lift, and the New Tower's windows, which go out at nine. The tower itself is the city's (src/districts/new-tower): its fronts are laid over with panes of ours.
import * as THREE from 'three/webgpu';
import type { Game, Playing } from '../../pages/one/types';
import type { Vec } from '../core/hook';
import type { BoxCol } from '../core/physics';
import { SILL, STOREY, WIDE, face, floorsOf } from '../districts/new-tower/plan';
import { RED_DOOR } from '../districts/red-door/doorway';
import { P, type Paint, type Shape } from '../look/hall/paints';
import type { V3 } from '../look/parts/shape';
import { signs, type Hung } from '../look/hall/station-signs';
import { dice } from '../look/stand/street';
import { soft, turned } from '../look/things/make';
import type { Goes } from './plain';
import { LOW } from './m4/where';
import { TOP } from './m4/table';
import { HOLE, HOLE_MARKS, PARAPET, ROOF, STEP_MARKS } from './m5-where';

const PI = Math.PI, V = (x: number, y: number, z: number): Vec => ({ x, y, z }), flat = (r: number, g: number, b: number, glow = 0): Paint => ({ scan: 'plain', tint: [r, g, b], glow }), PAPER = flat(0.72, 0.68, 0.58);

// ---------------------------------------------------------------- the table with the envelopes
/** as many of nine thousand as one sees, and what is stamped on each. The table's top is mission 4's, 1.3 m before him (HOME) */
export function unopened(shape: Shape): Hung[] {
  const r = dice(51), stamps: Hung[] = [], Z = -1.3;
  shape.box([-TOP.x, TOP.high - 0.05, Z - TOP.z], [TOP.x, TOP.high, Z + TOP.z], P.wood, { bevel: 0.01 }); for (const x of [-1, 1]) for (const z of [-0.5, 0.5]) shape.box([x - 0.04, 0, Z + z - 0.04], [x + 0.04, TOP.high - 0.05, Z + z + 0.04], P.wood);
  /* (what does not go on the table lies in a crate behind it) */ shape.box([0.05, 0, -2.76], [0.85, 0.34, -2.24], P.wood, { bevel: 0.01 });
  for (let i = 0; i < 90; i++) { const crate = i % 3 === 0, x = crate ? 0.45 + 0.26 * (2 * r() - 1) : 0.92 * (2 * r() - 1), z = crate ? -2.5 + 0.18 * (2 * r() - 1) : -1.8 + 1 * r(), y = (crate ? 0.34 : TOP.high) + 0.012 * Math.floor(r() * 14); const turned = 40 * (r() - 0.5); shape.at([x, y, z], turned, () => shape.box([-0.11, 0, -0.06], [0.11, 0.011, 0.06], PAPER)); if (i % 3) stamps.push({ at: [x, y + 0.0125, z], yaw: (turned * PI) / 180, flat: true, k: 1.3 }); }
  // Kang's boots: black rubber that he wipes every evening, pale soles, a band round the top. One has sunk in at the ankle
  const RUBBER: Paint = { scan: 'plain', tint: [0.022, 0.022, 0.026], wet: 0.85 }, SOLE: Paint = { scan: 'plain', tint: [0.3, 0.24, 0.15] };
  for (const [x, turn, lean] of [[0.68, -7, 0], [0.87, 9, 0.02]] as const) shape.at([x, 0.78, -0.93], turn, () => {
    soft(shape, [0, 0.016, 0.075], [0.104, 0.098, 0.275], RUBBER, 3, 18, 2.4); for (const [z, w, d] of [[0.13, 0.108, 0.16], [-0.025, 0.088, 0.085]] as const) soft(shape, [0, 0, z], [w, 0.026, d], SOLE, 5, 16, 3.4);
    turned(shape, [lean * 0.4, 0.06, -0.012], [[0.046, 0], [0.05, 0.03], [0.047, 0.07], [0.05, 0.14], [0.056, 0.22], [0.058, 0.25], [0.062, 0.252], [0.062, 0.272], [0.055, 0.274], [0.051, 0.24], [0, 0.2]], RUBBER, 22);
    for (const y of [0.1, 0.118]) shape.tube(Array.from({ length: 9 }, (_, k): V3 => { const a = -1.1 + (2.2 * k) / 8; return [lean * 0.4 + 0.05 * Math.sin(a), y - 0.012 * Math.cos(a), -0.012 + 0.05 * Math.cos(a)]; }), 0.004, RUBBER, 6);
  });
  return stamps;
}
export const stamped = (all: readonly Hung[]): THREE.Object3D => signs('stamp', all);

// ---------------------------------------------------------------- the hole in the cliff
const STONE: Paint = { scan: 'concrete-stained', tint: [0.62, 0.6, 0.56], wet: 0.5, grime: 0.9 }, IRON: Paint = { scan: 'metal-flaking', tint: [0.3, 0.24, 0.2], wet: 0.5, grime: 0.8 }, BLACK = flat(0.006, 0.006, 0.007);
/** a sill of concrete, a frame round the black, and the cables that come out over it and go down the rock */
export function hole(s: Shape): void {
  s.box([-2, -0.6, -2.4], [2, 0, 3.4], STONE, { bevel: 0.03 }); for (const a of [-1, 1]) s.box([a * 1.7 - 0.35, 0, -2.4], [a * 1.7 + 0.35, 2.9, 0.3], STONE, { bevel: 0.03 }); s.box([-2.05, 2.5, -2.4], [2.05, 3.2, 0.34], STONE, { bevel: 0.03 }); s.box([-1.4, 0, -2.4], [1.4, 2.5, -0.9], BLACK);
  for (let i = 0; i < 5; i++) { /* (under the roof along the left wall, and down before its pillar: across the middle they hid him) */ const x = -1.28 + 0.13 * i, k = 0.05 + 0.012 * (i % 3), out = 0.42 + 0.07 * i; s.tube([[x, 2.4, -0.95], [x, 2.4, out - 0.12], [x - 0.2, 2.22, out], [-1.95 + 0.06 * i, 1.4, out], [-2.12, 0.1, out], [-2.16, -1.6, out], [-2.3, -9, -0.4]], k, P.black); }
  for (const x of [-1.96, 1.96]) { s.tube([[x, 1, 0.5], [x, 1, 3.3]], 0.03, IRON); s.tube([[x, 0, 0.5], [x, 1, 0.5]], 0.03, IRON); s.tube([[x, 0, 3.3], [x, 1, 3.3]], 0.03, IRON); } s.box([1.1, 2.12, 0.28], [1.34, 2.36, 0.42], flat(1, 0.62, 0.3, 0.7), { bevel: 0.03 });
}
export const holeSolids = (): BoxCol[] => { const turn = { x: 0, y: Math.sin(HOLE.out / 2), z: 0, w: Math.cos(HOLE.out / 2) }; return ([[0, -0.3, 0.5, 2, 0.3, 2.9], [0, 1.6, -1.4, 2.05, 1.6, 0.5], [-1.85, 1.45, -1, 0.35, 1.45, 1.3], [1.85, 1.45, -1, 0.35, 1.45, 1.3]] as const).map(([x, y, z, hx, hy, hz]) => ({ ...HOLE.to(x, y, z), hx, hy, hz, rot: turn })); };

/** where he comes down: before the theatre's steps */ export const LANDS = RED_DOOR.to(0, LOW, 6);
const level = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
/** the terrace before the red door, under his feet */ const there = (p: Vec): boolean => { const q = RED_DOOR.from(p); return Math.abs(q.y - LOW) < 1.2 && Math.abs(q.x) < 12 && q.z > -1 && q.z < 12; };
/** The straight way home runs into a brace of the New Tower, the high roof beside the hole and the cliff over the terrace: so he is led by these, each in sight of the one before it, and comes down along the terrace. All in free air */
export const AIR: readonly Vec[] = [{ x: 94, y: 255, z: -78 }, { x: 112, y: 245, z: -40 }, { x: 136, y: 216, z: 16 }, LANDS];
/** how many of them he is by, when he was by `n`: near it, or past it as seen from the one before */ export const passed = (p: Vec, n: number): number => { const at = AIR[n]!, was = AIR[n - 1]; return n < AIR.length - 1 && (level(p, at) < 7 || /* (the first one: by the brace on its right side, or far beyond it) */ (was ? (p.x - at.x) * (at.x - was.x) + (p.z - at.z) * (at.z - was.z) > 0 : (p.x > 88 && p.z > at.z - 1) || p.z > -46)) ? n + 1 : n; };
/** m/s */ const SLOW = 5.5;
/** m he still has to go, when he is by `n` of them */ export const left = (p: Vec, n: number): number => AIR.slice(n).reduce((m, q, i) => m + level(i ? AIR[n + i - 1]! : p, q), 0);
/** the high roof lies under him, or its edge is beside him */ export const high = (p: Vec): boolean => p.z < -30 && p.x - p.z > 157;
/** m/s up or down: the warm draught out of the tunnel holds him over that roof, however late he opened the umbrella */ export const draught = (y: number): number => Math.max(-1, Math.min(4, (256 - y) * 0.8));
/** Out of the hole with a run, and down over the whole valley under the umbrella. The wind takes him down as fast as the way asks for, so that nobody hangs over the terrace, and nobody falls
 *  short of it. Whoever does all the same stands at the hole's edge again. `city`: all of it is in the city's metres */
export const flight = (city: Game, /** the place under it is there */ comes: (at: Vec) => Promise<void>, dark: (work: () => unknown) => void): (() => Playing) => () => {
  const { hero } = city, rides = city.aboard, from = HOLE.to(0, 0, 3.2); city.aboard = () => true; hero.umbrella = true; let air = 0, off = false, back = false, by = 0, low = 0; void comes(LANDS);
  const playing: Goes = {
    get to() { const p = hero.pos; /* (at the edge it points down to the terrace) */ return !off && hero.grounded && p.y > HOLE.at.y - 1 && level(p, from) > 0.7 ? { ...from } : /* (straight there: he flies. The arrow led him by the roads, down on to the next roof, and from there he was put back into the hole, time and again) */ { ...AIR[by]!, sees: true } as Vec; }, hands: 'walk',
    tick(dt) {
      const { pos, vel } = hero, long = Math.max(2, left(pos, by) - 3), v = Math.max(5, Math.hypot(vel.x, vel.z)), drop = pos.y - LANDS.y;
      if (hero.st === 'glide') by = passed(pos, by); /* (the wind stands against him till he is by the first of them: at full pace he was in the brace before he had looked where to go) */ if (hero.st === 'glide' && !by && v > SLOW) { vel.x *= SLOW / v; vel.z *= SLOW / v; }
      if (hero.st === 'glide' && drop > 0.2) { const goes = !by || high(pos) ? draught(pos.y) : -Math.min(9, Math.max(0.7, drop * v / long)), most = 26 * dt; vel.y += Math.max(-most, Math.min(most, goes - vel.y)); /* (his strength lasts for 20 s under it, and whoever turned late fell out of the air before the terrace) */ hero.stamina = Math.max(hero.stamina, 30); }
      air = hero.grounded || hero.st === 'glide' ? 0 : air + dt; if (hero.st === 'glide') off = true; if (hero.grounded && there(pos)) return 'done';
      /* (before the hole the draught bears him a little without the umbrella too: a second late, and he hung on the ledge 14 m below, for good) */ if (!off && !hero.grounded && pos.y > HOLE.at.y - 11 && vel.y < -4) vel.y = -4; low = !off && pos.y < HOLE.at.y - 3 && (hero.grounded || hero.st === 'hang') ? low + dt : 0;
      if (!back && (drop < -6 || (off && hero.grounded) || low > 1)) { back = true; dark(() => { const m = HOLE_MARKS.start!; /* (at its edge, for the next leap) */ city.put({ at: HOLE.to(m.at.x, m.at.y, 2.8), facing: HOLE.out }); off = false; air = by = low = 0; back = false; }); }
      return 'on';
    },
    get prompt() { return air > 0.25 ? { press: 'jump' as const, text: 'Hold: the umbrella' } : !off && hero.grounded && hero.pos.y > HOLE.at.y - 1 ? { press: 'jump' as const, text: 'Jump, and hold: the umbrella' } : null; }, stop() { city.aboard = rides; hero.umbrella = false; hero.fold(); },
  };
  return playing;
};

// ---------------------------------------------------------------- the company's lift
/** Its shaft stands in the gorge's air before the terrace, and the car goes up in it, lit and full, as every night (the red door's metres) */
export function lift(): { group: THREE.Group; draw(dt: number): void } {
  const group = new THREE.Group(), L = STEP_MARKS.lift!.at, iron = new THREE.MeshStandardNodeMaterial({ color: 0x16181b, roughness: 0.6, metalness: 0.5 }), man = new THREE.MeshBasicNodeMaterial({ color: 0x17120e }), HIGH = 110, m = new THREE.Matrix4(); group.position.set(L.x, L.y - 40, L.z);
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, HIGH, 0.2), iron, 4); [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]].forEach(([x, z], i) => posts.setMatrixAt(i, m.makeTranslation(x!, HIGH / 2, z!))); const n = Math.floor(HIGH / 6), bars = new THREE.InstancedMesh(new THREE.BoxGeometry(3, 0.12, 0.12), iron, n * 2); for (let i = 0; i < n * 2; i++) bars.setMatrixAt(i, m.makeTranslation(0, (i >> 1) * 6, i % 2 ? 1.5 : -1.5));
  const car = new THREE.Group(), glass = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.6, 2.7), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(1.5, 1.05, 0.55) })); glass.position.y = 1.4; car.add(glass); for (const [x, y] of [[-1, 0], [-0.45, 0.06], [0.1, -0.05], [0.6, 0.08], [1.05, 0]] as const) { const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.15, 3, 8), man); body.position.set(x, 0.95 + y, -1.38); body.scale.z = 0.1; car.add(body); const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), man); head.position.set(x, 1.9 + y, -1.38); head.scale.z = 0.1; car.add(head); }
  group.add(posts, bars, car); for (const o of [posts, bars]) o.frustumCulled = false; let t = 9; return { group, draw(dt) { t += dt; car.position.y = 1 + (HIGH - 6) * ((t % 34) / 34); } };
}

// ---------------------------------------------------------------- the low wall, and the New Tower before it
/** a coping of planks over the wall and its rail, on which she sits (PARAPET's metres) */
export function coping(s: Shape): void { const { edge, high } = ROOF; for (let i = 0; i < 4; i++) s.box([-3.2 + 0.02 * (i % 2), high - 0.06, edge - 0.32 + i * 0.16], [1.7 - 0.03 * (i % 3), high, edge - 0.17 + i * 0.16], { scan: 'wood-planks', tint: [0.6, 0.48, 0.34], wet: 0.4, grime: 0.7 }, { shift: i, bevel: 0.006 }); for (const x of [-2.9, -0.7, 1.45]) s.box([x - 0.12, 0, edge - 0.22], [x + 0.12, high - 0.06, edge + 0.24], P.cast, { bevel: 0.01 }); }
export const copingSolid = (): BoxCol => ({ ...PARAPET.to(-0.75, ROOF.high / 2, ROOF.edge), hx: 2.45, hy: ROOF.high / 2, hz: 0.32, rot: { x: 0, y: Math.sin(PARAPET.out / 2), z: 0, w: Math.cos(PARAPET.out / 2) } });

/** The tower's fronts that one sees from the wall: thirteen, three windows each, counted from left to right; storeys 1 to 31 are lit, and the top one of those is the story's floor 40. Bo's window is in it */
export const TOWER = { first: 31, fronts: 13, wide: 39, lit: 40, storeys: 31, rows: 42, his: 17 } as const;
const frontOf = (window: number): { n: number; k: number } => ({ n: TOWER.first - Math.floor((window - 1) / 3), k: 2 - (window - 1) % 3 });
const local = (storey: number, window: number, out = 0.42): THREE.Matrix4 => { const { n, k } = frontOf(window), { at, turn } = face(n, out), a = (turn * PI) / 180, x = (k - 1) * (WIDE / 3 - 0.06), y = SILL[1] + storey * STOREY + 2; return new THREE.Matrix4().makeRotationY(a).setPosition(at[0] + Math.cos(a) * x, y, at[2] - Math.sin(a) * x); };
/** the walls between them, over what the city has painted there: from the sill up, in the city's metres */
export function fronts(s: Shape): void {
  const WALL: Paint = { scan: 'concrete-cast', tint: [0.5, 0.5, 0.52], wet: 0.3, grime: 0.5 }; for (let n = TOWER.first + 1; n > TOWER.first - TOWER.fronts - 1; n--) { const { at, turn } = face(n % 32, 0.3), h = WIDE / 2 + 0.04, y0 = SILL[1], y1 = y0 + floorsOf(n % 32) * STOREY; s.at([at[0], 0, at[2]], turn, () => { s.quad([-h, y0, 0], [h, y0, 0], [h, y1, 0], [-h, y1, 0], WALL); s.box([-0.2 - h, y0, 0], [0.2 - h, y1, 0.4], WALL); for (let y = y0; y < y1; y += STOREY) s.box([-h, y - 0.12, 0], [h, y + 0.12, 0.2], WALL); }); }
}
export class Windows {
  readonly mesh: THREE.InstancedMesh; private readonly tone: number[]; private readonly c = new THREE.Color();
  constructor() {
    const { wide, rows: all } = TOWER, r = dice(40); this.tone = Array.from({ length: all * wide }, () => 0.72 + 0.5 * r()); this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 2.1), new THREE.MeshBasicNodeMaterial({ color: 0xffffff }), all * wide); this.mesh.frustumCulled = false;
    for (let f = 0; f < all; f++) for (let w = 1; w <= wide; w++) { this.mesh.setMatrixAt(f * wide + w - 1, local(f, w)); this.set(f, w, f < TOWER.storeys ? 1 : 0); }
  }
  /** `storey` from 0 */ set(storey: number, w: number, k: number): void { const i = storey * TOWER.wide + w - 1; this.mesh.setColorAt(i, this.c.setRGB(1.55, 0.62, 0.16).multiplyScalar(k * this.tone[i]!).add(DARK)); }
  paint(): void { this.mesh.instanceColor!.needsUpdate = true; }
  /** where a window's middle is, in the city */ static at(storey: number, w: number): Vec { const p = new THREE.Vector3().setFromMatrixPosition(local(storey, w)); return V(p.x, p.y, p.z); }
}
const DARK = new THREE.Color(0.012, 0.018, 0.028);
/** the story's floor of a storey of ours, 1 to 40 (and beyond) */ export const floorOf = (storey: number): number => 1 + storey * (TOWER.lit - 1) / (TOWER.storeys - 1);

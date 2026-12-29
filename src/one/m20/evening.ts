// Mission 20, afterwards (missions/m16-m20.md, "7. Afterwards"): some weeks later, twenty to nine, on the terrace where the theatre stood, by Kang's red door. The show is on, and his seat is
// empty. Tao takes his hat from its peg. The lamp on the stage goes out, the lady comes down through the seats and knocks from the inside. Whoever stands on the mat asks who it is.
//
//   cut    he asks. People come out under her sword; Shek nails up his list; Bo has a report; Yun brings tea
//   turn   he asks. A stair by the river, and she on it with two cans; Yun comes down with a man on her back. An orange lies on the step
//   hand   she asks, and counts whoever comes through. Most go round. Bo doesn't. Yun adds it up, and tears it across
//
// The three are as long as one another (HOME). The stage, the stools and the door are mission 8's (m8/bury.ts, m8/show.ts), but not where they
// stood: there the next house begins 1.3 m behind the door. In the weeks since they have laid a floor of boards out from the terrace's rail, over the gorge (EVE): -z the stage, the door at DOOR.z,
// and +z the street behind it, up to the rail. The stair by the river is a set of its own, hung in the dark over the gorge (SET), and seen only from its own lens.
import * as THREE from 'three/webgpu';
import type { Beat, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clamp, lerp } from '../../core/rng';
import { ZHEN } from '../../duel/body';
import { SHEK } from '../../foes/bosses/shek-body';
import { YIP_BODY } from '../../foes/bosses/yip-body';
import type { GangRole } from '../../hero/gang';
import type { Hero } from '../../hero/hero';
import { block } from '../../kit/grey';
import { lendHat, seat } from '../../kit/people';
import type { Paint, Shape } from '../../look/parts/shape';
import { FEI } from '../fei';
import { BO_BODY } from '../m12/folk';
import { onHerBack } from '../m17/garden';
import { orange } from '../m18/small';
import { flat, once } from '../m2/talks';
import { Crowd4, type Sits } from '../m4/crowd';
import { COLD_LADY, MOTHER, PUBLIC, YUN } from '../m4/folk';
import { Doorway } from '../m3/where';
import { DOOR, high, SHOW, STAGE, way } from '../m8/show';
import { NOON } from '../m8/where';
import { walkArrow, type Chose } from './end';
import { hand, stands } from './both-hands';
import { swordLike } from '../m18/her';
import { headed, shot, Standing } from '../standing';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), PI = Math.PI, ease = (k: number): number => { const u = clamp(k, 0, 1); return u * u * (3 - 2 * u); };
/** s from the open door on: "Goodnight, miss.", and what each of the three has then. All end together */
export const HOME = {
  ends: 52, miss: 1.6,
  cut: { out: 5, every: 0.95, list: 17, blows: [18.2, 19, 19.7], names: 21.5, oranges: 29, tea: 36.5, owe: 40.5 },
  turn: { stair: 7, back: 25, orange: 26.6, leave: 31, takes: 34, owe: 41 },
  hand: { out: 5, every: 1.05, many: 4, family: 9.6, rest: 13, yip: 14.5, bo: 19, collar: 22.6, free: 25, through: 27.4, orange: 28.6, bill: 32, owe: 36.5, tears: 39, go: 40.8, last: 43.4, counts: 47, one: 48.2 },
} as const;
/** before the door: the board with the pegs, the hat and the sword on it; Kang's table; the low step with the orange */
export const PEGS = { hat: V(0.98, 1.7, DOOR.z + 0.2), sword: V(1.42, 1.72, DOOR.z + 0.12) } as const, TABLE = V(-2.5, 0, 6), STEP = V(1.35, 0.15, 5.75);
export const DOOR_MARKS = { start: { at: V(1.9, 0.05, 6.6), facing: PI - 0.5 }, mat: { at: V(0, 0.05, 5.15), facing: PI } } as const;
/** Which way to walk on the boards. The audience can hide the door, especially in portrait. */
const HAT = V(PEGS.hat.x, 0, DOOR.z), MAT = V(0, 0, DOOR.mat.z);
export function doorWalk(p: Vec, yaw: number, toHat: boolean): NonNullable<Playing['prompt']> {
  const arrow = walkArrow(p, toHat ? HAT : MAT, yaw);
  return { press: 'walk', text: arrow + (toHat ? ' Walk to the red door for your hat.' : ' Stand on the mat at the red door.') };
}

/** where that floor lies, in the terrace's metres turned as mission 8's: beside the heap, where nothing is in the gorge; and how far it reaches */
export const EVE = new Doorway(NOON.to(8.5, 0, -11.8), NOON.out), FLOOR = { side: 5, back: -6, till: 9.1 } as const;
const PLANK: Paint = { scan: 'wood-planks', tint: [0.62, 0.5, 0.38], wet: 0.35, grime: 0.6 }, WOOD: Paint = { scan: 'wood-planks', tint: [0.3, 0.2, 0.12], wet: 0.2, grime: 0.5 }, IRON: Paint = { scan: 'plain', tint: [0.16, 0.16, 0.16], metal: 0.7, wet: 0.3, grime: 0.4 }, STONE: Paint = { scan: 'concrete-plain', tint: [0.42, 0.4, 0.37], wet: 0.35, grime: 0.7 }, WHITE: Paint = { scan: 'plain', tint: [0.75, 0.73, 0.66], wet: 0.1 };
/** what stands there besides mission 8's: the board and its pegs, a meter that has stopped, with a flower in it, the table and its cups, the step */
export function porch(s: Shape): void {
  s.box([0.64, 1.62, DOOR.z - 0.02], [1.8, 1.82, DOOR.z + 0.03], WOOD, { bevel: 0.008 }); s.box([1.7, 0, DOOR.z - 0.05], [1.8, 1.9, DOOR.z + 0.05], WOOD, { bevel: 0.008 }); for (const p of [PEGS.hat, PEGS.sword]) s.tube([[p.x, 1.75, DOOR.z + 0.02], [p.x, 1.78, DOOR.z + 0.15]], 0.012, IRON, 8, true);
  s.box([1.62, 1.02, DOOR.z + 0.05], [1.88, 1.4, DOOR.z + 0.17], IRON, { bevel: 0.015 }); s.box([1.66, 1.2, DOOR.z + 0.168], [1.84, 1.34, DOOR.z + 0.176], WHITE); s.tube([[1.74, 1.38, DOOR.z + 0.12], [1.77, 1.52, DOOR.z + 0.14], [1.75, 1.62, DOOR.z + 0.17]], 0.006, { scan: 'plain', tint: [0.12, 0.3, 0.1] }, 6); for (let i = 0; i < 6; i++) { const a = (i * PI) / 3; s.box([1.75 + Math.cos(a) * 0.032 - 0.018, 1.63 + Math.sin(a) * 0.032 - 0.018, DOOR.z + 0.17], [1.75 + Math.cos(a) * 0.032 + 0.018, 1.63 + Math.sin(a) * 0.032 + 0.018, DOOR.z + 0.184], { scan: 'plain', tint: [0.75, 0.2, 0.14] }, { bevel: 0.006 }); }
  const { x, z } = TABLE; s.box([x - 0.5, 0.7, z - 0.35], [x + 0.5, 0.74, z + 0.35], WOOD, { bevel: 0.01 }); for (const i of [-1, 1]) for (const j of [-1, 1]) s.box([x + i * 0.44 - 0.025, 0, z + j * 0.29 - 0.025], [x + i * 0.44 + 0.025, 0.7, z + j * 0.29 + 0.025], WOOD); for (const [i, j] of [[0.1, 0.1], [0.24, -0.08], [0.05, -0.14]] as const) s.tube([[x + i, 0.74, z + j], [x + i, 0.8, z + j]], 0.034, WHITE, 14, true); s.tube([[x - 0.2, 0.74, z], [x - 0.2, 0.9, z]], 0.075, { scan: 'plain', tint: [0.32, 0.14, 0.08], wet: 0.5 }, 16, true);
  s.box([STEP.x - 0.5, 0, STEP.z - 0.2], [STEP.x + 0.5, STEP.y, STEP.z + 0.2], STONE, { bevel: 0.02 });
}
/** The floor itself: boards on beams, struts down to the rock, a low rail on both sides and behind the stage; poles with lanterns on a string. Towards the terrace it lies against the rail */
const { side, back: BACK, till: TILL } = FLOOR;
const POLES: readonly (readonly [x: number, z: number])[] = [[-side + 0.12, TILL - 0.4], [-side + 0.12, DOOR.z], [side - 0.12, DOOR.z], [side - 0.12, TILL - 0.4]];
export function boards(s: Shape): void {
  const n = 22, w = (2 * side) / n; for (let i = 0; i < n; i++) { const x = -side + i * w, cut = BACK + 3.4 + ((i * 7) % 5) * 0.9; for (const [a, b] of [[BACK, cut], [cut, TILL]] as const) s.box([x + 0.008, -0.06, a + 0.006], [x + w - 0.008, i % 3 === 1 ? -0.004 : 0, b - 0.006], PLANK, { bevel: 0.008, shift: i * 2 + (a === cut ? 1 : 0) }); }
  s.box([-side, -0.1, BACK], [side, -0.062, TILL], { scan: 'plain', tint: [0.012, 0.01, 0.008], wet: 0 }); for (const z of [BACK + 0.4, 0.6, 4.4, TILL - 0.4]) { s.box([-side, -0.34, z - 0.1], [side, -0.1, z + 0.1], WOOD, { bevel: 0.015 }); for (const x of [-side + 0.6, side - 0.6]) s.tube([[x, -0.3, z], [x * 0.8, -4.5, TILL + 1]], 0.09, WOOD, 8, true); }
  for (const x of [-side + 0.05, side - 0.05]) { for (let z = BACK + 0.1; z < TILL; z += 1.62) s.box([x - 0.04, 0, z - 0.04], [x + 0.04, 1.06, z + 0.04], WOOD); for (const y of [0.55, 1.02]) s.box([x - 0.025, y, BACK], [x + 0.025, y + 0.09, TILL], WOOD, { bevel: 0.01 }); } for (const y of [0.55, 1.02]) s.box([-side, y, BACK], [side, y + 0.09, BACK + 0.05], WOOD, { bevel: 0.01 });
  for (const [x, z] of POLES) s.tube([[x, 0, z], [x, 3.3, z]], 0.045, WOOD, 8, true); for (const [a, b] of [[POLES[0]!, POLES[3]!], [POLES[0]!, POLES[1]!], [POLES[3]!, POLES[2]!]] as const) { const p = (u: number): [number, number, number] => [lerp(a[0], b[0], u), 3.25 - 0.5 * Math.sin(PI * u), lerp(a[1], b[1], u)]; s.tube([0, 0.17, 0.33, 0.5, 0.67, 0.83, 1].map(p), 0.008, IRON, 5); for (const u of a[1] === b[1] ? [0.2, 0.4, 0.6, 0.8] : [0.33, 0.67]) { const [x, y, z] = p(u); s.tube([[x, y - 0.03, z], [x, y - 0.27, z]], 0.095, { scan: 'plain', tint: [1, 0.5, 0.2], glow: 0.9 }, 12, true); } }
}
export const boardSolids = () => [block(-side, side, -0.4, 0, BACK, TILL), block(-side, -side + 0.1, 0, 1.11, BACK, TILL), block(side - 0.1, side, 0, 1.11, BACK, TILL), block(-side, side, 0, 1.11, BACK, BACK + 0.05)] as const;
export const porchSolids = () => [block(1.7, 1.8, 0, 1.9, DOOR.z - 0.05, DOOR.z + 0.05), block(TABLE.x - 0.5, TABLE.x + 0.5, 0, 0.74, TABLE.z - 0.35, TABLE.z + 0.35), block(-DOOR.half, DOOR.half, 0, DOOR.high, DOOR.z - 0.04, DOOR.z + 0.04)] as const;

/** the stair by the river, from its own middle: up along +x, a wall behind it, and before it the gutter, where the water runs down */
export const SET = V(5.5, -7, -12.2), STAIR = { many: 26, rise: 0.17, run: 0.3, deep: 1.25, gutter: 0.95 } as const;
const HALF = (STAIR.many * STAIR.run) / 2; export const climbs = (x: number): number => clamp((x + HALF) / STAIR.run, 0, STAIR.many) * STAIR.rise;
export function waterStair(s: Shape): void {
  const top = STAIR.many * STAIR.rise; for (let i = 0; i < STAIR.many; i++) { const x = -HALF + i * STAIR.run, y = (i + 1) * STAIR.rise; s.box([x, y - 0.6, -STAIR.deep], [x + STAIR.run + 0.02, y, 0.62], STONE, { bevel: 0.012 }); s.box([x, y - 0.8, 0.62], [x + STAIR.run + 0.02, y - 0.16, 1.3], STONE); s.box([x, y - 0.6, 1.3], [x + STAIR.run + 0.02, y + 0.16, 1.55], STONE, { bevel: 0.015 }); s.box([x + 0.01, y - 0.16, 0.64], [x + STAIR.run + 0.01, y - 0.145, 1.28], { scan: 'plain', tint: [0.05, 0.075, 0.08], wet: 1 }); }
  s.box([-HALF - 3, -0.7, -STAIR.deep], [-HALF, 0.02, 1.55], STONE); s.box([HALF, top - 0.7, -STAIR.deep], [HALF + 3, top, 1.55], STONE); s.box([-HALF - 3, -1, -STAIR.deep - 0.3], [HALF + 3, top + 4.5, -STAIR.deep], { scan: 'concrete-plain', tint: [0.4, 0.36, 0.3], wet: 0.3, grime: 0.8 });
  for (const x of [-2.6, 1.7]) { const y = climbs(x); s.box([x - 0.45, y, -STAIR.deep], [x + 0.45, y + 2.1, -STAIR.deep + 0.05], WOOD, { bevel: 0.01 }); s.box([x - 0.12, y + 2.4, -STAIR.deep], [x + 0.12, y + 2.65, -STAIR.deep + 0.2], { scan: 'plain', tint: [1, 0.72, 0.42], glow: 1.1 }, { bevel: 0.03 }); } s.tube([[-HALF - 3, 3.1, -STAIR.deep + 0.12], [HALF, top + 3.1, -STAIR.deep + 0.12]], 0.05, IRON, 8);
}
/** her wash of grey, and nothing on her back. The sleeves are rolled */
const GREY: GangRole = { ...ZHEN, outfit: { ...ZHEN.outfit, coat: { col: [0.17, 0.175, 0.18], trim: [0.12, 0.125, 0.13], hem: 0.62, flare: 0.04, sleeve: 1.12, sash: null, belt: null }, trousers: [0.05, 0.05, 0.055], sword: false } };
const LADY: GangRole = { ...COLD_LADY, seed: 1194, params: { ...COLD_LADY.params, age: 57, height: 1.64, build: -0.25 }, outfit: { ...COLD_LADY.outfit, coat: { ...COLD_LADY.outfit.coat!, col: [0.62, 0.57, 0.48], hem: 0.9 } } };
const LOK: GangRole = { seed: 71, params: { height: 1.3, build: -0.7, muscle: -0.3, sex: 0, age: 10, skin: 0.42, headScale: 1.16 }, outfit: { ...COLD_LADY.outfit, coat: { ...COLD_LADY.outfit.coat!, col: [0.3, 0.2, 0.05], trim: [0.18, 0.12, 0.03], hem: 0.76 }, trousers: [0.05, 0.05, 0.06], hair: { col: [0.012, 0.01, 0.01], style: 'short' } } };

const plain = (color: number, roughness = 0.8, metalness = 0): THREE.MeshStandardNodeMaterial => new THREE.MeshStandardNodeMaterial({ color, roughness, metalness });
/** a sheet with so many lines of ink that nobody has to read */
function sheet(w: number, h: number, lines: number): THREE.Mesh { const c = document.createElement('canvas'); c.width = 256; c.height = Math.round((256 * h) / w); const g = c.getContext('2d')!; g.fillStyle = '#d8d1bb'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#1d1a18'; for (let i = 0; i < lines; i++) { const row = Math.floor(i / 2), y = 16 + (row * (c.height - 30)) / Math.ceil(lines / 2); for (let j = 0; j < 3; j++) { const x = 22 + (i % 2) * 118 + j * 26, s = 8 + ((i * 7 + j * 3) % 3); g.fillRect(x, y, 16, 1.6); g.fillRect(x + s * 0.7, y - 3, 1.6, 8); g.fillRect(x + 2, y + 4, 11, 1.4); } } const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardNodeMaterial({ map, roughness: 0.9, side: THREE.DoubleSide })); }

/** Everybody and everything of the evening. Made once, before he is there */
export const evening = once((game: Game) => {
  const { scene } = game, all: Standing[] = [], heads: Promise<void>[] = [], add = (role: GangRole, head?: string): Standing => { const s = new Standing(scene, role, { x: 0, z: 0, facing: 0 }); if (head && typeof document !== 'undefined') heads.push(headed(s.body, head)); all.push(s); game.extras.add(s); return s; };
  const lady = add(LADY), zhen = add(GREY, 'zhen'), shek = add(SHEK), bo = add(BO_BODY), mother = add(MOTHER), yun = add(YUN, 'yun'), yip = add(YIP_BODY), lok = add(LOK), man = add(FEI, 'fei'), walk = [add(PUBLIC[0]!), add(PUBLIC[3]!)];
  const riding = man.tick, rides = man.draw; onHerBack(yun, man); /* (whoever is carried is placed in the city's metres, and this set hangs turned in it: so he goes by those while she has him) */ const looks = new THREE.Vector3(), city = (): THREE.Object3D => { let o: THREE.Object3D = scene; while (o.parent) o = o.parent; return o; }, seated = { tick: man.tick, draw: (dt: number): void => { if (scene.children.includes(man.body.group)) city().add(man.body.group); scene.getWorldDirection(looks); seat(man.body, yun.body, 'onBack', yun.facing + Math.atan2(looks.x, looks.z), dt); } }; yun.st.load = null; /** the man on her back, or nobody */ const carries = (yes: boolean): void => { yun.st.load = yes ? { how: 'back', heavy: 0.4, tired: 0.5 } : null; man.tick = yes ? seated.tick : riding; man.draw = yes ? seated.draw : rides; if (!yes) scene.add(man.body.group); };
  // ---- things: the hat on its peg, the two swords, the list, the counter, the cup, the bill, the orange, the pole with its cans
  const peg = new THREE.Group(), fork = { bones: [peg], rig: { id: { head: 0 } } } as unknown as Hero; peg.position.set(PEGS.hat.x, PEGS.hat.y - 0.12, PEGS.hat.z); peg.rotation.set(-1.25, 0, 0.12); scene.add(peg); const steel = plain(0x9a9ca0, 0.3, 0.9), sword = (): THREE.Object3D => { const { sword: s } = game.him ?? {}; if (s) return swordLike(s); const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.9, 0.008), steel)); return g; };
  const his = sword(), hers = sword(); his.position.set(PEGS.sword.x, PEGS.sword.y - 0.02, PEGS.sword.z); his.rotation.set(PI, 0, 0.04); hers.position.set(-0.42, DOOR.high + 0.28, DOOR.z + 0.13); hers.rotation.set(0, 0, -PI / 2); const ticket = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.11), new THREE.MeshStandardNodeMaterial({ color: 0xc9b98a, side: THREE.DoubleSide, roughness: 0.9 })); ticket.position.set(PEGS.sword.x + 0.05, PEGS.sword.y - 0.14, PEGS.sword.z + 0.03); ticket.rotation.z = 0.2;
  const list = typeof document === 'undefined' ? new THREE.Mesh() : sheet(0.4, 0.62, 58), bill = [-1, 1].map((e) => { const m = typeof document === 'undefined' ? new THREE.Mesh() : sheet(0.09, 0.16, 8); m.position.set(e * 0.046, 0, 0); return m; }), paper = new THREE.Group(); list.position.set(-0.84, 1.5, DOOR.z + 0.11); paper.add(...bill);
  const counter = new THREE.Group(), body = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.022, 20).rotateX(PI / 2), plain(0xa8a49a, 0.25, 0.9)), knob = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.018, 8), plain(0x2a2a2a, 0.5)); knob.position.y = 0.036; counter.add(body, knob); const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.028, 0.06, 16), plain(0xd9d5c8, 0.3)), fruit = orange(), key = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.004, 0.07), plain(0xb08a3a, 0.35, 0.9)); key.position.set(TABLE.x + 0.36, 0.745, TABLE.z + 0.1);
  const pole = new THREE.Group(), bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.7, 10).rotateZ(PI / 2), plain(0x8a6a3a, 0.7)); pole.add(bar); for (const e of [-1, 1]) { const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.62, 5), plain(0x6a5a40)), can = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.34, 18), plain(0x8f979a, 0.35, 0.8)); rope.position.set(e * 0.8, -0.31, 0); can.position.set(e * 0.8, -0.76, 0); can.castShadow = true; pole.add(rope, can); }
  const cans = [-1, 1].map((e) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.34, 18), plain(0x8f979a, 0.35, 0.8)); m.userData.e = e; return m; }), things = { his, hers, ticket, list, paper, counter, cup, fruit, key, pole, can0: cans[0]!, can1: cans[1]! }; for (const o of Object.values(things)) { o.visible = false; o.traverse((m) => { m.frustumCulled = false; m.castShadow = true; }); scene.add(o); }
  // ---- the street on its stools: the way she comes down through them stays free
  const sits: Sits[] = []; for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.9 + (row % 2 ? 0.2 : -0.2); if (Math.abs(x) > 0.62) sits.push({ at: V(x, 0, 1.45 + row * 0.95), facing: PI, seat: 0.4, holds: [], child: (row * 6 + i) % 13 === 6 }); } const crowd = new Crowd4(game, sits, true); crowd.here = 0; game.extras.add(crowd);
  /* (whoever is where he is not is under the floor, and drawn already) */ const only = (...here: Standing[]): void => { for (const s of all) s.hide(!here.includes(s)); };
  const rest = (): void => { for (const s of all) { s.st.mode = 'move'; s.st.seat = undefined; s.st.contact = undefined; s.st.dips = 0; s.looks = s.speaks = null; s.bears = null; s.pos.y = 0; } carries(false); for (const o of Object.values(things)) { scene.add(o); o.visible = false; } crowd.here = 0; crowd.people.forEach((p, i) => { Object.assign(p.pos, sits[i]!.at); Object.assign(p.vel, V(0, 0, 0)); Object.assign(p, { facing: PI, seat: 0.4, job: 'sit', pose: null, doing: 'stand' }); }); };
  /** his hat and his sword: on the peg, or on him */ const hangs = (yes: boolean): void => { if (game.him) lendHat(game.him, yes ? fork : null); if (game.him?.sword) game.him.sword.visible = !yes; his.visible = ticket.visible = yes; };
  only(); return { all, heads, sits, only, rest, hangs, carries, things, crowd, lady, zhen, shek, bo, mother, yun, yip, lok, man, walk, bill };
});
type Evening = ReturnType<typeof evening>;

/** where somebody is on his way, so many metres along it */
export function onWay(points: readonly Vec[], m: number): Vec & { facing: number; over: boolean } { let left = Math.max(0, m); for (let i = 0; i + 1 < points.length; i++) { const a = points[i]!, b = points[i + 1]!, l = flat(a, b), last = i + 2 === points.length; if (left <= l || last) { const k = Math.min(1, left / l); return { x: lerp(a.x, b.x, k), y: 0, z: lerp(a.z, b.z, k), facing: Math.atan2(b.x - a.x, b.z - a.z), over: last && left >= l }; } left -= l; } return { ...points[0]!, facing: 0, over: true }; }
/** through the door, or round its side: it is a frame in a street, and nothing stands on either side of it */
const THROUGH = (e: number): readonly Vec[] => [V(0, 0, 3.45), V(0, 0, 5.2), V(e * 1.6, 0, 6.9), V(e * 9, 0, 7.4)], ROUND = (e: number): readonly Vec[] => [V(0, 0, 3.35), V(-1.55, 0, 3.5), V(-1.7, 0, 5), V(e * 9, 0, 7.4)], PACE = 1.25;
/** One of the street, `t` s after his turn; `halts`: so long he stands at the sill and sees who it is. Says whether he has just come through */
function leaves(c: Evening, i: number, t: number, round: boolean, halts = 0, /** which way up the street: 1 or -1 */ e = i % 2 ? 1 : -1): boolean {
  const p = c.crowd.people[i] as unknown as { pos: Vec; vel: Vec; facing: number; doing: string; pose: string | null; job: string | null; seat?: number } | undefined; if (!p || t < 0 || p.pos.y < -1) return false; if (p.job) { p.seat = undefined; p.job = null; } p.pose = null;
  const all = [c.sits[i]!.at, ...(round ? ROUND(e) : THROUGH(e))], first = flat(all[0]!, all[1]!), far = t * PACE, wait = halts * PACE, stand = round && far > first && far < first + wait, q = onWay(all, far - (round ? clamp(far - first, 0, wait) : 0)), was = p.pos.z;
  if (q.over) { p.pos.y = -60; Object.assign(p.vel, V(0, 0, 0)); return false; } p.pos.x = q.x; p.pos.z = q.z; p.facing = stand ? 0 : q.facing; p.vel.x = stand ? 0 : Math.sin(q.facing) * PACE; p.vel.z = stand ? 0 : Math.cos(q.facing) * PACE; p.doing = stand ? 'stand' : 'walk'; return !round && was < DOOR.z && q.z >= DOOR.z;
}

/** the picture on the stair by the river, `k` s into it: she goes up with her two cans, people step round her, and she steps into the gutter for Yun */
export function carriesWater(c: Evening, k: number): void {
  const at = (x: number, z: number, down = 0): Vec => V(SET.x + x, SET.y + climbs(x) - down, SET.z + z), { zhen, yun, walk: [a, b], things: { pole } } = c, stops = 6.4, on = 12.6, x = k < stops ? -2.9 + 0.5 * k : k < on ? 0.3 : 0.3 + 0.5 * (k - on), aside = ease((k - stops) / 1.1) * (1 - ease((k - 11.2) / 1.2)), goes = k < stops || k > on, z = lerp(0.05, STAIR.gutter, aside), p = at(x, z, 0.16 * aside);
  const puts = (s: Standing, q: Vec, facing: number, v: number): void => { s.put(q.x, q.z, facing); s.pos.y = q.y; s.st.vel = V(Math.sin(facing) * v, 0, Math.cos(facing) * v); }; puts(zhen, p, lerp(PI / 2, PI * 0.86, aside), goes ? 0.5 : 0); zhen.looks = null;
  const yaw = zhen.facing, up = p.y + 1.45, side = { x: Math.cos(yaw), z: -Math.sin(yaw) }, on2 = (e: number): Vec => V(p.x + side.x * e + Math.sin(yaw) * 0.02, up - 0.01, p.z + side.z * e + Math.cos(yaw) * 0.02); pole.visible = true; pole.position.set(p.x - Math.sin(yaw) * 0.07, up, p.z - Math.cos(yaw) * 0.07); pole.rotation.set(0, yaw, 0.012 * Math.sin(k * 5) * (goes ? 1 : 0.2)); zhen.st.contact = { weight: 1, left: hand(on2(0.44)), right: hand(on2(-0.44)), lean: 0.12 };
  const ya = 4.2 - 0.52 * Math.max(0, k - 1.4); puts(yun, at(ya, -0.1), -PI / 2, k > 1.4 ? 0.52 : 0); /* (she doesn't turn her head) */ yun.looks = null; const pa = 3.4 - 1.05 * k, pb = -4.6 + 0.95 * k; puts(a!, at(pa, -0.62), -PI / 2, 1.05); puts(b!, at(pb, -0.72), PI / 2, 0.95);
}
/** and later the same evening: she has put the cans down on that stair, and looks up */
export function looksUp(c: Evening): void { const x = 0.3, y = SET.y + climbs(x), { zhen } = c; zhen.hide(false); zhen.put(SET.x + x, SET.z + 0.1, 0.35); zhen.pos.y = y; zhen.st.contact = undefined; zhen.bears = null; zhen.looks = () => V(SET.x + 4, SET.y + 60, SET.z + 14); c.things.pole.visible = false; [c.things.can0, c.things.can1].forEach((o, i) => { o.visible = true; o.position.set(SET.x + x + (i ? 0.42 : -0.5), SET.y + climbs(x + (i ? 0.42 : -0.5)) + 0.17, SET.z + (i ? 0.25 : 0.05)); }); }
/** from very high up: a small figure on a stair */ export const fromAbove = (k: number, aspect: number): Lens => shot(V(SET.x + 2, SET.y + 74, SET.z + 9), V(SET.x + 0.2, SET.y + 2.4, SET.z), 5 - 0.16 * k, aspect);
/** what burns there while it is seen */ export const STAIR_LAMPS: readonly Vec[] = [-2.6, 1.7].map((x) => V(SET.x + x, SET.y + climbs(x) + 2.5, SET.z - 0.7));

/** "Goodnight, miss.": the script has Tao say it once, for both ways in which he stands at the door */ export const MISS: Readonly<Record<Chose, string>> = { cut: 'm20/home-cut.miss', turn: 'm20/home-cut.miss', hand: 'm20/home-hand.miss' };
export interface Asks { /** the set by the river is there, with its lamps */ stair(yes: boolean): void; /** Lok asked who it is, in mission 8 */ lok(): boolean }
export const eveningOf = (chosen: () => Chose, asks: Asks): Beat => ({ game, fresh }) => {
  const which = chosen(), c = evening(game), { things, lady, zhen, shek, bo, mother, yun, yip, lok, crowd } = c, { hero } = game, was = game.armed, slab = game.scene.getObjectByName(DOOR.slab), glow = game.scene.getObjectByName("the show's lamp"), heard = new Set<string>(), hushes: (() => void)[] = [];
  let on: 'hat' | 'comes' | 'knocks' | 'opens' | 'home' = 'hat', t = 0, leg = 0, due = 0, k = 0, out = false, word: Standing | null = null, talks = 0, still = 0, river = false; const eyes = V(0, STAGE.y + 1.05, STAGE.table), shared = which === 'hand', lokThere = !shared && asks.lok();
  game.light.reset(); game.armed = false; if (fresh || flat(hero.pos, DOOR_MARKS.start.at) > 12) game.put('start'); c.rest(); c.hangs(true); if (slab) slab.rotation.y = 0; if (glow) glow.visible = true;
  c.only(...[lady, ...(shared ? [zhen] : which === 'cut' ? [shek, bo, yun] : []), ...(lokThere ? [lok] : [])]); crowd.here = Infinity; crowd.sees = eyes; things.hers.visible = which === 'cut'; things.list.visible = shared; things.fruit.visible = false;
  lady.put(-0.95, STAGE.table, PI / 2); lady.pos.y = STAGE.y; lady.st.mode = 'sit'; lady.st.seat = 0.46; const first = (n: string, does: () => void): void => { if (!heard.has(n)) { heard.add(n); does(); } };
  const says = (who: Standing | null, id: string, secs: number): void => { hushes.push(game.says(id)); word = who; talks = secs; }, line = (id: string): string => `m20/home-${which}.${id}`; for (const s of c.all) s.speaks = () => word === s && talks > 0;
  if (shared) { zhen.put(0.42, 5.2, PI); zhen.bears = null; zhen.st.contact = undefined; zhen.body.sockets.gripL.add(things.counter); things.counter.position.set(0, -0.03, 0.03); things.counter.visible = true; zhen.looks = () => (on === 'hat' ? hero.pos : eyes); } if (which === 'cut') { shek.put(-3.2, 5.2, PI / 2); shek.bears = 'before'; bo.put(-3.6, 6.7, PI / 2 + 0.3); yun.put(TABLE.x + 0.1, TABLE.z + 0.75, PI); yun.bears = 'loose'; } if (lokThere) { lok.put(0.25, 5.15, PI); lok.bears = 'behind'; }
  const onMat = (): boolean => Math.abs(hero.pos.x) < 0.95 && Math.abs(hero.pos.z - DOOR.mat.z) < 0.75, opens = (): void => { on = 'opens'; k = 0; game.sound('step_wood', V(0, 1, DOOR.z)); game.sound('violin-goes-on'); }, click = (): void => { game.sound('dry_fire', V(0.8, 1.1, 5)); still = 0; };
  const goes = (s: Standing, x: number, z: number, facing: number, pace = 1.1): void => { s.bears = null; s.goes(x, z, facing, pace); }, look = (s: Standing, at: Vec | (() => Vec)): void => { s.looks = typeof at === 'function' ? at : () => at; }, head = (s: Standing): Vec => V(s.pos.x, s.pos.y, s.pos.z);

  const cut = (): void => {
    const T = HOME.cut; crowd.people.forEach((_, i) => { /* (the later ones all to the one side: on the other he nails up his list) */ leaves(c, i, k - T.out - i * T.every, false, 0, i > 5 || i % 2 ? 1 : -1); });
    if (k > T.list - 3) first('list', () => { goes(shek, -0.95, 5.05, PI, 1.2); }); if (k > T.list) { first('up', () => { things.list.visible = true; shek.looks = () => V(-0.84, 0.2, DOOR.z); }); shek.st.contact = k < T.names - 0.6 ? { weight: 1, left: hand(V(-0.98, 1.5, DOOR.z + 0.16)), right: hand(V(-0.76, 1.72, DOOR.z + 0.2 + 0.16 * Math.max(0, Math.sin((k - T.blows[0]) * 8.2 + 1.5)))), lean: 0.1 } : undefined; } T.blows.forEach((b, i) => { if (k > b) first(`blow ${i}`, () => { game.sound('hit_wood', V(-0.8, 1.7, DOOR.z)); }); });
    if (k > T.names - 0.6) first('turns', () => { shek.put(-0.95, 5.05, PI); shek.goes(-0.95, 5.12, 0.75); look(shek, at); }); if (k > T.names) first('names', () => { says(shek, line('names'), 4); }); if (k > T.oranges - 3) first('bo', () => { goes(bo, -0.2, 6.35, 0.6, 1.3); look(bo, at); }); if (k > T.oranges) first('oranges', () => { says(bo, line('oranges'), 4.4); });
    if (k > T.tea - 4) { first('tea', () => { yun.body.sockets.gripR.add(things.cup); things.cup.position.set(0, -0.02, 0.05); things.cup.visible = true; goes(yun, 0.62, 6.05, 0.9, 1.05); look(yun, at); }); } if (k > T.tea + 1) { const w = ease((k - T.tea - 1) / 0.6); if (k < T.tea + 2.6) yun.st.contact = { weight: w, right: hand(V(0.92, 1.16, 6.28)), lean: 0.05 }; else { first('has it', () => { yun.st.contact = undefined; game.him?.sockets.gripR.add(things.cup); game.sound('table_tap', at()); }); } } if (k > T.owe) first('owe', () => { says(yun, line('owe'), 3); });
  };
  const turn = (): void => {
    const T = HOME.turn, there = k > T.stair && k < T.back; if (there !== river) { river = there; asks.stair(there); if (there) { c.only(zhen, yun, c.man, ...c.walk); c.carries(true); } else { c.carries(false); things.pole.visible = false; zhen.st.contact = undefined; crowd.here = 0; c.only(bo, yun, lady); lady.put(-3.4, 6.6, 0.4); lady.pos.y = 0; bo.pos.y = yun.pos.y = 0; bo.put(STEP.x - 0.75, STEP.z + 0.35, PI / 2 + 0.2); yun.put(TABLE.x + 0.75, TABLE.z + 0.35, PI / 2); yun.bears = 'hip'; bo.looks = () => V(STEP.x, -1.2, STEP.z); look(yun, () => head(bo)); things.fruit.visible = true; things.fruit.position.set(STEP.x, STEP.y, STEP.z); } }
    if (there) carriesWater(c, k - T.stair); else if (k < T.stair) crowd.people.forEach((_, i) => { leaves(c, i, k - 4.4 - i * 0.7, false); });
    if (k > T.orange) first('orange', () => { says(bo, line('orange'), 3.2); }); if (k > T.leave) first('leave', () => { says(yun, line('leave'), 1.6); }); if (k > T.takes + 1.2) first('takes', () => { game.him?.sockets.gripR.add(things.fruit); things.fruit.position.set(0, -0.05, 0.04); game.sound('cloth', STEP); }); if (k > T.takes + 2) first('sees', () => { look(bo, at); look(yun, at); }); if (k > T.owe) first('owe', () => { says(yun, line('owe'), 3); });
  };
  const holdsOut = (): void => {
    const T = HOME.hand, { bill, things: { paper, counter, fruit, key } } = c, many = crowd.people.length;
    for (let i = 0; i < many; i++) { const goesBy = i < T.many, family = i >= T.many && i < T.many + 3, from = goesBy ? T.out + i * T.every : family ? T.family + (i - T.many) * 0.35 : T.rest + (i - T.many - 3) * 0.7; if (leaves(c, i, k - from, !goesBy, family ? 1.9 : i % 3 ? 0 : 0.8)) click(); }
    if (k > T.yip - 0.1) first('yip', () => { yip.hide(false); yip.put(0.1, 1.2, 0); goes(yip, 0, 3.4, 0, 1.3); }); if (k > T.yip + 2.6) first('yip goes', () => { goes(yip, -1.6, 3.5, -PI / 2, 1.3); }); if (k > T.yip + 4) first('yip gone', () => { goes(yip, -7.5, 7.2, -PI / 2, 1.5); }); look(yip, () => head(zhen)); if (k > T.yip + 9) first('nobody', () => { yip.hide(true); });
    if (k > T.bo) first('bo', () => { bo.hide(false); mother.hide(false); bo.put(0.12, 0.9, 0); mother.put(-0.3, 0.55, 0); goes(bo, 0.1, 3.3, 0, 1); goes(mother, -0.3, 2.95, 0, 1); look(mother, () => head(zhen)); look(bo, () => head(zhen)); }); if (k > T.bo + 0.4 && k < T.free) { mother.st.contact = { weight: 1, right: hand(V(bo.pos.x - 0.05, 1.12, bo.pos.z - 0.1)), lean: 0 }; } else if (k >= T.free) mother.st.contact = undefined;
    if (k > T.free + 0.9) first('walks', () => { goes(bo, 0.05, 5.35, 0.9, 1); }); if (k > T.through) first('click', () => { click(); }); if (k > T.through + 0.4) first('turns', () => { bo.goes(0.15, 5.5, PI * 0.6); });
    if (k > T.orange - 0.9) zhen.st.dips = k < T.orange ? ease((k - T.orange + 0.9) / 0.6) : 1 - ease((k - T.orange) / 0.5); if (k > T.orange) first('orange', () => { fruit.visible = true; zhen.body.sockets.gripR.add(fruit); fruit.position.set(0, -0.05, 0.04); }); if (k > T.orange && k < T.orange + 1.9) zhen.st.contact = { weight: ease((k - T.orange - 0.3) / 0.5), right: hand(V(0.45, 1.02, 5.38)), lean: 0.12 }; else if (k >= T.orange + 1.9) { zhen.st.contact = undefined; first('his', () => { bo.body.sockets.gripR.add(fruit); }); }
    if (k > T.free) first('yun', () => { yun.hide(false); yun.put(-3.8, 6.4, PI / 2); goes(yun, TABLE.x + 0.5, TABLE.z + 0.72, PI, 1); look(yun, () => V(TABLE.x + 0.2, -0.8, TABLE.z)); }); if (k > T.bill - 1.4) first('key', () => { key.visible = true; game.sound('table_tap', TABLE); yun.body.sockets.gripL.add(paper); paper.position.set(0, 0.04, 0.08); paper.visible = true; look(yun, at); yun.goes(TABLE.x + 0.72, TABLE.z + 0.62, 0.9); }); if (k > T.bill) first('bill', () => { says(yun, line('bill'), 4); }); if (k > T.owe) first('owe', () => { says(yun, line('owe'), 2.4); });
    if (k > T.bill - 0.6 && k < T.go) { const e = V(yun.pos.x + Math.sin(yun.facing) * 0.34, 1.22, yun.pos.z + Math.cos(yun.facing) * 0.34), s = { x: Math.cos(yun.facing), z: -Math.sin(yun.facing) }, w = 0.05 + 0.13 * ease((k - T.tears) / 0.5); yun.st.contact = { weight: 1, left: hand(V(e.x + s.x * w, e.y, e.z + s.z * w)), right: hand(V(e.x - s.x * w, e.y, e.z - s.z * w)), lean: 0 }; if (k > T.tears) { first('tears', () => { game.sound('cloth', TABLE); yun.body.sockets.gripR.add(bill[0]!); bill[0]!.position.set(0, 0.04, 0.08); }); } } else if (k >= T.go) first('go', () => { yun.st.contact = undefined; mother.put(-1.6, 3.6, 0); mother.goes(-2.1, 5.2, 0, 1.2); goes(yun, 3.6, 8, 1.2, 1.25); goes(bo, 3.2, 7.3, 1.2, 1.25); });
    if (k > T.go + 1.4) first('mother goes', () => { goes(mother, 3.2, 7.8, 1.2, 1.3); }); if (k > T.last + 1.2) first('his click', () => { click(); }); if (k > T.counts - 1) first('takes it', () => { game.him?.sockets.gripR.add(counter); counter.position.set(0, -0.03, 0.04); }); if (k > T.counts) first('one more', () => { click(); }); if (k > T.one) first('one', () => { says(null, line('one'), 2); });
    if (still < 0.3) knobs(counter, still / 0.3); if (k > 3) { zhen.looks = k > T.last ? at : k > T.free && k < T.bill ? () => head(bo) : k > T.bill && k < T.go + 2 ? () => head(yun) : null; }
  };
  const knobs = (o: THREE.Object3D, u: number): void => { o.children[1]!.position.y = 0.036 - 0.008 * Math.sin(PI * clamp(u, 0, 1)); };
  /** where he is just now, in the film as well */ const at = (): Vec => { const b = pose(); return b ? { ...b.pos, y: 0 } : hero.pos; };
  const pose = (): ReturnType<typeof stands> | null => {
    if (on !== 'home' && on !== 'opens') return null; const free = (p: Vec, f: number, more: object = {}) => stands(p, f, { armed: false, ...more });
    if (on === 'opens' || k < (which === 'turn' ? HOME.turn.stair : 6)) return shared ? free(V(2.3, 0, 6), PI + 0.6, { lookAt: V(0, 1.5, DOOR.z) }) : free(V(0.95, 0, 5.35), PI + 0.7, { lookAt: V(lady.pos.x, 1.5, lady.pos.z) });
    if (which === 'cut') { const T = HOME.cut, w = ease((k - T.tea - 1) / 0.5) * (1 - ease((k - T.tea - 3.4) / 0.6)); return free(V(1.25, 0, 6.45), PI + 0.9, { lookAt: k > T.tea ? V(yun.pos.x, 1.5, yun.pos.z) : k > T.oranges - 1 ? V(bo.pos.x, 1.15, bo.pos.z) : k > T.list ? V(shek.pos.x, 1.6, shek.pos.z) : V(0, 1.5, DOOR.z), ...(w > 0 ? { contact: { weight: w, right: hand(V(0.94, 1.14, 6.3)), lean: 0.05 } } : {}) }); }
    if (which === 'turn') { const T = HOME.turn, d = ease((k - T.takes) / 0.8) * (1 - ease((k - T.takes - 1.6) / 0.8)); return free(V(STEP.x, 0, STEP.z + 0.62), PI, { dips: d, lookAt: k > T.takes && k < T.takes + 2 ? V(STEP.x, 0.2, STEP.z) : V(yun.pos.x, 1.5, yun.pos.z), ...(d > 0.02 ? { contact: { weight: d, right: hand(V(STEP.x, STEP.y + 0.06, STEP.z + 0.04)), lean: 0.7 } } : {}) }); }
    const T = HOME.hand, walks = k - T.last; if (walks < 0) return free(V(2.4, 0, 6.2), PI + 0.6, { lookAt: k > T.bill ? V(yun.pos.x, 1.5, yun.pos.z) : k > T.free ? V(bo.pos.x, 1.1, bo.pos.z) : V(0, 1.5, DOOR.z) }); const z = Math.min(5.02, 3.1 + 1.1 * walks), go = z < 5.02, w = ease((k - T.counts + 1.5) / 0.5) * (1 - ease((k - T.one - 1.6) / 0.6)); return free(V(0.05, 0, z), go ? 0 : lerp(0, PI / 2, ease((walks - 1.75) / 0.5)), { vel: V(0, 0, go ? 1.1 : 0), lookAt: go ? V(0.9, 1.5, 5) : V(zhen.pos.x, k > T.counts - 1 && k < T.one ? 1.1 : 1.55, zhen.pos.z), ...(w > 0 ? { contact: { weight: w, right: hand(k < T.counts - 0.9 ? V(0.55, 1.12, 5.1) : V(0.34, 1.16, 5.12)), lean: 0.04 } } : {}) });
  };
  const lens = (): Lens | null => {
    const a = game.camera.aspect; if (on === 'hat') return null; if (on === 'comes' && !onMatFree()) return null; if (on === 'comes' || on === 'knocks') return shared ? shot(V(2.7, 1.75, 7.6), V(0.1, 1.15, DOOR.z), 46, a) : null;
    if (on === 'opens' || k < 6) return shot(V(2.9, 1.8, 8.1), V(0.1, 1.1, DOOR.z - 0.4), 44, a); const by = (s: Vec, x: number, z: number, y = 1.5, fov = 34, up = 0.12): Lens => shot(V(s.x + x, y + up, s.z + z), V(s.x, y, s.z), fov, a);
    if (which === 'cut') { const T = HOME.cut; if (k < T.list - 1) return shot(V(0.9 - 0.04 * k, 1.3, 8.6), V(0, 1.85, DOOR.z), 42, a); if (k < T.names - 0.4) /* (round the open door: it hangs between him and whoever stands before it) */ return shot(V(-2.35, 1.7, 6.75), V(-0.8, 1.5, DOOR.z), 36, a); if (k < T.oranges - 1) return by(shek.pos, -0.75, 1.55, 1.55); if (k < T.tea) return by(bo.pos, 0.75, 1.45, 1.12); return shot(V(-0.9, 1.65, 8), V(0.95, 1.2, 6.2), 40, a); }
    if (which === 'turn') { const T = HOME.turn; if (k < T.back && k > T.stair) { const u = (k - T.stair) / 18; return shot(V(SET.x - 1.6 + 1.7 * u, SET.y + 2.9 + 0.5 * u, SET.z + 6.2), V(SET.x - 0.7 + 1.5 * u, SET.y + 2.75 + 0.7 * u, SET.z), 46, a); } if (k < T.leave - 0.3) return shot(V(STEP.x + 1.75, 1.75, STEP.z + 2.2), V(STEP.x - 0.45, 0.92, STEP.z + 0.1), 48, a); if (k < T.takes) return by(yun.pos, 1.3, 0.9, 1.5); if (k < T.owe - 0.6) return shot(V(STEP.x - 1.7, 1.45, STEP.z + 2), V(STEP.x, 0.95, STEP.z + 0.35), 50, a); return shot(V(1.7, 1.75, 7.9), V(-0.3, 1.25, 6.2), 44, a); }
    const T = HOME.hand; if (k < T.yip - 2) return shot(V(2.6 - 0.05 * k, 1.75, 8), V(0.05, 1.05, DOOR.z), 42, a); if (k < T.bo + 0.5) return shot(V(1.3, 1.9, 7.9), V(-0.6, 1.05, DOOR.z - 0.6), 46, a); if (k < T.free + 0.6) return shot(V(0.85, 1.6, 6.15), V(-0.1, 1.2, 3.1), 40, a); if (k < T.bill - 1.8) return shot(V(-1.7, 1.45, 6.9), V(0.5, 1.02, 5.1), 40, a); if (k < T.tears - 0.5) return by(yun.pos, 0.85, 1.35, 1.45, 36); if (k < T.go) return by(yun.pos, 0.35, 1.05, 1.28, 32, 0.18); if (k < T.last) return shot(V(-2.6, 1.8, 7.9), V(0.9, 1.05, 6.4), 46, a); if (k < T.counts - 1.4) return shot(V(-0.95, 1.6, 7.5), V(0.4, 1.2, 4.7), 40, a); if (k < T.one) return shot(V(-0.35, 1.42, 6.1), V(0.45, 1.14, 5.1), 32, a); return shot(V(1.25, 1.62, 6.6), V(0.25, 1.4, 5.05), 36, a);
  };
  /** in the third no button comes up: from the knock on it is a film */ const onMatFree = (): boolean => shared && leg >= way.length;
  if (which === 'cut' || shared) yun.looks = null; if (shared) c.only(lady, zhen);
  const playing: Playing & { readonly k: number; readonly on: string; readonly to: Vec | null } = {
    get k() { return k; }, get on() { return on; }, get film() { return on === 'home' || on === 'opens' || onMatFree() ? true as const : undefined; }, get hands() { return on === 'home' || on === 'opens' || onMatFree() ? 'none' as const : 'walk' as const; },
    get to() { return on === 'hat' ? V(PEGS.hat.x, 0, 5.1) : shared || asked >= 0 || onMat() ? null : MAT; },
    get prompt() {
      if (on === 'hat' ? flat(hero.pos, HAT) < 1.6 : shared || asked >= 0 || onMat()) return null;
      const back = game.camera.matrixWorld.elements;
      return doorWalk(hero.pos, Math.atan2(back[8], back[10]), on === 'hat');
    },
    use: () => (on === 'hat' && flat(hero.pos, HAT) < 1.6 ? { at: V(PEGS.hat.x, 1.7, DOOR.z + 0.1), word: 'Take the hat', press: () => { c.hangs(false); on = 'comes'; t = 0; game.sound('cloth', hero.pos); } } : /* (asked once: again and again, and nobody would ever open) */ on === 'knocks' && !shared && asked < 0 && onMat() ? { at: V(0, 1.2, DOOR.z), word: 'Who is it?', press: asksIt } : null),
    skip() { if (on === 'hat') c.hangs(false); out = true; }, body: () => pose(), lens: () => lens(),
    tick(dt) {
      t += dt; talks -= dt; still += dt; if (talks <= 0) word = null; if (on === 'hat') return out ? 'done' : 'on';
      // the lamp on the stage goes out; she gets up, and comes down through the seats
      if (on === 'comes') { if (t > 1.4 && glow?.visible) { glow.visible = false; game.sound('step_wood', lady.pos); } if (t > 2.6) { lady.st.mode = 'move'; lady.st.seat = undefined; if (!lady.walking && leg < way.length) { const p = way[leg++]!; lady.goes(p.x, p.z, 0, SHOW.pace * 1.25); } else if (!lady.walking) { on = 'knocks'; due = SHOW.again - 0.4; t = 0; } } lady.pos.y = high(lady.pos.z, STAGE.y); eyes.x = lady.pos.x; eyes.y = lady.pos.y + 1.5; eyes.z = lady.pos.z; }
      if (on === 'knocks') { if ((due += dt) > SHOW.again && asked < 0) { due = 0; for (let i = 0; i < 3; i++) game.sound('hit_wood', V(0, 1.4, DOOR.z)); } if (lokThere && onMat()) first('moves over', () => { goes(lok, -0.75, 5.3, PI * 0.8, 0.9); }); if (shared && t > 2.2) first('who', () => { asked = 0; says(zhen, line('who'), 1.6); }); if (asked >= 0) { asked += dt; if (asked > 1.9) first('su wan', () => { says(lady, shared ? line('su-wan') : 'm8/show.su-wan', 1.6); }); if (asked > 3.6) opens(); } }
      if (on === 'opens' || on === 'home') {
        k += dt; if (slab) slab.rotation.y = -1.75 * ease(k / 0.9); on = 'home'; if (shared) { zhen.st.contact = k < 0.9 ? { weight: 1 - ease((k - 0.4) / 0.5), right: hand(V(0.4 - 0.3 * k, 1.02, DOOR.z + 0.08 + 0.7 * k)), lean: 0.05 } : k < 3 ? undefined : zhen.st.contact; if (k > 0.7) first('beside', () => { zhen.goes(0.92, 5.06, -PI / 2, 0.9); }); }
        if (k > HOME.miss) first('miss', () => { says(shared ? zhen : null, MISS[which], 2); }); if (k > 0.9) first('through', () => { lady.goes(-0.15, 5.4, 0, 0.8); }); if (k > 3.6) first('off', () => { lady.goes(-3.4, 6.6, 0.4, 0.95); }); if (which !== 'turn' && k > 12) first('gone', () => { lady.hide(true); }); if (k > 1) first('up', () => { for (const p of crowd.people as unknown as { seat?: number; job: string | null; pose: string | null }[]) { p.seat = undefined; p.job = null; p.pose = 'listen'; } });
        if (which === 'cut') cut(); else if (which === 'turn') turn(); else holdsOut(); for (const s of [shek, bo, yun]) if (s.pos.y < -1 && !river) s.pos.y = 0;
      }
      return out || k >= HOME.ends ? 'done' : 'on';
    },
    stop() { for (const h of hushes) h(); if (river) asks.stair(false); c.hangs(false); c.rest(); c.only(); if (slab) slab.rotation.y = 0; if (glow) glow.visible = true; game.armed = was; },
  };
  let asked = -1; const asksIt = (): void => { asked = 0; says(null, 'm8/show.who', 1.6); }; return playing;
};
/** the bodies' own heads, before the first picture */ export const whole = (game: Game): Promise<unknown> => Promise.all(evening(game).heads);

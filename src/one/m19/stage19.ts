// Mission 19, step 8, "The stage" (missions/m16-m20.md, M19): he comes out from behind the scenery onto Uncle Shing's stage. A thousand people sit there, and behind Shing hang forty
// screens, all with one picture: a camera that stands in this hall, on whoever has the stage. He can stop and look at them, and at himself. By his chair begins talk F.
//
// A closed place in the free air by Hum Street (closed.ts); only the stage and the way behind it are solid, for nobody gets down to the audience. Metres, y up: the stage is y 0,
// the audience is at +z and rises to the doors at the back; the way behind the scenery comes from -z on his left as the audience sees it.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Beat, Extra, Game, Host, Lens, Mark, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import { during } from '../../faces/feel';
import { SHING_BODY } from '../../foes/bosses/shing-body';
import type { HeroState } from '../../hero/state';
import type { Set4 } from '../../look/hall/build';
import { P, type Paint, Shape } from '../../look/hall/paints';
import { dice } from '../../look/stand/street';
import { Channel, Live } from '../../screens/channel';
import { glassPictures, type Screen, Screens } from '../../screens/screens';
import type { Tools } from '../../zone/stories/story';
import { Doorway } from '../m3/where';
import { stays } from './stays';
import { Crowd4, type Sits } from '../m4/crowd';
import { PUBLIC } from '../m4/folk';
import { chat } from '../m7/talk';
import type { Goes } from '../plain';
import { shot, Standing } from '../standing';
import { herself } from '../m18/her';
import { Closed } from './closed';
import { band } from './plan';

const PI = Math.PI, V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, z: number, facing: number): Mark => ({ at: V(x, 0.03, z), facing });
export const STAGE_AT = new Doorway({ x: 38, y: 214, z: -87 }, PI / 2);
export const STAGE = {
  /** half its width, its front edge, the wall of screens, and how far back the way behind that begins */ x: 6.6, front: 4, wall: -4.6, back: -13,
  /** where he stands, his cup's table, the chair they bring, where Tao stands beside it, and where she stops: a sword's length from him */ shing: V(1.6, 0, 0.4), table: V(2.75, 0, 0.1), chair: V(-1.4, 0, 0.1), tao: V(-2.35, 0, 0.55), her: V(0.22, 0, 1),
  /** the talk begins so near his place (m) */ near: 1.5, /** the lift to the studio, in the wall on the other side */ lift: V(6.5, 0, -2.4),
  /** the audience: its first row and its last, half its width, the aisle, how high it begins, and how much each row is higher */ rows: { z0: 6.2, z1: 23, x: 12, aisle: 1.15, y: -1.1, rise: 0.27 }, doors: 24.4,
  /** the screens: how many beside and over each other, how wide, and between two of them (m) */ wall40: { nx: 8, ny: 5, wide: 1.26, tall: 0.71, dx: 1.35, dy: 0.8, x: 1, y: 1.05 },
} as const;
export const STAGE_MARKS: Readonly<Record<string, Mark>> = { start: mark(-5.6, -12.2, 0), stage: mark(-5.5, -3.4, 0.6), tao: mark(STAGE.tao.x, STAGE.tao.z, PI / 2) };
/** the audience's floor there */
export const seatY = (z: number): number => { const { z0, y, rise } = STAGE.rows; return y + rise * Math.max(0, Math.floor(z - z0 + 0.5)); };

/** Three places of the city that have the same picture on (C5): a noodle shop, Doctor Lin's ward, the gate of the night market. Far to the side of the hall; where each begins, and where its screen hangs */
export const ELSEWHERE = [{ x: 40, id: 'noodles' }, { x: 60, id: 'ward' }, { x: 80, id: 'gate' }] as const;
const { wall40: W } = STAGE;
export const SCREENS19: readonly Screen[] = [
  ...Array.from({ length: W.nx * W.ny }, (_, i): Screen => { const cx = i % W.nx, cy = Math.floor(i / W.nx); return { id: `wall ${i}`, kind: 'panel', at: [W.x + (cx - (W.nx - 1) / 2) * W.dx, W.y + cy * W.dy, STAGE.wall + 0.07], turn: 0, wide: W.wide, tall: W.tall, whole: true, bright: 0.24 + 0.05 * hash2(i, 9) }; }),
  { id: 'noodles', kind: 'set', at: [40.2, 2.05, -1.62], turn: 0, lean: 8, wide: 1.5, tall: 0.84, whole: true, age: 0.4, dirt: 0.3, bright: 0.55 }, { id: 'ward', kind: 'set', at: [60.1, 2.1, -1.72], turn: 0, lean: 8, wide: 1.2, tall: 0.68, whole: true, age: 0.6, dirt: 0.2, bright: 0.5 },
  { id: 'gate', kind: 'lamps', at: [80, 4.1, -2.5], turn: 0, lean: 4, wide: 4.6, tall: 2.6, whole: true, bright: 0.5 },
];

const plain = (tint: [number, number, number], more: Partial<Paint> = {}): Paint => ({ scan: 'plain', tint, wet: 0, ...more }), GOLD = plain([0.62, 0.4, 0.12], { metal: 1, wet: 0.6 }), CURTAIN = plain([0.3, 0.015, 0.02]), BOARDS: Paint = { ...P.planks, tint: [0.5, 0.3, 0.17], wet: 0.45 }, BLACK = plain([0.02, 0.02, 0.024]);
/** the hall: what is trodden on is solid, the rest is only seen */
function builds(s: Set4): THREE.Object3D[] {
  const { shape } = s, { x: X, front, wall, back, lift, rows, doors, table } = STAGE, HALL: Paint = { scan: 'wood-dark', tint: [0.42, 0.2, 0.15], wet: 0.1, grime: 0.2 };
  s.floor(-X, X, 0, back, front, BOARDS, 0.4); shape.box([-X, -1.3, front], [X, 0, front + 0.12], HALL); shape.box([-X, -0.05, front + 0.02], [X, 0.02, front + 0.16], GOLD); s.box(-X, X, 0, 3, front, front + 0.2, BLACK, { unseen: true, clear: true });
  for (const k of [-1, 1]) { s.box(k < 0 ? -X - 0.3 : X, k < 0 ? -X : X + 0.3, 0, 7.2, back, front, k < 0 ? HALL : P.dark); /* the curtains: folds */ for (let i = 0; i < 9; i++) shape.tube([[k * (X + 0.15 - 0.1 * (i % 2)), 0, front - 0.1 - i * 0.24], [k * (X + 0.15 - 0.1 * (i % 2)), 7.4, front - 0.1 - i * 0.24]], 0.16, CURTAIN, 10); }
  // the wall of screens, and behind it the way he comes: battens, a rope, the backs of painted houses
  s.box(-4.5, X, 0, 7.2, wall - 0.3, wall, BLACK); s.box(-X, X, 0, 5, back - 0.3, back, P.dark); s.box(-4.5, -4.2, 0, 5, back, wall - 0.3, P.wood); shape.box([-X, 5, back], [-4.2, 5.2, wall], P.dark); for (let z = back + 1; z < wall; z += 1.5) { shape.box([-4.62, 0, z], [-4.5, 4.4, z + 0.1], P.planks); shape.box([-4.6, 1.6, z], [-4.5, 1.7, z + 1.5], P.planks); } shape.box([-X, 6.9, wall], [X, 7.5, wall + 0.2], CURTAIN);
  for (const z of [-11.5, -8]) shape.tube([[-X + 0.12, 0.9, z], [-X + 0.12, 5, z]], 0.018, P.cloth, 6); shape.box([-X, 0, -9.8], [-X + 0.35, 1.1, -8.9], P.wood);
  // the lift to the studio: a red door with a gold edge
  shape.box([X - 0.06, 0, lift.z - 0.75], [X, 2.4, lift.z + 0.75], P.red, { bevel: 0.02 }); for (const [y0, y1, z0, z1] of [[2.4, 2.48, -0.83, 0.83], [0, 2.4, -0.83, -0.75], [0, 2.4, 0.75, 0.83]] as const) shape.box([X - 0.1, y0, lift.z + z0], [X, y1, lift.z + z1], GOLD);
  // his small table with the pot
  s.box(table.x - 0.3, table.x + 0.3, 0, 0.72, table.z - 0.3, table.z + 0.3, BLACK, { unseen: true, clear: true }); shape.tube([[table.x, 0, table.z], [table.x, 0.7, table.z]], 0.035, GOLD, 12); shape.tube([[table.x, 0.69, table.z], [table.x, 0.72, table.z]], 0.32, P.red, 28, true); shape.tube([[table.x, 0.72, table.z], [table.x, 0.84, table.z]], 0.075, plain([0.8, 0.78, 0.7], { wet: 0.5 }), 18, true);
  // the audience's floor row by row, the aisle's carpet and its small lamps, the walls, two balconies, the roof, the doors
  for (let z = rows.z0 - 0.5; z < doors; z++) { const y = seatY(z + 0.5); shape.box([-rows.x, y - 0.3, z], [rows.x, y, z + 1.01], plain([0.05, 0.03, 0.03])); shape.box([-rows.aisle, y, z], [rows.aisle, y + 0.012, z + 1.01], CURTAIN); for (const k of [-1, 1]) shape.box([k * (rows.aisle + 0.02) - 0.02, y + 0.04, z + 0.4], [k * (rows.aisle + 0.02) + 0.02, y + 0.08, z + 0.5], plain([1, 0.62, 0.3], { glow: 0.8 })); }
  shape.box([-rows.x, -1.6, front], [rows.x, rows.y, rows.z0], plain([0.05, 0.03, 0.03])); for (const k of [-1, 1]) { const w = k * rows.x; shape.box([Math.min(w, w + k * 0.3), -1.6, front - 1], [Math.max(w, w + k * 0.3), 11, doors], HALL); shape.box([Math.min(k * X, w), -1.6, front - 1.2], [Math.max(k * X, w), 11, front - 0.9], HALL); for (const y of [3.4, 6.2]) { shape.box([Math.min(w, w - k * 2.2), y - 0.2, 5], [Math.max(w, w - k * 2.2), y, doors], HALL); shape.box([Math.min(w - k * 2.2, w - k * 2.3), y - 0.3, 5], [Math.max(w - k * 2.2, w - k * 2.3), y + 0.62, doors], GOLD); } }
  shape.box([-rows.x, -1.6, doors], [rows.x, 11, doors + 0.3], HALL); shape.box([-rows.x, 11, back], [rows.x, 11.3, doors], BLACK); shape.box([-X, 7.2, front - 0.3], [X, 11, front], HALL); { const y = seatY(doors); for (const k of [-1, 1]) shape.box([k < 0 ? -1.05 : 0.02, y, doors - 0.06], [k < 0 ? -0.02 : 1.05, y + 2.5, doors], P.red, { bevel: 0.02 }); shape.box([-1.15, y + 2.5, doors - 0.1], [1.15, y + 2.6, doors], GOLD); s.lamp([0, y + 3.1, doors - 0.6], [1, 0.7, 0.42], 16, 8); }
  for (const [x, y, z, c, p] of [[-3.6, 5.7, 2.9, [1, 0.86, 0.66], 120], [1.2, 5.9, 3.2, [1, 0.9, 0.74], 170], [5, 5.7, 2.6, [1, 0.72, 0.46], 90], [-1.2, 5.2, -2.8, [0.62, 0.74, 1], 70], [-5.5, 3.6, -9, [1, 0.62, 0.34], 26]] as const) s.lamp([x, y, z], c as unknown as [number, number, number], p, 12);
  elsewhere(s); return [];
}
/** the three places with the same picture: a counter with bowls, a bed under a white wall, a gate with lanterns */
function elsewhere(s: Set4): void {
  const { shape } = s, [a, b, c] = ELSEWHERE, TILE = P.tile, box = (x: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, p: Paint): void => { shape.box([x + x0, y0, z0], [x + x1, y1, z1], p, { bevel: 0.01 }); };
  for (const { x } of [a, b]) { /* (each goes on into the next: where two only touch, their edges shine as a thin line) */ box(x, -3.2, 3.2, -0.2, 0, -2.2, 4, P.stone); box(x, -3.2, 3.2, -0.2, 3.4, -2.2, -2, x === b.x ? TILE : P.wood); box(x, -3.2, -3, -0.2, 3.4, -2.2, 4, x === b.x ? TILE : P.wood); box(x, 3, 3.2, -0.2, 3.4, -2.2, 4, x === b.x ? TILE : P.wood); box(x, -3.2, 3.2, 3.2, 3.4, -2.2, 4, P.dark); }
  box(a.x, -2, 2, 0.98, 1.04, -0.55, 0.05, P.planks); box(a.x, -2, 2, 0, 0.98, -0.5, -0.1, P.red); for (const x of [-1.4, -0.5, 0.5, 1.4]) { shape.tube([[a.x + x, 1.04, -0.2], [a.x + x, 1.12, -0.2]], 0.1, plain([0.8, 0.78, 0.7], { wet: 0.4 }), 18, true); shape.tube([[a.x + x + 0.04, 1.1, -0.2], [a.x + x + 0.2, 1.24, -0.12]], 0.006, P.wood, 6); } s.lamp([a.x - 1.2, 2.75, 0.9], [1, 0.62, 0.32], 34, 8);
  box(b.x, -1.9, -0.9, 0.42, 0.6, -1.6, 0.6, plain([0.72, 0.74, 0.72])); box(b.x, -1.9, -0.9, 0.6, 0.72, -1.55, -1.1, plain([0.85, 0.86, 0.84])); for (const x of [-1.86, -0.94]) for (const z of [-1.55, 0.55]) shape.tube([[b.x + x, 0, z], [b.x + x, 0.95, z]], 0.022, P.iron, 8); box(b.x, 1, 2, 0.42, 0.6, -1.6, 0.6, plain([0.72, 0.74, 0.72])); shape.tube([[b.x + 0.4, 0, -1.4], [b.x + 0.4, 1.9, -1.4]], 0.015, P.iron, 8); s.lamp([b.x + 1.2, 2.8, 0.9], [0.82, 0.95, 1], 30, 8);
  box(c.x, -6, 6, -0.2, 0, -4, 6, P.wetPaving); for (const x of [-3.2, 3.2]) box(c.x, x - 0.3, x + 0.3, 0, 6, -2.9, -2.3, P.red); box(c.x, -4, 4, 5.7, 6.1, -3, -2.2, P.red); box(c.x, -4.4, 4.4, 6.1, 6.3, -3.2, -2, P.tiles); box(c.x, -6, 6, 0, 8, -4.2, -4, P.dark); for (const x of [-2.6, 2.6]) shape.tube([[c.x + x, 2.1, -2], [c.x + x, 2.7, -2]], 0.24, plain([1, 0.2, 0.1], { glow: 0.8 }), 16, true); s.lamp([c.x, 5.2, 1.2], [1, 0.5, 0.3], 60, 10);
}

/** One of a thousand, sitting: head, hair, shoulders, knees. White where his own colour goes */
function sitter(): THREE.BufferGeometry {
  const dye = (g: THREE.BufferGeometry, c: number, x: number, y: number, z: number): THREE.BufferGeometry => { const o = g.toNonIndexed(), k = new THREE.Color(c), n = o.attributes.position!.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); o.setAttribute('color', new THREE.BufferAttribute(a, 3)); o.translate(x, y, z); return o; };
  return mergeGeometries([dye(new THREE.SphereGeometry(0.1, 10, 8).scale(0.86, 1.16, 1), 0xb08a68, 0, 1.2, 0.02), dye(new THREE.SphereGeometry(0.112, 10, 7, 0, PI * 2, 0, 1.75).rotateX(0.45), 0x17130f, 0, 1.225, 0.035), dye(new THREE.CapsuleGeometry(0.15, 0.3, 4, 10).scale(1.32, 1, 0.82), 0xffffff, 0, 0.78, 0.02), dye(new THREE.CapsuleGeometry(0.075, 0.3, 3, 8).rotateX(PI / 2), 0x9a9a9a, 0.1, 0.5, -0.2), dye(new THREE.CapsuleGeometry(0.075, 0.3, 3, 8).rotateX(PI / 2), 0x9a9a9a, -0.1, 0.5, -0.2)])!;
}
interface Seat { x: number; y: number; z: number; seed: number }
export const SEATS19: readonly Seat[] = (() => { const { rows: r, doors } = STAGE, all: Seat[] = []; for (let z = r.z0; z < r.z1; z++) for (let x = r.aisle + 0.45; x < r.x - 0.4; x += 0.52) for (const k of [-1, 1]) all.push({ x: k * x, y: seatY(z), z: z + 0.1, seed: all.length }); for (const y of [3.4, 6.2]) for (const back of [0, 1]) for (let z = 5.6; z < doors - 1; z += 0.55) for (const k of [-1, 1]) all.push({ x: k * (r.x - 1.85 + back * 0.9), y: y + back * 0.3, z, seed: all.length }); return all; })();

/** The hall's camera. He stands before black, and a camera that reads the middle of its picture would burn him white: it aims at a darker one */
class Studio extends Live { override meter(middle: number): void { super.meter(middle * 2.6); } }
/** what the camera in the hall is on */
export type Aim = 'tao' | 'shing' | 'chair';
/** Everybody and everything in the hall that isn't its walls */
export class Hall19 implements Extra {
  readonly shing: Standing; readonly brings: Standing; readonly crowd: Crowd4; readonly cup = new THREE.Group(); readonly chair = new THREE.Group(); readonly gold = band(0.86); aim: Aim = 'tao'; readonly sees = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 60);
  /** what they do: listen, clap, laugh, sit dead still, or run for the doors (s since) */ mood: 'sit' | 'clap' | 'laugh' | 'still' | 'run' = 'clap'; ran = 0; /** where the cup is: in his hand, or on the floor so many seconds */ fell = -1;
  /** he is in here */ on = true; private readonly many: THREE.InstancedMesh; private readonly seats: THREE.InstancedMesh; private screens: Screens | null = null; private channel: Channel | null = null; private t = 0; private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly e = new THREE.Euler(); private readonly p = new THREE.Vector3(); private readonly one = new THREE.Vector3(1, 1, 1); private tipped = false; private readonly night: THREE.Mesh;
  constructor(private readonly game: Game) {
    const { scene } = game, r = dice(1977); this.shing = new Standing(scene, SHING_BODY, { ...STAGE.shing, facing: 0 }); this.brings = new Standing(scene, PUBLIC[1]!, { x: 5.8, z: -3.6, facing: -PI / 2 }); this.brings.hide(true); for (const s of [this.shing, this.brings]) game.light.edge?.on(s.body.group);
    // the first two rows and whoever is in the three other places are people; the rest of the thousand sit in the dark
    const near: Sits[] = []; for (const z of [0, 1]) for (let i = 0; i < 14; i++) { const k = i % 2 ? 1 : -1, x = STAGE.rows.aisle + 0.5 + Math.floor(i / 2) * 0.86 + (z ? 0.4 : 0); near.push({ at: V(k * x, seatY(STAGE.rows.z0 - 0.2 + z), STAGE.rows.z0 - 0.2 + z), facing: PI }); }
    const [a, b, c] = ELSEWHERE; near.push({ at: V(a.x - 1.3, 0, 0.6), facing: PI }, { at: V(a.x - 0.35, 0, 0.62), facing: PI + 0.2 }, { at: V(a.x + 1.4, 0, 0.6), facing: PI - 0.25 }, { at: V(b.x - 0.4, 0, 0.3), facing: PI + 0.1 }, { at: V(b.x + 0.75, 0, 0.9), facing: PI - 0.2 }, { at: V(c.x - 1.9, 0, 0.6), facing: PI + 0.3 }, { at: V(c.x - 0.6, 0, 1.3), facing: PI }, { at: V(c.x + 0.8, 0, 0.7), facing: PI }, { at: V(c.x + 2.1, 0, 1.4), facing: PI - 0.3 });
    this.crowd = new Crowd4(game, near, false);
    const cloth = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.92 }), red = new THREE.MeshStandardNodeMaterial({ color: 0x4a0d10, roughness: 0.9 }), seat = mergeGeometries([new THREE.BoxGeometry(0.46, 0.08, 0.42).translate(0, 0.42, 0), new THREE.BoxGeometry(0.46, 0.52, 0.07).translate(0, 0.72, 0.22), new THREE.BoxGeometry(0.05, 0.42, 0.4).translate(-0.2, 0.2, 0), new THREE.BoxGeometry(0.05, 0.42, 0.4).translate(0.2, 0.2, 0)])!;
    this.many = new THREE.InstancedMesh(sitter(), cloth, SEATS19.length); this.seats = new THREE.InstancedMesh(seat, red, SEATS19.length); this.many.name = 'a thousand people'; this.seats.name = 'their chairs'; const dye = new THREE.Color(); SEATS19.forEach((s, i) => { this.many.setColorAt(i, dye.setHSL(r(), 0.12 + 0.3 * r(), 0.1 + 0.16 * r())); void s; });
    this.many.frustumCulled = this.seats.frustumCulled = false; this.sits(0); this.chairs(false); scene.add(this.many, this.seats);
    const china = new THREE.MeshStandardNodeMaterial({ color: 0xe6e2d2, roughness: 0.2 }), wood = new THREE.MeshStandardNodeMaterial({ color: 0x5a2417, roughness: 0.45 }), put = (g: THREE.Group, geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number): void => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); };
    put(this.cup, new THREE.CylinderGeometry(0.041, 0.027, 0.062, 20, 1, true), Object.assign(china.clone(), { side: THREE.DoubleSide }), 0, 0, 0); put(this.cup, new THREE.CylinderGeometry(0.028, 0.028, 0.006, 20), china, 0, -0.03, 0); this.cup.name = 'his cup';
    put(this.chair, new THREE.BoxGeometry(0.5, 0.05, 0.46), wood, 0, 0.45, 0); put(this.chair, new THREE.BoxGeometry(0.5, 0.56, 0.045), wood, 0, 0.78, -0.21); for (const x of [-0.22, 0.22]) for (const z of [-0.2, 0.2]) put(this.chair, new THREE.CylinderGeometry(0.018, 0.022, 0.44, 8), wood, x, 0.22, z); this.gold.position.set(0, 0.9, -0.18); this.gold.rotation.x = -0.05; this.gold.visible = false; this.chair.add(this.gold); this.chair.name = 'the chair'; this.chair.position.set(STAGE.chair.x, 0, STAGE.chair.z); this.chair.rotation.y = 0.1; this.chair.visible = false;
    // (black all round, or the evening shines in above the stage and through every seam)
    const x0 = -STAGE.x - 3, x1 = Math.max(...ELSEWHERE.map((p) => p.x)) + 9, z0 = STAGE.back - 3, z1 = STAGE.doors + 5; this.night = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 26, z1 - z0), new THREE.MeshBasicNodeMaterial({ color: 0x000000, side: THREE.BackSide, fog: false })); this.night.name = 'black round the hall'; this.night.position.set((x0 + x1) / 2, 8, (z0 + z1) / 2);
    /* (and round the gate by itself: the city stands between it and the hall) */ const own = new THREE.Mesh(new THREE.BoxGeometry(15, 13, 15), this.night.material); own.position.set(ELSEWHERE[2].x - this.night.position.x, 6 - 8, 2.5 - this.night.position.z); this.night.add(own);
    scene.add(this.cup, this.chair, this.night); this.shing.feels = during(() => (this.fell >= 0 ? null : 'smiles'), { smiles: 'open smile' }); game.extras.add(this);
  }
  /** the forty screens and their camera: only where there is a picture to draw on */
  async makes(): Promise<void> {
    const { renderer } = (this.game as Game & Partial<Pick<Host, 'screen'>>).screen ?? {}; if (!renderer || typeof document === 'undefined') return;
    /* (its own forty pictures behind him would burn his face out) */ const hides: THREE.Object3D[] = [this.many, this.seats]; this.channel = new Channel(); this.channel.put(new Studio(top(this.game.scene) as THREE.Scene, this.sees, 1 / 12, hides)); this.screens = new Screens(this.channel.picture, SCREENS19, await glassPictures()); hides.push(this.screens.mesh); this.game.scene.add(this.screens.mesh); await herself(this.game);
  }
  /** as it is when he comes */
  begins(): void { this.aim = 'tao'; this.mood = 'clap'; this.ran = 0; this.fell = -1; this.chair.visible = this.gold.visible = false; this.brings.hide(true); this.many.visible = true; this.chairs(false); const { shing: s } = this; s.put(STAGE.shing.x, STAGE.shing.z, 0); s.st.mode = 'move'; s.st.down = null; s.looks = null; s.speaks = null; for (const p of this.crowd.people) p.pos.y = p.pos.z > 4 ? seatY(p.pos.z) : 0; }
  /** the chair is there, with the band on it or not yet */
  seat(there: boolean, banded: boolean): void { this.chair.visible = there; this.gold.visible = banded; }
  private sits(t: number): void { const { mood, m, q, e, p, one } = this, much = mood === 'laugh' ? 0.13 : mood === 'clap' ? 0.03 : mood === 'still' ? 0 : 0.012, fast = mood === 'laugh' ? 9 : mood === 'clap' ? 11 : 0.8; SEATS19.forEach((s, i) => { const a = hash2(s.seed, 5) * 6.28, w = Math.sin(t * fast * (0.8 + 0.4 * hash2(s.seed, 6)) + a); let { x, y, z } = s, lean = much * w, face = 0.12 * Math.sin(a + t * 0.2) * (mood === 'still' ? 0 : 1); if (mood === 'run') { const late = hash2(s.seed, 8) * 2.4, k = Math.max(0, this.ran - late) * (2.6 + hash2(s.seed, 7)); y += Math.min(0.42, k * 0.5) + 0.05 * Math.abs(w); if (k > 0.4) { const to = STAGE.doors + 1; z = Math.min(to, z + (k - 0.4)); if (Math.abs(s.x) < 9) x -= Math.sign(x) * Math.min(Math.abs(x) - 0.4, (k - 0.4) * 0.35); y = s.y < 3 ? seatY(z) + 0.42 : y; face = PI; if (z >= to) y = -50; } } m.compose(p.set(x, y, z), q.setFromEuler(e.set(lean, face, 0.03 * w)), one); this.many.setMatrixAt(i, m); }); this.many.instanceMatrix.needsUpdate = true; }
  /** their chairs: standing, or most of them on their sides */
  chairs(tipped: boolean): void { this.tipped = tipped; const { m, q, e, p, one } = this; SEATS19.forEach((s, i) => { const over = tipped && s.y < 3.3 && hash2(s.seed, 11) < 0.62, a = hash2(s.seed, 12) * 6.28; m.compose(p.set(s.x + (over ? 0.2 * Math.sin(a) : 0), s.y + (over ? 0.22 : 0), s.z), q.setFromEuler(e.set(0, over ? a : 0, over ? PI / 2 : 0)), one); this.seats.setMatrixAt(i, m); }); this.seats.instanceMatrix.needsUpdate = true; }
  tick(dt: number): void {
    if (!this.on) return; this.t += dt; this.shing.tick(dt); this.brings.tick(dt); if (this.mood === 'run') { this.ran += dt; if (this.ran > 1.2 && !this.tipped) this.chairs(true); } const { crowd, mood } = this;
    for (const x of crowd.people) { const here = x.pos.x < 30; if (!here) { x.job = null; x.pose = mood === 'still' ? 'stares' : null; continue; } x.job = mood === 'clap' ? 'watch' : null; x.pose = mood === 'laugh' ? 'laughs' : mood === 'still' ? 'stares' : null; if (mood === 'run' && this.ran > 0.5) { x.facing = 0; x.vel.z = 3; x.pos.z += 3 * dt; x.pos.y = x.pos.z > STAGE.doors ? -50 : seatY(x.pos.z); } }
    crowd.tick(dt);
  }
  private aims(): void { const { sees: c, game: { hero: { pos: h } } } = this, s = this.shing.pos, k = STAGE.chair; if (this.aim === 'tao') { c.position.set(h.x * 0.6, 1.7, STAGE.front + 1.6); c.lookAt(h.x, 1.25, h.z); c.fov = 32; } else if (this.aim === 'shing') { c.position.set(s.x - 0.3, 1.56, 3.4); c.lookAt(s.x + 0.02, 1.5, s.z); c.fov = 15; } else { c.position.set(k.x + 0.5, 0.95, 3.1); c.lookAt(k.x + 0.32, 0.47, k.z); c.fov = 23; } c.updateProjectionMatrix(); /* (it films the city's scene, so it stands in the city's metres) */ const { scene } = this.game; scene.updateWorldMatrix(true, false); c.updateMatrix(); c.applyMatrix4(scene.matrixWorld); c.updateMatrixWorld(true); }
  /** the cup: in his hand; then it falls, and rocks on the boards before the chair, less and less */
  private cups(): void { const { cup, fell, shing: { pos: s } } = this; if (fell < 0) { cup.position.set(s.x - 0.17, 1.13, s.z + 0.3); cup.rotation.set(0, 0, 0); return; } const k = Math.min(1, fell / 0.42), to = STAGE.chair; cup.position.set(s.x - 0.17 + (to.x + 0.42 - s.x + 0.17) * k, 1.13 * (1 - k * k) + 0.041, s.z + 0.3 + (to.z + 0.62 - s.z - 0.3) * k); cup.rotation.set(PI / 2 + (1 - k) * 4, 0, k < 1 ? 0 : 0.7 * Math.sin((fell - 0.42) * 9) * Math.exp(-(fell - 0.42) * 0.55), 'YXZ'); }
  draw(dt: number): void {
    if (!this.on) return; if (this.fell >= 0) this.fell += dt; else this.shing.st.contact = { weight: 1, right: { x: STAGE.shing.x - 0.17, y: 1.12, z: STAGE.shing.z + 0.29, curl: 0.8 } } as HeroState['contact']; if (this.mood !== 'still' && this.many.visible) this.sits(this.t); if (this.mood === 'run' && this.ran > 14) this.many.visible = false; this.cups(); this.shing.draw(dt); this.brings.draw(dt); this.crowd.draw(dt); this.aims();
    if (this.channel) { this.channel.tick((this.game as Game & Pick<Host, 'screen'>).screen.renderer); this.screens!.tick(dt); }
  }
  stop(): void { this.shing.stop(); this.brings.stop(); this.crowd.stop(); this.channel?.dispose(); this.screens?.dispose(); for (const o of [this.many, this.seats]) { o.geometry.dispose(); o.removeFromParent(); } this.cup.removeFromParent(); this.chair.removeFromParent(); this.night.geometry.dispose(); this.night.removeFromParent(); }
}
const top = (o: THREE.Object3D): THREE.Object3D => (o.parent ? top(o.parent) : o);
export const hallOf = stays((game: Game) => new Hall19(game));
/** the hall in the city; everybody in it is made before he is there */
export class StageRoom extends Closed {
  constructor(t: Tools, city: Game) {
    super(t, city, { id: 'the stage', at: STAGE_AT, marks: STAGE_MARKS, builds, burns: 1, air: () => ({ sky: [0.1, 0.09, 0.1], ground: [0.06, 0.04, 0.035] }), folk: hallOf, /* (his face, in the talk and in the film: the lamps over the stage only light his hat of hair) */ /* (the noodle shop, the ward and the gate see the chair, so the stage stays lit) */ keeps: (e) => (e.x < 30 ? null : V(1.2, 5.9, 3.2)), /* (the same lamps wherever the lens stands before the screens: another set takes a second to come up, and every cut began in the dark) */ counts: (e) => (e.x < 30 && e.z > STAGE.wall ? V(0.8, 5, 1.6) : e), soft: () => ({ at: [1, 1.95, 3.3], colour: [1, 0.9, 0.78], power: 18 }), holds: (q) => Math.abs(q.x) < STAGE.x + 1.5 && q.z > STAGE.back - 1.5 && q.z < STAGE.front + 1.5 && q.y > -2 && q.y < 8 });
  }
  override async readies(): Promise<void> { await super.readies(); await (this.filled ??= hallOf(this.at.game).makes()); }
  private filled: Promise<void> | null = null;
  /** (nobody in it costs anything while he is elsewhere) */
  override draw(): void { super.draw(); if (this.filled) hallOf(this.at.game).on = this.room.on; }
  /** its people go, with its screens */ override empties(): void { this.filled = null; hallOf.goes(this.at.game); super.empties(); }
  override stop(): void { this.empties(); super.stop(); }
}
export { builds as stageBuilds };

/** He walks on, and beside the chair they bring him it begins (talk F). He stays on his feet */
export const stage: Beat = ({ game }) => {
  game.put('start'); const { hero } = game, h = hallOf(game), { chair, shing: at, tao } = STAGE; h.begins(); game.sound('clapping', V(0, 0, 10)); let talk: Playing | null = null, t = 0, line: string | null = null, brought = -1, hung = -1;
  const begins = (): void => { game.put('tao'); h.aim = 'shing'; h.mood = 'sit'; talk = chat(game, 'stage', { in: 'm19', who: { shing: h.shing }, line: (l) => { line = l; } }); };
  const playing: Goes = {
    get hands() { return talk ? 'none' as const : 'walk' as const; }, get to() { return talk ? null : hero.pos.z < -4 ? V(-5.5, 0, -3.4) : tao; }, skip() { if (!talk) begins(); else talk.skip?.(); },
    tick(dt) {
      t += dt; if (!talk) { if (t > 3 && h.mood === 'clap' && hero.pos.z > -4 && t > 9) h.mood = 'sit'; if (Math.hypot(hero.pos.x - tao.x, hero.pos.z - tao.z) < STAGE.near) begins(); return 'on'; }
      const is = talk.tick(dt); h.shing.looks = () => hero.pos;
      // (the house roars, and somebody runs on with the chair before him)
      if (line === 'chair' && brought < 0) { brought = 0; h.mood = 'laugh'; game.sound('laughing', V(0, 2, 14)); h.brings.hide(false); h.brings.put(5.6, -3.4, -PI / 2); h.brings.goes(chair.x + 0.1, chair.z - 0.75, 0, 3.4); }
      if (brought >= 0) { brought += dt; if (h.chair.visible) { if (hung < 0 && line === 'tell') { hung = 0; h.seat(true, true); game.sound('cloth', chair); h.mood = 'sit'; } } else if (!h.brings.walking || line === 'tell' || is === 'done') { h.seat(true, false); game.sound('block_fall', chair); h.brings.goes(5.6, -3.4, -PI / 2, 2.6); } }
      if (is === 'done') { h.seat(true, true); h.brings.hide(true); h.mood = 'clap'; game.sound('clapping', V(0, 2, 18)); } return is;
    },
    draw(dt, k) { talk?.draw?.(dt, k); },
    lens(dt): Lens | null { if (!talk) return null; if (line === null && brought > 0.2) return shot(V(-4.6, 2, 5.6), V(-0.1, 1.05, 0.3), 46, game.camera.aspect); return talk.lens?.(dt) ?? null; },
    stop() { talk?.stop(); h.shing.looks = null; void at; },
  };
  return playing;
};

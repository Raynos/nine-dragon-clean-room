// The two rooms of the fourth mission that lie behind the red door: the theatre's house with its rows, and the store behind its stage, painted streets and all. The city has no
// floor for them, so each is a closed place of the story's own (src/zone/stories/inside.ts), drawn and solid only while he is in it. Each in metres of its own, as the beats have them.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { BoxCol } from '../../core/physics';
import { Set4 } from '../../look/hall/build';
import { P, type Shape } from '../../look/hall/paints';
import { stock } from '../../look/hall/stock';
import { dice } from '../../look/stand/street';
import { rail } from '../../look/parts/parts';
import { Inside, type Lamp } from '../../zone/stories/inside';
import type { Tools } from '../../zone/stories/story';
import { AtDoor, type Doorway } from '../m3/where';
import type { Mark } from '../../../pages/one/types';
import { HOUSE_DOOR, STORE_DOOR } from './where';

const PI = Math.PI, mark = (x: number, z: number, facing = 0): Mark => ({ at: { x, y: 0.05, z }, facing }), ROW = 1.15, FRONT = -14.2;
/** row F, and the seat of the old man */ export const SEAT = { x: 2, y: 0, z: FRONT + 5 * ROW + 0.1 } as const;
interface Room { set: Set4; things(): Promise<THREE.Object3D[]> }
/** an old theatre's seat, worn velvet in an iron side with a wooden arm; `up`: nobody sat in it last, and it has folded up by itself */
const arm = (s: Shape, x: number, z: number): void => { s.box([x - 0.022, 0, z - 0.06], [x + 0.022, 0.6, z + 0.12], P.iron, { skip: 'yY' }); s.box([x - 0.035, 0.6, z - 0.24], [x + 0.035, 0.64, z + 0.2], P.wood, { bevel: 0.012 }); };
function chair(s: Shape, x: number, z: number, up: boolean): void {
  arm(s, x - 0.33, z); for (const [u, d] of [[-0.18, 0], [0, 0.03], [0.18, 0]] as const) s.box([x + u - 0.095, 0.42, z + 0.17 + d], [x + u + 0.095, 0.92, z + 0.24 + d], P.seat, { bevel: 0.03 });
  s.box([x - 0.29, 0.36, z + 0.25], [x + 0.29, 0.98, z + 0.285], P.wood, { bevel: 0.01 }); if (up) s.box([x - 0.27, 0.4, z + 0.05], [x + 0.27, 0.8, z + 0.15], P.seat, { bevel: 0.035 }); else s.box([x - 0.27, 0.36, z - 0.26], [x + 0.27, 0.47, z + 0.17], P.seat, { bevel: 0.035 });
}
/** rows from A at the stage, one aisle, one bare stage with one lamp. One comes in at z 0 */
function house(s: Set4): Room {
  const { shape } = s, r = dice(88);
  const X = 8; s.floor(-X, X, 0, -22, 0, P.planks, 0.5); s.box(-X - 0.3, -X, 0, 6, -22, -0.4, P.brick); s.box(X, X + 0.2, 0, 6, -22, -8, P.brick); s.box(-X, X, 0, 6, -22.4, -22, P.brick); s.box(-X, X, 6, 6.3, -22, -0.4, P.wood);
  s.box(-X, X, 0, 0.9, -22, -16.4, P.planks, { tone: 'floor' }); for (const x of [-7.4, 6.2]) s.box(x, x + 1.2, 0.9, 6, -17.4, -16.8, P.seat, { bevel: 0.08 });
  for (const [a, b] of [[-X, -1.15], [1.15, X]]) s.box(a, b, 0, 3.2, -3.1, -2.95, P.seat);
  for (let row = 0; row < 9; row++) for (const side of [-1, 1]) for (let k = 0; k < 9; k++) { const x = side * (1.05 + 0.66 * k), z = FRONT + row * ROW; chair(shape, x, z, r() < 0.7); if (k === 8) arm(shape, x + side * 0.33, z); }
  for (let row = 0; row < 9; row++) for (const side of [-1, 1]) { const z = FRONT + row * ROW; s.box(Math.min(side * 0.78, side * 6.6), Math.max(side * 0.78, side * 6.6), 0, 0.95, z + 0.18, z + 0.3, P.seat, { unseen: true, clear: true }); }
  // (the old house's side was open there, to its hall; and the door he comes in by, shut behind him)
  s.box(X, X + 0.2, 0, 6, -8, -0.4, P.brick);
  s.box(-X, X, 0, 6, -0.4, 0, P.brick); shape.box([-1.1, 0, -0.46], [1.1, 2.7, -0.4], P.seat, { bevel: 0.02 });
  for (const [x, y, z] of [[-1.6, 2.7, -1.7], [0, 4.4, -18.6], [-7.7, 2.6, -6], [7.7, 2.6, -9]] as const) shape.box([x - 0.09, y, z - 0.09], [x + 0.09, y + 0.26, z + 0.09], { scan: 'plain', tint: [1, 0.66, 0.36], glow: 0.75 }, { bevel: 0.04 });
  return { set: s, things: () => Promise.resolve([]) };
}
/** half as wide as the store, and from where to where it goes; the walk along the wall, up there */ const X = 6.4, A = -4, B = 18; export const INNER = { x: X, from: A, to: B } as const; export const WALK = 4.4;
function store(s: Set4): Room {
  const { shape } = s;
  s.floor(-X, X, 0, A, B, P.planks, 0.6); s.box(-X, X, 7.4, 7.7, A, B, P.wood); for (const [a, b, c, d] of [[-X - 0.4, -X, A, B], [X, X + 0.4, A, B], [-X, X, B, B + 0.4]]) s.box(a, b, 0, 7.4, c, d, P.brick);
  s.box(2.2, X, WALK - 0.2, WALK, A, -0.6, P.planks, { tone: 'floor' }); rail(shape, [[2.2, WALK, -0.65], [X, WALK, -0.65]]); s.box(-5.8, -5.6, 0, 2.2, 2.1, 2.3, P.wood);
  // the lit cloth of the stage: nobody goes through it
  s.box(-X, X, 0, 7.4, A - 0.4, A, P.dark, { unseen: true }); shape.box([-X, 0.1, A - 0.06], [X, 5.4, A], { scan: 'plain', tint: [0.75, 0.46, 0.2], glow: 0.22 });
  // painted streets on their battens, up in the dark, and rolled ones along the walls
  const r = dice(7); for (const z of [1.2, 7.6, 9.4, 11.2, 13, 15]) { shape.box([-4.4, 7.05, z - 0.04], [4.2, 7.13, z + 0.04], P.wood); shape.box([-4.2, 4.7 + 0.8 * r(), z - 0.012], [4, 7.05, z + 0.012], { scan: 'plain', tint: [0.14 + 0.1 * r(), 0.12 + 0.08 * r(), 0.12 + 0.06 * r()] }); }
  for (const x of [-6.1, 6.1]) for (let z = 3; z < 16; z += 1.7) if (r() < 0.75) shape.tube([[x, 0.02, z], [x * 0.985, 4 + 2 * r(), z + 0.1]], 0.1, P.cloth, 9, true);
  for (let i = 0; i < 9; i++) { const x = -5 + 10 * r(), z = 1 + 15 * r(); shape.tube([[x, 7.3, z], [x, 4.6 + 2 * r(), z]], 0.012, P.cloth); }
  shape.at([-1.6, 0, B - 0.02], 180, () => shape.box([-0.9, 0, 0], [0.9, 2.4, 0.04], P.black));
  for (const [x, y, z] of [[-6.1, 3, 6], [6.1, 3.1, 10], [0, 3.9, 7.6]] as const) shape.box([x - 0.09, y, z - 0.09], [x + 0.09, y + 0.26, z + 0.09], { scan: 'plain', tint: [1, 0.72, 0.46], glow: 0.75 }, { bevel: 0.04 });
  const kept = [['costume-rail', -5.2, 4.6, 90, 0.6, 0.95], ['costume-chest', 5.7, 4.4, -90, 0.35, 0.45], ['make-up-mirror', 5.75, 7.4, -90, 0.35, 0.75], ['folding-screen', -5.7, 8.4, 75, 0.2, 0.6], ['drum', 5.6, 10.6, -70, 0.45, 0.45], ['shadow-screen', -5.6, 11.8, 90, 0.3, 1.05], ['rope-wheel', 5.75, 13, -90, 0.3, 0.5], ['spotlight', -5.4, 14.6, 130, 0.4, 0.4], ['crowns', 5.8, 14.6, -90, 0.2, 0.4], ['ropes', 4.6, 16.9, 10, 0.6, 0.4]] as const;
  for (const [, x, z, , hx, hz] of kept) s.box(x - hx, x + hx, 0, 1.2, z - hz, z + hz, P.wood, { unseen: true, clear: true });
  return { set: s, things: () => stock((put) => { for (const [name, x, z, turned] of kept) put(name, [x, 0, z], turned); put('red-robe', [-5.2, 0.72, 4.2], 0); put('blue-robe', [-5.2, 0.72, 4.75], 15); put('red-robe', [-5.2, 0.72, 5.2], -10); put('red-curtain', [-3.4, 0, B - 0.15], 180); put('erhus', [2.4, 0, B - 0.4], 180); put('pipa', [1.4, 0, B - 0.4], 170); }) };
}
const WARM: Lamp['colour'] = [1, 0.62, 0.34];
/** a lamp of a room, in its own metres */ type Bulb = readonly [x: number, y: number, z: number, power: number, colour: Lamp['colour']];
const LAMPS: Readonly<Record<'house' | 'store', readonly Bulb[]>> = { house: [[-1.6, 2.6, -1.9, 12, [1, 0.5, 0.28]], [0, 4.2, -18.2, 34, WARM], [-7.2, 2.6, -6, 9, WARM], [7.2, 2.6, -9, 9, WARM]], store: [[0, 3.7, 7.6, 22, [1, 0.72, 0.46]], [0, 2.6, A + 0.7, 34, WARM], [-5.7, 3, 5, 15, WARM], [5.6, 3.1, 11, 14, [0.62, 0.8, 1]]] };

export class Behind {
  readonly at: AtDoor; readonly room: Inside; private readonly shell: THREE.Group; private made: Promise<void> | null = null;
  constructor(private readonly t: Tools, which: 'house' | 'store') {
    let is: Room; const door: Doorway = which === 'house' ? HOUSE_DOOR : STORE_DOOR, marks: Readonly<Record<string, Mark>> = which === 'house' ? { aisle: mark(0, -1.4, PI), seat: mark(0.35, SEAT.z, PI / 2) } : { start: mark(0, 0), out: mark(-1.6, B - 1.4) };
    const [z0, z1, wide] = which === 'house' ? [-22, 0, 8] : [A, B, X], bulbs = LAMPS[which]; this.at = new AtDoor(t.o.game, door, marks, { id: which });
    this.shell = t.props.add((s: Shape) => { is = (which === 'house' ? house : store)(new Set4(s)); }, door.at, door.out); const things = new THREE.Group(); things.visible = false; this.at.group.add(things);
    this.readies = () => (this.made ??= is.things().then((all) => { if (all.length) things.add(...all); }));
    this.room = new Inside(t, { sunless: true, shows: [this.shell, things], solids: () => is.set.solids.map((b): BoxCol => ({ ...b, ...door.to(b.x, b.y, b.z) })), holds: (p: Vec) => { const q = door.from(p); return Math.abs(q.x) < wide + 1 && q.z > z0 - 1 && q.z < z1 + 1 && q.y > -2 && q.y < 9; },
      burns: () => bulbs.map(([x, y, z, power, colour]) => { const p = door.to(x, y, z); return { at: [p.x, p.y, p.z], colour, power }; }), lamp: () => ({ at: door.to(bulbs[0]![0], bulbs[0]![1], bulbs[0]![2]), power: 4, reach: 9 }) });
  }
  readonly readies: () => Promise<void>;
  /** in there, at that mark, under the dark */
  goes(to: string): Promise<void> { const { at, room } = this, { door } = at, m = at.marks[to]!; return new Promise((yes) => { room.moves({ at: door.to(m.at.x, m.at.y, m.at.z), facing: m.facing + door.out }, yes); }); }
  stop(): void { this.room.stop(); this.at.stop(); }
}

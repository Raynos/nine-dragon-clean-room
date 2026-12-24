// Mission 19, step 2, "By the hour" (missions/m16-m20.md, M19): the only lit streets of the lower city, behind a gate across the line. Inside a man with a bell sells
// air by the hour; outside sits a family, and the coat is over the grandfather's face. The 6:10 comes to stand exactly on its mark. The Rail King looks at his watch
// and lets the brake off a little more, and the gate folds, slowly, like a chair. Everybody who can walk goes in. He and Foreman Wu have two more things to deliver.
//
// In the city no line ends at a gate, so it is a closed place of the story's own in the free air where the valve hall lies later that day (room.ts): only one of the two is
// ever there. Metres, y up. The line comes out of the rock at +z; the gate is at z 0; the lit street goes on to -z, and at its end lies the market.
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game, Lens, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { BoxCol } from '../../core/physics';
import type { GangRole } from '../../hero/gang';
import type { ContactPoint } from '../../hero/state';
import { Set4 } from '../../look/hall/build';
import { P, type Paint, type Shape } from '../../look/hall/paints';
import type { V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { Inside, type Lamp } from '../../zone/stories/inside';
import type { Tools } from '../../zone/stories/story';
import { RAIL_KING } from '../m2/folk';
import { once } from '../m2/talks';
import { AtDoor } from '../m3/where';
import { Crowd4 } from '../m4/crowd';
import { LATE, MOTHER, PUBLIC } from '../m4/folk';
import { WU_ROLE } from '../m5-folk';
import { fronts } from '../m8/fronts';
import type { Goes } from '../plain';
import { headed, shot, Standing } from '../standing';
import { neon } from './boards';
import { VALVES_AT } from './room';

const PI = Math.PI, V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, z: number, facing = PI): Mark => ({ at: V(x, 0.02, z), facing });
const plain = (tint: [number, number, number], more: Partial<Paint> = {}): Paint => ({ scan: 'plain', tint, wet: 0, ...more });
export const HOUR = {
  /** the platform's far wall, the trench of the line, and how deep that is */ right: 5.4, track: [-3.1, 0], deep: 0.95, left: -3.5, /** the way in, and the end of the lit street */ mouth: 17, end: -15,
  /** the gate is so high, in two halves */ high: 3, /** the train's front as it comes, as it stands on its mark, and as he has pushed on (z) */ comes: 24, stands: 0.62, pushes: -0.75,
  family: V(3.1, 0, 2.1), bell: V(3.1, 0, -2.6), door: V(1.4, 0, -13.2),
} as const;
/** when what happens (s) */
export const AT = { bell: 1.3, comes: 4.2, stops: 8.2, closed: 9.3, watch: 12, brake: 14.4, folds: 19.6, goes: 20.2, over: 24.2 } as const;
const ease = (a: number, b: number, t: number): number => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
/** its lamps, against what they are drawn with */ const BURNS = 0.55;
/** where the train's front is, and how far the gate has folded (rad; it lies flat at a quarter turn) */
export const NOW = { front: HOUR.comes as number, fold: 0 };

const NEON = [['按時', [3.6, 0.5, 0.35]], ['空氣', [0.4, 2.6, 2.3]], ['夜市', [3.4, 1.3, 2.5]], ['開', [3.2, 2.2, 0.7]], ['熱湯', [3.6, 0.9, 0.3]], ['一小時', [0.5, 2.2, 2.7]]] as const;
/** the 6:10 from the front, all its lamps out */
function train(l: Shape): void {
  const RED: Paint = { scan: 'metal-flaking', tint: [0.5, 0.1, 0.08], wet: 0.4, grime: 0.6 }, CREAM: Paint = { scan: 'metal-flaking', tint: [0.7, 0.62, 0.46], wet: 0.4, grime: 0.6 }, GLASS = plain([0.012, 0.016, 0.02], { wet: 0.95 }), STEEL: Paint = { scan: 'metal-flaking', tint: [0.3, 0.3, 0.31], wet: 0.5, grime: 0.7 }, x0 = -2.95, x1 = -0.15, mid = (x0 + x1) / 2, y = -0.45;
  l.box([x0, y, 0.45], [x1, y + 1.35, 14], RED, { bevel: 0.06 }); l.box([x0, y + 1.35, 0.45], [x1, y + 2.75, 14], CREAM, { bevel: 0.06 }); l.box([x0 + 0.1, y + 2.72, 0.7], [x1 - 0.1, y + 2.95, 14], STEEL, { bevel: 0.08 });
  for (const [a, b] of [[x0 + 0.18, mid - 0.32], [mid + 0.32, x1 - 0.18]] as const) { l.box([a, y + 1.5, 0.42], [b, y + 2.4, 0.47], GLASS, { bevel: 0.02 }); l.box([a - 0.05, y + 1.44, 0.425], [b + 0.05, y + 1.5, 0.48], STEEL); } l.box([mid - 0.27, y + 0.1, 0.42], [mid + 0.27, y + 2.45, 0.46], RED, { bevel: 0.02 }); l.box([mid - 0.2, y + 1.55, 0.405], [mid + 0.2, y + 2.35, 0.43], GLASS);
  for (const k of [-1, 1]) { l.tube([[mid + k * 0.95, y + 0.25, 0.5], [mid + k * 0.95, y + 0.25, 0.12]], 0.09, STEEL, 14); l.tube([[mid + k * 0.95, y + 0.25, 0.13], [mid + k * 0.95, y + 0.25, 0.06]], 0.2, STEEL, 20, true); l.tube([[mid + k * 1.02, y + 0.85, 0.46], [mid + k * 1.02, y + 0.85, 0.38]], 0.13, plain([0.5, 0.42, 0.3], { metal: 1, wet: 0.6 }), 18); l.tube([[mid + k * 1.02, y + 0.85, 0.385], [mid + k * 1.02, y + 0.85, 0.375]], 0.11, GLASS, 18, true); }
  l.box([x0 + 0.15, y - 0.22, 0.4], [x1 - 0.15, y + 0.05, 0.6], STEEL); for (let z = 1.4; z < 13.5; z += 1.5) for (const [x, e] of [[x1, 1], [x0, -1]] as const) l.box([Math.min(x, x + e * 0.02), y + 1.5, z], [Math.max(x, x + e * 0.02), y + 2.35, z + 1.05], GLASS);
}
/** half of the gate: a lattice of flat iron, its hinge at y 0 */
function lattice(l: Shape): void {
  const h = HOUR.high / 2, IRON: Paint = { scan: 'metal-flaking', tint: [0.55, 0.5, 0.42], wet: 0.5, grime: 0.5 }, x0 = HOUR.left + 0.1, x1 = HOUR.right - 0.1, step = 0.5; for (const y of [0.03, h - 0.03]) l.box([x0, y - 0.03, -0.025], [x1, y + 0.03, 0.025], IRON);
  for (let x = x0; x < x1 - 0.1; x += step) { l.box([x - 0.02, 0, -0.02], [x + 0.02, h, 0.02], IRON); const e = Math.min(x + step, x1); l.tube([[x, 0.05, 0.015], [e, h - 0.05, 0.015]], 0.013, IRON, 5); l.tube([[e, 0.05, -0.015], [x, h - 0.05, -0.015]], 0.013, IRON, 5); } l.box([x1 - 0.02, 0, -0.02], [x1 + 0.02, h, 0.02], IRON);
}
/** a coat over somebody who sits: over his head and shoulders, down on to his knees */
function coat(at: Vec, facing: number): THREE.Object3D {
  const g = new THREE.SphereGeometry(1, 40, 28), p = g.getAttribute('position'), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const y = (v.y + 1) / 2, a = Math.atan2(v.x, v.z), front = Math.max(0, Math.cos(a)); /* (a head, then shoulders, then a lap that comes forward) */ const wide = y > 0.78 ? 0.125 * Math.sqrt(Math.max(0, 1 - ((y - 0.78) / 0.22) ** 2)) + 0.012 : y > 0.6 ? 0.135 + (0.78 - y) * 0.62 : 0.25 + (0.6 - y) * 0.05, deep = y > 0.6 ? wide * 0.95 : 0.2 + (0.6 - y) * (0.1 + 0.62 * front), fold = 1 + 0.045 * Math.sin(a * 7 + y * 5) * (y < 0.75 ? 1 : 0.3) + 0.02 * Math.sin(a * 13 - y * 9);
    p.setXYZ(i, Math.sin(a) * wide * fold, 0.5 + y * 0.84, Math.cos(a) * deep * fold + 0.02);
  } g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardNodeMaterial({ color: 0x3f3a34, roughness: 0.97, side: THREE.DoubleSide })); m.position.set(at.x, 0, at.z); m.rotation.y = facing; m.castShadow = m.receiveShadow = true; m.name = 'the coat'; return m;
}

export const GATE_MARKS: Readonly<Record<string, Mark>> = { start: mark(1.2, 4.4), door: mark(HOUR.door.x, HOUR.door.z) };
/** draws it into `s`; what comes back hangs in it by itself: the coat, and the signs of light */
function builds(s: Set4): THREE.Object3D[] {
  const { shape } = s, r = dice(1902), { right, left, track: [t0, t1], deep, mouth, end, high, family, bell } = HOUR, ROCK: Paint = { scan: 'rock-dark', tint: [1.1, 1, 0.95], wet: 0.4, grime: 0.5 }, { row } = fronts(s, r), level = (): number => 0, TOP = 4.6;
  s.floor(t1, right, 0, end, mouth, P.wetPaving, 1, { wet: true }); s.floor(left - 0.4, t1, -deep, 0.4, mouth, P.stone, 0.5); s.floor(left - 0.4, t1, 0, end, 0.4, P.wetPaving, 1, { wet: true }); shape.box([t1 - 0.02, -0.12, 0.4], [t1 + 0.35, 0.012, mouth], P.stone, { bevel: 0.01 });
  // out of the rock: rough walls, a low roof, two rails that end at the gate
  s.box(left - 1.4, left - 0.4, -deep, TOP, 0.4, mouth, ROCK); s.box(right, right + 1, 0, TOP, 0.2, mouth, ROCK); s.box(left - 1.4, right + 1, TOP, TOP + 1.4, 0.2, mouth, ROCK); s.box(left - 1.4, right + 1, -deep, TOP, mouth, mouth + 0.6, ROCK); for (let i = 0; i < 40; i++) { const e = i % 2, z = 0.6 + r() * (mouth - 1), y = r() * TOP, q = 0.25 + r() * 0.5; shape.box(e ? [right - q * 0.35, y - q, z - q] : [left - 0.4, y - q, z - q], e ? [right + 0.1, y + q, z + q] : [left - 0.4 + q * 0.4, y + q, z + q], ROCK, { bevel: q * 0.3 }); }
  for (const x of [t0 + 0.75, t1 - 0.85]) shape.box([x - 0.035, -deep, 0.5], [x + 0.035, -deep + 0.13, mouth], P.iron); for (let z = 1; z < mouth; z += 0.75) shape.box([t0 + 0.35, -deep, z], [t1 - 0.45, -deep + 0.05, z + 0.24], P.planks);
  s.box(t0, t1, -deep, 2.5, 0.7, mouth, P.iron, { unseen: true, clear: true });
  // the gate's posts and its box. The mark he stops at, in white on the platform's edge
  for (const x of [left - 0.1, right - 0.12]) s.box(x - 0.1, x + 0.2, 0, high + 0.5, -0.12, 0.16, P.iron); shape.box([left - 0.2, high + 0.2, -0.2], [right, high + 0.65, 0.22], { scan: 'metal-flaking', tint: [0.6, 0.12, 0.09], wet: 0.4, grime: 0.4 }); shape.box([t1 + 0.02, 0.012, HOUR.stands + 0.36], [t1 + 0.8, 0.018, HOUR.stands + 0.46], plain([0.8, 0.78, 0.7]));
  // the lit street: houses on both sides, every sign on, a table under a lamp where the hours are sold
  row('z', end, -0.4, left - 0.2, 1, level); row('z', end, -0.4, right, -1, level); s.box(left - 0.4, HOUR.door.x - 1.1, 0, 7, end - 0.6, end, P.plaster); s.box(HOUR.door.x + 1.1, right, 0, 7, end - 0.6, end, P.plaster); s.box(HOUR.door.x - 1.1, HOUR.door.x + 1.1, 2.6, 7, end - 0.6, end, P.plaster); s.box(HOUR.door.x - 1.1, HOUR.door.x + 1.1, 0, 2.6, end - 3, end - 2.6, P.dark); s.floor(HOUR.door.x - 1.1, HOUR.door.x + 1.1, 0, end - 3, end, P.stone);
  // (it hangs in the free air: whatever stood open between its walls would show the sky)
  for (const [a, b] of [[left - 1.4, left - 0.2], [right, right + 1]] as const) s.box(a, b, -deep, 7, -0.42, 0.42, ROCK); for (const [x0, x1, y0, y1, z0, z1] of [[left - 2.4, left - 2.2, -1.2, 7.4, end - 3.4, 0.5], [right + 2.2, right + 2.4, -1.2, 7.4, end - 3.4, 0.5], [left - 2.4, right + 2.4, 7, 7.4, end - 3.4, 0.5], [left - 2.4, right + 2.4, TOP + 1.3, 7.4, 0.3, 0.5], [left - 2.4, right + 2.4, -1.2, 7.4, end - 3.4, end - 3.1]] as const) s.box(x0, x1, y0, y1, z0, z1, P.dark);
  s.box(bell.x - 0.55, bell.x + 0.55, 0, 0.78, bell.z + 0.5, bell.z + 1.05, P.wood, { bevel: 0.02 }); shape.box([bell.x - 0.3, 0.78, bell.z + 0.62], [bell.x + 0.05, 0.86, bell.z + 0.9], plain([0.75, 0.68, 0.5])); for (let i = 0; i < 5; i++) shape.tube([[bell.x + 0.2 + i * 0.06, 0.78, bell.z + 0.78], [bell.x + 0.2 + i * 0.06, 0.8 + 0.012 * i, bell.z + 0.78]], 0.022, P.brass, 10, true);
  for (const [x, y, z, hue, power] of [[bell.x, 2.7, bell.z + 0.3, [1, 0.78, 0.46], 34], [-1.6, 3.3, -1.7, [1, 0.8, 0.5], 40], [left + 0.7, 3, -5, [1, 0.34, 0.24], 34], [right - 0.7, 3.1, -6.5, [0.35, 0.95, 0.9], 34], [left + 0.7, 3, -10, [1, 0.5, 0.86], 34], [right - 0.8, 3, -11.5, [1, 0.72, 0.36], 38]] as const) s.lamp([x, y, z], [...hue] as [number, number, number], power, 11);
  // the chair he sits on, a bundle, and an oil lamp that has burnt out
  const chair = (x: number, z: number): void => { shape.box([x - 0.23, 0.42, z - 0.22], [x + 0.23, 0.46, z + 0.22], P.wood, { bevel: 0.01 }); shape.box([x - 0.22, 0.46, z + 0.18], [x + 0.22, 1.02, z + 0.22], P.wood, { bevel: 0.01 }); for (const a of [-0.19, 0.19]) for (const b of [-0.18, 0.18]) shape.box([x + a - 0.02, 0, z + b - 0.02], [x + a + 0.02, 0.42, z + b + 0.02], P.wood); }; chair(family.x, family.z); s.box(family.x - 0.3, family.x + 0.3, 0, 1, family.z - 0.3, family.z + 0.3, P.wood, { unseen: true, clear: true });
  for (const [x, z, q] of [[4.65, 2.9, 0.3], [4.6, 2.2, 0.22], [2.2, 3.3, 0.2]] as const) shape.box([x - q, 0, z - q], [x + q, q * 1.5, z + q], { ...P.cloth, tint: [0.3 + q, 0.24, 0.2] }, { bevel: q * 0.45 }); shape.tube([[4.2, 0, 1.5], [4.2, 0.2, 1.5]], 0.07, plain([0.2, 0.2, 0.19], { wet: 0.5 }), 14, true);
  const things: THREE.Object3D[] = [coat(family, PI)]; NEON.forEach(([text, hue], i) => { const down = i % 2 === 0, g = neon(text, hue, down ? 0.72 : 0.62, down), e = i % 2 ? 1 : -1; g.position.set(e < 0 ? left + 0.55 : right - 0.75, 3.5 + 0.5 * (i % 3), -2.4 - i * 1.9); g.rotation.y = e < 0 ? 0.35 : -0.35; things.push(g); }); const over = neon('按時收費', [3.6, 0.7, 0.4], 0.42, false); over.position.set(1, high + 0.43, 0.24); things.push(over);
  return things;
}
/** what moves: the train's front, and the two halves of the gate. `o` is where it is in the gate's metres */
const m = new THREE.Matrix4(), MOVERS: readonly { draw: (l: Shape) => void; at(o: THREE.Matrix4): void }[] = [
  { draw: train, at: (o) => { o.makeTranslation(0, 0, NOW.front); } }, { draw: lattice, at: (o) => { o.makeRotationX(-NOW.fold); } },
  { draw: lattice, at: (o) => { const h = HOUR.high / 2, c = Math.cos(NOW.fold), q = Math.sin(NOW.fold); o.makeRotationX(NOW.fold); m.makeTranslation(0, h * c, -h * q); o.premultiply(m); } },
];

const GIRL: GangRole = { seed: 1971, params: { sex: 1, age: 9, height: 1.27, build: -0.4, muscle: 0, skin: 0.4 }, outfit: { ...PUBLIC[0]!.outfit, coat: { ...PUBLIC[0]!.outfit.coat, col: [0.34, 0.09, 0.07], trim: [0.2, 0.06, 0.05] }, hat: null, hair: { col: [0.014, 0.012, 0.012], style: 'bun' } } };
/** who is there: the family outside, three more who wait, the man with the bell, and the two who brought him */
class Folk implements Extra {
  readonly grandfather: Standing; readonly girl: Standing; readonly mother: Standing; readonly waits: Standing[]; readonly bell: Standing; readonly king: Standing; readonly wu: Standing; readonly inside: Crowd4;
  private readonly rings: THREE.Mesh; private readonly ticket: THREE.Mesh; private readonly bag: THREE.Mesh; private readonly watch: THREE.Mesh; private t = 0; /** he rings it, he looks at his watch, he has the small bag in his hand */ ringing = false; looking = false; carries = false;
  constructor(private readonly game: Game) {
    const { scene } = game, { family: f, bell } = HOUR, put = (role: GangRole, x: number, z: number, facing: number, head: string | null = null): Standing => { const s = new Standing(scene, role, { x, z, facing }); game.light.edge?.on(s.body.group); if (head && typeof document !== 'undefined') void headed(s.body, head); return s; };
    this.grandfather = put(LATE, f.x, f.z, PI); this.grandfather.st.mode = 'sit'; this.grandfather.st.seat = 0.46; this.girl = put(GIRL, f.x - 0.78, f.z - 0.25, 1.9); this.mother = put(MOTHER, f.x + 0.85, f.z + 0.2, -2.3); this.waits = [put(PUBLIC[3]!, 1.1, 1.5, PI - 0.3), put(PUBLIC[6]!, 4.6, 3.7, PI), put(PUBLIC[4]!, 1.7, 2.9, PI + 0.2)];
    this.bell = put(PUBLIC[1]!, bell.x, bell.z, 0); this.king = put(RAIL_KING, 1.05, 3.1, PI, 'rail-king'); this.wu = put(WU_ROLE, 2.1, 7.4, PI, 'foreman-wu'); this.girl.looks = () => ({ ...this.grandfather.pos, y: -0.3 }); this.mother.looks = () => V(1, 0.4, -3);
    const brass = new THREE.MeshStandardNodeMaterial({ color: 0xa8792f, roughness: 0.3, metalness: 0.85 }), add = (geo: THREE.BufferGeometry, m: THREE.Material, name: string): THREE.Mesh => { const o = new THREE.Mesh(geo, m); o.name = name; o.castShadow = true; o.frustumCulled = false; scene.add(o); return o; };
    this.rings = add(new THREE.LatheGeometry([[0.012, 0.13], [0.014, 0.05], [0.03, 0.03], [0.042, -0.02], [0.062, -0.06], [0.056, -0.06]].map(([x, y]) => new THREE.Vector2(x, y)), 20), brass, 'the bell'); this.ticket = add(new THREE.BoxGeometry(0.055, 0.085, 0.002), new THREE.MeshStandardNodeMaterial({ color: 0xe2cf8c, roughness: 0.9 }), 'his ticket'); this.bag = add(new THREE.BoxGeometry(0.2, 0.24, 0.11), new THREE.MeshStandardNodeMaterial({ color: 0x5b4027, roughness: 0.95 }), 'a small brown bag'); this.watch = add(new THREE.CylinderGeometry(0.026, 0.026, 0.009, 20), brass, 'his watch');
    const r = dice(1903); this.inside = new Crowd4(game, Array.from({ length: 12 }, (_, i) => ({ at: V(i % 2 ? -2.4 + r() * 1.6 : 1.9 + r() * 2.4, 0, -7 - i * 0.55), facing: (r() - 0.5) * 1.4 })), false); game.extras.add(this.inside); game.extras.add(this);
  }
  get all(): Standing[] { return [this.grandfather, this.girl, this.mother, ...this.waits, this.bell, this.king, this.wu]; }
  tick(dt: number): void { this.t += dt; for (const s of this.all) s.tick(dt); }
  draw(dt: number): void {
    const { bell, king, girl, t } = this, swing = this.ringing ? 0.09 * Math.sin(t * 15) : 0, hand = (s: Standing, side: number, up: number, out: number): Vec => { const a = Math.sin(s.facing), b = Math.cos(s.facing); return V(s.pos.x + a * out - b * side, up, s.pos.z + b * out + a * side); }, rests = (p: Vec, more: Partial<ContactPoint> = {}): ContactPoint => ({ ...p, curl: 0.8, ...more });
    const b = hand(bell, 0.3 + swing, 1.42, 0.32); bell.st.contact = this.ringing ? { weight: 1, right: rests(b) } : undefined; const g = hand(girl, 0.12, 0.86, 0.2); girl.st.contact = { weight: 1, right: rests(g) }; const w = hand(king, -0.12, 1.24, 0.3); king.st.contact = this.looking ? { weight: 1, left: rests(w) } : undefined; king.looks = this.looking ? () => ({ ...w, y: w.y - 1.62 }) : null;
    for (const s of this.all) s.draw(dt); const at = (o: THREE.Object3D, s: Standing, k: 'gripL' | 'gripR', drop: number): void => { const n = s.body.sockets[k]; n.updateWorldMatrix(true, false); o.position.setFromMatrixPosition(n.matrixWorld); o.position.y += drop; o.rotation.set(0, s.facing, 0); };
    at(this.rings, bell, 'gripR', this.ringing ? -0.09 : -0.02); this.rings.rotation.z = swing * 6; at(this.ticket, girl, 'gripR', 0.04); at(this.watch, king, 'gripL', 0.03); this.watch.rotation.x = 0.9; this.watch.visible = this.looking; at(this.bag, king, 'gripR', -0.14); this.bag.visible = this.carries;
  }
  stop(): void { for (const s of this.all) s.stop(); for (const o of [this.rings, this.ticket, this.bag, this.watch]) this.game.scene.remove(o); }
}
const folkOf = once((game: Game) => new Folk(game));

export const hour: Beat = ({ game, fresh }) => {
  void fresh; game.put('start'); const c = folkOf(game), { girl, mother, bell, king, wu, waits } = c; let t = 0, word: (() => void) | null = null, said = 0, hit = false, gone = false, left = false; const { family: f, door } = HOUR, talks = (id: string): void => { word?.(); word = game.says(`m19/by-the-hour.${id}`); };
  king.put(1.05, 3.1, PI); c.carries = false; bell.speaks = () => !!game.saying?.startsWith('m19/by-the-hour');
  const goesIn = (): void => { if (gone) return; gone = true; waits.forEach((w, i) => { w.goes([-1.4, 3.6, -0.6][i]!, [-9.4, -8.2, -7][i]!, PI, 1.25 + 0.1 * i); }); c.carries = true; king.goes(3.9, 8.4, 0.6, 1.2); wu.goes(4.4, 9.4, PI + 0.6, 1.1); bell.goes(4.4, -4.6, -1.2, 1.6); };
  const playing: Goes = {
    get hands() { return t < AT.over ? 'none' as const : 'walk' as const; }, get to() { return t < AT.over ? null : V(door.x, 0, door.z); }, skip() { if (t < AT.over) { t = AT.over; hit = true; said = 2; word?.(); NOW.front = HOUR.pushes; NOW.fold = 1.5; goesIn(); } else left = true; },
    tick(dt) {
      t += dt; c.ringing = t > 0.4 && t < 3.6; if (said < 1 && t > AT.bell) { said = 1; talks('two-oclocks'); game.sound('bell', bell.pos); } if (said < 2 && t > AT.closed) { said = 2; talks('closed'); }
      NOW.front = t < AT.stops ? HOUR.comes + (HOUR.stands - HOUR.comes) * (1 - (1 - Math.min(1, Math.max(0, (t - AT.comes) / (AT.stops - AT.comes)))) ** 2) : HOUR.stands + (HOUR.pushes - HOUR.stands) * ease(AT.brake, AT.folds, t); if (!hit && t > AT.stops - 0.15) { hit = true; game.sound('hit_metal', V(-1.5, 0.3, 0)); }
      // (the buffers push the middle of it; it can only go down)
      const was = NOW.fold; NOW.fold = 1.5 * ease(AT.brake, AT.folds, t) ** 0.8; if (was < 0.05 && NOW.fold >= 0.05) game.sound('groan', V(0, 1, 0)); if (was < 1.42 && NOW.fold >= 1.42) game.sound('hit_metal', V(0, 0.2, -1)); c.looking = t > AT.watch - 0.5 && t < AT.brake; mother.looks = () => (t > AT.folds ? V(-0.6, 0, -7) : V(1, 0.4, -3)); if (t > AT.goes) goesIn(); girl.st.lookAt = null;
      return left || (t > AT.over && Math.hypot(game.hero.pos.x - door.x, game.hero.pos.z - door.z) < 1.5) ? 'done' : 'on';
    },
    lens(): Lens | null {
      const a = game.camera.aspect, still = { hero: false } as const; if (t >= AT.over) return null; if (t < AT.comes) return { ...shot(V(f.x - 2.1 + 0.05 * t, 1.35, f.z + 1.9), V(f.x + 0.05, 0.86, f.z - 0.5), 40, a), ...still };
      if (t < AT.closed) return { ...shot(V(1.5, 1.75, -3.1), V(-1, 1.15, 2.6), 46, a), ...still }; if (t < AT.watch - 0.4) return { .../* (over the gate's middle bar) */ shot(V(1.9, 2.1, 0.9), V(bell.pos.x, 1.4, bell.pos.z), 38, a), ...still };
      if (t < AT.brake) return { ...shot(V(king.pos.x - 0.55, 1.5, king.pos.z - 1.35), V(king.pos.x - 0.05, 1.34, king.pos.z), 36, a), ...still }; if (t < AT.goes) return { ...shot(V(3.9, 1.15, -4.1), V(-0.7, 1.05, 0.4), 50, a), ...still };
      return { ...shot(V(-2.4, 2.2, -5.6), V(f.x - 0.6, 0.9, f.z), 44, a), ...still };
    },
    stop() { word?.(); bell.speaks = null; },
  };
  return playing;
};

/** the place itself: its walls, what moves in it, and its lamps, of which the four nearest to the lens burn */
export class GateRoom {
  readonly at: AtDoor; readonly room: Inside; private readonly bulbs: Lamp[] = []; private readonly movers: { at(o: THREE.Matrix4): void; mesh: THREE.Object3D }[]; private made: Promise<void> | null = null;
  constructor(private readonly t: Tools, private readonly city: Game) {
    const door = VALVES_AT, { props } = t; let set!: Set4, things: THREE.Object3D[] = []; this.at = new AtDoor(city, door, GATE_MARKS, { id: 'by the hour' });
    const place = ([x, y, z]: V3): [number, number, number] => { const p = door.to(x, y, z); return [p.x, p.y, p.z]; }, shell = props.add((s) => {
      set = new Set4(s); const lamp = set.lamp.bind(set); set.lamp = (at, colour, power, reach) => { this.bulbs.push({ at: place([at[0], at[1] - 0.18, at[2]]), colour, power: power * BURNS }); lamp(at, colour, power, reach); }; things = builds(set);
    }, door.at, door.out);
    this.movers = MOVERS.map(({ draw, at }) => { const g = props.add(draw, door.at, door.out), mesh = g.children[0]!; mesh.matrixAutoUpdate = false; return { at, mesh }; }); this.at.group.visible = false; this.at.group.add(...things);
    this.room = new Inside(t, {
      sunless: true, shows: [shell, this.at.group, ...this.movers.map((x) => x.mesh.parent!)], solids: () => set.solids.map((b): BoxCol => ({ ...b, ...door.to(b.x, b.y, b.z) })), burns: () => this.burns(), lamp: () => ({ at: city.hero.pos, power: 0, reach: 1 }),
      holds: (p) => { const q = door.from(p); return q.x > HOUR.left - 1.5 && q.x < HOUR.right + 1.5 && q.z > HOUR.end - 3.5 && q.z < HOUR.mouth + 1 && q.y > -2 && q.y < 5; }, air: () => ({ sky: [0.085, 0.08, 0.085], ground: [0.055, 0.045, 0.04] }),
    });
  }
  private burns(): Lamp[] { const { position: e } = this.city.camera; return [...this.bulbs].sort((a, b) => Math.hypot(a.at[0] - e.x, a.at[1] - e.y, a.at[2] - e.z) - Math.hypot(b.at[0] - e.x, b.at[1] - e.y, b.at[2] - e.z)).slice(0, 4); }
  draw(): void { this.at.follow(); if (this.room.on) for (const { at, mesh } of this.movers) { at(mesh.matrix); mesh.matrixWorldNeedsUpdate = true; } }
  /** its people and its shaders, before he is there */
  readies(): Promise<void> { return (this.made ??= (async () => { folkOf(this.at.game); await this.t.props.makes(this.at.group); })()); }
  goes(to: string): Promise<void> { const { door, marks } = this.at, k = marks[to]!; return new Promise((yes) => { this.room.moves({ at: door.to(k.at.x, k.at.y, k.at.z), facing: k.facing + door.out }, yes); }); }
  leaves(to: { at: Vec; facing: number }): Promise<void> { return new Promise((yes) => { this.room.leaves(to, yes); }); }
  stop(): void { this.room.stop(); this.at.stop(); }
}

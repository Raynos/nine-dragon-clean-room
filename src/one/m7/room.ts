// The changing room at the head of the company's lift (mission 7, "6. The changing room"): low, warm, full of coats. Forty hooks with forty numbers, a tea urn, the lifts'
// own log, and beside it four more lifts, GOODS 1 TO 4, each with a paper seal nobody has ever broken. Only the place; what happens in it is forty.ts's.
// Its frame: y 0 the floor, -z the wall with the goods lifts, +z the wall with the hooks, -x the stair the boots come up, +x the way out to the hoist over the gorge. In the city it is a closed
// place beside the lift's head (where.ts, CHANGING), there only while he is in it: the hoist's door is shut, and behind it he is out in the open.
import * as THREE from 'three/webgpu';
import type { Game, Mark } from '../../../pages/one/types';
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import { block } from '../../kit/grey';
import { Green } from '../../look/green/green';
import { openTheatre } from '../../look/catalogue/red-door';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { painted } from '../../look/terrace/furnish';
import { Inside } from '../../zone/stories/inside';
import type { Tools } from '../../zone/stories/story';
import { AtDoor } from '../m3/where';
import { CHANGING } from './where';

export const ROOM = { x: 5.4, z: 3.6, high: 2.7, /** the goods lifts' doors */ goods: [-3.6, -1.6, 0.4, 2.4], /** the log beside them */ log: { x: 3.75, y: 1.5, z: -3.5 }, hoist: { z: -0.4, half: 1 }, stair: { z: 1.2, half: 0.7 } } as const;
const { x: X, z: Z, high: H } = ROOM;
const WALL: Paint = { scan: 'plaster-teal', tint: [0.95, 1, 0.9], grime: 0.6 }, FLOOR: Paint = { scan: 'wood-planks', tint: [0.72, 0.56, 0.42], grime: 0.7 }, CEIL: Paint = { scan: 'concrete-stained', tint: [0.9, 0.85, 0.75], grime: 0.6 }, STEEL: Paint = { scan: 'metal-sheet', tint: [0.7, 0.74, 0.72], grime: 0.5 }, FRAME: Paint = { scan: 'metal-flaking', tint: [0.6, 0.62, 0.55], grime: 0.6 }, WOOD: Paint = { scan: 'wood-planks', tint: [0.62, 0.42, 0.28], grime: 0.4 }, BRASS: Paint = { scan: 'plain', tint: [0.72, 0.5, 0.2], metal: 1 }, STRAW: Paint = { scan: 'plain', tint: [0.72, 0.58, 0.34] }, BULB: Paint = { scan: 'plain', tint: [1, 0.8, 0.5], glow: 1 };
const lo = (b: Solid): V3 => [b.x - b.hx, b.y - b.hy, b.z - b.hz], hi = (b: Solid): V3 => [b.x + b.hx, b.y + b.hy, b.z + b.hz];
/** hook `i` of the forty: two rows of twenty */
export const hook = (i: number): readonly [x: number, y: number] => [-4.3 + (i % 20) * 0.4, i < 20 ? 1.95 : 1.55];

/** a picture written by the page itself: the few words that hang in here. `w`, `h` in m; it looks along +z */
export function written(w: number, h: number, at: V3, yaw: number, draws: (c: CanvasRenderingContext2D, w: number, h: number) => void): THREE.Mesh {
  const k = 512 / Math.max(w, h), canvas = document.createElement('canvas'); canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); const c = canvas.getContext('2d')!; c.textAlign = 'center'; c.textBaseline = 'middle'; draws(c, canvas.width, canvas.height);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardNodeMaterial({ map, roughness: 0.85 })); mesh.position.set(...at); mesh.rotation.y = yaw; mesh.receiveShadow = true; return mesh;
}
const mark = (x: number, y: number, z: number, facing: number): Mark => ({ at: { x, y: y + 0.03, z }, facing });
export const SERIF = '"Songti SC", "Noto Serif CJK SC", serif';
function words(): THREE.Object3D[] {
  if (!painted()) return []; const all: THREE.Object3D[] = [], front = -Z + 0.115;
  ROOM.goods.forEach((x, i) => {
    all.push(written(1.1, 0.2, [x, 2.36, front], 0, (c, w, h) => { c.fillStyle = '#26302b'; c.fillRect(0, 0, w, h); c.fillStyle = '#d9d2b8'; c.font = `bold ${h * 0.62}px sans-serif`; c.fillText(`GOODS ${i + 1}`, w / 2, h * 0.54); }));
    // (the seal, across the gap of the two leaves: the day the tower opened, and the stamp over the edge)
    all.push(written(0.62, 0.17, [x, 1.3, front + 0.01], 0, (c, w, h) => { c.fillStyle = '#d8c79a'; c.fillRect(0, 0, w, h); for (let k = 0; k < 160; k++) { c.fillStyle = `rgba(90,60,20,${0.05 + 0.08 * hash2(k, i)})`; c.fillRect(hash2(k, 3 + i) * w, hash2(k, 9 + i) * h, 6, 2); } c.fillStyle = '#3a2616'; c.font = `${h * 0.42}px ${SERIF}`; c.fillText('封　開業之日', w * 0.42, h * 0.52); c.strokeStyle = '#a32a1c'; c.lineWidth = 5; c.strokeRect(w * 0.79, h * 0.16, h * 0.68, h * 0.68); c.fillStyle = '#a32a1c'; c.font = `bold ${h * 0.5}px ${SERIF}`; c.fillText('九', w * 0.79 + h * 0.34, h * 0.52); }));
  });
  const { log } = ROOM; all.push(written(0.62, 0.8, [log.x, log.y, log.z + 0.02], 0, (c, w, h) => {
    c.fillStyle = '#ded4b6'; c.fillRect(0, 0, w, h); c.fillStyle = '#2b2118'; c.font = `bold ${h * 0.055}px sans-serif`; c.fillText('LIFTS', w / 2, h * 0.06); c.strokeStyle = 'rgba(60,40,20,.5)'; c.font = `${h * 0.036}px "Courier New", monospace`;
    for (let i = 0; i < 17; i++) { const y = h * (0.13 + i * 0.049); c.beginPath(); c.moveTo(w * 0.05, y + h * 0.024); c.lineTo(w * 0.95, y + h * 0.024); c.stroke(); c.fillText('GLASS LIFT  UP 40  DOWN 40', w * (0.5 + 0.006 * (hash2(i, 2) - 0.5)), y); }
  }));
  all.push(written(8.2, 0.12, [-0.5, 2.09, Z - 0.112], Math.PI, (c, w, h) => { c.fillStyle = '#4a3322'; c.fillRect(0, 0, w, h); c.fillStyle = '#e4d6ae'; c.font = `bold ${h * 0.9}px sans-serif`; for (let i = 0; i < 20; i++) c.fillText(String(i + 1), w * (0.5 - (hook(i)[0] + 0.5) / 8.2), h * 0.55); }));
  all.push(written(8.2, 0.12, [-0.5, 1.69, Z - 0.112], Math.PI, (c, w, h) => { c.fillStyle = '#4a3322'; c.fillRect(0, 0, w, h); c.fillStyle = '#e4d6ae'; c.font = `bold ${h * 0.9}px sans-serif`; for (let i = 0; i < 20; i++) c.fillText(String(i + 21), w * (0.5 - (hook(i)[0] + 0.5) / 8.2), h * 0.55); }));
  // (over the door to the stair, on the inside too: staff only)
  all.push(written(1.3, 0.24, [-X + 0.115, 2.36, ROOM.stair.z], Math.PI / 2, (c, w, h) => { c.fillStyle = '#7c1f16'; c.fillRect(0, 0, w, h); c.fillStyle = '#efe3c4'; c.font = `bold ${h * 0.6}px ${SERIF}`; c.fillText('非工作人員禁止入內', w / 2, h * 0.54); }));
  return all;
}
/** the rail with coats, the mirror and the chest: the theatre's set */
async function furniture(): Promise<THREE.Object3D[]> {
  if (!painted()) return []; const props = await openTheatre(), g = new Green();
  for (const [name, at, turn] of [['costume-rail', [4.3, 0, 2.7], 180], ['make-up-mirror', [-5, 0, -1.4], 90], ['costume-chest', [-4.9, 0, -2.7], 90]] as const) g.at(at as V3, turn, () => props.put(g, name, { dirt: 0.3 }));
  const m = props.mesh(g); m.frustumCulled = false; return [m];
}

function drawRoom(s: Shape): Solid[] {
  const { hoist, stair } = ROOM, T = 0.1;
  const walls: Solid[] = [
    block(-X, X, 0, H, -Z - T, -Z + T), block(-X, X, 0, H, Z - T, Z + T),
    block(-X - T, -X + T, 0, H, -Z, stair.z - stair.half), block(-X - T, -X + T, 0, H, stair.z + stair.half, Z), block(-X - T, -X + T, 2.2, H, stair.z - stair.half, stair.z + stair.half),
    block(X - T, X + T, 0, H, -Z, hoist.z - hoist.half), block(X - T, X + T, 0, H, hoist.z + hoist.half, Z), block(X - T, X + T, 2.25, H, hoist.z - hoist.half, hoist.z + hoist.half),
  ];
  // (the hatch he dropped through, left open: 1.2 m square, over the middle)
  const over: Solid[] = [block(-X, -0.6, H, H + 0.2, -Z, Z), block(0.6, X, H, H + 0.2, -Z, Z), block(-0.6, 0.6, H, H + 0.2, -Z, -0.2), block(-0.6, 0.6, H, H + 0.2, 1, Z)];
  // (over the hatch the shaft he came down, dark to its top)
  for (const [a, b] of [[[-0.7, H + 0.2, -0.3], [-0.6, H + 3, 1.1]], [[0.6, H + 0.2, -0.3], [0.7, H + 3, 1.1]], [[-0.6, H + 0.2, -0.3], [0.6, H + 3, -0.2]], [[-0.6, H + 0.2, 1], [0.6, H + 3, 1.1]], [[-0.7, H + 3, -0.3], [0.7, H + 3.1, 1.1]]] as [V3, V3][]) s.box(a, b, CEIL);
  const floor = block(-X, X, -0.2, 0, -Z, Z, 'floor'), landing = block(-X - 2.4, -X, -0.2, 0, stair.z - 0.9, stair.z + 0.9, 'floor'), bench = block(-4.5, 3.5, 0, 0.45, Z - 0.55, Z - T), table = block(-4.6, -3.2, 0, 0.8, -0.2, 0.6);
  s.box(lo(floor), hi(floor), FLOOR); for (const b of walls) s.box(lo(b), hi(b), WALL); for (const b of over) s.box(lo(b), hi(b), CEIL); s.box(lo(landing), hi(landing), CEIL);
  for (const z of [-Z + T + 0.02, Z - T - 0.02]) s.box([-X, 0, z - 0.02], [X, 0.14, z + 0.02], WOOD);
  // the hoist's door: two iron leaves, not quite shut, the evening between them, and a yellow bar to push
  for (const e of [-1, 1]) { const a = hoist.z + e * 0.05, b = hoist.z + e * (hoist.half + 0.02); s.box([X - 0.04, 0.02, Math.min(a, b)], [X + 0.04, 2.25, Math.max(a, b)], STEEL, { bevel: 0.01 }); s.box([X - 0.1, 1, Math.min(a + e * 0.12, b - e * 0.12)], [X - 0.06, 1.07, Math.max(a + e * 0.12, b - e * 0.12)], { scan: 'plain', tint: [0.8, 0.55, 0.08] }); } s.box([X + 0.05, 0, hoist.z - 0.1], [X + 0.07, 2.25, hoist.z + 0.1], { scan: 'plain', tint: [1, 0.62, 0.36], glow: 0.5 });
  // the goods lifts: two leaves each, a frame, a lamp that is out
  for (const x of ROOM.goods) {
    const z = -Z + T; s.box([x - 0.82, 0, z], [x - 0.7, 2.22, z + 0.06], FRAME); s.box([x + 0.7, 0, z], [x + 0.82, 2.22, z + 0.06], FRAME); s.box([x - 0.82, 2.16, z], [x + 0.82, 2.25, z + 0.06], FRAME); for (const e of [-1, 1]) s.box([x + (e < 0 ? -0.7 : 0.006), 0.02, z - 0.01], [x + (e < 0 ? -0.006 : 0.7), 2.16, z + 0.012], STEEL);
  }
  // the hooks: a board for each row, forty of brass, and on every third one still a coat
  for (const y of [1.93, 1.53]) s.box([-4.6, y - 0.05, Z - T - 0.03], [3.6, y + 0.22, Z - T], WOOD);
  for (let i = 0; i < 40; i++) { const [x, y] = hook(i); s.tube([[x, y + 0.03, Z - T - 0.03], [x, y, Z - T - 0.1], [x, y + 0.04, Z - T - 0.12]], 0.007, BRASS, 5); if (hash2(i, 4) < 0.35) { const tint = ([[0.2, 0.32, 0.45], [0.42, 0.18, 0.14], [0.3, 0.42, 0.33], [0.55, 0.48, 0.36]] as const)[i % 4]!; s.box([x - 0.15, y - 0.72, Z - T - 0.13], [x + 0.15, y - 0.02, Z - T - 0.05], { scan: 'plain', tint }, { bevel: 0.04 }); } }
  s.box([-4.5, 0.41, Z - 0.55], [3.5, 0.45, Z - T], WOOD); for (let x = -4.3; x < 3.6; x += 1.52) s.box([x - 0.03, 0, Z - 0.5], [x + 0.03, 0.41, Z - 0.16], WOOD);
  // the tea urn on its table, and cups
  s.box([-4.6, 0.74, -0.2], [-3.2, 0.8, 0.6], WOOD); for (const x of [-4.52, -3.28]) for (const z of [-0.12, 0.52]) s.box([x - 0.03, 0, z - 0.03], [x + 0.03, 0.74, z + 0.03], WOOD);
  s.tube([[-4.2, 0.82, 0.2], [-4.2, 1.28, 0.2]], 0.17, BRASS, 18, true); s.tube([[-4.2, 1.28, 0.2], [-4.2, 1.34, 0.2]], 0.1, BRASS, 14, true); s.tube([[-4.04, 0.92, 0.2], [-3.95, 0.92, 0.2], [-3.95, 0.87, 0.2]], 0.014, BRASS, 6); for (let i = 0; i < 7; i++) s.tube([[-3.75 + 0.14 * (i % 4), 0.8, 0.05 + 0.2 * Math.floor(i / 4)], [-3.75 + 0.14 * (i % 4), 0.87, 0.05 + 0.2 * Math.floor(i / 4)]], 0.035, { scan: 'plain', tint: [0.85, 0.84, 0.78] }, 10, true);
  // behind them, for the next lot: fishermen's hats, stacked and hung
  for (let i = 0; i < 18; i++) { const x = 3.75 + 0.42 * (i % 3), y = i < 12 ? 1.72 + 0.045 * Math.floor(i / 3) : 0.02 + 0.045 * Math.floor((i - 12) / 3), z = i < 12 ? 2.75 : 2.1; for (let k = 0; k < 4; k++) s.tube([[x, y + k * 0.032, z], [x, y + (k + 1) * 0.032, z]], 0.2 - k * 0.05, STRAW, 14, true); }
  const lamps: V3[] = [[-3, 2.35, 0.6], [0, 2.35, -1.6], [3, 2.35, 0.8]]; for (const [x, y, z] of lamps) { s.tube([[x, H, z], [x, y + 0.08, z]], 0.008, FRAME, 4); s.tube([[x, y + 0.02, z], [x, y + 0.08, z]], 0.11, { scan: 'metal-green', tint: [0.9, 1, 0.9] }, 12, true); s.tube([[x, y - 0.05, z], [x, y + 0.02, z]], 0.035, BULB, 8, true); s.lamp({ at: [x, y - 0.12, z], colour: [1, 0.76, 0.46], power: 20, reach: 8, kind: 'lamp' }); }
  return [floor, landing, bench, table, ...walls, ...over, /* (the hatch is open to the eye only: he caught its edge as he fell and climbed out again) */ block(-0.6, 0.6, H, H + 0.2, -0.2, 1), /* (the stair is theirs, and the hoist's door leads out by itself) */ block(-X - 0.1, -X + 0.1, 0, 2.2, stair.z - stair.half, stair.z + stair.half), block(X - 0.05, X + 0.1, 0, 2.25, hoist.z - hoist.half, hoist.z + hoist.half)];
}
export const ROOM_MARKS: Readonly<Record<string, Mark>> = { /* (in the air under the hatch, his hat just below the ceiling: any higher, and he comes out on top of it) */ start: mark(0, 0.7, 0.4, Math.PI), log: mark(ROOM.log.x, 0, -2.75, Math.PI), gao: mark(-1.6, 0, -1.3, Math.PI / 2), talk: mark(-0.5, 0, -1.5, -Math.PI / 2), hoist: mark(X - 0.7, 0, ROOM.hoist.z, Math.PI / 2) };

export class Changing {
  readonly at: AtDoor; readonly room: Inside; private made: Promise<void> | null = null; private readonly things = new THREE.Group();
  constructor(t: Tools, city: Game) {
    const D = CHANGING, half = D.out / 2; let solids: Solid[] = []; this.at = new AtDoor(city, D, ROOM_MARKS, { id: 'room' }); const { group } = this.at; group.add(this.things); group.visible = false;
    const shell = t.props.add((s) => { solids = drawRoom(s); }, D.at, D.out), lamps = ([[-3, 2.35, 0.6], [0, 2.35, -1.6], [3, 2.35, 0.8]] as const).map(([x, y, z]) => D.to(x, y - 0.12, z));
    this.room = new Inside(t, { sunless: true, shows: [group, shell], solids: () => solids.map((b) => ({ ...b, ...D.to(b.x, b.y, b.z), rot: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) } })), holds: (p) => { const q = D.from(p); return Math.abs(q.x) < X + 1 && Math.abs(q.z) < Z + 1 && q.y > -1 && q.y < H + 1; }, lamp: () => ({ at: lamps[1]!, power: 3, reach: 8 }), burns: () => lamps.map((l) => ({ at: [l.x, l.y, l.z] as const, colour: [1, 0.76, 0.46] as const, power: 20 })) });
  }
  readies(): Promise<void> { return (this.made ??= furniture().then((all) => { this.things.add(...words(), ...all); })); }
  goes(to: string): Promise<void> { const m = ROOM_MARKS[to]!; return new Promise((yes) => { this.room.moves({ at: CHANGING.to(m.at.x, m.at.y, m.at.z), facing: m.facing + CHANGING.out }, yes); }); }
  draw(): void { if (this.room.on) this.at.follow(); }
  stop(): void { this.room.stop(); this.at.stop(); }
}

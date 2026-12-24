// The highest roof: the New Tower's own, 24 m by 18, with a low wall, one mast, the switch house at one end and the stairhead at the other. Built once, for both
// missions that come here: the clear night a year ago (M18, cutscene C4) and the end of the way up (M20). What differs is a setting (`RoofLook`); nothing that
// happens on it is in here.
//
//   places: { roof: { build: roof({ clock: 23.98, water: 0 }) } }     roofOf(game).upper.power.value = 0     roofOf(game).says('12:01')
//
//   x: the switch house stands at +x with its open door to -x, the stairhead at -x. z: -9 to 9. The floor is y 0. ROOF has every measure a fight or a lens needs
import * as THREE from 'three/webgpu';
import type { BuildPlace, Game, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Paint, V3 } from '../../look/parts/shape';
import { Shape } from '../../look/parts/shape';
import { Set4 } from '../../look/hall/build';
import { HOMES, PLAIN, type Piece } from '../../look/towers/clothe';
import { max, mix, step, vec3 } from '../../look/tsl';
import { Lit } from './lit';
import { block, crown, dice, HERE, hueOf, sign, STOREY, town } from './town';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
export const ROOF = {
  /** half its length and its width; the low wall; how high it stands over the valley's floor */ hx: 12, hz: 9, wall: { high: 0.85, thick: 0.35 }, over: 230,
  /** the switch house: its open front, half its width, its back, how high; the door in the front */ house: { x0: 8.4, x1: 11.4, hz: 2.6, high: 3, door: { hz: 0.75, high: 2.2, z: -1.1 } },
  /** the lever on its front, beside the door: the axle, how long it is, and its two ends (rad from upright, towards -x); the catch it falls into, a hand's width further */ lever: { x: 8.2, y: 0.95, z: 1.15, long: 1.35, up: 0.35, down: 2.35, catch: 2.55 },
  /** the mast */ mast: { x: -1.5, z: -5.6, high: 7.5 }, /** the stairhead, and the slot in the wall of its stair */ stair: { x0: -11.6, x1: -8.6, z0: 3.4, z1: 6.2, high: 2.6, slot: { x: -8.55, y: 0.42, z: 4.4 } },
  /** ten engines on the rim of the valley */ engines: { many: 10, r: 330, y: 26, size: 26 },
} as const;
/** how a mission wants it. Every part has a value that is the clear night */
export interface RoofLook {
  /** the hour of the sky (0 to 24) */ clock?: number; /** how deep the rain stands on it (m): 0 dry, M20 has a finger's depth, 0.02 */ water?: number;
  /** how many of the windows have a light, 0 to 1: the city above the middle line, and below it; and the strength of each */ upper?: readonly [lit: number, power: number]; lower?: readonly [lit: number, power: number]; /** candles in the lower half, 0 to 1 */ candles?: number;
  /** what the clock over the door says */ says?: string; /** more for the light, by name (PlaceParts.lights) */ lights?: object; /** the lamps on the roof itself, 0 to 1 */ lamps?: number; /** towards -x there are no slopes: one looks out over the edge of this valley into the next */ open?: boolean; /** and the next cities there, always lit: houses beyond x -292 (town.ts) */ beyond?: readonly Piece[]; /** more marks, by name */ marks?: Readonly<Record<string, Mark>>;
}
export interface Roof {
  /** the city's windows; `power` and `down` as in lit.ts */ readonly upper: Lit; readonly lower: Lit; readonly candles: Lit;
  /** so far down is the lever: 0 up, 1 it has touched, over 1 in the catch */ lever(k: number): void; /** and where his hands go on it */ grip(k: number): Vec;
  /** another time on the clock */ says(time: string): void; /** the engines: rad/s */ turns: number;
}
const made = new Map<string, Roof>();
export const roofOf = (game: Pick<Game, 'id'>): Roof => { const r = made.get(game.id); if (!r) throw new Error(`${game.id} is not the roof`); return r; };

const FLOOR: Paint = { scan: 'concrete-plain', tint: [0.42, 0.42, 0.41], wet: 0.3, grime: 0.35 }, WALL: Paint = { scan: 'concrete-plain', tint: [0.55, 0.53, 0.49], wet: 0.2, grime: 0.3 }, IRON: Paint = { scan: 'plain', tint: [0.14, 0.14, 0.14], metal: 0.7, wet: 0.45, grime: 0.4 }, BRONZE: Paint = { scan: 'plain', tint: [0.27, 0.19, 0.11], metal: 0.85, wet: 0.45, grime: 0.3 }, RED: Paint = { scan: 'plain', tint: [0.2, 0.024, 0.016], wet: 0.45, grime: 0.5 };
const angle = (k: number): number => { const { up, down, catch: end } = ROOF.lever; return k <= 1 ? up + (down - up) * k : down + (end - down) * Math.min(1, k - 1); };
const grip = (k: number): Vec => { const { x, y, z, long } = ROOF.lever, a = angle(k); return V(x - Math.sin(a) * long * 0.92, y + Math.cos(a) * long * 0.92, z); };

/** The valley round about, and the slopes behind it: its houses, and what else hangs and lies there. Above the middle line is the upper city, below it the lower */
const MIDDLE = -96;
function valley(look: RoofLook): { houses: Piece[]; more: Piece[] } {
  const houses: Piece[] = [], more: Piece[] = [block(-300, 300, -ROOF.over - 4, -ROOF.over, -300, 300, [0.3, 0.29, 0.28], PLAIN)], die = dice(7), stand = (foot: readonly [number, number], turn: number, w: number, low: number, top: number, deep: number): Piece => ({ x: foot[0], y: (low + top) / 2, z: foot[1], hx: w, hy: (top - low) / 2, hz: deep, yaw: -turn, hue: hueOf(die), kind: HOMES });
  for (let i = 0; i < 84; i++) {
    const a = (i * 2.39996) % (Math.PI * 2), r = 62 + 205 * Math.sqrt((i + 0.5) / 84), w = 8 + 9 * die(), h = -200 + r * 0.42 + 70 * die(), turn = a + Math.PI + 0.42 * (die() - 0.5), tall = Math.min(h, -14 + r * 0.1), b = stand([Math.sin(a) * r, Math.cos(a) * r], turn, w, -ROOF.over, tall, w); houses.push(b); if (die() < 0.5) more.push(...sign(b, 'z', 1, die));
    if (die() < 0.4) houses.push({ ...b, hx: w * 0.5, hz: w * 0.55, y: tall + 4.5, hy: 4.5, hue: hueOf(die) });
  }
  // the slopes round the valley, higher than this roof: without them its low wall hid the city from every lens on it, and nobody saw it go dark and come back
  for (let i = 0; i < 150; i++) {
    const a = ((i + 0.6 * die()) / 150) * Math.PI * 2 * 5, r = 176 + 24 * Math.floor(i / 30) + 12 * die(), w = 9 + 7 * die(), tall = -13 + (r - 176) * 0.4 + 9 * die(), turn = a + Math.PI + 0.24 * (die() - 0.5), foot = [Math.sin(a) * r, Math.cos(a) * r] as const, b = stand(foot, turn, w, -110, tall, 6); if (look.open && foot[0] < -0.6 * r) continue;
    houses.push(b); if (die() < 0.45) houses.push({ ...b, x: b.x + (die() - 0.5) * 6, hx: w * (0.3 + 0.3 * die()), hz: 4, y: tall + 4, hy: 2 + 5 * die(), hue: hueOf(die) }); if (die() < 0.4) more.push(...sign(b, 'z', 1, die)); more.push(...crown(b, die));
  }
  return { houses, more };
}
/** the ten wheels on the rim, each with a lamp on its axle and on its blades */
function engines(roof: () => Roof): THREE.Group {
  const g = new THREE.Group(), { many, r, y, size } = ROOF.engines, black = new THREE.MeshBasicNodeMaterial({ color: 0x0b0d12 }), lamp = new THREE.MeshBasicNodeMaterial({ color: 0xffc58a }), wheels: THREE.Group[] = [], blade = new THREE.BoxGeometry(size * 0.16, size, 0.8).translate(0, size / 2, 0), dot = new THREE.SphereGeometry(0.9, 10, 8), post = new THREE.BoxGeometry(5, 90, 5).translate(0, -45, -3);
  for (let i = 0; i < many; i++) { const a = (i / many) * Math.PI * 2 + 0.3, one = new THREE.Group(), wheel = new THREE.Group(); one.position.set(Math.sin(a) * r, y + 9 * Math.sin(i * 2.3), Math.cos(a) * r); one.rotation.y = a + Math.PI; for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(blade, black); b.rotation.z = (k * Math.PI) / 3; wheel.add(b); if (k % 2) { const d = new THREE.Mesh(dot, lamp); d.position.set(Math.sin((-k * Math.PI) / 3) * size, Math.cos((k * Math.PI) / 3) * size, 0.8); wheel.add(d); } } wheel.rotation.z = i; one.add(new THREE.Mesh(post, black), wheel, new THREE.Mesh(dot, lamp)); g.add(one); wheels.push(wheel); }
  let was = 0; wheels[0]!.children[0]!.onBeforeRender = () => { /* (each picture once) */ }; g.userData.turn = (dt: number): void => { was += dt * roof().turns; wheels.forEach((w, i) => { w.rotation.z = i + was; }); }; g.name = 'the engines'; return g;
}
const clockFace = (text: string): { mesh: THREE.Mesh; says(t: string): void } => {
  const c = document.createElement('canvas'), map = new THREE.CanvasTexture(c); c.width = 256; c.height = 96; map.colorSpace = THREE.SRGBColorSpace; const g = c.getContext('2d')!, says = (t: string): void => { g.fillStyle = '#120a06'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#ffb765'; g.font = '700 74px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 128, 52); map.needsUpdate = true; }; says(text);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.315), new THREE.MeshBasicNodeMaterial({ map })); mesh.rotation.y = -Math.PI / 2; mesh.position.set(ROOF.house.x0 - 0.04, ROOF.house.door.high + 0.42, ROOF.house.door.z); mesh.name = 'the company clock'; return { mesh, says };
};
/** The roof itself, drawn and solid, with nothing round it: in the city it stands on the tower's own top. `skirt`: the walls of the house under it */
export function deck(s: Set4, look: RoofLook = {}, skirt = true): void {
  const { shape } = s, { hx, hz, wall, house, mast, stair, lever } = ROOF, lamps = look.lamps ?? 1, water = look.water ?? 0;
  s.floor(-hx, hx, 0, -hz, hz, FLOOR, 0.6, { wet: water > 0 }); const edge = (x0: number, x1: number, z0: number, z1: number): void => { s.box(x0, x1, 0, wall.high, z0, z1, WALL, { bevel: 0.03 }); shape.box([x0 - 0.05, wall.high, z0 - 0.05], [x1 + 0.05, wall.high + 0.06, z1 + 0.05], BRONZE, { bevel: 0.02 }); };
  edge(-hx, hx, -hz, -hz + wall.thick); edge(-hx, hx, hz - wall.thick, hz); edge(-hx, -hx + wall.thick, -hz + wall.thick, hz - wall.thick); edge(hx - wall.thick, hx, -hz + wall.thick, hz - wall.thick); if (skirt) shape.box([-hx, -30, -hz], [hx, -0.6, hz], WALL, { skip: 'yY' });
  // seams in the roof, a drain, and a vent, so that one sees how far it is
  for (let x = -9; x <= 6; x += 3) shape.box([x - 0.015, 0.001, -hz + wall.thick], [x + 0.015, 0.006, hz - wall.thick], IRON, { skip: 'y' }); s.box(-4.2, -3, 0, 0.7, 5.6, 6.8, IRON, { bevel: 0.04 }); shape.tube([[-6.4, 0, -7.6], [-6.4, 1.5, -7.6], [-6.4, 1.7, -7.2]], 0.11, IRON, 12);
  // the switch house: open door, dark inside but for its one lamp
  const { x0, x1, door } = house, d0 = door.z - door.hz, d1 = door.z + door.hz, T = 0.18; s.box(x0, x0 + T, 0, house.high, -house.hz, d0, WALL); s.box(x0, x0 + T, 0, house.high, d1, house.hz, WALL); s.box(x0, x0 + T, door.high, house.high, d0, d1, WALL); s.box(x1 - T, x1, 0, house.high, -house.hz, house.hz, WALL); for (const e of [-1, 1]) s.box(x0 + T, x1 - T, 0, house.high, e < 0 ? -house.hz : house.hz - T, e < 0 ? -house.hz + T : house.hz, WALL); s.box(x0 - 0.25, x1 + 0.15, house.high, house.high + 0.16, -house.hz - 0.2, house.hz + 0.2, BRONZE, { bevel: 0.03 });
  shape.at([x0 - 0.02, 0, d0], -76, () => shape.box([-2 * door.hz, 0.02, -0.03], [0, door.high - 0.02, 0.03], RED, { bevel: 0.01 })); if (lamps > 0) { s.lamp([x0 + 1.1, 2.5, door.z], [1, 0.72, 0.42], 26 * lamps, 9); s.lamp([x0 - 0.35, 2.62, lever.z + 0.5], [1, 0.74, 0.46], 20 * lamps, 9); }
  // the lever's stand, the plate it knocks against, and the catch under it
  s.box(lever.x - 0.16, x0, 0, lever.y - 0.12, lever.z - 0.22, lever.z + 0.22, IRON, { bevel: 0.03 }); const low = V(lever.x - Math.sin(lever.catch) * lever.long, lever.y + Math.cos(lever.catch) * lever.long, lever.z); shape.box([low.x - 0.1, 0, low.z - 0.2], [low.x + 0.14, Math.max(0.05, low.y - 0.06), low.z + 0.2], IRON, { bevel: 0.02 });
  // the mast, and the stairhead with the slot in its wall
  shape.tube([[mast.x, 0, mast.z], [mast.x, mast.high, mast.z]], 0.07, IRON, 10); shape.box([mast.x - 0.35, 0, mast.z - 0.35], [mast.x + 0.35, 0.3, mast.z + 0.35], WALL, { bevel: 0.03 }); for (const a of [0.4, 2.5, 4.6]) shape.tube([[mast.x, 5.4, mast.z], [mast.x + Math.sin(a) * 2.6, 0.02, mast.z + Math.cos(a) * 2.6]], 0.012, IRON, 4); s.solids.push({ x: mast.x, y: 1.5, z: mast.z, hx: 0.3, hy: 1.5, hz: 0.3, tone: 'wall' });
  const { x0: a0, x1: a1, z0: b0, z1: b1, high, slot } = stair; s.box(a0, a1, high, high + 0.14, b0 - 0.1, b1 + 0.1, BRONZE, { bevel: 0.03 }); s.box(a0, a0 + T, 0, high, b0, b1, WALL); s.box(a0 + T, a1, 0, high, b1 - T, b1, WALL); s.box(a1 - T, a1, 0, slot.y - 0.1, b0 + 1, b1 - T, WALL); s.box(a1 - T, a1, slot.y + 0.1, high, b0 + 1, b1 - T, WALL); for (const [p, r] of [[b0 + 1, slot.z - 0.35], [slot.z + 0.35, b1 - T]] as const) if (r > p) s.box(a1 - T, a1, slot.y - 0.1, slot.y + 0.1, p, r, WALL); if (lamps > 0) s.lamp([a1 + 0.12, 2.35, b0 + 0.4], [1, 0.74, 0.46], 15 * lamps, 8);
}
/** what moves on it: the lever and the clock over the door. From now on `roofOf` a game of that name is this one */
export function moves(look: RoofLook = {}, id = 'roof'): { own: Roof; arm: THREE.Group; face: ReturnType<typeof clockFace> | null } {
  const { lever } = ROOF, seen = typeof document !== 'undefined', upper = new Lit(), lower = new Lit(), candles = new Lit(); upper.power.value = look.upper?.[1] ?? 1; lower.power.value = look.lower?.[1] ?? 1; const arm = new THREE.Group(), iron = new THREE.MeshStandardNodeMaterial({ color: 0x3a3a3c, roughness: 0.45, metalness: 0.8 }), red = new THREE.MeshStandardNodeMaterial({ color: 0x8a1a10, roughness: 0.5 });
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, lever.long, 12).translate(0, lever.long / 2, 0), iron), knob = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.62, 12).rotateX(Math.PI / 2).translate(0, lever.long * 0.92, 0), red); for (const m of [bar, knob]) { m.castShadow = true; arm.add(m); } arm.position.set(lever.x, lever.y, lever.z); arm.name = 'the lever'; const face = seen ? clockFace(look.says ?? '11:59') : null;
  const own: Roof = { upper, lower, candles, turns: 0.5, grip, lever(k) { arm.rotation.z = angle(k); }, says(t) { face?.says(t); } }; own.lever(0); made.set(id, own); return { own, arm, face };
}
export const roof = (look: RoofLook = {}, id = 'roof'): BuildPlace => () => {
  const s = new Set4(), { shape } = s, { hx, hz, stair, lever } = ROOF, seen = typeof document !== 'undefined', water = look.water ?? 0; deck(s, look); const { houses, more } = valley(look), { own, arm, face } = moves(look, id), { upper, lower, candles } = own, wheels = engines(() => own);
  // its light: the upper city's and the lower's by themselves, so that each can go alone; below the line there are candles too, and they are dim. What is far beyond has a light of its own
  const { beyond = [] } = look, up = step(MIDDLE, STOREY), next = step(HERE.x, -292), [top, below, wax] = [look.upper?.[0] ?? 0.6, look.lower?.[0] ?? 0, look.candles ?? 0.16], burns = mix(lower.power.mul(below * 1.7).add(candles.power.mul(wax * 1.6)), upper.power.mul(top * 1.7), up), runs = mix(lower.power.mul(Math.min(1, below * 2)), upper.power, up);
  const city = town([...houses, ...beyond], { line: [[-13, 6.4, 10.5], [-7, 1.7, 2], [0, 2, 0], [4, 1.5, 7], [10, 2.4, -6]], seed: 'the valley', clock: look.clock ?? 23.98, clear: 16, lit: mix(burns, 1.7, next), power: mix(runs, 1, next), far: (c) => c.mul(mix(vec3(0.62, 0.42, 0.3), vec3(1), max(max(up, next), below > 0.5 ? 1 : 0))) }, [...more, ...beyond.flatMap((b) => crown(b, dice(3 + Math.round(b.z * 7) % 997 + 997)))]);
  return {
    look: { shapes: { all: shape } }, ground: { solids: s.solids }, solids: s.light, lamps: shape.lamps, ...(water > 0 ? { wet: water } : {}), /* (never `place: 'car'`: that is always the evening, whatever the clock says) */ lights: { clock: look.clock ?? 23.98, faces: 0.7, ...look.lights },
    things: seen ? [...city, wheels, arm, face!.mesh] : [arm],
    draw(dt) { (wheels.userData.turn as (dt: number) => void)(dt); }, gone: -8,
    marks: { start: { at: V(-7.6, 0.02, 4), facing: Math.PI / 2 }, stairhead: { at: V(stair.x1 + 0.3, 0.02, stair.z0 + 0.5), facing: Math.PI / 2 }, middle: { at: V(0, 0.02, 0), facing: Math.PI / 2 }, lever: { at: V(lever.x - 1.05, 0.02, lever.z), facing: Math.PI / 2 }, ...look.marks }, box: { min: V(-hx, -1, -hz), max: V(hx, 2, hz) },
  };
};

// Car nine of the 6:10 from inside, as it is seen: the van of lost property (src/rides/car-nine.ts has its floor and walls). It goes with the train, so its scanned surfaces are read in the
// car's own metres, as the coaches' are (rides/train-view.ts). Its windows are of ribbed glass: nothing of the city is seen through them but its light, and what goes by.
//
// While the lens is in the car, the city isn't drawn, four lamps burn in here and nothing else (zone/city/indoors.ts), and through the open hatch one sees the sky.
import * as THREE from 'three/webgpu';
import { cameraPosition, mx_noise_float, normalGeometry, normalWorldGeometry, overrideNodes, positionGeometry, positionWorld, smoothstep, uniform, uv, vec2, vec3 } from 'three/tsl';
import type { Wear } from '../../../pages/one/stage';
import { fromCar, toCar } from '../../core/rides';
import type { Vec } from '../../core/hook';
import { layLuggage, LUGGAGE } from '../../look/catalogue/luggage';
import { roundOf } from '../../look/light/round';
import { type Paint, Shape, type V3 } from '../../look/parts/shape';
import { scanMaterial, weather } from '../../look/scans/material';
import { dice as rolls } from '../../look/stand/street';
import { BAG, CUPBOARD, DOOR, HATCH, LADDER, RACKS, ROOM, type CarNine } from '../../rides/car-nine';
import { CAR } from '../../rides/train';
import { indoors } from '../../zone/city/now';
import { type Sign, signs } from './prints';

type Lays = Parameters<typeof layLuggage>[0][number];
/** What people left behind, side by side on one board from za to zb: flat ones two high where there is room, and a gap here and there */
export const packed = (r: () => number, x: number, turn: number, za: number, zb: number, y: number, to: number): Lays[] => {
  const out: Lays[] = [], names = Object.keys(LUGGAGE) as (keyof typeof LUGGAGE)[], lie = (name: Lays['name'], at: readonly [number, number, number]): void => { const { paints } = LUGGAGE[name], own = r() < 0.55 || !paints.length; out.push({ name, at: [...at], turn: turn + (r() - 0.5) * 9, paint: own ? 'own' : paints[Math.floor(r() * paints.length)], dirt: 0.35 + r() * 0.5 } as Lays); };
  for (let z = za + r() * 0.06, last = ''; ;) {
    const fits = names.filter((n) => n !== last && z + LUGGAGE[n].size[0] <= zb + 0.02 && LUGGAGE[n].size[1] <= to - y); if (!fits.length) return out;
    // (cases oftener than the rest: it is the luggage van)
    const flat = fits.filter((n) => LUGGAGE[n].sort === 'lies'), from = flat.length && r() < 0.4 ? flat : fits, name = from[Math.floor(r() * from.length)], { size, sort } = LUGGAGE[name], mid = z + size[0] / 2; last = name; lie(name, [x, y, mid]);
    if (sort === 'lies' && y + size[1] * 2 + 0.03 < to && r() < 0.75) { const up = names.filter((n) => LUGGAGE[n].sort === 'lies'); lie(up[Math.floor(r() * up.length)], [x, y + size[1], mid]); }
    z += size[0] + 0.02 + r() * 0.07;
  }
};
/** the same number for the same place, 0 to 1 */
const dice = (a: number, b: number): number => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };

const { hx: IX, high, back, front } = ROOM, SILL = 1.15, HEAD = 2.05, STEP = 8.55 / 5;
const GREEN: Paint = { scan: 'metal-green', tint: [1.35, 1.45, 1.35], grime: 0.6, wet: 0.2 }, CREAM: Paint = { scan: 'plain', tint: [0.5, 0.43, 0.29], grime: 0.7, wet: 0.2 }, BOARD: Paint = { scan: 'wood-planks', tint: [0.85, 0.7, 0.52], grime: 0.75 }, WOOD: Paint = { scan: 'wood-dark', tint: [1.3, 1.15, 1], grime: 0.6 }, IRON: Paint = { scan: 'metal-flaking', grime: 0.7, wet: 0.2 }, DARK: Paint = { scan: 'plain', tint: [0.012, 0.012, 0.014] };
/** (the way out: to be seen from the far end of the car) */ const RUNGS: Paint = { scan: 'plain', tint: [0.78, 0.58, 0.16], wet: 0.35, grime: 0.5 };
const LAMPS = [-6.6, -2.2, 2.2, 6.1] as const;

/** the room, its racks and its ladder; `glass`: where its windows are, and whither they look */
function room(s: Shape, glass: { x: number; z0: number; z1: number }[]): void {
  s.box([-IX, -0.04, back], [IX, 0, front], { ...BOARD, turn: true }, { skip: 'xXyzZ' }); for (let x = -IX + 0.27; x < IX; x += 0.27) s.box([x - 0.004, 0, back], [x + 0.004, 0.0015, front], DARK, { skip: 'yzZ' });
  // the ceiling round the hatch: painted boards between iron ribs
  for (const [x0, x1, z0, z1] of [[-IX, IX, back, HATCH.z0], [-IX, IX, HATCH.z1, front], [-IX, HATCH.x0, HATCH.z0, HATCH.z1], [HATCH.x1, IX, HATCH.z0, HATCH.z1]] as const) s.box([x0, high, z0], [x1, high + 0.02, z1], CREAM, { skip: 'xXYzZ' });
  for (let z = back + STEP; z < front - 0.2; z += STEP) if (z < HATCH.z0 - 0.1 || z > HATCH.z1 + 0.1) s.box([-IX, high - 0.05, z - 0.035], [IX, high, z + 0.035], GREEN, { skip: 'xXY' });
  // the hatch: an iron frame, as deep as the roof is thick
  for (const x of [HATCH.x0, HATCH.x1]) { const k = x === HATCH.x0 ? -1 : 1; s.box([Math.min(x, x + k * 0.05), high - 0.04, HATCH.z0 - 0.05], [Math.max(x, x + k * 0.05), CAR.roof + 0.02, HATCH.z1 + 0.05], IRON); }
  s.box([HATCH.x0, high - 0.04, HATCH.z0 - 0.05], [HATCH.x1, CAR.roof + 0.02, HATCH.z0], IRON); s.box([HATCH.x0, high - 0.04, HATCH.z1], [HATCH.x1, CAR.roof + 0.02, HATCH.z1 + 0.05], IRON);
  // the sides: boards to the sill, windows between posts, a cream band over them
  for (const k of [-1, 1]) {
    const wall = (y0: number, y1: number, z0: number, z1: number, c: Paint, out = 0): void => { const a = k * (IX - out), b = k * (IX + 0.01); s.box([Math.min(a, b), y0, z0], [Math.max(a, b), y1, z1], c, { skip: k > 0 ? 'X' : 'x' }); };
    wall(0, SILL, back, front, GREEN); wall(HEAD, high, back, front, CREAM); wall(SILL - 0.05, SILL, back, front, WOOD, 0.045); wall(HEAD, HEAD + 0.05, back, front, WOOD, 0.03); wall(0, 0.14, back, front, WOOD, 0.02);
    const posts = Array.from({ length: 11 }, (_, i) => back + i * STEP); for (const z of posts) wall(SILL, HEAD, Math.max(back, z - 0.16), Math.min(front, z + 0.16), GREEN, 0.02);
    for (let i = 0; i < 10; i++) { const z0 = posts[i]! + 0.16, z1 = Math.min(front, posts[i + 1]! - 0.16); if (z1 > z0) { glass.push({ x: k * (IX - 0.004), z0, z1 }); wall(1.62, 1.65, z0, z1, IRON, 0.025); } }
  }
  // the two ends, and the dark lobby behind the door
  s.box([-IX, 0, back - 0.02], [IX, high, back], GREEN, { skip: 'z' }); s.box([-0.5, 0, back], [0.5, 2.1, back + 0.03], WOOD, { skip: 'z' }); s.box([-0.42, 1.2, back + 0.03], [0.42, 1.9, back + 0.035], CREAM, { skip: 'z' }); s.box([0.3, 0.95, back + 0.03], [0.36, 1.1, back + 0.08], IRON);
  const w = front + DOOR.wall; for (const k of [-1, 1]) { s.box(k < 0 ? [-IX, 0, front] : [DOOR.half, 0, front], k < 0 ? [-DOOR.half, high, w] : [IX, high, w], GREEN, { skip: 'Z' }); s.box([Math.min(k * DOOR.half, k * (DOOR.half + 0.07)), 0, front - 0.03], [Math.max(k * DOOR.half, k * (DOOR.half + 0.07)), DOOR.high + 0.07, front], WOOD); s.box(k < 0 ? [-DOOR.side - 0.02, 0, w] : [DOOR.side, 0, w], k < 0 ? [-DOOR.side, high, DOOR.lobby] : [DOOR.side + 0.02, high, DOOR.lobby], GREEN); }
  s.box([-DOOR.half, DOOR.high, front], [DOOR.half, high, w], GREEN); s.box([-DOOR.half - 0.07, DOOR.high, front - 0.03], [DOOR.half + 0.07, DOOR.high + 0.07, front], WOOD); s.box([-DOOR.side, -0.02, front], [DOOR.side, 0, DOOR.lobby], IRON); s.box([-DOOR.side, high - 0.3, w], [DOOR.side, high - 0.28, DOOR.lobby], DARK); s.box([-DOOR.side, 0, DOOR.lobby], [DOOR.side, high, DOOR.lobby + 0.02], DARK);
  // the guard's cupboard, with the ladder before it
  s.box([CUPBOARD.x0, 0, CUPBOARD.z0], [IX, high, front], WOOD, { skip: 'XZy' }); for (const [x0, x1] of [[CUPBOARD.x0 + 0.05, 1.1], [1.13, IX - 0.05]] as const) s.box([x0, 0.12, CUPBOARD.z0 - 0.02], [x1, high - 0.12, CUPBOARD.z0], { ...WOOD, tint: [1.1, 0.8, 0.55] }, { bevel: 0.008 });
  for (const k of [-1, 1]) s.tube([[LADDER.x + k * 0.33, 0, LADDER.z - 0.03], [LADDER.x + k * 0.33, CAR.roof - 0.04, LADDER.z - 0.03]], 0.026, RUNGS, 8); for (let y = 0.3; y < CAR.roof - 0.1; y += 0.3) s.tube([[LADDER.x - 0.33, y, LADDER.z - 0.03], [LADDER.x + 0.33, y, LADDER.z - 0.03]], 0.018, RUNGS, 6);
  // the racks: three boards between posts, and a rail that keeps things in
  const rack = (k: 1 | -1, z0: number): void => { const z1 = z0 + RACKS.long, a = k * IX, b = k * (IX - RACKS.deep), x0 = Math.min(a, b), x1 = Math.max(a, b); for (const y of [0.12, 0.85, 1.5]) { s.box([x0, y, z0], [x1, y + 0.04, z1], WOOD); s.tube([[b, y + 0.13, z0], [b, y + 0.13, z1]], 0.007, IRON, 5); } for (const z of [z0, (z0 + z1) / 2, z1]) s.box([k < 0 ? x1 - 0.05 : x0, 0, z - 0.03], [k < 0 ? x1 : x0 + 0.05, RACKS.high, z + 0.03], WOOD, { bevel: 0.006 }); };
  for (const z of RACKS.left) rack(-1, z); for (const z of RACKS.right) rack(1, z);
  for (const z of LAMPS) { s.box([-0.14, high - 0.09, z - 0.32], [0.14, high, z + 0.32], IRON); s.box([-0.11, high - 0.1, z - 0.28], [0.11, high - 0.088, z + 0.28], { scan: 'plain', tint: [1, 0.78, 0.5], glow: 0.55 }); }
}
/** what lies on the racks, and the labels on their edges. The place of the bag is left free */
function lost(): { bags: Lays[]; labels: Sign[] } {
  const bags: Lays[] = [], labels: Sign[] = [];
  for (const k of [-1, 1] as const) for (const from of k < 0 ? RACKS.left : RACKS.right) {
    const to = from + RACKS.long, mid = (from + to) / 2, turn = k < 0 ? 90 : -90, puts = (za: number, zb: number, y: number, up: number): void => { if (zb - za > 0.3) bags.push(...packed(rolls(Math.round(za * 31 + y * 97 + k * 13) + 900), k * (IX - 0.215), turn, za, zb, y - 0.005, up)); };
    for (const [y, up] of [[0.165, 0.8], [0.895, 1.44], [1.545, 2.15]] as const) for (const [za, zb] of [[from + 0.05, mid - 0.04], [mid + 0.04, to - 0.05]] as const) {
      if (k < 0 && y > 0.8 && y < 1 && za < BAG.z + 0.42 && zb > BAG.z - 0.42) { puts(za, Math.min(zb, BAG.z - 0.42), y, up); puts(Math.max(za, BAG.z + 0.42), zb, y, up); } else puts(za, zb, y, up);
      labels.push({ name: 'label', at: [k * (IX - RACKS.deep - 0.006), y - 0.02, (za + zb) / 2 + 0.2 * dice(za, y)], turn, size: [0.12, 0.06] });
    }
  }
  return { bags, labels };
}
function bag(s: Shape): void {
  const BROWN: Paint = { scan: 'plain', tint: [0.26, 0.13, 0.06], wet: 0.35, grime: 0.6 }, BELT: Paint = { scan: 'plain', tint: [0.09, 0.045, 0.025], wet: 0.4, grime: 0.5 }, BUCKLE: Paint = { scan: 'plain', tint: [0.62, 0.4, 0.14], metal: 1, wet: 0.6 };
  s.box([-0.16, 0, -0.24], [0.16, 0.27, 0.24], BROWN, { bevel: 0.03 }); /* (a bevelled box is open at its corners: one inside it closes them) */ s.box([-0.149, 0.011, -0.229], [0.149, 0.259, 0.229], BROWN);
  for (const z of [-0.13, 0.13]) { s.box([-0.164, 0.004, z - 0.018], [0.164, 0.274, z + 0.018], BELT); s.box([0.162, 0.15, z - 0.024], [0.17, 0.2, z + 0.024], BUCKLE); } s.box([-0.162, 0.186, -0.242], [0.162, 0.192, 0.242], BELT);
  s.tube([[0.16, 0.215, -0.07], [0.2, 0.225, -0.06], [0.21, 0.225, 0], [0.2, 0.225, 0.06], [0.16, 0.215, 0.07]], 0.011, BELT, 8, true);
}
/** what was in it: a good shirt folded in paper, slippers, scissors in a cloth, a kettle in a towel; and the envelope, with a coin on its front */
function belongings(s: Shape): void {
  const PAPER: Paint = { scan: 'plain', tint: [0.62, 0.55, 0.42] }, CLOTH: Paint = { scan: 'plain', tint: [0.5, 0.56, 0.62] }, STEEL: Paint = { scan: 'plain', tint: [0.6, 0.6, 0.58], metal: 0.9, wet: 0.7 };
  s.box([-0.13, 0, -0.52], [0.13, 0.02, -0.26], PAPER); s.box([-0.11, 0.02, -0.5], [0.11, 0.06, -0.28], CLOTH, { bevel: 0.015 }); for (const z of [0.27, 0.35]) s.box([-0.1, 0, z], [0.14, 0.05, z + 0.07], { scan: 'plain', tint: [0.3, 0.06, 0.05] }, { bevel: 0.02 }); s.box([0.02, 0.275, -0.12], [0.14, 0.285, 0.1], PAPER); s.tube([[0.08, 0.286, 0], [0.08, 0.292, 0]], 0.014, { scan: 'plain', tint: [0.75, 0.55, 0.2], metal: 0.9, wet: 0.8 }, 14, true);
  s.box([-0.06, 0.06, -0.42], [0.08, 0.075, -0.36], STEEL);
}
const leaf = (s: Shape): void => { s.box([-DOOR.half, 0.005, 0.03], [DOOR.half, DOOR.high, 0.085], WOOD); for (const [y0, y1] of [[0.16, 0.95], [1.1, 1.95]] as const) s.box([-DOOR.half + 0.1, y0, 0.018], [DOOR.half - 0.1, y1, 0.03], { ...WOOD, tint: [1.7, 1.5, 1.25] }, { bevel: 0.008 }); s.box([-DOOR.half + 0.03, 0.98, -0.01], [-DOOR.half + 0.07, 1.12, 0.03], IRON); };
/** the lid, told from its hinge: the edge towards the middle of the roof */
const lid = (s: Shape): void => { const w = HATCH.x1 - HATCH.x0, l = HATCH.z1 - HATCH.z0; s.box([0.012, -0.06, 0.012], [w - 0.012, 0.012, l - 0.012], IRON, { bevel: 0.01 }); for (const z of [0.2, l - 0.2]) s.box([0.05, 0.012, z - 0.025], [w - 0.05, 0.02, z + 0.025], { ...IRON, tint: [1.6, 1.5, 1.45] }); s.box([w - 0.2, -0.1, l / 2 - 0.07], [w - 0.17, -0.06, l / 2 + 0.07], IRON); };

let bare: Float32Array | null = null;
export class Van {
  /** in the car's own frame */ readonly group = new THREE.Group();
  /** the brown bag: locked into its rack; open there, with what was in it before it; or somebody has it */ bag: 'locked' | 'open' | 'gone' = 'locked';
  private readonly made: THREE.Mesh[] = []; private readonly parts: { room: THREE.Group; leaf: THREE.Group; lid: THREE.Group; bag: THREE.Group; things: THREE.Group };
  private readonly day = uniform(new THREE.Color(0.3, 0.32, 0.4)); private readonly shine = uniform(0); private ajar = 0; private open = 0; private stopped = false; /** the lens is in the car */ within = false;
  constructor(/** how the car stands in the world for good, about the upright (rad) */ private readonly turn: number, private readonly light: unknown) {
    const part = (draw: (s: Shape) => void): THREE.Group => { const s = new Shape(), g = new THREE.Group(); draw(s); const m = new THREE.Mesh(s.build().rotateY(turn), new THREE.MeshStandardNodeMaterial({ roughness: 0.8 })); m.rotation.y = -turn; m.receiveShadow = true; this.made.push(m); g.add(m); this.group.add(g); return g; }, glass: { x: number; z0: number; z1: number }[] = [];
    this.group.name = 'car nine'; this.group.matrixAutoUpdate = false; this.parts = { room: part((s) => { room(s, glass); }), leaf: part(leaf), lid: part(lid), bag: part(bag), things: part(belongings) };
    this.parts.leaf.position.z = front; this.parts.lid.position.set(HATCH.x0, CAR.roof, HATCH.z0); for (const g of [this.parts.bag, this.parts.things]) g.position.set(BAG.x, BAG.y, BAG.z); this.panes(glass); this.beam();
  }
  /** Ribbed glass: the light outside, and what goes by, read where it is in the city, so that it goes by as fast as the train rolls */
  private panes(all: readonly { x: number; z0: number; z1: number }[]): void {
    const p: number[] = [], t: number[] = [], n: number[] = []; for (const { x, z0, z1 } of all) { const a = x > 0 ? [z1, z0] : [z0, z1]; const i = p.length / 3; p.push(x, SILL, a[0]!, x, SILL, a[1]!, x, HEAD, a[1]!, x, HEAD, a[0]!); t.push(0, 0, 1, 0, 1, 1, 0, 1); n.push(i, i + 1, i + 2, i, i + 2, i + 3, i, i + 2, i + 1, i, i + 3, i + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(n);
    const at = positionWorld, rib = positionGeometry.z.mul(95).sin().mul(0.5).add(0.5), goes = smoothstep(-0.25, 0.35, mx_noise_float(vec2(at.x.mul(0.42), at.y.mul(0.35).add(at.z.mul(0.5))))), warm = smoothstep(0.42, 0.6, mx_noise_float(vec2(at.x.mul(0.9).add(31), at.y.mul(1.6)))), edge = smoothstep(0, 0.07, uv().x.min(uv().x.oneMinus())).mul(smoothstep(0, 0.1, uv().y.min(uv().y.oneMinus())));
    const m = new THREE.MeshBasicNodeMaterial({ fog: false }); m.colorNode = (this.day as unknown as ReturnType<typeof vec3>).mul(goes.mul(0.62).add(0.38)).add(vec3(1, 0.55, 0.2).mul(warm.mul(0.5))).mul(rib.mul(0.3).add(0.75)).mul(edge.mul(0.65).add(0.35)).mul(uv().y.mul(0.35).add(0.7)); const mesh = new THREE.Mesh(g, m); mesh.name = 'ribbed glass'; this.group.add(mesh);
  }
  /** what falls in through the open hatch: a shaft in the dust, and a pale patch on the boards */
  private beam(): void {
    const w = HATCH.x1 - HATCH.x0, l = HATCH.z1 - HATCH.z0, x = (HATCH.x0 + HATCH.x1) / 2, z = (HATCH.z0 + HATCH.z1) / 2, sky = this.day as unknown as ReturnType<typeof vec3>, off = uv().sub(0.5).abs().mul(2), soft = smoothstep(1, 0.45, off.x.max(off.y)), add = (k: unknown): THREE.MeshBasicNodeMaterial => { const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); m.colorNode = k as never; return m; };
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.7, l * 1.7).rotateX(-Math.PI / 2), add(sky.mul(soft.mul(this.shine).mul(0.5) as never))); patch.position.set(x, 0.008, z); this.group.add(patch);
    for (const a of [0, 1, 2]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(a === 1 ? l : w, CAR.roof), add(sky.mul(smoothstep(0, 0.35, uv().x.min(uv().x.oneMinus())).mul(uv().y.mul(0.8).add(0.1)).mul(this.shine).mul(0.055) as never))); m.position.set(x, CAR.roof / 2, z); m.rotation.y = a * Math.PI / 3; this.group.add(m); }
  }
  /** what is laid out of the catalogue. Without it the van is there, and empty */
  async fills(): Promise<void> {
    const { bags, labels } = lost(), [things, prints] = await Promise.all([layLuggage(bags), signs([...labels, { name: 'lost', at: [0, 1.55, back + 0.045], turn: 0, size: [0.7, 0.46] }])]); if (this.stopped) return;
    // (its grime is looked up by the place in the world, and here that goes by)
    const m = (things.mesh.material as THREE.MeshStandardNodeMaterial).clone(), own = positionGeometry.toVarying(); for (const k of ['colorNode', 'roughnessNode', 'metalnessNode', 'aoNode'] as const) if (m[k]) m[k] = overrideNodes([[positionWorld, own]] as never, m[k] as never) as never; things.mesh.material = m; things.mesh.castShadow = false; this.group.add(things.mesh, ...prints);
  }
  dress(wear: Wear): void {
    const at = uniform(new THREE.Vector3()), own = positionGeometry.add(vec3(0, 0, 160)).toVarying(), eye = cameraPosition.sub(at as unknown as ReturnType<typeof vec3>).add(vec3(0, 0, 160)).toVarying(), sky = weather(); sky.wet.value = 0; this.at = at.value;
    const m = scanMaterial(wear.scans, wear.dirt, sky), as = <T>(n: T): T => overrideNodes([[positionWorld, own], [normalWorldGeometry, normalGeometry], [cameraPosition, eye]] as never, n as never) as unknown as T; for (const k of ['colorNode', 'roughnessNode', 'metalnessNode', 'aoNode', 'normalNode', 'emissiveNode'] as const) if (m[k]) m[k] = as(m[k]) as never; m.name = 'car nine'; for (const q of this.made) q.material = m;
  }
  private at = new THREE.Vector3();
  /** Once a picture. `eye`: the lens; `aboard`: he is in this car */
  draw(dt: number, matrix: THREE.Matrix4, nine: CarNine, eye: Vec, aboard: boolean): void {
    const { parts, group } = this, go = (v: number, to: number, secs: number): number => (to > v ? Math.min(to, v + dt / secs) : Math.max(to, v - dt / secs)); group.matrix.copy(matrix); group.matrixWorldNeedsUpdate = true; group.visible = matrix.elements[13]! > 1; this.at.setFromMatrixPosition(matrix);
    this.ajar = go(this.ajar, nine.ajar ? 1 : 0, 0.45); this.open = go(this.open, nine.open ? 1 : 0, 0.5); parts.leaf.position.x = this.ajar * (DOOR.half * 2 - 0.06); parts.lid.rotation.z = this.open * 3.0; parts.lid.position.y = CAR.roof + this.open * 0.05; this.shine.value = this.open; parts.bag.visible = this.bag !== 'gone'; parts.things.visible = this.bag === 'open';
    const l = toCar(nine.pose, eye), was = this.within; this.within = aboard && Math.abs(l.x) < CAR.hx && Math.abs(l.z) < CAR.hz && l.y > 0 && l.y < CAR.roof; if (this.within) this.burns(nine, l.z); else if (was) this.leaves();
  }
  /** four lamps, the nearest first: the one farthest off lies within reach of every lens in here */
  private burns(nine: CarNine, z: number): void {
    const hour = (this.light as { air?: { hours?: { hour?: { skyline: readonly number[]; sky: readonly number[] } } } }).air?.hours?.hour, sky = hour?.skyline ?? [0.3, 0.32, 0.4], most = Math.max(0.05, ...sky), k = 0.62 * Math.pow(most, -0.4), /* (the lens is stopped down by day, and in here it is no lighter for that) */ more = 1 + 2.2 * Math.min(1, most / 3.8) ** 3; this.day.value.setRGB(sky[0]! * k, sky[1]! * k, sky[2]! * k); const { r, g, b } = this.day.value;
    const shade = (bare ??= roundOf(() => 9)), lamp = (at: V3, colour: V3, power: number) => { const p = fromCar(nine.pose, { x: at[0], y: at[1], z: at[2] }); return { at: [p.x, p.y, p.z] as const, colour, power, shade }; };
    indoors([...LAMPS].sort((a, b2) => Math.abs(a - z) - Math.abs(b2 - z)).map((q) => (q === LAMPS[3] && this.open > 0.5 ? lamp([LADDER.x - 0.1, high - 0.5, 6.7], [0.5 + r * 0.5, 0.55 + g * 0.45, 0.6 + b * 0.4], (5 + 4 * Math.max(r, g, b)) * more) : lamp([0, high - 0.3, q], [1, 0.76, 0.48], 6 * more))), true, { sky: [(0.09 + r * 0.16) * more, (0.08 + g * 0.16) * more, (0.07 + b * 0.17) * more], ground: [0.1 * more, 0.074 * more, 0.05 * more] }); (this.light as { indoors?: number }).indoors = 1;
  }
  private leaves(): void { this.within = false; indoors(null); (this.light as { indoors?: number }).indoors = 0; }
  stop(): void { this.stopped = true; if (this.within) this.leaves(); this.group.removeFromParent(); this.group.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); }); }
}

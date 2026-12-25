// The Man in the Tank, the third floor: Kam's one room, up a stair in the cooks' row. Four beds, and one of them slept in. He looks round in it: a coil of
// washing line with a fresh end, a company slip under the lamp, a supper gone hard, a small pair of boots. Then Kam comes in with two buckets.
import * as THREE from 'three/webgpu';
import type { Lens, Playing } from '../../../../../pages/one/types';
import type { Vec } from '../../../../core/hook';
import type { BoxCol } from '../../../../core/physics';
import { BARE, BRASS, CHINA, cloth, dyed, INOX, laid, p, painted, PAPER, plain, PLANK, soft, STEEL, turned, wire, WOOD, worn } from '../../../../look/things/make';
import type { Shape } from '../../../../look/parts/shape';
import type { Offer } from '../../../../zone/open';
import { Inside } from '../../../../zone/stories/inside';
import { stool, table } from '../../../../zone/stories/things';
import type { Act, Tools } from '../../../../zone/stories/story';

const PI = Math.PI, ID = 'the-man-in-the-tank', FOOT = 250;
/** its door in the street, in the front of the cooks' first house: which way that looks, and where he stands before it */
const TURN = Math.atan2(0.949, 0.316), D: Vec = { x: -181.86, y: FOOT, z: -18.68 }, out = (x: number, z: number, y = 0): Vec => ({ x: D.x + x * Math.cos(TURN) + z * Math.sin(TURN), y: D.y + y, z: D.z - x * Math.sin(TURN) + z * Math.cos(TURN) });
export const DOOR = out(0, 0.35, 0.05), BEFORE = out(0, 1.15, 0.05);
/** the middle of its floor, over the houses: nobody sees it from anywhere */ const O: Vec = { x: -185.2, y: 276, z: -22.5 }, at = (x: number, z: number, y = 0): Vec => ({ x: O.x + x, y: O.y + y, z: O.z + z });
const W = 3.1, N = -2.3, S = 2.3, H = 2.6, LEFT = 1.75, RIGHT = 2.6, EXIT = at((LEFT + RIGHT) / 2, S - 0.3), COMES = at((LEFT + RIGHT) / 2, S - 0.9);
/** the four things: where each is, where the lens looks at it from, and how wide */
interface Find { id: string; at: Vec & { sees: true }; eye: Vec; fov: number; sound: string }
const here = (x: number, z: number, y = 0): Vec & { sees: true } => ({ ...at(x, z, y), sees: true }), COIL = here(-W + 0.1, 0.55, 1.5), SLIP = here(-1.42, 1.32, 0.76), DISH = here(2.72, -0.35, 0.93), BOOTS = here(-0.98, -0.2, 0.1);
const FINDS: readonly Find[] = [
  { id: 'coil', at: COIL, eye: at(-1.75, 0.95, 1.62), fov: 34, sound: 'cloth' }, { id: 'slip', at: SLIP, eye: at(-1.3, 2.05, 1.5), fov: 30, sound: 'plank' },
  { id: 'dish', at: DISH, eye: at(1.45, 0.3, 1.5), fov: 34, sound: 'table_tap' }, { id: 'boots', at: BOOTS, eye: at(-0.35, 1.05, 0.95), fov: 34, sound: 'cloth' },
];
/** these two tell it; the others he may leave */ const NEEDS = ['coil', 'slip'] as const;
const look = (f: Find): Lens => ({ eye: f.eye, look: { yaw: Math.atan2(f.eye.x - f.at.x, f.eye.z - f.at.z), pitch: Math.atan2(f.at.y - f.eye.y, Math.hypot(f.at.x - f.eye.x, f.at.z - f.eye.z)) }, fov: f.fov, near: 0.05, hero: false });

// ---------------------------------------------------------------- what stands in it
const WASH = p('plaster-mossy', [1, 0.96, 0.8], { grime: 0.6 }), CEIL = p('concrete-stained', [0.72, 0.7, 0.64], { grime: 0.7 }), ROPE = dyed([0.42, 0.4, 0.34], { grime: 0.2 }), BLACK = plain([0.022, 0.02, 0.02], { wet: 0.4 }), IRON = painted([0.16, 0.26, 0.2]), BULB = plain([1, 0.82, 0.5], { glow: 1 }), DUSK = plain([0.1, 0.13, 0.24], { glow: 0.3 });
/** a bed with its head against the north wall: `wide`, `long`, the colour of its blanket; `slept`: thrown back, and the pillow has a hollow */
function bed(s: Shape, x: number, wide: number, long: number, blanket: readonly [number, number, number], slept = false): void {
  const w = wide / 2, z0 = N + 0.06, z1 = z0 + long, z = (z0 + z1) / 2;
  for (const e of [-1, 1]) { s.tube([[x + e * w, 0, z0], [x + e * w, 0.86, z0]], 0.018, IRON, 8); s.tube([[x + e * w, 0, z1], [x + e * w, 0.52, z1]], 0.018, IRON, 8); s.box([x + e * w - 0.012, 0.26, z0], [x + e * w + 0.012, 0.31, z1], IRON); }
  for (const [y, q] of [[0.84, z0], [0.6, z0], [0.5, z1]] as const) s.tube([[x - w, y, q], [x + w, y, q]], 0.014, IRON, 7); for (let i = 1; i < 5; i++) s.tube([[x - w + i * wide / 5, 0.3, z0], [x - w + i * wide / 5, 0.84, z0]], 0.007, IRON, 5);
  s.box([x - w + 0.02, 0.29, z0 + 0.03], [x + w - 0.02, 0.43, z1 - 0.03], dyed([0.36, 0.33, 0.27], { grime: 0.4 }), { bevel: 0.035 }); soft(s, [x + (slept ? 0.05 : 0), slept ? 0.475 : 0.49, z0 + 0.24], [wide * 0.66, slept ? 0.085 : 0.12, 0.3], dyed([0.42, 0.4, 0.35], { grime: 0.3 }), 1, 12, 4);
  const paint = dyed([blanket[0], blanket[1], blanket[2]], { grime: 0.35 });
  if (!slept) return void s.at([x, 0, z + 0.22], 0, () => laid(s, wide - 0.03, long - 0.55, 0.435, 0.14, paint, x * 3, 0.006));
  // (up at seven, and nobody has made it since)
  cloth(s, (u, v) => { const fold = Math.sin(u * 9 + v * 5) * 0.02 + Math.sin(v * 13) * 0.016; return [x - w + 0.02 + u * (wide + 0.1) * (0.62 + v * 0.38), 0.47 + fold + Math.max(0, 0.13 - Math.abs(v - 0.55)) * 0.7 - Math.max(0, u - 0.86) * 1.7, z0 + 0.72 + (1 - v) * (long - 0.8)]; }, 12, 12, paint);
}
const boxes: readonly (readonly [number, number, number, number, number, number])[] = [[-W, W, -0.2, 0, N, S], [-W - 0.2, -W, -0.2, H, N, S], [W, W + 0.2, -0.2, H, N, S], [-W - 0.2, W + 0.2, -0.2, H, N - 0.2, N], [-W - 0.2, W + 0.2, -0.2, H, S, S + 0.2], [-W, W, H, H + 0.2, N, S]];
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): BoxCol => ({ ...at((x0 + x1) / 2, (z0 + z1) / 2, (y0 + y1) / 2), hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
const BEDS = [[-2.6, 0.78, 1.85, [0.05, 0.1, 0.17]], [-1.55, 0.7, 1.55, [0.2, 0.055, 0.045]], [-0.5, 0.7, 1.55, [0.19, 0.14, 0.05]], [0.62, 0.82, 1.9, [0.07, 0.11, 0.08]]] as const;
const solids = (): BoxCol[] => [...boxes.map((b) => box(...b)), ...BEDS.map(([x, w, l]) => box(x - w / 2, x + w / 2, 0, 0.5, N, N + l)), box(2.45, W, 0, 0.95, -1.3, 0.1), box(-1.95, -1.1, 0, 0.76, 1, 1.85)];
function room(s: Shape): void {
  const [floor, ...walls] = boxes, slab = ([x0, x1, y0, y1, z0, z1]: readonly number[], paint = WASH): void => { s.box([x0, y0, z0], [x1, y1, z1], paint); };
  for (let i = 0; i < 16; i++) { const x = -W + i * 2 * W / 16; worn(s, [x + 0.004, -0.05, floor[4]], [x + 2 * W / 16 - 0.004, 0, floor[5]], PLANK, BARE, 0.006); } s.box([-W, -0.2, N], [W, -0.06, S], BLACK); walls.forEach((b, i) => slab(b, i === 4 ? CEIL : WASH));
  // a green dado, as every stair has one, and its line
  const DADO = p('metal-green', [1.1, 1.25, 1], { grime: 0.8 }); s.box([-W, 0, N], [W, 1, N + 0.012], DADO); s.box([-W, 0, S - 0.012], [LEFT - 0.06, 1, S], DADO); s.box([RIGHT + 0.06, 0, S - 0.012], [W, 1, S], DADO); for (const x of [-W, W - 0.012]) s.box([x, 0, N], [x + 0.012, 1, S], DADO);
  for (const [x, w, l, c] of BEDS) bed(s, x, w, l, c, x === 0.62);
  // the door he came in by, its frame, and a coat on a nail
  s.box([LEFT, 0, S - 0.05], [RIGHT, 2.05, S - 0.01], painted([0.1, 0.2, 0.17]), { bevel: 0.01 }); for (const x of [LEFT - 0.07, RIGHT]) s.box([x, 0, S - 0.07], [x + 0.07, 2.12, S], WOOD, { bevel: 0.006 }); s.box([LEFT - 0.07, 2.05, S - 0.07], [RIGHT + 0.07, 2.13, S], WOOD, { bevel: 0.006 }); s.tube([[LEFT + 0.1, 1.02, S - 0.05], [LEFT + 0.1, 1.02, S - 0.1], [LEFT + 0.2, 1.02, S - 0.1]], 0.011, BRASS, 7);
  // the cooking place on the east wall: a cupboard, a tap over a basin, the ring, and a window that has only the shaft before it
  worn(s, [2.45, 0, -1.3], [W, 0.86, 0.1], WOOD, BARE, 0.012); s.box([2.42, 0.86, -1.33], [W, 0.9, 0.13], INOX, { bevel: 0.008 }); for (const z of [-1.24, -0.55]) { s.box([2.435, 0.08, z], [2.45, 0.78, z + 0.6], painted([0.22, 0.2, 0.14]), { bevel: 0.006 }); s.tube([[2.42, 0.6, z + 0.5], [2.42, 0.68, z + 0.5]], 0.008, BRASS, 5); }
  s.box([2.55, 0.9, -1.2], [2.98, 0.905, -0.8], BLACK); s.tube([[3.05, 0.9, -1], [3.05, 1.12, -1], [2.85, 1.12, -1], [2.85, 1.06, -1]], 0.011, STEEL, 7); s.box([2.55, 0.9, -0.55], [2.95, 0.94, -0.12], IRON, { bevel: 0.01 }); turned(s, [2.74, 0.94, -0.35], [[0.09, 0], [0.1, 0.012], [0.05, 0.016], [0, 0.016]], BLACK, 16);
  s.box([W - 0.02, 1.35, -1.05], [W, 2.05, -0.15], DUSK); for (const [a, b, c, d] of [[1.31, 1.35, -1.1, -0.1], [2.05, 2.09, -1.1, -0.1], [1.35, 2.05, -1.1, -1.05], [1.35, 2.05, -0.15, -0.1], [1.35, 2.05, -0.62, -0.58], [1.68, 1.71, -1.05, -0.15]] as const) s.box([W - 0.05, a, c], [W, b, d], WOOD, { bevel: 0.004 });
  // his supper: a dish, and a plate turned over it
  turned(s, [2.74, 0.956, -0.35], [[0.05, 0], [0.12, 0.045], [0.115, 0.045], [0, 0.03]], CHINA, 20); turned(s, [2.74, 1.0, -0.35], [[0.118, 0], [0.06, 0.028], [0.055, 0.034], [0.05, 0.03], [0, 0.03]], plain([0.5, 0.55, 0.56], { wet: 0.7 }), 20); for (const x of [0.02, 0.045]) s.tube([[2.55 + x, 0.948, -0.08], [2.57 + x, 0.948, 0.1]], 0.004, WOOD, 5);
  // the table with its lamp, a stool, a calendar, and four bowls on a shelf, one of them on its own
  s.at([-1.52, 0, 1.42], 0, () => table(s)); s.at([-0.8, 0, 1.5], 0, () => stool(s)); s.tube([[-1.52, H, 1.42], [-1.52, 1.78, 1.42]], 0.005, BLACK, 5); turned(s, [-1.52, 1.62, 1.42], [[0.2, 0], [0.09, 0.1], [0.03, 0.17]], painted([0.12, 0.22, 0.16]), 20); s.tube([[-1.52, 1.61, 1.42], [-1.52, 1.67, 1.42]], 0.035, BULB, 10, true);
  s.box([-0.5, 1.45, S - 0.2], [0.8, 1.48, S], WOOD, { bevel: 0.006 }); for (const x of [-0.3, -0.1, 0.1, 0.62]) turned(s, [x, 1.48, S - 0.1], [[0.03, 0], [0.06, 0.05], [0.055, 0.05], [0, 0.02]], CHINA, 14); s.box([1, 1.3, S - 0.012], [1.35, 1.8, S - 0.004], PAPER); s.box([1.02, 1.62, S - 0.014], [1.33, 1.78, S - 0.01], dyed([0.3, 0.05, 0.04]));
  // the hook, the line on it, and the drops of what he has washed with the rest of it: two shirts across the corner, a big one and no small ones
  s.tube([[-W, 1.66, 0.55], [-W + 0.1, 1.66, 0.55], [-W + 0.11, 1.7, 0.55]], 0.009, STEEL, 6); wire(s, [-W + 0.02, 2.2, 1.9], [-1.2, 2.25, S - 0.02], 0.12, 0.004, ROPE);
}
/** the coil on its hook: eight turns, and an end cut a short time ago, white against the rest */
function coil(s: Shape): void {
  for (let k = 0; k < 8; k++) { const r = 0.12 + (k % 3) * 0.008, x = (k - 3.5) * 0.009; s.tube(Array.from({ length: 21 }, (_, i): [number, number, number] => { const a = i / 20 * PI * 2; return [x + Math.sin(a * 2 + k) * 0.004, Math.cos(a) * (r + 0.03) - 0.0, Math.sin(a) * r]; }), 0.0045, ROPE, 5); }
  s.tube([[0.03, -0.14, 0.05], [0.045, -0.2, 0.08], [0.04, -0.29, 0.075], [0.045, -0.36, 0.09]], 0.0045, ROPE, 6); s.tube([[0.045, -0.36, 0.09], [0.046, -0.385, 0.093]], 0.006, plain([0.86, 0.84, 0.78]), 7, true); for (const e of [-1, 0, 1]) s.tube([[0.046, -0.38, 0.093], [0.046 + e * 0.006, -0.4, 0.096 + e * 0.003]], 0.0016, plain([0.86, 0.84, 0.78]), 4);
}
const boots = (s: Shape): void => { const RED = plain([0.32, 0.03, 0.025], { wet: 0.75 }); for (const x of [-0.055, 0.06]) { turned(s, [x, 0.03, -0.035], [[0.04, 0], [0.042, 0.13], [0.046, 0.135], [0.046, 0.145], [0.037, 0.145], [0.034, 0.02], [0, 0.02]], RED, 14); s.box([x - 0.036, 0, -0.075], [x + 0.036, 0.06, 0.085], RED, { bevel: 0.024 }); s.box([x - 0.038, -0.004, -0.078], [x + 0.038, 0.012, 0.088], BLACK, { bevel: 0.004 }); } };
/** the slip, as the company writes them. (The words are the script's) */
const SAYS = ['Four places. Lift 3.', 'When the clerk has', 'missed one day.'] as const;
function slip(): THREE.Object3D {
  const g = new THREE.Group(); if (typeof document === 'undefined') return g; const c = document.createElement('canvas'); c.width = 512; c.height = 320; const q = c.getContext('2d'); if (!q) return g;
  q.fillStyle = '#d9cfb4'; q.fillRect(0, 0, 512, 320); q.fillStyle = '#7a1f1a'; q.fillRect(0, 0, 512, 26); q.strokeStyle = 'rgba(60,50,40,.35)'; for (let y = 110; y < 320; y += 64) { q.beginPath(); q.moveTo(28, y); q.lineTo(484, y); q.stroke(); } q.fillStyle = '#23202a'; q.font = '46px "Courier New", monospace'; q.textBaseline = 'alphabetic'; SAYS.forEach((l, i) => q.fillText(l, 30, 102 + i * 64, 452));
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.15), new THREE.MeshStandardNodeMaterial({ map, roughness: 0.9 })); m.rotation.x = -PI / 2; g.add(m); return g;
}
const drawer = (s: Shape): void => { s.box([-0.17, 0, -0.17], [0.17, 0.012, 0.17], WOOD); for (const e of [-1, 1]) { s.box([e * 0.165 - 0.006, 0, -0.17], [e * 0.165 + 0.006, 0.07, 0.17], WOOD); s.box([-0.17, 0, e * 0.165 - 0.006], [0.17, 0.07, e * 0.165 + 0.006], WOOD); } s.box([-0.19, -0.01, 0.17], [0.19, 0.085, 0.185], BARE, { bevel: 0.005 }); s.tube([[-0.04, 0.04, 0.2], [0.04, 0.04, 0.2]], 0.008, BRASS, 6); };
/** the street door: a stair behind it, dark, and it stands a hand's width open */
function street(s: Shape): void {
  s.box([-0.56, 0, -0.04], [0.56, 2.22, 0.05], p('concrete-stained', [0.5, 0.48, 0.45], { grime: 0.8 }), { bevel: 0.012 }); s.box([-0.45, 0.02, 0.045], [0.45, 2.1, 0.056], BLACK); for (let i = 0; i < 4; i++) s.box([-0.44, 0.02 + i * 0.17, 0.056], [0.44, 0.17 + i * 0.17, 0.06], dyed([0.05 - i * 0.01, 0.045 - i * 0.01, 0.04 - i * 0.009]));
  s.at([-0.45, 0, 0.07], -24, () => { s.box([0, 0.03, -0.02], [0.88, 2.08, 0.02], painted([0.13, 0.2, 0.14]), { bevel: 0.01 }); for (const y of [0.2, 1.15]) s.box([0.12, y, 0.02], [0.76, y + 0.78, 0.03], painted([0.1, 0.16, 0.115]), { bevel: 0.008 }); s.tube([[0.8, 1.02, 0.02], [0.8, 1.02, 0.07], [0.7, 1.02, 0.07]], 0.011, BRASS, 7); });
}

/** what belongs to the third floor, for the story's file */
export class Flat {
  readonly room: Inside; private readonly seen = new Set<string>(); private readonly pulls: THREE.Group; private open = 0; private readonly offers: ReadonlyMap<string, Offer>; private readonly up: Offer; private readonly down: Offer;
  constructor(private readonly t: Tools, private readonly buckets: readonly THREE.Object3D[], /** he went in or out: who is there now? */ turned: () => void) {
    const { props, o } = t, shell = props.add(room, O), hung = props.add(coil, { ...COIL, y: COIL.y + 0.02 }), small = props.add(boots, { ...BOOTS, y: O.y }, 0.3), paper = slip(); this.pulls = props.add(drawer, at(-1.52, 1.62, 0.61)); paper.position.set(SLIP.x, SLIP.y - 0.012, SLIP.z); paper.rotation.y = 0.12; props.group.add(paper); props.add(street, D, TURN).visible = true;
    this.room = new Inside(t, { door: EXIT, solids, shows: [shell, hung, small, paper, this.pulls], holds: (q) => Math.abs(q.x - O.x) < W + 0.5 && Math.abs(q.z - O.z) < S + 0.5 && Math.abs(q.y - O.y) < 3.5, lamp: () => ({ at: at(-0.4, 0.75, 2.05), power: 20, reach: 11 }), turned,
      burns: () => ([[at(-0.4, 0.75, 2.05), 8], [at(-1.52, 1.42, 1.45), 3], [at(1.7, -1.2, 1.8), 2.4]] as const).map(([p, power]) => ({ at: [p.x, p.y, p.z] as const, colour: [1, 0.78, 0.5] as const, power })) }); for (const g of [shell, hung, small, paper, this.pulls]) g.visible = false;
    this.up = { id: `${ID} up`, at: DOOR, reach: 1.6, word: 'Go up', press: () => { o.game.sound('door', DOOR); this.room.moves({ at: COMES, facing: PI }); } }; this.down = { id: `${ID} down`, at: EXIT, reach: 1.1, word: 'Go down', press: () => { o.game.sound('door', EXIT); this.room.leaves({ at: BEFORE, facing: TURN }); } };
    this.offers = new Map(FINDS.map((f) => [f.id, { id: `${ID} ${f.id}`, at: f.at, reach: f.id === 'coil' ? 2.5 : 1.75, /* (what tells it goes before what else lies about) */ first: (NEEDS as readonly string[]).includes(f.id), word: 'Look', press: () => this.looks(f) }]));
  }
  get on(): boolean { return this.room.on; }
  /** nobody speaks: he looks, for as long as it takes to read it */
  private looks(f: Find): void {
    const { o } = this.t; let time = 0; const p: Playing = { hands: 'none', tick: (dt) => { time += dt; return time > (f.id === 'slip' ? 3.6 : 2.4) ? 'done' : 'on'; }, lens: () => look(f), stop() {} };
    if (!o.plays(p, () => { this.seen.add(f.id); })) return; o.game.sound(f.sound, f.at); if (f.id === 'slip') this.open = 1;
  }
  /** he looks round in it, until he has the two that tell it */
  search(): Act {
    const { t } = this; return { tick: () => { if (NEEDS.every((n) => this.seen.has(n)) && t.o.calm) t.done(); }, count: () => (this.on ? { have: NEEDS.filter((n) => this.seen.has(n)).length, of: NEEDS.length } : null),
      offers: () => (this.room.busy ? [] : this.on ? [...FINDS.filter((f) => !this.seen.has(f.id)).map((f) => this.offers.get(f.id)!), this.down] : [this.up]), to: () => (this.on ? FINDS.find((f) => f.id === NEEDS.find((n) => !this.seen.has(n)))?.at ?? null : DOOR) };
  }
  /** and somebody comes up the stair */
  comes(): Act {
    const { t } = this; let time = 0, said = false, there = false; const by = here(1.1, 0.95);
    return {
      tick: (dt) => {
        if (!this.on || this.room.busy) { time = 0; there = said = false; return; } this.open = 1; time += dt; if (said) return;
        if (!there && time > 0.5) { there = true; const s = t.cast.put('kam', { ...COMES, facing: PI }); s.bears = 'before'; s.looks = () => (time > 2.6 ? t.o.game.hero.pos : null); s.goes(by.x, by.z, -PI / 2 - 0.3, 0.9); t.o.game.sound('door', EXIT); }
        if (time > 2.8) said = t.talks(`${ID}/third-floor`, () => t.done());
      },
      offers: () => (this.on || this.room.busy ? [] : [this.up]), to: () => (this.on ? by : DOOR), draw: () => { if (this.on && there) this.carries(t.o.game.line === 'mothers' ? 0 : 0.2); },
    };
  }
  /** how high the buckets hang */ private high = 0.2;
  /** a bucket on either side of him, in his hands, until he puts them down */
  private carries(to: number): void { const { pos, facing } = this.t.cast.get('kam'); this.high += (to - this.high) * 0.08; this.buckets.forEach((b, i) => { const e = i ? 1 : -1; b.visible = true; b.position.set(pos.x + Math.cos(facing) * e * 0.34, O.y + this.high, pos.z - Math.sin(facing) * e * 0.34); }); }
  /** what one may press there whatever the step is: the way out */
  beside(step: string | null): readonly Offer[] { return this.on && !this.room.busy && step !== 'line' && step !== 'kam' ? [this.down] : []; }
  tick(dt: number): void { this.room.tick(); const z = at(0, 1.62 + 0.24 * this.open).z, p = this.pulls.position; p.z += Math.max(-dt * 0.8, Math.min(dt * 0.8, z - p.z)); if (!this.on) { this.seen.clear(); this.open = 0; } }
  stop(): void { this.room.stop(); }
}

// The white room (missions/m11-m15.md, M14, part 3), where Doctor Lin works: tiles, one great lamp, a table with a man asleep on it, and the machine that
// breathes for him. Nothing this wide fits into the clinics' tower, so it lies outside its wall, at the end of the corridor (where.ts).
// The machine hangs from the ceiling at his head, its bellows at the height of one's eyes: they are what one reads her steps by, with or without sound.
// A phone held upright seldom has them in the picture, so the air's glass pipe runs round all four walls at the height of her shoulders and swells with the same breath.
//
// Metres, y up. He comes in from +z.
import * as THREE from 'three/webgpu';
import type { Extra, Game, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { Breath } from '../../kit/breath';
import type { GangRole } from '../../hero/gang';
import type { RGB } from '../../hero/garments';
import { once } from '../m2/talks';
import { Set4 } from '../../look/hall/build';
import { P, type Paint } from '../../look/hall/paints';
import type { Lamp } from '../../zone/stories/inside';
import { Standing } from '../standing';
import type { Table } from './lin';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, z: number, facing = Math.PI): Mark => ({ at: V(x, 0.05, z), facing });
/** half the room's width and length, its height; the table, how high he lies; where she stands and where the nurse does */
export const WHITE = { hx: 5.5, hz: 5, high: 3.5, table: { x: 0, z: 0, hx: 1.05, hz: 0.42 } satisfies Table, lies: 0.93, lin: V(0, 0, -1.35), nurse: V(1.75, 0, -0.9), corner: V(4.5, 0, -3.9) } as const;
/** where his head lies, and how much lower than under the ceiling the machine hangs */
const HEAD = 0.72, LOW = 0.62, TILE: Paint = { scan: 'tile-white', tint: [0.95, 1, 0.97], wet: 0.5, grime: 0.35 }, JADE: Paint = { scan: 'tile-white', tint: [0.42, 0.72, 0.6], wet: 0.5, grime: 0.4 }, STEEL: Paint = { scan: 'plain', tint: [0.5, 0.54, 0.56], metal: 1, wet: 0.55 }, CREAM: Paint = { scan: 'plain', tint: [0.72, 0.74, 0.68], wet: 0.4, grime: 0.4 };
const LINEN: Paint = { scan: 'plain', tint: [0.3, 0.46, 0.42], wet: 0 };
/** What burns in here, with the power on: the great lamp over him, and three in the corners, so that nobody who steps out of its ring is lost to the eye; without it, her torch in his good hand */
const BURNS: { on: readonly Lamp[]; off: readonly Lamp[] } = { on: [{ at: [-0.1, 2.45, 0], colour: [1, 0.97, 0.88], power: 46 }, { at: [-3.4, 3.1, -3.4], colour: [0.86, 0.95, 1], power: 22 }, { at: [3.4, 3.1, -3.4], colour: [0.86, 0.95, 1], power: 22 }, { at: [0, 3.1, 3.4], colour: [0.86, 0.95, 1], power: 24 }], off: [{ at: [-0.5, 1.75, 0.55], colour: [1, 0.84, 0.58], power: 5 }] };

export const MARKS: Readonly<Record<string, Mark>> = { start: mark(0, 3.7), light: mark(-0.35, 1.05), after: mark(0.6, 2.4) };
/** what stands still in it; what gives light goes with the machine, for both hang on one lever */
export function still(s: Set4): void {
  const { shape } = s, { hx, hz, high, table: t, lies } = WHITE;
  s.floor(-hx, hx, 0, -hz, hz, { ...TILE, tint: [0.62, 0.68, 0.66], wet: 0.75, grime: 0.6 }); /* (solid too: on a phone the lens went up through it) */ s.box(-hx - 0.3, hx + 0.3, high, high + 0.2, -hz - 0.3, hz + 0.3, P.plaster, { clear: true });
  // walls in two bands, jade as high as a hand leaves marks, white over it, and a line of dark tiles between
  const wall = (x0: number, x1: number, z0: number, z1: number): void => { s.box(x0, x1, 0, 1.35, z0, z1, JADE); s.box(x0, x1, 1.35, 1.41, z0, z1, { ...JADE, tint: [0.1, 0.2, 0.17] }); s.box(x0, x1, 1.41, high, z0, z1, TILE); };
  wall(-hx - 0.3, -hx, -hz - 0.3, hz + 0.3); wall(hx, hx + 0.3, -hz - 0.3, hz + 0.3); wall(-hx, hx, -hz - 0.3, -hz); wall(-hx, -0.95, hz, hz + 0.3); wall(0.95, hx, hz, hz + 0.3);
  // the door he came in by: two leaves, a round pane in each, steel where the trolleys knock
  s.box(-0.95, 0.95, 2.3, high, hz, hz + 0.3, TILE); for (const k of [-1, 1]) { const a = Math.min(0.01 * k, 0.94 * k), b = Math.max(0.01 * k, 0.94 * k); s.box(a, b, 0, 2.3, hz + 0.1, hz + 0.16, CREAM); shape.box([a + 0.04, 0.1, hz + 0.085], [b - 0.04, 0.62, hz + 0.1], STEEL); shape.tube([[k * 0.48, 1.6, hz + 0.07], [k * 0.48, 1.6, hz + 0.1]], 0.17, STEEL, 24, true); shape.tube([[k * 0.48, 1.6, hz + 0.06], [k * 0.48, 1.6, hz + 0.075]], 0.14, { scan: 'plain', tint: [0.45, 0.6, 0.66], glow: 0.18 }, 24, true); shape.tube([[k * 0.1, 1.02, hz + 0.05], [k * 0.1, 1.3, hz + 0.05]], 0.014, STEEL, 8, true); }
  // the table: a foot, a column, a top in three parts, and the rail that things are clamped to
  s.box(t.x - t.hx, t.x + t.hx, 0, lies, t.z - t.hz, t.z + t.hz, STEEL, { unseen: true, clear: true }); shape.box([-0.5, 0, -0.28], [0.5, 0.1, 0.28], CREAM, { bevel: 0.03 }); shape.tube([[0, 0.1, 0], [0, 0.72, 0]], 0.13, STEEL, 20, true); shape.tube([[0, 0.1, 0], [0, 0.34, 0]], 0.17, CREAM, 20, true);
  for (const [a, b] of [[-1.05, -0.36], [-0.34, 0.42], [0.44, 1.05]]) { shape.box([a, 0.74, -0.31], [b, 0.8, 0.31], STEEL, { bevel: 0.01 }); shape.box([a + 0.01, 0.8, -0.29], [b - 0.01, 0.875, 0.29], { scan: 'plain', tint: [0.05, 0.06, 0.06], wet: 0.3 }, { bevel: 0.025 }); } for (const z of [-0.33, 0.33]) shape.box([-0.95, 0.75, z - 0.008], [0.95, 0.78, z + 0.008], STEEL);
  // the great lamp over him, seven eyes in a dish, on an arm from the ceiling
  shape.tube([[-0.5, high, 0], [-0.5, 2.95, 0], [-0.1, 2.72, 0]], 0.035, CREAM, 12); shape.tube([[-0.1, 2.56, 0], [-0.1, 2.66, 0]], 0.42, CREAM, 32, true); shape.tube([[-0.1, 2.66, 0], [-0.1, 2.76, 0]], 0.2, CREAM, 24, true);
  // two tubes along the walls, so that nobody who steps out of the great lamp's ring is lost to the eye
  for (const z of [-3.6, 3.6]) { shape.box([-1.5, high - 0.09, z - 0.09], [1.5, high, z + 0.09], CREAM); }
  // the wall behind her: a long steel sink with three taps, towels on a rail, a glass cupboard of bottles
  s.box(-3.6, -0.6, 0.55, 0.92, -hz, -hz + 0.55, STEEL); shape.box([-3.5, 0.9, -hz + 0.06], [-0.7, 0.925, -hz + 0.48], { ...STEEL, tint: [0.2, 0.23, 0.24] }); for (const x of [-3.2, -1, -2.1]) { shape.tube([[x, 1.15, -hz], [x, 1.15, -hz + 0.16], [x, 1.32, -hz + 0.22], [x, 1.32, -hz + 0.36], [x, 1.18, -hz + 0.38]], 0.016, STEEL, 8); shape.box([x - 0.12, 1.12, -hz + 0.02], [x - 0.09, 1.17, -hz + 0.2], STEEL); shape.box([x + 0.09, 1.12, -hz + 0.02], [x + 0.12, 1.17, -hz + 0.2], STEEL); } for (const x of [-3.4, -0.8]) shape.box([x - 0.03, 0, -hz + 0.1], [x + 0.03, 0.55, -hz + 0.45], STEEL);
  shape.tube([[0, 1.55, -hz + 0.08], [1.1, 1.55, -hz + 0.08]], 0.012, STEEL, 8); for (const [x, l] of [[0.22, 0.6], [0.56, 0.72], [0.88, 0.56]] as const) shape.box([x - 0.13, 1.56 - l, -hz + 0.05], [x + 0.13, 1.57, -hz + 0.11], x === 0.56 ? LINEN : { ...LINEN, tint: [0.7, 0.72, 0.68] }, { bevel: 0.01 });
  const cupboard = (x: number): void => { s.box(x - 0.6, x + 0.6, 0, 2.05, -hz, -hz + 0.42, CREAM, { unseen: true, clear: true }); shape.box([x - 0.6, 0, -hz], [x + 0.6, 0.8, -hz + 0.42], CREAM, { bevel: 0.01 }); for (const k of [-0.3, 0.3]) shape.box([x + k - 0.27, 0.06, -hz + 0.42], [x + k + 0.27, 0.74, -hz + 0.435], { ...CREAM, tint: [0.64, 0.66, 0.6] }); shape.box([x - 0.6, 0.8, -hz], [x + 0.6, 2.05, -hz + 0.03], CREAM); for (const k of [-0.6, 0.57]) shape.box([x + k, 0.8, -hz], [x + k + 0.03, 2.05, -hz + 0.36], CREAM); for (const y of [1.17, 1.55, 2.02]) shape.box([x - 0.6, y, -hz], [x + 0.6, y + 0.03, -hz + 0.36], CREAM); for (const y of [0.8, 1.2, 1.58]) for (let i = 0; i < 9; i++) { const u = Math.sin(i * 12.9 + y * 78 + x) * 0.5 + 0.5, h = 0.1 + 0.17 * u; shape.tube([[x - 0.48 + i * 0.12, y, -hz + 0.14 + 0.1 * (i % 2)], [x - 0.48 + i * 0.12, y + h, -hz + 0.14 + 0.1 * (i % 2)]], 0.03 + 0.015 * u, { scan: 'plain', tint: [[0.24, 0.1, 0.03], [0.55, 0.62, 0.6], [0.1, 0.24, 0.2]][i % 3] as [number, number, number], wet: 0.9 }, 10, true); } };
  cupboard(3.2);
  // left: three gas bottles in a ring; right: a bench with trays, a screen of cloth, a scale for what is cut out
  for (const [z, c] of [[-1.6, [0.05, 0.12, 0.3]], [-1.2, [0.55, 0.55, 0.5]], [-0.8, [0.05, 0.12, 0.3]]] as const) { shape.tube([[-hx + 0.22, 0, z], [-hx + 0.22, 1.32, z]], 0.13, { scan: 'plain', tint: c, wet: 0.5, grime: 0.6 }, 18, true); shape.tube([[-hx + 0.22, 1.32, z], [-hx + 0.22, 1.42, z]], 0.07, { scan: 'plain', tint: c, wet: 0.5 }, 14, true); shape.tube([[-hx + 0.22, 1.42, z], [-hx + 0.22, 1.54, z]], 0.026, P.brass, 10, true); } s.box(-hx, -hx + 0.4, 0, 1.5, -1.78, -0.62, STEEL, { unseen: true, clear: true }); shape.box([-hx, 0.95, -1.78], [-hx + 0.38, 0.99, -0.62], STEEL);
  s.box(hx - 0.6, hx, 0, 0.9, 0.4, 3.2, STEEL, { unseen: true, clear: true }); for (const y of [0.3, 0.88]) shape.box([hx - 0.6, y, 0.4], [hx, y + 0.03, 3.2], STEEL); for (const z of [0.45, 1.8, 3.15]) for (const x of [hx - 0.57, hx - 0.05]) shape.tube([[x, 0, z], [x, 0.88, z]], 0.018, STEEL, 8); for (const z of [0.8, 1.4, 2.5]) { shape.box([hx - 0.5, 0.91, z - 0.2], [hx - 0.12, 0.935, z + 0.2], { ...STEEL, tint: [0.62, 0.66, 0.68] }, { bevel: 0.008 }); for (let i = 0; i < 6; i++) shape.box([hx - 0.44, 0.935, z - 0.15 + i * 0.055], [hx - 0.24 - 0.02 * (i % 3), 0.941, z - 0.14 + i * 0.055], STEEL); }
  for (let i = 0; i < 3; i++) shape.box([hx - 0.5, 0.33 + 0.1 * i, 2 - 0.02 * i], [hx - 0.1, 0.42 + 0.1 * i, 2.9 - 0.03 * i], { ...LINEN, tint: i % 2 ? [0.7, 0.72, 0.68] : [0.3, 0.46, 0.42] }, { bevel: 0.03 });
  s.box(-hx, -hx + 0.5, 0, 0.8, 1.6, 3.4, CREAM, { unseen: true, clear: true }); shape.box([-hx, 0.42, 1.6], [-hx + 0.5, 0.47, 3.4], CREAM, { bevel: 0.01 }); for (const z of [1.7, 3.3]) shape.box([-hx + 0.05, 0, z - 0.03], [-hx + 0.45, 0.42, z + 0.03], CREAM); for (let i = 0; i < 4; i++) { const z = 1.95 + i * 0.38; shape.tube([[-hx + 0.03, 1.72, z], [-hx + 0.13, 1.7, z]], 0.012, STEEL, 6); shape.box([-hx + 0.05, 0.9 + 0.08 * (i % 2), z - 0.17], [-hx + 0.12, 1.7, z + 0.17], i % 2 ? LINEN : { ...LINEN, tint: [0.62, 0.66, 0.62] }, { bevel: 0.03 }); }
  // a drain in the floor, and the line along which it falls
  shape.tube([[1.9, 0.001, 1.5], [1.9, 0.008, 1.5]], 0.11, { scan: 'plain', tint: [0.05, 0.06, 0.06], wet: 0.6 }, 20, true);
}

const OUT: RGB = [0.014, 0.012, 0.012];
/** the man on the table, whose operation this is */
const SLEEPS: GangRole = { seed: 1431, params: { sex: 0, age: 51, height: 1.7, build: 0.1, muscle: 0, skin: 0.46 }, outfit: { coat: { col: [0.3, 0.42, 0.4], trim: [0.3, 0.42, 0.4], hem: 0.72, flare: 0, sleeve: 0.6, sash: null, belt: null }, trousers: [0.3, 0.42, 0.4], boots: { col: [0.3, 0.42, 0.4], top: 1.96, sole: 0.004 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: OUT, style: 'short' }, held: null } };
/** Him, the sheet over him, and the machine: all three go by one breath, the wards' own, or the fight's while there is one. Large things only swell; what comes on at the click is one lamp the size of a thumb */
class Machine implements Extra {
  /** whose breath it is; null: the plain beat of the wards */ breath: Breath | null = null; /** the power is gone: it stands still in the middle of a breath */ dead = false;
  private readonly own = new Breath(); private readonly group = new THREE.Group(); private readonly bellows = new THREE.Group(); private readonly weight: THREE.Mesh; private readonly sheet: THREE.Mesh; private readonly flat: Float32Array; private readonly lamp: THREE.MeshStandardNodeMaterial; private readonly air: THREE.MeshStandardNodeMaterial; private readonly pipe = new THREE.Group(); private readonly man: Standing; private readonly bed = new THREE.Group(); private full = 0.5; private readonly glows = [new THREE.MeshBasicNodeMaterial(), new THREE.MeshBasicNodeMaterial()] as const;
  constructor(private readonly game: Game) {
    const steel = new THREE.MeshStandardNodeMaterial({ color: 0x9aa4a6, roughness: 0.35, metalness: 0.9 }), cream = new THREE.MeshStandardNodeMaterial({ color: 0xc9cbbd, roughness: 0.5 }), rubber = new THREE.MeshStandardNodeMaterial({ color: 0x1c7a62, roughness: 0.7, emissive: 0x0b5a44, emissiveIntensity: 0.9 }), glass = new THREE.MeshStandardNodeMaterial({ color: 0xcfe8e6, roughness: 0.05, transparent: true, opacity: 0.16, depthWrite: false }), hose = new THREE.MeshStandardNodeMaterial({ color: 0x23282a, roughness: 0.6 });
    const add = (g: THREE.BufferGeometry, m: THREE.Material, y: number, to: THREE.Object3D = this.group): THREE.Mesh => { const o = new THREE.Mesh(g, m); o.position.y = y; o.castShadow = m !== glass; to.add(o); return o; };
    this.group.position.set(HEAD + 0.42, -LOW, 0); add(new THREE.CylinderGeometry(0.04, 0.04, 0.62 + LOW, 14), cream, 3.2 + LOW / 2); add(new THREE.BoxGeometry(0.46, 0.2, 0.4), cream, 2.8); add(new THREE.CylinderGeometry(0.19, 0.19, 0.035, 32), steel, 2.685); add(new THREE.CylinderGeometry(0.19, 0.19, 0.035, 32), steel, 2.085); add(new THREE.CylinderGeometry(0.175, 0.175, 0.58, 32, 1, true), glass, 2.385);
    for (const a of [0.8, 2.4, 4, 5.6]) { const r = add(new THREE.CylinderGeometry(0.007, 0.007, 0.58, 6), steel, 2.385); r.position.x = Math.cos(a) * 0.182; r.position.z = Math.sin(a) * 0.182; }
    // (the bellows: eight folds, standing on the lower plate; they rise as he breathes in)
    for (let i = 0; i < 8; i++) { const f = add(new THREE.CylinderGeometry(0.105, 0.148, 0.03, 28), rubber, i * 0.06 + 0.015, this.bellows); f.castShadow = false; const g = add(new THREE.CylinderGeometry(0.148, 0.105, 0.03, 28), rubber, i * 0.06 + 0.045, this.bellows); g.castShadow = false; } this.bellows.position.y = 2.105; this.group.add(this.bellows); this.weight = add(new THREE.CylinderGeometry(0.125, 0.125, 0.03, 28), steel, 2.5);
    this.lamp = new THREE.MeshStandardNodeMaterial({ color: 0x0a2a14, emissive: 0x4dff88, emissiveIntensity: 0.05 }); for (const z of [-0.205, 0.205]) { const o = add(new THREE.SphereGeometry(0.02, 12, 8), this.lamp, 2.8); o.position.z = z; }
    // (the air's pipe: glass, a finger thick, in brass holders; behind the door's two leaves it runs inside the wall)
    this.air = new THREE.MeshStandardNodeMaterial({ color: 0x0f3a2c, roughness: 0.2, emissive: 0x3dffa6, emissiveIntensity: 0.1 }); const brass = new THREE.MeshStandardNodeMaterial({ color: 0x8a6a34, roughness: 0.4, metalness: 0.9 }), { hx, hz } = WHITE, Y = 1.38;
    for (const [x0, z0, x1, z1] of [[-hx + 0.05, -hz + 0.05, hx - 0.05, -hz + 0.05], [-hx + 0.05, -hz + 0.05, -hx + 0.05, hz - 0.05], [hx - 0.05, -hz + 0.05, hx - 0.05, hz - 0.05], [-hx + 0.05, hz - 0.05, -1, hz - 0.05], [1, hz - 0.05, hx - 0.05, hz - 0.05]]) {
      const long = Math.hypot(x1 - x0, z1 - z0), along = x0 === x1, p = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, long, 10).rotateZ(Math.PI / 2), this.air); p.rotation.y = along ? Math.PI / 2 : 0; p.position.set((x0 + x1) / 2, Y, (z0 + z1) / 2); this.pipe.add(p);
      for (let i = 0, n = Math.round(long / 1.4); i <= n; i++) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.04, 10).rotateZ(Math.PI / 2), brass); h.rotation.y = p.rotation.y; h.position.set(x0 + ((x1 - x0) * i) / n, Y, z0 + ((z1 - z0) * i) / n); this.pipe.add(h); }
    } game.scene.add(this.pipe);
    // (from it to the mask on his face)
    for (const z of [-0.06, 0.06]) { const o = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 2.07, z), new THREE.Vector3(0.05, 1.93, z * 1.6), new THREE.Vector3(-0.12, 1.86, z * 1.3), new THREE.Vector3(-0.33, 1.88, z * 0.5), new THREE.Vector3(-0.42, 1.8, 0)]), 40, 0.013, 8), hose, 0); o.castShadow = true; }
    const mask = add(new THREE.SphereGeometry(0.052, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hose, 1.735); mask.position.x = -0.42; mask.scale.set(1.15, 1, 0.9);
    // the sheet: over his chest and down to his feet, and hanging at both sides
    const nx = 34, nz = 18, geo = new THREE.PlaneGeometry(1.5, 1.3, nx, nz).rotateX(-Math.PI / 2), p = geo.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), side = Math.max(0, Math.abs(z) - 0.35), body = Math.max(0, 1 - (z / 0.36) ** 4), long = 0.245 + 0.03 * Math.exp(-(((x - 0.5) / 0.3) ** 2)) - 0.05 * Math.exp(-(((x + 0.3) / 0.22) ** 2)); p.setXYZ(i, x, (side ? -side * 1.5 : 0) + long * Math.sqrt(body) + 0.006 * Math.sin(x * 23 + z * 9) * Math.sin(z * 31), side ? Math.sign(z) * (0.355 + side * 0.12 + 0.012 * Math.sin(x * 19)) : z); }
    geo.computeVertexNormals(); this.sheet = new THREE.Mesh(geo, new THREE.MeshStandardNodeMaterial({ color: 0x5f8f83, roughness: 0.95, side: THREE.DoubleSide })); this.sheet.position.set(-0.31, 0.93, 0); this.sheet.castShadow = this.sheet.receiveShadow = true; this.flat = new Float32Array(p.array);
    // (a man who stands, laid down whole: the ways of lying there are for fights are those of somebody who fell)
    this.bed.matrixAutoUpdate = false; this.bed.matrix.makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)).setPosition(HEAD - 1.56, 0.955, 0); game.scene.add(this.bed); this.man = new Standing(this.bed, SLEEPS, { x: 0, z: 0, facing: 0 });
    // (the great lamp's seven eyes, and the two tubes along the walls)
    for (let i = 0; i < 7; i++) { const a = (i / 6) * Math.PI * 2, r = i ? 0.26 : 0, o = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.017, 18), this.glows[0]); o.position.set(-0.1 + Math.cos(a) * r, 2.553, Math.sin(a) * r); this.pipe.add(o); } for (const z of [-3.6, 3.6]) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.8, 10).rotateZ(Math.PI / 2), this.glows[1]); o.position.set(0, WHITE.high - 0.12, z); this.pipe.add(o); }
    game.scene.add(this.group, this.sheet); game.extras.add(this);
  }
  /** the lamps that burn now (Inside.burns), in the room's own metres */
  get burns(): readonly Lamp[] { return this.dead ? BURNS.off : BURNS.on; }
  draw(dt: number): void {
    const lit = this.dead ? 0.02 : 1; this.glows[0].color.setRGB(4 * lit, 3.9 * lit, 3.5 * lit); this.glows[1].color.setRGB(1.7 * lit, 1.9 * lit, 2 * lit);
    const b = this.breath ?? this.own; if (!this.breath && !this.dead) this.own.tick(dt); if (!this.dead) this.full = b.swell; const k = this.full;
    this.bellows.scale.y = 0.3 + 0.82 * k; this.weight.position.y = 2.12 + 0.48 * (0.3 + 0.82 * k); this.lamp.emissiveIntensity = !this.dead && b.click ? 4 : 0.05; this.air.emissiveIntensity = this.dead ? 0 : 0.06 + 1.15 * k * k;
    // (his chest under the sheet: five centimetres, which is more than a sleeper's, and one sees it from the door)
    const p = this.sheet.geometry.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = this.flat[i * 3], z = this.flat[i * 3 + 2]; p.setY(i, this.flat[i * 3 + 1] + 0.05 * k * Math.exp(-(((x - 0.45) / 0.24) ** 2)) * Math.max(0, 1 - (z / 0.27) ** 2)); } p.needsUpdate = true; this.sheet.geometry.computeVertexNormals();
    this.man.draw(dt); void this.game;
  }
  tick(): void { /* he sleeps */ }
  stop(): void { this.group.removeFromParent(); this.pipe.removeFromParent(); this.sheet.removeFromParent(); this.man.stop(); this.bed.removeFromParent(); }
}
export const machine = once((game: Game) => new Machine(game));

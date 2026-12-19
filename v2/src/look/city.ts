// The grey city, dressed: Dragon Gate Square and everything seen from it, behind ?dress=1 on the
// city page (world/page.ts). Cells come and go through the city's stream. A cell on the square gets
// the full kit from its `dress` data (world/dress.ts): walls with stacked additions in their slots,
// wet ground on its paving, the square's set pieces. Every other cell, near or far, is the grey mesh
// itself in the night shell material (shell.ts): lit windows and silhouettes for no draws.
// The data is read by shape, so the kit stays free of the world's code; this file is the bridge.
import * as THREE from 'three/webgpu';
import type { Tier } from '../render/tier';
import type { Mover } from '../actors/mover';
import { PLAN } from '../city/plan';
import { cellMid, cellOf, type CellId } from '../core/space';
import { M as METRICS } from '../metrics';
import { create as createBody, type Hero as Body } from '../hero/hero';
import { createLook, LAYER_SMALL, xform, type Look, type KitChunk } from './index';
import { KitBatch } from './kit';
import { dressWall, type WallSpec } from './facade';
import { bountyWall, slab, temple } from './sets';
import { Geo, S, V3 } from './geo';
import { makeShellMaterial, type Shell } from './shell';
import { DAY, OPEN, dayAt, limitAt } from './day';
import { dressPlace, testPlace } from './place';

type Box6 = readonly [number, number, number, number, number, number];
/** A cell's dressing as world/dress.ts `CellDressing` gives it. */
export interface DressData {
  solids: readonly Box6[];
  openings: readonly { rect: readonly [number, number, number, number]; top: number }[];
  walls: readonly (WallSpec & { id: string; height: number })[];
  props: readonly { id: string; kind: string; at: readonly [number, number, number]; yaw: number; size: readonly [number, number, number]; seed: number }[];
  floors: readonly { id: string; kind: string; y: number; rect: readonly [number, number, number, number] }[];
}

export interface DressCount { walls: number; slots: number; bays: number; lamps: number }

/**
 * Dress every wall of a cell. `focus` is where the player stands or will: bays within the tier's
 * distances of it get the full module and the small things; the rest get the flat one.
 */
export function dressCell(look: Look, chunk: KitChunk, d: DressData, focus: THREE.Box3, dist = { bay: look.tier.bayDetailDist, small: look.tier.dressDist, none: 1e9 }, signs = 1): DressCount {
  const before = look.lamps.lamps.length;
  const detail = (p: THREE.Vector3) => {
    const far = focus.distanceToPoint(p);
    return (far < dist.bay ? 1 : 0) | (far < dist.small ? 2 : 0) | (far > dist.none ? 4 : 0);
  };
  for (const [x0, y0, z0, x1, y1, z1] of d.solids) look.lamps.occlude(x0, y0, z0, x1, y1, z1);
  let slots = 0, bays = 0;
  for (const w of d.walls) {
    const mid = new THREE.Vector3(w.x + Math.cos(w.yaw) * w.width / 2, w.y, w.z - Math.sin(w.yaw) * w.width / 2);
    const close = focus.distanceToPoint(mid) < dist.small * 2;
    dressWall(look, chunk, w, { detail, signs: w.shops && close ? Math.max(1, Math.round((w.width / 9) * signs)) : 0, occlude: close });
    slots += w.slots?.length ?? 0;
    bays += Math.max(1, Math.round(w.width / 3.2)) * w.floors;
  }
  return { walls: d.walls.length, slots, bays, lamps: look.lamps.lamps.length - before };
}

/**
 * What tells one District from another in a single unlabelled frame: the colour of its sky and its glow, of
 * its windows and its lamps, how thick its air is, how many signs it hangs, and one thing nobody forgets.
 */
export interface Theme {
  sky: [number, number, number]; city: [number, number, number];
  warm: [number, number, number]; cool: [number, number, number];
  lamp: [number, number, number]; glow: [number, number, number];
  signs: number; density: number;
  /** the one picture: built on the landmark's body, on the face that looks at the District's main place */
  memory?: (look: Look, chunk: KitChunk, f: Face) => void;
  /** the piece stands in place of the landmark's grey body, which is not drawn */
  replaces?: boolean;
}

/** A landmark's body as the plan gives it, and the face of it that looks at the District's main place. */
export interface Face {
  /** the middle of that face */
  at: THREE.Vector3;
  /** turn about +y that brings local +z onto the face's normal */
  yaw: number;
  w: number; h: number; t: number;
  body: THREE.Box3;
  boxes: THREE.Box3[];
}

const beam = (look: Look, f: Face, side: number, up: number, out: number, c: [number, number, number], power: number, radius = 15) =>
  look.lamp({ x: f.at.x + Math.cos(f.yaw) * side + Math.sin(f.yaw) * out, y: f.at.y + up, z: f.at.z - Math.sin(f.yaw) * side + Math.cos(f.yaw) * out, r: c[0], g: c[1], b: c[2], power, radius });

/**
 * Through-Tower Station: the tower with a lit hole through its middle. The hole is found in the body: two blocks
 * of one height with a gap between them. Its mouths are framed in light and its ceiling carries three lines of it.
 */
function litHole(look: Look, chunk: KitChunk, f: Face): void {
  for (let i = 0; i < f.boxes.length; i++) for (let j = 0; j < f.boxes.length; j++) {
    const a = f.boxes[i], b = f.boxes[j];
    if (i === j || Math.abs(a.min.y - b.min.y) > 0.5 || Math.abs(a.max.y - b.max.y) > 0.5) continue;
    const alongZ = a.max.x < b.min.x - 2, alongX = a.max.z < b.min.z - 2;
    if (!alongZ && !alongX) continue;
    const W = alongZ ? b.min.x - a.max.x : b.min.z - a.max.z, L = alongZ ? a.max.z - a.min.z : a.max.x - a.min.x, H = a.max.y - a.min.y;
    const cx = alongZ ? (a.max.x + b.min.x) / 2 : (a.min.x + a.max.x) / 2, cz = alongZ ? (a.min.z + a.max.z) / 2 : (a.max.z + b.min.z) / 2;
    const g = new Geo();
    g.at(cx, a.min.y, cz, alongZ ? 0 : Math.PI / 2);
    for (const e of [-1, 1]) {
      g.color(4.4, 3.7, 2.3).surf(S.emissive);
      g.box(W + 1.2, 0.6, 0.6, 0, H + 0.3, e * (L / 2 + 0.3));
      for (const sx of [-1, 1]) g.box(0.6, H, 0.6, sx * (W / 2 + 0.3), H / 2, e * (L / 2 + 0.3));
    }
    g.color(3.2, 2.9, 2.2).surf(S.emissive);
    for (const sx of [-1, 0, 1]) g.box(0.22, 0.08, L - 1, sx * W * 0.3, H - 0.12, 0);
    g.hex(0x25272b).surf(S.bareMetal);
    for (let z = -L / 2 + 2.5; z < L / 2; z += 5) { g.box(W, 0.45, 0.35, 0, H - 0.45, z); for (const sx of [-1, 1]) g.box(0.35, H, 0.35, sx * (W / 2 - 0.18), H / 2, z); }
    g.pop();
    chunk.addGeo(g);
    for (let z = -L / 2 + 4; z < L / 2; z += 8) look.lamp({ x: alongZ ? cx : cx + z, y: a.min.y + H - 1.2, z: alongZ ? cz + z : cz, r: 1, g: 0.9, b: 0.68, power: 30, radius: 15 });
    for (const e of [-1, 1]) look.air.addGlow(alongZ ? cx : cx + e * L / 2, a.min.y + H * 0.6, alongZ ? cz + e * L / 2 : cz, 0.9, 0.75, 0.4, 14);
    return;
  }
}

/** Eighteen Steps: red lanterns the whole way down, and big ones wound up the post the stair is seen by. */
function lanternPost(look: Look, chunk: KitChunk, f: Face): void {
  const c = f.body.getCenter(new THREE.Vector3()), r = Math.max(f.w, f.t) / 2 + 0.9;
  for (let y = f.body.min.y + 1.5, n = 0; y < f.body.max.y; y += 2.1, n++) {
    const a = n * 1.9;
    chunk.add('lantern', xform(c.x + Math.cos(a) * r, y, c.z + Math.sin(a) * r, a, 1.9), (n * 0.37) % 1);
  }
  look.air.addGlow(c.x, c.y, c.z, 0.7, 0.1, 0.04, 16);
}

/** Taiping Ward: a wall of a hundred dentist signs, ten by ten, on the face of its landmark. */
function dentistWall(look: Look, chunk: KitChunk, f: Face): void {
  const ids = ['dentist-yi', 'dentist-yi-green', 'dentist-yi-neon', 'dentist'], c = Math.cos(f.yaw), s = Math.sin(f.yaw);
  const cw = (f.w - 0.3) / 10, ch = (f.h - 0.3) / 10;
  for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) {
    const k = (i * 7 + j * 13 + ((i * j) % 5)) % 11, id = ids[k < 5 ? 0 : k < 8 ? 1 : k < 10 ? 2 : 3];
    const u = (i - 4.5) * cw, v = (j - 4.5) * ch + ((i % 2) ? 0.06 : -0.05), out = 0.12 + ((i + j) % 3) * 0.07;
    look.sign(chunk, id, xform(f.at.x + c * u + s * out, f.at.y + v, f.at.z - s * u + c * out, f.yaw), ch * 0.92, { depth: 0.12, lamp: false, flicker: k % 4 === 0 ? 0.6 : 0 });
  }
  for (const up of [-0.3, 0.3]) for (const side of [-0.4, 0.4]) beam(look, f, side * f.w, up * f.h, 2.5, [0.8, 1, 0.9], 20, 14);
  look.air.addGlow(f.at.x + s * 2, f.at.y, f.at.z + c * 2, 0.25, 0.6, 0.5, 10);
}

/** Dragon Vein: the Dial, a brass pressure gauge as wide as its landmark, its needle in the red. */
function dial(look: Look, chunk: KitChunk, f: Face): void {
  const R = Math.min(f.w, f.h) / 2, k = R / 4.3, g = new Geo();
  g.at(f.at.x, f.at.y, f.at.z, f.yaw);
  g.hex(0xb8862b).surf(S.gold);
  g.cyl(R, R, f.t, 40, 0, 0, -f.t, 'z');
  g.cyl(R * 1.04, R * 1.04, 0.5 * k, 40, 0, 0, -0.2 * k, 'z', false);
  g.color(0.4, 0.33, 0.2).surf(S.emissive);
  g.cyl(R * 0.9, R * 0.9, 0.06, 40, 0, 0, 0.02, 'z');
  for (let i = 0; i <= 20; i++) {
    const a = Math.PI * (1.25 - (i / 20) * 1.5), long = i % 5 === 0;
    g.at(Math.cos(a) * 3.3 * k, Math.sin(a) * 3.3 * k, 0.1, 0, 0, a);
    if (i >= 16) g.color(3.4, 0.3, 0.16).surf(S.emissive); else g.hex(0x100d09).surf(S.lacquer);
    g.box((long ? 0.8 : 0.45) * k, (long ? 0.16 : 0.09) * k, 0.05, 0, 0, 0);
    g.pop();
  }
  g.at(0, 0, 0.2, 0, 0, Math.PI * (1.25 - 0.86 * 1.5));
  g.color(3.6, 0.32, 0.16).surf(S.emissive);
  g.box(3.3 * k, 0.18 * k, 0.06, 1.3 * k, 0, 0);
  g.pop();
  g.hex(0xb8862b).surf(S.gold);
  g.cyl(0.42 * k, 0.42 * k, 0.3, 14, 0, 0, 0.1, 'z');
  // the pipes that feed it, down the wall under it
  g.hex(0x7a5a22).surf(S.paintedMetal);
  for (const sx of [-1, 1]) g.tube([V3(sx * 2.4 * k, -R * 0.85, -f.t / 2), V3(sx * 2.4 * k, -R - 3, -f.t / 2), V3(sx * 5 * k, -R - 3, -f.t / 2), V3(sx * 5 * k, -R - 14, -f.t / 2)], 0.38 * k, 8);
  g.pop();
  chunk.addGeo(g);
  beam(look, f, 0, 0, 4, [1, 0.74, 0.36], 16);
  beam(look, f, 0, -R - 2, 3, [1, 0.6, 0.22], 22);
  look.air.addGlow(f.at.x + Math.sin(f.yaw) * 2, f.at.y, f.at.z + Math.cos(f.yaw) * 2, 0.8, 0.45, 0.1, 10);
}

export const THEMES: Record<string, Theme> = {
  'dragon-gate-square': { sky: [0.062, 0.1, 0.15], city: [0.085, 0.04, 0.045], warm: [1, 0.6, 0.26], cool: [0.5, 0.82, 1], lamp: [1, 1, 1], glow: [0.5, 0.14, 0.05], signs: 1, density: 0.005 },
  'through-tower-station': { sky: [0.05, 0.11, 0.17], city: [0.04, 0.06, 0.09], warm: [0.75, 0.95, 1], cool: [1, 0.86, 0.5], lamp: [0.8, 0.95, 1.1], glow: [0.9, 0.75, 0.4], signs: 0.6, density: 0.006, memory: litHole },
  'west-market': { sky: [0.09, 0.06, 0.13], city: [0.14, 0.04, 0.09], warm: [1, 0.35, 0.7], cool: [1, 0.75, 0.25], lamp: [1.1, 0.9, 0.95], glow: [0.6, 0.1, 0.4], signs: 2.2, density: 0.0055, replaces: true },
  'eighteen-steps': { sky: [0.05, 0.05, 0.07], city: [0.12, 0.03, 0.02], warm: [1, 0.32, 0.16], cool: [1, 0.55, 0.25], lamp: [1.15, 0.7, 0.6], glow: [0.6, 0.08, 0.03], signs: 0.8, density: 0.0065, memory: lanternPost },
  'taiping-ward': { sky: [0.05, 0.1, 0.1], city: [0.04, 0.09, 0.07], warm: [0.85, 1, 0.9], cool: [0.55, 1, 0.8], lamp: [0.85, 1.05, 0.95], glow: [0.2, 0.5, 0.4], signs: 1.4, density: 0.005, memory: dentistWall },
  'dragon-vein': { sky: [0.07, 0.06, 0.04], city: [0.13, 0.07, 0.02], warm: [1, 0.62, 0.18], cool: [0.3, 0.85, 0.8], lamp: [1.15, 0.85, 0.55], glow: [0.7, 0.35, 0.06], signs: 0.7, density: 0.008, memory: dial, replaces: true },
};

/** What the city page gives: its renderer, its view (render/view.ts), the cell source and where the hero starts. */
export interface CityPage {
  renderer: THREE.WebGPURenderer;
  view: {
    scene: THREE.Scene; camera: THREE.PerspectiveCamera; sun: THREE.DirectionalLight; fill: THREE.HemisphereLight; sunFrom: THREE.Vector3;
    onRender: (() => void) | null;
    onPose: ((hero: Mover, feet: { x: number; y: number; z: number }, shown: boolean, k: number) => void) | null;
    setBody(body: THREE.Object3D | null): void;
  };
  tier: Tier;
  source: { load(id: CellId, stop: AbortSignal): Promise<{ dress: DressData }> };
  at: { x: number; y: number; z: number };
  /** the page's camera and hero, turned to the District's first view unless `yawGiven` */
  cam?: { yaw: number };
  hero?: { facing: number };
  yawGiven?: boolean;
  /** told how much of create() is done, 0 to 1 */
  done?: (part: number) => void;
}

interface Dressed { data: DressData | null; chunk: KitChunk | null; own: THREE.Group; count: DressCount | null; stale: boolean }
type District = (typeof PLAN.districts)[number];
interface Vec { x: number; y: number; z: number }
/** every place of the plan, as a rectangle at a height */
const PLACES = PLAN.districts.flatMap((d) => d.places.map((pl) => {
  const xs = pl.poly.map((v) => v[0]), zs = pl.poly.map((v) => v[1]);
  return { d, y: pl.y, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
}));
/** paving whose street lamps are placed by hand, as props */
const HAND_LIT = ['dragon-gate-square/square'];

/**
 * The foot of the rim stairs, where the first scene is played. The scene's own set (v2/hero/scene-data.ts) has
 * its stairs climb toward +z from z = -2 between x = -9 and x = -6: put that set's origin at `origin` and turn it
 * by `yaw` about +y, and its stairs lie on these.
 */
export const STAIRS = { foot: [24, -34] as [number, number], yaw: -0.927, origin: [26.9, 260, -26.8] as [number, number, number] };
/** a layer no camera looks at */
const UNSEEN = 30;

export class CityDress {
  readonly cells = new Map<CellId, Dressed>();
  readonly body: Body;
  private batch: KitBatch | null = null;
  theme: Theme = THEMES['dragon-gate-square'];
  district = '';
  beacon: { at: THREE.Vector3; yaw: number } | null = null;
  face: Face | null = null;
  /** rectangles (x0, z0, x1, z1) whose walls and solids the kit leaves alone: a landmark's own body */
  bare: [number, number, number, number][] = [];
  lanterns: [number, number, number][] = [];
  /** the West Market's sign, which turns */
  private spin: THREE.Group | null = null;
  /** false hands the key and the rim to a scene, which aims them itself with `look.actorLight` */
  lightCourier = true;
  /** draws and triangles of the last frame, every pass counted */
  stats = { draws: 0, tris: 0 };
  /** the box whose nearness decides how much of a wall is built: the place stood on, or 40 m of street each way */
  readonly focus = new THREE.Box3();
  /** the height of the floor stood on, where the mirror plane is */
  mirrorY = 0;
  /** following the hero: cells dressed or stripped, the longest such step in ms, and slides of the lamp window */
  work = { jobs: 0, worst: 0, moves: 0, move: 0, rebuild: 0, slab: 0, reskin: 0, far: 0 };
  private streetAt = new THREE.Vector3(1e9, 0, 0);
  private entered = new Set<string>();
  private bakes: THREE.Box3[] = [];
  private followed = 0;
  private temple: CellId | null = null;
  private onPlace = true;
  private dirty = true;
  private ready = false;
  private checked = 0;
  private last = 0;
  private heroY = 0;
  private heroAt = new THREE.Vector3();
  private readonly t0 = performance.now();
  private readonly skinned = new WeakSet<THREE.Object3D>();
  private shells: THREE.Mesh[] = [];
  /** the city's own near cells, as drawn: with the far shells they throw the far shadow */
  private blocks: THREE.Mesh[] = [];
  /** set to hold the day at one value whatever the height (a picture, a test): 0 night, 1 day */
  dayHeld: number | null = null;
  private far: THREE.Mesh[] = [];
  private shellSig = '';

  private constructor(readonly look: Look, private page: CityPage, private shell: Shell) {
    this.body = createBody({}, 1, page.tier.name === 'phone' ? 'heroPhone' : 'hero');
  }

  /**
   * Turn the grey day to the look's wet night, dress the cells round the start, and take over the frame.
   * After that the dressing follows the hero: see `follow`.
   */
  static async create(p: CityPage): Promise<CityDress> {
    const { scene, camera } = p.view, phone = p.tier.name === 'phone';
    // the grey page's own things (ride cars, gates, the rope) are drawn once, not again in the mirror
    for (const o of scene.children) if (!(o as any).isLight) o.traverse((x) => x.layers.set(LAYER_SMALL));
    // the lamp field is a window 128 m square and 48 m tall that slides with the hero
    if (new URLSearchParams(location.search).get('open') === '0') OPEN.on = false;
    const tryPlace = new URLSearchParams(location.search).get('place') === 'test';
    const cell = phone ? 2 : 1.6, size = new THREE.Vector3(128, 48, 128), fmin = CityDress.corner(p.at, cell, size);
    const look = await createLook(p.renderer, scene, camera, p.tier, { fieldMin: fmin, fieldMax: fmin.clone().add(size), fieldCell: cell, groundY: p.at.y - 0.8 + 0.03 });
    p.done?.(0.35);
    // the city is played on a phone in daylight: more of the lamps' light and of the sky's on every surface than the proof corner has
    look.lamps.gain.value = 0.6;
    look.lamps.opening.gain.value = 0.62;
    const shell = makeShellMaterial(look.ctx);
    const dress = new CityDress(look, p, shell);
    dress.mirrorY = p.at.y - 0.8;
    dress.heroY = p.at.y;
    dress.heroAt.set(p.at.x, p.at.y, p.at.z);
    const f = dress.focusFor(p.at);
    dress.focus.copy(f.box);
    dress.onPlace = f.place;
    dress.enter(f.district, true);
    // the cells round the start are dressed before the first frame, so their shaders are built with it
    const ids = new Set<CellId>();
    for (const dx of [-40, 0, 40]) for (const dz of [-40, 0, 40]) ids.add(cellOf(p.at.x + dx, p.at.y, p.at.z + dz));
    let got = 0;
    const loaded = await Promise.all([...ids].map(async (id) => { const cell = await p.source.load(id, new AbortController().signal); p.done?.(0.35 + (0.3 * ++got) / ids.size); return { id, cell }; }));
    for (const { id, cell: c } of loaded) dress.cells.set(id, { data: c.dress, chunk: null, own: new THREE.Group(), count: null, stale: false });
    for (const { id } of loaded) if (dress.near(id, p.at) < 40) dress.dressNow(id);
    dress.settle(p.at);
    const g: any = look.materials.ground;
    g.polygonOffset = true; g.polygonOffsetFactor = -2; g.polygonOffsetUnits = -2;

    // the look's own sky and air in place of the grey page's; its sun and fill are kept and driven by height:
    // day from DAY.full up, the night rig (lamps, neon, mist) from DAY.dark down
    scene.fog = null;
    scene.background = null;
    const sh = p.view.sun.shadow;
    Object.assign(sh.camera, { left: -DAY.near, right: DAY.near, top: DAY.near, bottom: -DAY.near, near: 1, far: 330 });
    sh.camera.updateProjectionMatrix();
    sh.bias = -0.0003;
    sh.normalBias = 0.06;
    const q = new URLSearchParams(location.search).get('day');
    if (q !== null && q !== '') dress.dayHeld = Math.min(1, Math.max(0, Number(q)));
    dress.light(p.at.y, 1);
    dress.reskin();
    dress.rebuild();
    // the Courier is another lane's, with its own materials: they take the far shadow too
    dress.body.group.traverse((o) => { const m: any = (o as THREE.Mesh).material; for (const x of Array.isArray(m) ? m : m ? [m] : []) if (x.isNodeMaterial && !x.receivedShadowNode) x.receivedShadowNode = look.day.received; });
    look.day.far(p.renderer, p.at, dress.farBlocks());
    // a place dressed from a Build (look/place.ts), tried out on the square's paving
    if (tryPlace) { const pl = dressPlace(look, testPlace(p.at.x + 4, p.at.y - 0.8, p.at.z + 14)); scene.add(pl.group); (window as any).__place = pl; }

    // the first view: hero and camera face the District's landmark, unless the link asks for a turn of its own
    const tgt = dress.face?.at ?? dress.beacon?.at;
    let facing = Math.PI;
    if (tgt && p.cam && p.hero && !p.yawGiven && Math.hypot(tgt.x - p.at.x, tgt.z - p.at.z) > 6) {
      p.cam.yaw = Math.atan2(-(tgt.x - p.at.x), -(tgt.z - p.at.z));
      facing = p.hero.facing = p.cam.yaw - Math.PI;
    }
    // the Courier in place of the capsule, with a key and a rim that follow
    p.view.setBody(dress.body.group);
    p.view.onPose = (m, feet, shown) => dress.pose(m, feet, shown);
    dress.body.update(0, { pos: p.at, facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move' });

    p.done?.(0.75);
    await look.finish(new THREE.Vector3(p.at.x, p.at.y + 2.2, p.at.z));
    dress.light(p.at.y, 1);
    dress.ready = true;
    p.view.onRender = () => dress.frame();
    (window as any).__dress = dress;
    return dress;
  }

  /** the lamp window's low corner for someone at `p`: centred on them, on a grid of 8 cells (4 in height) */
  private static corner(p: Vec, cell: number, size: THREE.Vector3): THREE.Vector3 {
    const s = cell * 8, sy = cell * 4, below = Math.round(12 / cell) * cell;
    return new THREE.Vector3(Math.round(p.x / s) * s - size.x / 2, Math.round((p.y - 0.8) / sy) * sy - below, Math.round(p.z / s) * s - size.z / 2);
  }

  /** The stream's hook: a cell has come in. It is dressed when the hero is near it. */
  add(id: CellId, data: unknown): void {
    if (this.cells.has(id)) return;
    this.cells.set(id, { data: (data as { dress: DressData }).dress ?? null, chunk: null, own: new THREE.Group(), count: null, stale: false });
  }

  /** The stream's hook: a cell has gone. */
  remove(id: CellId): void {
    const c = this.cells.get(id);
    if (!c) return;
    if (c.chunk) { this.strip(id, c); this.queueBake(id); }
    this.cells.delete(id);
  }

  /** metres from `p` to a cell's box across the ground; endless when `p` is not at that cell's height */
  private near(id: CellId, p: Vec): number {
    const c = cellMid(id), h = METRICS.cellSize / 2;
    if (p.y < c.y - h - 3 || p.y > c.y + h + 3) return Infinity;
    return Math.hypot(Math.max(Math.abs(p.x - c.x) - h, 0), Math.max(Math.abs(p.z - c.z) - h, 0));
  }

  /**
   * The box whose nearness decides how much of each wall is built. On a place it is the whole place, so nothing
   * is built again while the hero stays on it. On a street it is 40 m each way, and moves on when they have
   * walked 24 m from its middle.
   */
  private focusFor(p: Vec): { box: THREE.Box3; district: District; place: boolean } {
    const gy = p.y - 0.8, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const on = PLACES.find((k) => gy > k.y - 4 && gy < k.y + 14 && p.x > k.x0 - 8 && p.x < k.x1 + 8 && p.z > k.z0 - 8 && p.z < k.z1 + 8);
    if (on) return { box: new THREE.Box3(V(on.x0, on.y - 1, on.z0), V(on.x1, on.y + 3, on.z1)), district: on.d, place: true };
    // coming up to a place it is the focus already, with the stretch walked on added to that side of it: what
    // is ahead is built before it is reached
    const by = PLACES.find((k) => gy > k.y - 4 && gy < k.y + 14 && p.x > k.x0 - 34 && p.x < k.x1 + 34 && p.z > k.z0 - 34 && p.z < k.z1 + 34);
    if (by) return { box: new THREE.Box3(V(p.x < by.x0 - 8 ? by.x0 - 36 : by.x0, by.y - 1, p.z < by.z0 - 8 ? by.z0 - 36 : by.z0), V(p.x > by.x1 + 8 ? by.x1 + 36 : by.x1, by.y + 3, p.z > by.z1 + 8 ? by.z1 + 36 : by.z1)), district: by.d, place: true };
    const s = this.streetAt;
    if (Math.abs(p.x - s.x) > 24 || Math.abs(p.z - s.z) > 24 || Math.abs(gy - s.y) > 5) s.set(Math.round(p.x / 4) * 4, Math.round(gy), Math.round(p.z / 4) * 4);
    let nearest = PLACES[0], best = 1e9;
    for (const k of PLACES) {
      const d = Math.hypot(Math.max(k.x0 - p.x, 0, p.x - k.x1), Math.max(k.z0 - p.z, 0, p.z - k.z1), (k.y - gy) * 2);
      if (d < best) { best = d; nearest = k; }
    }
    return { box: new THREE.Box3(V(s.x - 40, s.y - 1, s.z - 40), V(s.x + 40, s.y + 3, s.z + 40)), district: nearest.d, place: false };
  }

  /** A District is walked into: its light and colour take over, and its one picture is built the first time. */
  private enter(d: District, now = false): void {
    if (d.id === this.district) return;
    const theme = THEMES[d.id] ?? THEMES['dragon-gate-square'], look = this.look;
    this.theme = theme;
    this.district = d.id;
    look.lamps.tint = theme.lamp;
    if (now) this.tone(1);
    const b = d.landmark.beacon, pl = d.places[0];
    const mid = pl ? new THREE.Vector3(pl.poly.reduce((a, v) => a + v[0], 0) / pl.poly.length, pl.y, pl.poly.reduce((a, v) => a + v[1], 0) / pl.poly.length) : new THREE.Vector3(b[0], b[1], b[2] - 1);
    this.beacon = { at: new THREE.Vector3(b[0], b[1], b[2]), yaw: Math.atan2(mid.x - b[0], mid.z - b[2]) };
    this.face = null;
    if (d.landmark.body.length) {
      const boxes = d.landmark.body.map((pr) => new THREE.Box3(
        new THREE.Vector3(Math.min(...pr.poly.map((v) => v[0])), pr.y0, Math.min(...pr.poly.map((v) => v[1]))),
        new THREE.Vector3(Math.max(...pr.poly.map((v) => v[0])), pr.y1, Math.max(...pr.poly.map((v) => v[1])))));
      const body = boxes.reduce((u, x) => u.union(x), boxes[0].clone()), c = body.getCenter(new THREE.Vector3()), sz = body.getSize(new THREE.Vector3());
      const thinX = sz.x < sz.z, nx = thinX ? Math.sign(mid.x - c.x) || 1 : 0, nz = thinX ? 0 : Math.sign(mid.z - c.z) || 1;
      this.face = { at: new THREE.Vector3(c.x + (nx * sz.x) / 2, c.y, c.z + (nz * sz.z) / 2), yaw: Math.atan2(nx, nz), w: thinX ? sz.z : sz.x, h: sz.y, t: thinX ? sz.x : sz.z, body, boxes };
      if (theme.replaces) {
        this.shell.hide.value.set(body.min.x - 0.2, body.min.z - 0.2, body.max.x + 0.2, body.max.z + 0.2);
        this.shell.hideY.value.set(body.min.y - 0.2, body.max.y + 0.2);
      }
    }
    if (this.entered.has(d.id)) return;
    this.entered.add(d.id);
    look.air.addGlow(b[0], b[1] - 4, b[2], theme.glow[0], theme.glow[1], theme.glow[2], 12);
    if (this.face) {
      // the kit never dresses a landmark's own body: its set piece or its one picture stands there
      const body = this.face.body;
      this.bare.push([body.min.x - 0.6, body.min.z - 0.6, body.max.x + 0.6, body.max.z + 0.6]);
      if (theme.memory || theme.replaces) {
        this.landmark();
        if (this.ready) this.queueBox(body.clone().expandByScalar(24));
      }
    }
    // red lanterns down every stair of the District (Eighteen Steps is all stair)
    if (d.id === 'eighteen-steps') for (const st of d.streets) for (let k = 1; k < st.path.length; k++) {
      const a = st.path[k - 1], q = st.path[k], len = Math.hypot(q[0] - a[0], q[2] - a[2]), nx = -(q[2] - a[2]) / (len || 1), nz = (q[0] - a[0]) / (len || 1);
      for (let t = 1.5, n = 0; t < len; t += 3.2, n++) { const u = t / len, side = (n % 2 ? 1 : -1) * (st.width / 2 - 0.3); this.lanterns.push([a[0] + (q[0] - a[0]) * u + nx * side, a[1] + (q[1] - a[1]) * u + 3.3, a[2] + (q[2] - a[2]) * u + nz * side]); }
    }
  }

  /** move the sky, the windows and the mist a part `k` of the way to the District's own */
  private tone(k: number): void {
    const t = this.theme, o = this.look.lamps.opening, c = new THREE.Color();
    (o.color.value as THREE.Color).lerp(c.setRGB(...t.sky), k);
    (o.cityGlow.value as THREE.Color).lerp(c.setRGB(...t.city), k);
    (this.shell.warm.value as THREE.Color).lerp(c.setRGB(...t.warm), k);
    (this.shell.cool.value as THREE.Color).lerp(c.setRGB(...t.cool), k);
    this.look.air.density.value += (t.density - this.look.air.density.value) * k;
  }

  /** the mirror plane, the wet ground on it, the sky opening and the open ground, for someone at `p` */
  private settle(p: Vec): void {
    const look = this.look;
    let y: number | null = null;
    for (const c of this.cells.values()) {
      if (!c.chunk || !c.data) continue;
      for (const f of c.data.floors ?? []) if (p.x >= f.rect[0] && p.x <= f.rect[2] && p.z >= f.rect[1] && p.z <= f.rect[3] && f.y < p.y - 0.3 && f.y > p.y - 2.3 && (y === null || f.y > y)) y = f.y;
    }
    if (y !== null && Math.abs(y - this.mirrorY) > 0.01) this.mirrorY = y;
    look.ground.target.position.y = this.mirrorY + 0.03;
    for (const c of this.cells.values()) for (const m of c.own.children) if (m.name === 'wet-ground') m.visible = Math.abs(m.userData.y - this.mirrorY) < 0.06;
    const o = this.cells.get(cellOf(p.x, p.y, p.z))?.data?.openings[0], op = look.lamps.opening;
    if (o) { op.rect.value.set((o.rect[0] + o.rect[2]) / 2, (o.rect[1] + o.rect[3]) / 2, (o.rect[2] - o.rect[0]) / 2, (o.rect[3] - o.rect[1]) / 2); op.top.value = o.top; }
    look.air.setOpenGround(this.focus.min.x, this.focus.max.x, this.focus.min.z, this.focus.max.z, this.mirrorY);
  }

  /**
   * The dressing follows the hero. Five times a second: the lamp window slides when they near its middle's
   * edge; the focus is found again; and one cell is dressed, stripped or built again, the nearest first.
   * A cell is dressed within 40 m and stripped beyond 56 m.
   */
  private follow(p: Vec, grounded = true): void {
    const t0 = performance.now(), L = this.look.lamps, cell = L.cell, size = L.max.clone().sub(L.min);
    const cx = (L.min.x + L.max.x) / 2, cz = (L.min.z + L.max.z) / 2, cy = L.min.y + Math.round(12 / cell) * cell, gy = p.y - 0.8;
    // in the air nothing is decided: a jump or a fall is not a new place to stand
    if (grounded && (Math.abs(p.x - cx) > cell * 6 || Math.abs(p.z - cz) > cell * 6 || Math.abs(gy - cy) > cell * 3)) {
      // what stays in the window keeps its light; the slabs that came in were baked by the move
      if (!L.out && L.move(CityDress.corner(p, cell, size))) { this.work.moves++; this.work.move = Math.max(this.work.move, performance.now() - t0); }
    }
    const f = grounded ? this.focusFor(p) : { box: this.focus, district: null, place: this.onPlace };
    if (f.district) this.enter(f.district);
    if (!f.box.equals(this.focus)) {
      // only a cell near the old focus or the new one can come out different
      const reach = this.page.tier.name === 'phone' ? 27 : 40, h = METRICS.cellSize / 2;
      for (const [id, c] of this.cells) {
        if (!c.chunk) continue;
        const m = cellMid(id), box = new THREE.Box3(new THREE.Vector3(m.x - h, m.y - h, m.z - h), new THREE.Vector3(m.x + h, m.y + h, m.z + h));
        if (this.focus.distanceToPoint(box.clampPoint(this.focus.getCenter(new THREE.Vector3()), new THREE.Vector3())) < reach || f.box.distanceToPoint(box.clampPoint(f.box.getCenter(new THREE.Vector3()), new THREE.Vector3())) < reach) c.stale = true;
      }
      this.onPlace = f.place;
      this.focus.copy(f.box);
    }
    let job: CellId | null = null, best = Infinity, strip = false;
    for (const [id, c] of this.cells) {
      const d = this.near(id, p), want = c.data !== null && d < (c.chunk ? 56 : 40);
      const todo = want ? !c.chunk || c.stale : c.chunk !== null;
      if (todo && (job === null || Math.min(d, 1e6) < best)) { job = id; best = Math.min(d, 1e6); strip = !want; }
    }
    if (job !== null) {
      const c = this.cells.get(job)!;
      if (strip) this.strip(job, c); else this.dressNow(job);
      this.queueBake(job);
      this.work.jobs++;
    }
    this.settle(p);
    if (job !== null) this.work.worst = Math.max(this.work.worst, performance.now() - t0);
  }

  /** nothing left to do for someone who stands here: every cell near them dressed, the lamps baked, the meshes joined */
  settled(p: Vec): boolean {
    if (this.dirty || this.bakes.length) return false;
    for (const [id, c] of this.cells) if (c.data !== null && this.near(id, p) < 40 && (!c.chunk || c.stale)) return false;
    return true;
  }

  /** take a cell's kit, lamps and wet ground away; the night shell is what is left */
  private strip(id: CellId, c: Dressed): void {
    this.page.view.scene.remove(c.own);
    c.own.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    this.look.lamps.drop(id);
    if (this.temple === id) { this.temple = null; this.shell.hide.value.set(1e6, 1e6, 1e6, 1e6); }
    c.chunk = null; c.count = null; c.own = new THREE.Group(); c.stale = false;
    this.dirty = true;
  }

  /** the block of the lamp field a cell's lamps and walls can change, queued to be baked a slab a frame */
  private queueBake(id: CellId): void {
    const c = cellMid(id), h = METRICS.cellSize / 2 + 18;
    this.queueBox(new THREE.Box3(new THREE.Vector3(c.x - h, c.y - h, c.z - h), new THREE.Vector3(c.x + h, c.y + h, c.z + h)));
  }

  private queueBox(box: THREE.Box3): void {
    if (!this.ready) return;
    const L = this.look.lamps, b = box.clone().intersect(new THREE.Box3(L.min, L.max)), step = L.cell * 8;
    if (b.isEmpty()) return;
    // too much waiting: bake the whole window once instead
    if (this.bakes.length > 24) { this.bakes.length = 0; b.copy(new THREE.Box3(L.min, L.max)); }
    for (let z = b.min.z; z < b.max.z; z += step) this.bakes.push(new THREE.Box3(new THREE.Vector3(b.min.x, b.min.y, z), new THREE.Vector3(b.max.x, b.max.y, Math.min(z + step, b.max.z) - 0.01)));
  }

  /** The District's one picture. It is built once and stays, whatever cells stream in or out, so it is seen from afar. */
  private landmark(): void {
    const f = this.face, look = this.look;
    if (!f) return;
    const chunk = look.kit.chunk();
    look.lamps.owner = 'landmark';
    this.theme.memory?.(look, chunk, f);
    look.lamps.owner = null;
    this.page.view.scene.add(chunk.build());
    if (this.district === 'west-market') {
      // the 九龍城 sign, as tall as its landmark: red one way and cyan the other, turning on its mast
      const sc = look.kit.chunk(), g = new Geo(), c = f.body.getCenter(new THREE.Vector3());
      look.sign(sc, 'kowloon-red', xform(0, 0, 0.35, 0), f.h, { depth: 0.5, gain: 2.8 });
      look.sign(sc, 'kowloon-cyan', xform(0, 0, -0.35, Math.PI), f.h, { depth: 0.5, gain: 2.8, lamp: false });
      g.hex(0x2a2c30).surf(S.bareMetal);
      g.cyl(0.4, 0.5, 14, 10, 0, -f.h / 2 - 14, 0, 'y', false);
      g.box(0.3, f.h, 0.5, 0, 0, 0);
      sc.addGeo(g);
      this.spin = sc.build();
      this.spin.position.copy(c);
      this.spin.traverse((o) => { o.matrixAutoUpdate = true; o.frustumCulled = false; });
      this.page.view.scene.add(this.spin);
      look.lamp({ x: c.x, y: c.y, z: c.z + 3, r: 1, g: 0.25, b: 0.3, power: 40, radius: 22 });
      look.lamp({ x: c.x, y: c.y, z: c.z - 3, r: 0.2, g: 0.9, b: 0.85, power: 30, radius: 22 });
    }
  }

  /** Dress one cell with the kit, as the focus now stands: walls, set pieces, lamps and wet ground. */
  private dressNow(id: CellId): void {
    const cur = this.cells.get(id);
    if (!cur || !cur.data) return;
    if (cur.chunk) this.strip(id, cur);
    const d = cur.data, c = cellMid(id), h = METRICS.cellSize / 2, look = this.look, own = new THREE.Group();
    const box = new THREE.Box3(new THREE.Vector3(c.x - h, c.y - h, c.z - h), new THREE.Vector3(c.x + h, c.y + h, c.z + h));
    const chunk = look.kit.chunk();
    look.lamps.owner = id;
    for (const p of d.props) this.prop(chunk, p);
    // a set piece stands where its landmark's grey block is: that block is not drawn while the piece is
    const temple = d.props.find((q) => q.kind === 'temple');
    if (temple) {
      this.temple = id;
      this.shell.hide.value.set(temple.at[0] - temple.size[0] / 2 - 0.6, temple.at[2] - temple.size[2] / 2 - 0.6, temple.at[0] + temple.size[0] / 2 + 0.6, temple.at[2] + temple.size[2] / 2 + 0.6);
      this.shell.hideY.value.set(temple.at[1] + 0.05, temple.at[1] + temple.size[1] + 0.6);
    }
    const inside = (x: number, z: number) => this.bare.some((r) => x > r[0] && x < r[2] && z > r[1] && z < r[3]);
    const dd: DressData = {
      ...d,
      walls: d.walls.filter((w) => !inside(w.x + Math.cos(w.yaw) * w.width / 2, w.z - Math.sin(w.yaw) * w.width / 2)).flatMap((w) => {
        // the city is cut open above the fifth floor: a wall keeps the whole storeys under the cut
        const top = limitAt(w.x + Math.cos(w.yaw) * w.width / 2, w.z - Math.sin(w.yaw) * w.width / 2);
        if (w.y + w.height <= top + 0.1) return [w];
        const floors = Math.floor((top - w.y) / 3.5 + 0.02);
        return floors < 1 ? [] : [{ ...w, floors, height: floors * 3.5, slots: (w.slots ?? []).filter((s) => s.v + s.height <= floors * 3.5) }];
      }),
      solids: d.solids.filter((b) => !(inside(b[0], b[2]) && inside(b[3], b[5]))).flatMap((b) => {
        const top = limitAt((b[0] + b[3]) / 2, (b[2] + b[5]) / 2);
        return b[1] >= top ? [] : b[4] <= top ? [b] : [[b[0], b[1], b[2], b[3], top, b[5]] as typeof b];
      }),
    };
    // nearness to the focus decides what a wall gets: the kit is not culled, and a phone pays for every storey.
    // Beyond `none` the wall is the grey mesh in the night shell, windows and all.
    const count = dressCell(look, chunk, dd, this.focus, this.page.tier.name !== 'phone' ? { bay: 40, small: 24, none: 1e9 } : this.onPlace ? { bay: 13, small: 8, none: 27 } : { bay: 10, small: 6, none: 20 }, this.theme.signs);
    const floors = (d.floors ?? []).filter((f) => f.kind === 'place' || f.kind === 'street');
    // street lamps where the props carry none: one every 22 m of level paving with 3 m of it all round
    if (!d.props.some((q) => q.kind === 'lamp-post')) for (const f of floors) {
      if (HAND_LIT.some((k) => f.id.startsWith(k))) continue;
      for (let x = Math.ceil((f.rect[0] + 3 - 7) / 22) * 22 + 7; x <= f.rect[2] - 3; x += 22) for (let z = Math.ceil((f.rect[1] + 3 - 7) / 22) * 22 + 7; z <= f.rect[3] - 3; z += 22)
        chunk.add('lamp.post', xform(x, f.y, z, Math.abs(x * 0.37) % 3), Math.abs(x * 0.13 + z * 0.07) % 1);
    }
    for (const [x, y, z] of this.lanterns) if (box.containsPoint(new THREE.Vector3(x, y, z))) chunk.add('lantern', xform(x, y, z), Math.abs(x * 0.31 + z * 0.17) % 1);
    look.lamps.owner = null;
    for (const m of [...chunk.buildStatics().children]) own.add(m);

    // wet ground on every level floor, a mesh to a height: only the one the mirror plane is on is shown
    const levels = new Map<number, { y: number; pos: number[]; idx: number[] }>();
    for (const f of floors) {
      const key = Math.round(f.y * 20), lv = levels.get(key) ?? { y: f.y, pos: [], idx: [] };
      levels.set(key, lv);
      const [x0, z0, x1, z1] = f.rect, b = lv.pos.length / 3, y = f.y + 0.03;
      lv.pos.push(x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0);
      lv.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    for (const lv of levels.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(lv.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(lv.pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
      g.setIndex(lv.idx);
      const ground = new THREE.Mesh(g, look.materials.ground);
      ground.receiveShadow = true;
      ground.name = 'wet-ground';
      ground.userData.y = lv.y;
      ground.visible = Math.abs(lv.y - this.mirrorY) < 0.06;
      own.add(ground);
    }
    this.page.view.scene.add(own);
    cur.chunk = chunk; cur.own = own; cur.count = count; cur.stale = false;
    this.dirty = true;
  }

  /** One of the square's set pieces, from the cell's `props`. */
  private prop(chunk: KitChunk, p: DressData['props'][number]): void {
    const look = this.look, [x, y, z] = p.at, [w, hgt, dep] = p.size;
    if (p.kind === 'temple') {
      // the hall as tall as its landmark, flanked by precinct walls out to the landmark's corners
      const k = Math.min(w / 14.8, hgt / 11.4, dep / 10.8), fz = Math.cos(p.yaw), half = (14.8 * k) / 2;
      temple(look, chunk, x, y, z, p.yaw, k);
      // floods from the paving before it, turned on its roofs and its flanking walls
      for (const sx of [-1, 0, 1]) look.lamp({ x: x + sx * w * 0.36, y: y + (sx ? 5.5 : 9), z: z + fz * (dep / 2 + (sx ? 3 : 6)), r: 1, g: 0.62, b: 0.3, power: sx ? 22 : 34, radius: sx ? 13 : 17 });
      for (const sx of [-1, 1]) {
        const a = x + sx * (half - 0.4), b = x + sx * (w / 2), zf = z + fz * (dep / 2 - 1.2);
        slab(chunk, Math.min(a, b), y, zf - 0.25, Math.max(a, b), y + 4.4, zf + 0.25, 0x8c2f22, S.plaster);
        slab(chunk, Math.min(a, b) - 0.1, y + 4.4, zf - 0.45, Math.max(a, b) + 0.1, y + 4.75, zf + 0.45, 0x2f7a5c, S.tile);
        slab(chunk, b - sx * 0.25 - 0.25, y, z - dep / 2, b - sx * 0.25 + 0.25, y + 4.4, zf, 0x8c2f22, S.plaster);
        look.lamps.occlude(Math.min(a, b), y, zf - 0.25, Math.max(a, b), y + 4.4, zf + 0.25);
      }
    } else if (p.kind === 'stall') {
      chunk.add('stall', xform(x, y, z, p.yaw), p.seed);
      if (p.id === 'market/rim-stairs') {
        // the scene's stall: a neon blade over it for colour on the wet floor, and a lamp each side of the stairs' foot
        const bx = Math.sin(p.yaw), bz = Math.cos(p.yaw);
        look.sign(chunk, 'wonton', xform(x - bx * 1.2 + bz * 1.9, y + 4.3, z - bz * 1.2 - bx * 1.9, p.yaw), 2.6, { depth: 0.18 });
        const pole = new Geo();
        pole.hex(0x2f3233).surf(S.bareMetal);
        pole.cyl(0.05, 0.05, 5.7, 6, x - bx * 1.3 + bz * 1.9, y, z - bz * 1.3 - bx * 1.9, 'y', false);
        chunk.addGeo(pole);
      }
      const fx = Math.sin(p.yaw), fzz = Math.cos(p.yaw);
      for (const s of [-0.9, 0.5]) chunk.add('stool', xform(x + fx * 2.0 + fzz * s, y, z + fzz * 2.0 - fx * s), (p.seed + s) % 1);
    } else if (p.kind === 'bounty-wall') bountyWall(look, chunk, x, y, z, p.yaw);
    else if (p.kind === 'gate') {
      // a paifang: cinnabar columns on stone drums, two lintels, the board between them, a tiled roof, lanterns
      const g = new Geo(), sn = Math.sin(p.yaw), cs = Math.cos(p.yaw), half = w / 2 - 0.7;
      const W = (lx: number, lz: number): [number, number] => [x + cs * lx + sn * lz, z - sn * lx + cs * lz];
      g.at(x, y, z, p.yaw);
      for (const sx of [-1, 1]) {
        g.hex(0x8a8578).surf(S.stone);
        g.box(1.0, 0.7, 1.0, sx * half, 0.35, 0);
        g.hex(0xa3231a).surf(S.lacquer);
        g.box(0.62, hgt - 1.2, 0.62, sx * half, (hgt - 1.2) / 2 + 0.6, 0);
      }
      g.hex(0x7a1f16).surf(S.lacquer);
      g.box(w - 0.6, 0.5, 0.5, 0, hgt - 2.4, 0);
      g.box(w, 0.45, 0.56, 0, hgt - 1.1, 0);
      g.box(3.4, 1.0, 0.16, 0, hgt - 1.75, 0);
      g.hex(0x1f5a48).surf(S.roofTile);
      g.box(w + 1.2, 0.2, dep, 0, hgt - 0.6, 0);
      g.box(w * 0.5, 0.2, dep * 0.8, 0, hgt - 0.05, 0);
      g.hex(0xc9a23a).surf(S.gold);
      g.box(w + 0.6, 0.16, 0.24, 0, hgt - 0.42, 0);
      g.box(w * 0.46, 0.16, 0.24, 0, hgt + 0.13, 0);
      g.pop();
      chunk.addGeo(g);
      for (const face of [1, -1]) { const [sx2, sz2] = W(0, face * 0.1); look.sign(chunk, 'dragon-gate', xform(sx2, y + hgt - 1.75, sz2, face > 0 ? p.yaw : p.yaw + Math.PI), 0.86, { depth: 0.04, lamp: false }); }
      for (const lx of [-3.3, -1.9, 1.9, 3.3]) { const [qx, qz] = W(lx, 0); chunk.add('lantern', xform(qx, y + hgt - 3.35, qz), Math.abs(lx * 0.23) % 1); }
      for (const lz of [-3, 3]) { const [qx, qz] = W(0, lz); look.lamp({ x: qx, y: y + hgt - 2.2, z: qz, r: 1, g: 0.62, b: 0.3, power: 26, radius: 13 }); }
    }
    else if (p.kind === 'canopy') {
      // a covered road: cinnabar posts, steel ties, a pitched iron roof, lanterns under the ridge
      const g = new Geo(), n = Math.max(2, Math.round(dep / 5.5)), sn = Math.sin(p.yaw), cs = Math.cos(p.yaw);
      g.at(x, y, z, p.yaw);
      for (let i = 0; i <= n; i++) {
        const zz = -dep / 2 + (dep * i) / n;
        g.hex(0x7a1f16).surf(S.lacquer);
        for (const sx of [-1, 1]) g.box(0.3, hgt, 0.3, sx * (w / 2 - 0.2), hgt / 2, zz);
        g.hex(0x2a2c30).surf(S.bareMetal);
        g.box(w, 0.28, 0.28, 0, hgt, zz);
        g.box(0.18, 1.5, 0.18, 0, hgt + 0.75, zz);
        if (i < n) chunk.add('lantern', xform(x + sn * (zz + dep / n / 2), y + hgt - 0.75, z + cs * (zz + dep / n / 2)), (p.seed + i * 0.37) % 1);
      }
      g.hex(0x34443f).surf(S.paintedMetal);
      for (const sx of [-1, 1]) { g.at(sx * w / 4, hgt + 0.85, 0, 0, 0, sx * -0.3); g.box(w / 2 + 0.8, 0.08, dep + 0.6, 0, 0, 0); g.pop(); }
      g.pop();
      chunk.addGeo(g);
    }
    else if (p.kind === 'lamp-post') chunk.add('lamp.post', xform(x, y, z, p.yaw), p.seed);
    else if (p.kind === 'lamp') chunk.add('railing.lamp', xform(x, y, z, p.yaw), p.seed);
  }

  /** every part across the dressed cells as one draw each */
  private rebuild(): void {
    if (!this.batch) { this.batch = new KitBatch(this.look.kit); this.page.view.scene.add(this.batch.group); }
    this.batch.set([...this.cells.values()].map((c) => c.chunk).filter((c): c is KitChunk => c !== null));
    this.dirty = false;
  }

  /** the city's own meshes, as they stream in, take the night material; far shells stay out of the mirror */
  private reskin(): void {
    const scene = this.page.view.scene;
    for (const o of scene.children) {
      const m = o as THREE.Mesh;
      if (!m.isMesh || this.skinned.has(m) || !m.geometry?.getAttribute('tint')) continue;
      this.skinned.add(m);
      // a far shell is drawn through the merged copy below; a near cell is drawn as it is, but not in the mirror
      const near = m.castShadow;
      if (!near) { m.layers.set(UNSEEN); this.shells.push(m); } else { m.layers.set(LAYER_SMALL); this.blocks.push(m); }
      m.material = this.shell.material;
      // a near cell throws and takes the sun's real shadow; a far shell is drawn through its merged copy
      // (on the phone the far shadow alone carries the blocks: drawing them into the near one as well costs forty draws)
      m.castShadow = near && this.page.tier.name !== 'phone';
      m.receiveShadow = true;
    }
    // far shells, a hundred draws as they come, are joined into four by the quarter of the sky they stand in
    this.shells = this.shells.filter((m) => m.parent === scene);
    this.blocks = this.blocks.filter((m) => m.parent === scene);
    const sig = this.shells.filter((m) => m.visible).map((m) => m.id).join(',');
    if (sig === this.shellSig) return;
    this.shellSig = sig;
    for (const m of this.far) { scene.remove(m); m.geometry.dispose(); }
    this.far = [];
    const mid = this.focus.getCenter(new THREE.Vector3());
    for (let q = 0; q < 4; q++) {
      const part = this.shells.filter((m) => { const c = m.geometry.boundingSphere!.center; return m.visible && (c.x >= mid.x ? 1 : 0) + (c.z >= mid.z ? 2 : 0) === q; });
      if (!part.length) continue;
      const nv = part.reduce((a, m) => a + m.geometry.getAttribute('position').count, 0), ni = part.reduce((a, m) => a + m.geometry.index!.count, 0);
      const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), tint = new Uint8Array(nv * 4), idx = new Uint32Array(ni);
      let v = 0, i = 0;
      for (const m of part) {
        const g = m.geometry, n = g.getAttribute('position').count, ix = g.index!.array;
        pos.set(g.getAttribute('position').array as Float32Array, v * 3);
        nor.set(g.getAttribute('normal').array as Int8Array, v * 4);
        tint.set(g.getAttribute('tint').array as Uint8Array, v * 4);
        for (let k = 0; k < ix.length; k++) idx[i + k] = ix[k] + v;
        v += n; i += ix.length;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
      g.setAttribute('tint', new THREE.BufferAttribute(tint, 4, true));
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, this.shell.material);
      mesh.layers.set(LAYER_SMALL);
      mesh.receiveShadow = true;
      mesh.name = 'far-shells';
      this.skinned.add(mesh);
      scene.add(mesh);
      this.far.push(mesh);
    }
  }

  private farBlocks(): THREE.Mesh[] { return [...this.blocks.filter((m) => m.visible), ...this.far]; }

  /**
   * The light for the height the hero stands at, eased in: the sun, the sky's fill, the exposure and the
   * weather. Nothing here builds a shader: the sun's shadow is always on, and at night the sun is just dark.
   */
  light(y: number, ease: number): void {
    const { look, page } = this, day = look.day, phone = page.tier.name === 'phone';
    const want = this.dayHeld ?? dayAt(y);
    const k = (day.k.value as number) + (want - (day.k.value as number)) * ease;
    day.k.value = Math.abs(want - k) < 0.002 ? want : k;
    if (this.dayHeld !== null) day.band.value.set(this.dayHeld > 0.5 ? -1e5 : 1e6, this.dayHeld > 0.5 ? -1e5 + 1 : 1e6 + 1);
    day.ref.value = y;
    day.ground.value = this.mirrorY;
    // in full day the lamps are out, and the bake that follows the hero writes only the openness;
    // going down again they are lit and the window is baked afresh, a slab a frame
    const out = day.k.value > 0.985;
    if (out !== look.lamps.out) {
      look.lamps.out = out;
      // going down out of the day: the window is brought to the hero and baked whole, once
      if (!out && this.ready) { const L = look.lamps; L.move(CityDress.corner(this.heroAt, L.cell, new THREE.Vector3().subVectors(L.max, L.min))); L.bake(); }
    }
    const lerp = (a: number, b: number) => a + (b - a) * k;
    const s = day.sunDir.value as THREE.Vector3, sun = page.view.sun, fill = page.view.fill;
    page.view.sunFrom.set(s.x * 170, s.y * 170, s.z * 170);
    sun.color.setRGB(DAY.sunColor[0], DAY.sunColor[1], DAY.sunColor[2]);
    sun.intensity = DAY.sunPower * k;
    sun.shadow.autoUpdate = k > 0.001;
    fill.color.setRGB(lerp(0.5, DAY.sky[0]), lerp(0.66, DAY.sky[1]), lerp(1.0, DAY.sky[2]));
    fill.groundColor.setRGB(lerp(0.5, DAY.bounce[0]), lerp(0.33, DAY.bounce[1]), lerp(0.26, DAY.bounce[2]));
    fill.intensity = lerp(phone ? 0.16 : 0.1, DAY.skyPower);
    page.view.scene.environmentIntensity = lerp(look.envIntensity, 0.5);
    // no rain by day: the stone is wet from the shower that has passed
    const rain = page.view.scene.getObjectByName('rain'), splashes = page.view.scene.getObjectByName('splashes');
    if (rain) rain.visible = k < 0.5;
    if (splashes) splashes.visible = k < 0.5;
    if (look.post) {
      look.post.exposure.value = lerp(phone ? 1.18 : 1.06, 0.82);
      look.post.bloomNode.threshold.value = lerp(1.1, 1.9);
      look.post.vignette.value = lerp(0.32, 0.14);
    }
  }

  private pose(m: Mover, feet: { x: number; y: number; z: number }, shown: boolean): void {
    this.heroY = feet.y + 0.8;
    this.heroAt.set(feet.x, feet.y + 0.8, feet.z);
    const now = performance.now(), dt = this.last ? Math.min((now - this.last) / 1000, 0.1) : 0;
    this.last = now;
    this.body.update(dt, { pos: feet, facing: m.facing, vel: m.vel, grounded: m.grounded, mode: m.st, sprinting: m.sprinting, hookTarget: m.zip?.a ?? m.hook ?? null });
    if (this.lightCourier) this.look.lightActor(shown ? new THREE.Vector3(feet.x, feet.y, feet.z) : null, { power: 30 });
    this.walked(feet, m.grounded);
  }

  /** The hero stands here now. Whoever places the body (the game does it itself) says so each frame, or the dressing stays behind. */
  walked(feet: { x: number; y: number; z: number }, grounded: boolean): void {
    const now = performance.now();
    if (this.ready && now - this.followed > 200) { this.followed = now; this.follow({ x: feet.x, y: feet.y + 0.8, z: feet.z }, grounded); }
  }

  /** One frame, in place of the grey page's own. */
  frame(): void {
    const now = performance.now();
    if (now - this.checked > 300) { this.checked = now; this.reskin(); if (this.ready) this.work.reskin = Math.max(this.work.reskin, performance.now() - now); }
    if (this.dirty) { this.rebuild(); if (this.ready) this.work.rebuild = Math.max(this.work.rebuild, performance.now() - now); }
    // one slab of the lamp field a frame, and the District's light eased in
    // in full day the lamp field is not read at all: nothing is baked and the window stays where it was
    if (this.look.lamps.out) this.bakes.length = 0;
    const slab = this.bakes.shift();
    if (slab) { this.look.lamps.bake(slab); this.work.slab = Math.max(this.work.slab, this.look.lamps.bakeMs); }
    this.tone(0.03);
    this.light(this.heroY, 0.04);
    if (this.look.day.far(this.page.renderer, this.heroAt, this.farBlocks())) this.work.far = Math.max(this.work.far, this.look.day.farMs);
    if (this.spin) this.spin.rotation.y = (now - this.t0) * 0.00025;
    const info = this.page.renderer.info;
    info.autoReset = false;
    info.reset();
    this.look.frame((now - this.t0) / 1000);
    this.stats = { draws: info.render.drawCalls, tris: info.render.triangles };
  }

  /** What is dressed, for the report. */
  get count(): { cells: number; full: number; walls: number; slots: number; lamps: number } {
    const full = [...this.cells.values()].filter((c) => c.count);
    return { cells: this.cells.size, full: full.length, walls: full.reduce((a, c) => a + c.count!.walls, 0), slots: full.reduce((a, c) => a + c.count!.slots, 0), lamps: this.look.lamps.lamps.length };
  }
}

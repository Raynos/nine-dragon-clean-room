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
import { KitChunk as Chunk } from './kit';
import { dressWall, type WallSpec } from './facade';
import { bountyWall, slab, temple } from './sets';
import { Geo, S, V3 } from './geo';
import { makeShellMaterial, type Shell } from './shell';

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
    scene: THREE.Scene; camera: THREE.PerspectiveCamera; sun: THREE.DirectionalLight; fill: THREE.HemisphereLight;
    onRender: (() => void) | null;
    onPose: ((hero: Mover, feet: { x: number; y: number; z: number }, shown: boolean, k: number) => void) | null;
    setBody(body: THREE.Object3D | null): void;
  };
  tier: Tier;
  source: { load(id: CellId, stop: AbortSignal): Promise<{ dress: DressData }> };
  at: { x: number; y: number; z: number };
}

interface Dressed { chunk: KitChunk | null; own: THREE.Group; count: DressCount | null }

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
  private instanced: THREE.Group | null = null;
  theme: Theme = THEMES['dragon-gate-square'];
  district = 'dragon-gate-square';
  beacon: { at: THREE.Vector3; yaw: number } | null = null;
  face: Face | null = null;
  /** rectangles (x0, z0, x1, z1) whose walls and solids the kit leaves alone: a landmark's own body */
  bare: [number, number, number, number][] = [];
  /** street lamps of a place whose props carry none: one every 22 m of its paving */
  posts: [number, number][] = [];
  lanterns: [number, number, number][] = [];
  /** the West Market's sign, which turns */
  private spin: THREE.Group | null = null;
  /** false hands the key and the rim to a scene, which aims them itself with `look.actorLight` */
  lightCourier = true;
  /** draws and triangles of the last frame, every pass counted */
  stats = { draws: 0, tris: 0 };
  private dirty = true;
  private ready = false;
  private checked = 0;
  private last = 0;
  private readonly t0 = performance.now();
  private readonly skinned = new WeakSet<THREE.Object3D>();
  private shells: THREE.Mesh[] = [];
  private far: THREE.Mesh[] = [];
  private shellSig = '';

  private constructor(readonly look: Look, private page: CityPage, readonly focus: THREE.Box3, readonly y: number, private shell: Shell) {
    this.body = createBody({}, 1, page.tier.name === 'phone' ? 'heroPhone' : 'hero');
  }

  /** Dress the square's own cells, turn the grey day to the look's wet night, and take over the frame. */
  static async create(p: CityPage): Promise<CityDress> {
    const { scene, camera } = p.view, S64 = METRICS.cellSize;
    // the District the hero starts in, and the place of it they stand nearest: that is what gets dressed
    const mids = PLAN.districts.flatMap((d) => d.places.map((pl) => ({ d, pl, far: Math.hypot(pl.poly.reduce((a, v) => a + v[0], 0) / pl.poly.length - p.at.x, pl.poly.reduce((a, v) => a + v[1], 0) / pl.poly.length - p.at.z, (pl.y - p.at.y) * 2) })));
    const here = mids.sort((a, b) => a.far - b.far)[0], district = here.d, theme = THEMES[district.id] ?? THEMES['dragon-gate-square'];
    // started on a street, off every place: 26 m of it each way is dressed instead, at the height stood on
    const px = here.pl.poly.map((v) => v[0]), pz = here.pl.poly.map((v) => v[1]), gy = p.at.y - 0.8, R = 26;
    const onPlace = Math.abs(here.pl.y - gy) < 4 && p.at.x > Math.min(...px) - 8 && p.at.x < Math.max(...px) + 8 && p.at.z > Math.min(...pz) - 8 && p.at.z < Math.max(...pz) + 8;
    const sq: { y: number; poly: readonly (readonly [number, number])[] } = onPlace ? here.pl : { y: gy, poly: [[p.at.x - R, p.at.z - R], [p.at.x + R, p.at.z - R], [p.at.x + R, p.at.z + R], [p.at.x - R, p.at.z + R]] };
    const xs = sq.poly.map((v) => v[0]), zs = sq.poly.map((v) => v[1]);
    const focus = new THREE.Box3(new THREE.Vector3(Math.min(...xs), sq.y - 1, Math.min(...zs)), new THREE.Vector3(Math.max(...xs), sq.y + 3, Math.max(...zs)));
    // the square's own cells are dressed before the first frame, so their shaders are built with it
    const ids = new Set<CellId>();
    for (let x = focus.min.x; x <= focus.max.x + S64; x += S64) for (let z = focus.min.z; z <= focus.max.z + S64; z += S64) ids.add(cellOf(Math.min(x, focus.max.x), sq.y + 1, Math.min(z, focus.max.z)));
    const loaded = await Promise.all([...ids].map(async (id) => ({ id, cell: await p.source.load(id, new AbortController().signal) })));
    const sky = loaded.find((l) => l.id === cellOf(p.at.x, p.at.y, p.at.z))?.cell.dress.openings[0] ?? loaded[0].cell.dress.openings[0];
    const phone = p.tier.name === 'phone', pad = 14;
    // the grey page's own things (ride cars, gates, the rope) are drawn once, not again in the mirror
    for (const o of scene.children) if (!(o as any).isLight) o.traverse((x) => x.layers.set(LAYER_SMALL));
    const look = await createLook(p.renderer, scene, camera, p.tier, {
      fieldMin: new THREE.Vector3(focus.min.x - pad, sq.y - 6, focus.min.z - pad), fieldMax: new THREE.Vector3(focus.max.x + pad, sq.y + 38, focus.max.z + pad),
      fieldCell: phone ? 2 : 1.25, groundY: sq.y + 0.03,
      sky: sky ? { rect: [sky.rect[0], sky.rect[1], sky.rect[2], sky.rect[3]], top: sky.top } : undefined,
    });
    const shell = makeShellMaterial(look.ctx);
    // the District's own light and colour
    look.lamps.tint = theme.lamp;
    look.lamps.opening.color.value.setRGB(...theme.sky);
    look.lamps.opening.cityGlow.value.setRGB(...theme.city);
    look.air.density.value = theme.density;
    (shell.warm.value as THREE.Color).setRGB(...theme.warm);
    (shell.cool.value as THREE.Color).setRGB(...theme.cool);
    const b = district.landmark.beacon, mid = focus.getCenter(new THREE.Vector3());
    look.air.addGlow(b[0], b[1] - 4, b[2], theme.glow[0], theme.glow[1], theme.glow[2], 12);
    const dress = new CityDress(look, p, focus, sq.y, shell);
    dress.theme = theme;
    dress.district = district.id;
    dress.beacon = { at: new THREE.Vector3(b[0], b[1], b[2]), yaw: Math.atan2(mid.x - b[0], mid.z - b[2]) };
    if (theme.memory || theme.replaces) {
      const boxes = district.landmark.body.map((pr) => new THREE.Box3(
        new THREE.Vector3(Math.min(...pr.poly.map((v) => v[0])), pr.y0, Math.min(...pr.poly.map((v) => v[1]))),
        new THREE.Vector3(Math.max(...pr.poly.map((v) => v[0])), pr.y1, Math.max(...pr.poly.map((v) => v[1])))));
      const body = boxes.reduce((u, x) => u.union(x), boxes[0].clone()), c = body.getCenter(new THREE.Vector3()), sz = body.getSize(new THREE.Vector3());
      const thinX = sz.x < sz.z, nx = thinX ? Math.sign(mid.x - c.x) || 1 : 0, nz = thinX ? 0 : Math.sign(mid.z - c.z) || 1;
      dress.face = { at: new THREE.Vector3(c.x + (nx * sz.x) / 2, c.y, c.z + (nz * sz.z) / 2), yaw: Math.atan2(nx, nz), w: thinX ? sz.z : sz.x, h: sz.y, t: thinX ? sz.x : sz.z, body, boxes };
      dress.bare.push([body.min.x - 0.3, body.min.z - 0.3, body.max.x + 0.3, body.max.z + 0.3]);
      if (theme.replaces) {
        shell.hide.value.set(body.min.x - 0.2, body.min.z - 0.2, body.max.x + 0.2, body.max.z + 0.2);
        shell.hideY.value.set(body.min.y - 0.2, body.max.y + 0.2);
      }
      dress.landmark();
    }
    // street lamps: the square's are placed by hand; any other place gets one every 22 m of its paving
    if (!loaded.some((l) => l.cell.dress.props.some((q) => q.kind === 'lamp-post'))) {
      // a post stands only on level paving of that height with 3 m of it all round
      const level = loaded.flatMap((l) => l.cell.dress.floors ?? []).filter((f) => Math.abs(f.y - sq.y) < 0.1);
      const paved = (x: number, z: number) => level.some((f) => x > f.rect[0] && x < f.rect[2] && z > f.rect[1] && z < f.rect[3]);
      dress.posts = [];
      for (let x = focus.min.x + 7; x < focus.max.x; x += 22) for (let z = focus.min.z + 7; z < focus.max.z; z += 22) if (paved(x, z) && paved(x + 3, z) && paved(x - 3, z) && paved(x, z + 3) && paved(x, z - 3)) dress.posts.push([x, z]);
      // red lanterns down every stair of the District (Eighteen Steps is all stair)
      if (district.id === 'eighteen-steps') for (const st of district.streets) for (let k = 1; k < st.path.length; k++) {
        const a = st.path[k - 1], q = st.path[k], len = Math.hypot(q[0] - a[0], q[2] - a[2]), nx = -(q[2] - a[2]) / (len || 1), nz = (q[0] - a[0]) / (len || 1);
        for (let t = 1.5, n = 0; t < len; t += 3.2, n++) { const u = t / len, side = (n % 2 ? 1 : -1) * (st.width / 2 - 0.3); dress.lanterns.push([a[0] + (q[0] - a[0]) * u + nx * side, a[1] + (q[1] - a[1]) * u + 3.3, a[2] + (q[2] - a[2]) * u + nz * side]); }
      }
    }
    const temple = loaded.flatMap((l) => l.cell.dress.props).find((q) => q.kind === 'temple');
    if (temple) shell.hide.value.set(temple.at[0] - temple.size[0] / 2 - 0.6, temple.at[2] - temple.size[2] / 2 - 0.6, temple.at[0] + temple.size[0] / 2 + 0.6, temple.at[2] + temple.size[2] / 2 + 0.6);
    if (temple) shell.hideY.value.set(temple.at[1] + 0.05, temple.at[1] + temple.size[1] + 0.6);
    for (const { id, cell } of loaded) dress.build(id, cell.dress);
    look.air.setOpenGround(focus.min.x, focus.max.x, focus.min.z, focus.max.z, sq.y);
    const g: any = look.materials.ground;
    g.polygonOffset = true; g.polygonOffsetFactor = -2; g.polygonOffsetUnits = -2;

    // night: the grey page's sun and its shadow pass go; the look's lamps, sky and mist take over
    scene.fog = null;
    scene.background = null;
    p.view.sun.intensity = 0;
    p.view.sun.castShadow = false;
    p.view.fill.intensity = 0.02;
    dress.reskin();
    dress.rebuild();

    // the Courier in place of the capsule, with a key and a rim that follow
    p.view.setBody(dress.body.group);
    p.view.onPose = (m, feet, shown) => dress.pose(m, feet, shown);
    dress.body.update(0, { pos: p.at, facing: Math.PI, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move' });

    await look.finish(new THREE.Vector3(p.at.x, p.at.y + 2.2, p.at.z));
    dress.ready = true;
    p.view.onRender = () => dress.frame();
    (window as any).__dress = dress;
    return dress;
  }

  /** The stream's hook: a cell has come in. */
  add(id: CellId, data: unknown): void {
    if (this.cells.has(id)) return;
    this.build(id, (data as { dress: DressData }).dress);
    if (this.ready && this.cells.get(id)!.chunk) this.look.lamps.bake(this.reach(id));
  }

  /** The stream's hook: a cell has gone. */
  remove(id: CellId): void {
    const c = this.cells.get(id);
    if (!c) return;
    this.cells.delete(id);
    this.page.view.scene.remove(c.own);
    c.own.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    if (!c.chunk) return;
    this.look.lamps.drop(id);
    this.look.lamps.bake(this.reach(id));
    this.dirty = true;
  }

  /** the block of the lamp field a cell's lamps and walls can change */
  private reach(id: CellId): THREE.Box3 {
    const c = cellMid(id), h = METRICS.cellSize / 2 + 16;
    return new THREE.Box3(new THREE.Vector3(c.x - h, c.y - h, c.z - h), new THREE.Vector3(c.x + h, c.y + h, c.z + h));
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

  private build(id: CellId, d: DressData): void {
    const c = cellMid(id), h = METRICS.cellSize / 2, look = this.look, own = new THREE.Group();
    const box = new THREE.Box3(new THREE.Vector3(c.x - h, c.y - h, c.z - h), new THREE.Vector3(c.x + h, c.y + h, c.z + h));
    // only a cell the square lies in is dressed with the kit
    if (!box.intersectsBox(this.focus) || !d) { this.cells.set(id, { chunk: null, own, count: null }); return; }
    const chunk = look.kit.chunk();
    look.lamps.owner = id;
    // the focus is the whole square, so these are heights up its walls: the kit is not culled, and a phone pays for every
    // storey. Above `none` the wall is the grey mesh in the night shell, windows and all.
    // a set piece stands where its landmark's grey block is: that block's own walls and solid are not dressed
    for (const p of d.props) this.prop(chunk, p);
    const h4 = this.shell.hide.value as THREE.Vector4;
    const inside = (x: number, z: number) => (x > h4.x && x < h4.z && z > h4.y && z < h4.w) || this.bare.some((r) => x > r[0] && x < r[2] && z > r[1] && z < r[3]);
    const dd: DressData = {
      ...d,
      walls: d.walls.filter((w) => !inside(w.x + Math.cos(w.yaw) * w.width / 2, w.z - Math.sin(w.yaw) * w.width / 2)),
      solids: d.solids.filter((b) => !(inside(b[0], b[2]) && inside(b[3], b[5]))),
    };
    const count = dressCell(look, chunk, dd, this.focus, this.page.tier.name === 'phone' ? { bay: 13, small: 8, none: 27 } : { bay: 40, small: 24, none: 1e9 }, this.theme.signs);
    for (const [x, z] of this.posts) if (box.containsPoint(new THREE.Vector3(x, this.y + 1, z))) chunk.add('lamp.post', xform(x, this.y, z, (x * 0.37) % 3), Math.abs(x * 0.13) % 1);
    for (const [x, y, z] of this.lanterns) if (box.containsPoint(new THREE.Vector3(x, y, z))) chunk.add('lantern', xform(x, y, z), Math.abs(x * 0.31 + z * 0.17) % 1);
    look.lamps.owner = null;
    for (const m of [...chunk.buildStatics().children]) own.add(m);

    // wet ground on the square's own level, where the mirror plane is; other floors keep the shell's wet stone
    const pos: number[] = [], nor: number[] = [], idx: number[] = [];
    for (const f of d.floors ?? []) {
      if (Math.abs(f.y - this.y) > 0.06 || (f.kind !== 'place' && f.kind !== 'street')) continue;
      const [x0, z0, x1, z1] = f.rect, b = pos.length / 3, y = f.y + 0.03;
      pos.push(x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0);
      nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    if (idx.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setIndex(idx);
      const ground = new THREE.Mesh(g, look.materials.ground);
      ground.name = 'wet-ground';
      own.add(ground);
    }
    this.page.view.scene.add(own);
    this.cells.set(id, { chunk, own, count });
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
    else if (p.kind === 'lamp-post') chunk.add('lamp.post', xform(x, y, z, p.yaw), p.seed);
    else if (p.kind === 'lamp') chunk.add('railing.lamp', xform(x, y, z, p.yaw), p.seed);
  }

  /** every part across the dressed cells as one draw each */
  private rebuild(): void {
    const scene = this.page.view.scene;
    if (this.instanced) {
      scene.remove(this.instanced);
      for (const m of this.instanced.children) { (m as THREE.InstancedMesh).geometry.dispose(); (m as THREE.InstancedMesh).dispose(); }
    }
    const chunks = [...this.cells.values()].map((c) => c.chunk).filter((c): c is KitChunk => c !== null);
    this.instanced = Chunk.instanced(chunks);
    scene.add(this.instanced);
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
      if (!m.castShadow) { m.layers.set(UNSEEN); this.shells.push(m); } else m.layers.set(LAYER_SMALL);
      m.material = this.shell.material;
      m.castShadow = m.receiveShadow = false;
    }
    // far shells, a hundred draws as they come, are joined into four by the quarter of the sky they stand in
    this.shells = this.shells.filter((m) => m.parent === scene);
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
      mesh.name = 'far-shells';
      this.skinned.add(mesh);
      scene.add(mesh);
      this.far.push(mesh);
    }
  }

  private pose(m: Mover, feet: { x: number; y: number; z: number }, shown: boolean): void {
    const now = performance.now(), dt = this.last ? Math.min((now - this.last) / 1000, 0.1) : 0;
    this.last = now;
    this.body.update(dt, { pos: feet, facing: m.facing, vel: m.vel, grounded: m.grounded, mode: m.st, sprinting: m.sprinting, hookTarget: m.zip?.a ?? m.hook ?? null });
    if (this.lightCourier) this.look.lightActor(shown ? new THREE.Vector3(feet.x, feet.y, feet.z) : null, { power: 9 });
  }

  /** One frame, in place of the grey page's own. */
  frame(): void {
    const now = performance.now();
    if (now - this.checked > 300) { this.checked = now; this.reskin(); }
    if (this.dirty) this.rebuild();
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

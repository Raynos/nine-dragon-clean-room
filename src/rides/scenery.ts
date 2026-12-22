// What a train goes by (row K28), on plain test ground: rails, masts, beams, rock with a string of lamps, a street of kitchens,
// and a valley 214 m deep with towers in it. Nothing here is solid and nothing is the city's. All of it stands in the world; the
// page draws the train still and moves this past it (Frame), so `group` gets the inverse of the train's own place.
//
// Cost: the line is baked in pieces of 40 m, three draws each, about ten to twenty of them in the picture; the valley is two draws.
import * as THREE from 'three/webgpu';
import { attribute, cameraPosition, color, float, floor, fract, fwidth, hash, max, mix, mx_noise_float, normalLocal, positionLocal, sin, smoothstep, uniform, vec2, vec3, vec4 } from 'three/tsl';
import type { Vec } from '../core/hook';
import { along as rollOf } from './turn';
import { clamp, lerp, Rng, vnoise } from '../core/rng';
import { about, BEAM, CEILING, GAP, LINE, type Course } from './line';
import { blocks } from './clear';
import { cliffs, TrainValley, valleyBlocks } from './train-valley';
import { LAMPS, RAIL_SCANS, RailLight, type Surfaces } from './rail-skin';
import { plate, tunnel, type RockLamp } from './rail-tunnel';
import { Shape } from '../look/parts/shape';
import { clothMaterial, clothSheet, leafMaterial, leafSheet, type Leaves } from '../look/green/leaf-material';
import { kitchenProps } from '../look/catalogue/kitchen-line';
import { prints } from '../look/kit/prints';
import { paneMaterial, paneMesh, roomPictures } from '../look/parts/panes';
import { steamMesh } from '../look/parts/steam';
import { dirtPictures, scanMaterial } from '../look/scans/material';
import { awake, BAY, BAYS, bayAt, FACE, FAMILY, kitchens, LEVEL, PROPS, RoomLight } from './rail-kitchens';
import { Scans } from '../look/scans/scans';
import { CAR } from './train';

/** the cliffs: no windows in it */
const ROCK = 0x5f564c;
const PIECE = 40, ROOF = CAR.roof + CAR.rails;
export type Rgb = readonly [number, number, number];
export const rgb = (hex: number, k = 1): Rgb => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };

/** boxes and other small things, all in one mesh */
export class Bake {
  private readonly p: number[] = []; private readonly n: number[] = []; private readonly c: number[] = []; private readonly i: number[] = [];
  private static readonly unit = new THREE.BoxGeometry(1, 1, 1);
  private readonly v = new THREE.Vector3(); private readonly m = new THREE.Matrix4(); private readonly nm = new THREE.Matrix3();
  add(g: THREE.BufferGeometry, m: THREE.Matrix4, c: Rgb): void {
    const from = this.p.length / 3, p = g.attributes.position, n = g.attributes.normal, { v } = this; this.nm.getNormalMatrix(m);
    for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(n, k).applyMatrix3(this.nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(...c); }
    if (g.index) for (let k = 0; k < g.index.count; k++) this.i.push(from + g.index.getX(k)); else for (let k = 0; k < p.count; k++) this.i.push(from + k);
  }
  /** a box in a frame: its middle and its half sizes there */
  box(frame: THREE.Matrix4, x: number, y: number, z: number, hx: number, hy: number, hz: number, c: Rgb): void { this.add(Bake.unit, this.m.makeScale(hx * 2, hy * 2, hz * 2).setPosition(x, y, z).premultiply(frame), c); }
  quad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, hue: Rgb): void {
    const from = this.p.length / 3, n = b.clone().sub(a).cross(d.clone().sub(a)).normalize();
    for (const q of [a, b, c, d]) { this.p.push(q.x, q.y, q.z); this.n.push(n.x, n.y, n.z); this.c.push(...hue); }
    this.i.push(from, from + 1, from + 2, from, from + 2, from + 3);
  }
  /** a skin over rows of points, each as long as the last, smooth from one to the next */
  sheet(rows: THREE.Vector3[][], shade: (row: number, k: number) => number, hue: Rgb): void {
    const from = this.p.length / 3, w = rows[0].length, a = new THREE.Vector3(), b = new THREE.Vector3();
    rows.forEach((row, i) => row.forEach((q, k) => { const up = rows[Math.min(i + 1, rows.length - 1)][k], dn = rows[Math.max(i - 1, 0)][k], l = row[Math.max(k - 1, 0)], r = row[Math.min(k + 1, w - 1)]; a.copy(r).sub(l).cross(b.copy(up).sub(dn)).normalize(); this.p.push(q.x, q.y, q.z); this.n.push(a.x, a.y, a.z); const c = shade(i, k); this.c.push(hue[0] * c, hue[1] * c, hue[2] * c); }));
    for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < w - 1; k++) { const o = from + i * w + k; this.i.push(o, o + 1, o + w + 1, o, o + w + 1, o + w); }
  }
  get empty(): boolean { return this.i.length === 0; }
  geometry(): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}

/** How it is out there: one of these for every part of the ride, and what is between two of them on the way */
export interface Air { high: number; low: number; fog: number; near: number; far: number; sky: number; ground: number; hemi: number; sun: number; bright: number; /** the sun reaches down to here (m) */ line: number; lit: number }
export const AIR: Record<'night' | 'before' | 'gold' | 'full' | 'rock' | 'black', Air> = {
  before: { high: 0x33475f, low: 0xa3abb8, fog: 0x76869a, near: 14, far: 330, sky: 0xaabcd6, ground: 0x424856, hemi: 1.75, sun: 0xffb27a, bright: 0, line: 330, lit: 1 },
  gold: { high: 0x4c74a8, low: 0xf2b777, fog: 0xa88f7c, near: 60, far: 760, sky: 0xa9bfe0, ground: 0x4a3a34, hemi: 1.15, sun: 0xffb056, bright: 4.2, line: 196, lit: 0.55 },
  full: { high: 0x3f86d0, low: 0xdde6e6, fog: 0xb6c6cc, near: 110, far: 1100, sky: 0xc4dcf4, ground: 0x7a6a58, hemi: 1.7, sun: 0xfff0d2, bright: 4.6, line: -40, lit: 0.08 },
  rock: { high: 0x000000, low: 0x05060a, fog: 0x06070a, near: 14, far: 120, sky: 0x4a5a78, ground: 0x2a221c, hemi: 0.42, sun: 0xffffff, bright: 0, line: 330, lit: 1 },
  night: { high: 0x03050b, low: 0x0c1220, fog: 0x070a12, near: 20, far: 520, sky: 0x4a6088, ground: 0x10131a, hemi: 0.95, sun: 0xffffff, bright: 0, line: 330, lit: 0.12 },
  black: { high: 0x000000, low: 0x000000, fog: 0x000000, near: 6, far: 46, sky: 0x3a4c70, ground: 0x050506, hemi: 0.24, sun: 0xffffff, bright: 0, line: 330, lit: 0 },
};
export const SUN = new THREE.Vector3(0.78, 0.42, 0.46).normalize();

interface Window { s: number; side: 1 | -1; at: THREE.Matrix4; crossing: number; row: number; open: boolean; shut: number; family: boolean }
/** the light of an `Air`, for what is not lit by the scene's own lamps */
export const airUniforms = () => ({ high: uniform(new THREE.Color()), low: uniform(new THREE.Color()), sun: uniform(new THREE.Color()), sky: uniform(new THREE.Color()), ground: uniform(new THREE.Color()), line: uniform(0), lit: uniform(0), hemi: uniform(1), glow: uniform(1), t: uniform(0) });
export type AirUniforms = ReturnType<typeof airUniforms>;
/** stone with windows in it, for boxes in one mesh: `hue` is each one's colour, and 1 for a house, 0 for rock */
export function houses(u: AirUniforms): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial(), y = positionLocal.y, n = normalLocal.normalize(), hued = attribute('hue', 'vec4') as unknown as ReturnType<typeof vec4>, tint = hued.xyz, house = hued.w;
  // storeys and bays, by where it is: windows that are lit in the dark and glass by day
  const across = mix(positionLocal.x, positionLocal.z, smoothstep(0.4, 0.6, n.x.abs())), cell = vec2(across.div(2.4), y.div(3.1)), fine = smoothstep(0.75, 0.2, max(fwidth(cell.x), fwidth(cell.y))), in_ = fract(cell), id = floor(cell);
  const pane = smoothstep(0.24, 0.29, in_.x).mul(smoothstep(0.76, 0.71, in_.x)).mul(smoothstep(0.3, 0.35, in_.y)).mul(smoothstep(0.82, 0.77, in_.y)).mul(smoothstep(0.5, 0.3, n.y.abs())).mul(house);
  const r = hash(id.x.mul(37.7).add(id.y.mul(911.3)).add(positionLocal.z.mul(0.02).floor().mul(71))), lit = smoothstep(0.86, 0.87, r);
  const light = u.sky.mul(u.hemi).mul(n.y.mul(0.3).add(0.5)).add(u.ground.mul(0.25)), sun = u.sun.mul(max(n.dot(vec3(SUN.x, SUN.y, SUN.z)), 0)).mul(smoothstep(u.line.sub(5), u.line.add(12), y)).mul(0.42);
  // (the deeper, the less of the sky there is)
  const deep = mix(float(0.35), float(1), smoothstep(-20, 210, y));
  const stone = tint.mul(light.mul(deep).add(sun)).mul(mx_noise_float(positionLocal.mul(0.09)).mul(0.22).add(1)).mul(mix(mx_noise_float(positionLocal.mul(vec3(0.05, 0.42, 0.05))).mul(0.4).add(mx_noise_float(positionLocal.mul(0.35)).mul(0.35)).add(0.95), float(1), house));
  // (far off, where a window is less than a dot, there is the mean of them: or they would swim as he goes by)
  const lamp = color(0xffa552).mul(u.lit).mul(1.15);
  m.colorNode = mix(stone.mul(house.mul(0.16).oneMinus()).add(lamp.mul(house).mul(0.022)), mix(stone, stone.mul(0.42).add(lamp.mul(lit).mul(fract(r.mul(97)).mul(0.8).add(0.3))), pane), fine);
  return m;
}
export function skyDome(u: AirUniforms): THREE.Mesh {
  const dome = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false, depthWrite: false }), d = positionLocal.sub(cameraPosition.mul(0)).normalize(), up = smoothstep(-0.04, 0.55, d.y);
  dome.colorNode = mix(u.low, u.high, up).add(u.sun.mul(max(d.dot(vec3(SUN.x, SUN.y, SUN.z)), 0).pow(220)).mul(2.4));
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1300, 24, 14), dome);
  return sky;
}

/** the metre of the line where one of the valley's boxes stands in the way of the train or of the lens (clear.ts), or null */
export function across(c: Course, o: ReturnType<typeof valleyBlocks>[number]): number | null {
  const cos = Math.abs(Math.cos(o.yaw ?? 0)), sin = Math.abs(Math.sin(o.yaw ?? 0)), over = c.stretches.filter((q) => q.crossing === 1), y = over.map((q) => [c.points[q.from].y, c.points[q.to].y]).flat();
  if (Math.abs(o.z) - sin * o.hx - cos * o.hz > 7 || o.y + o.hy < Math.min(...y) - 3 || o.y - o.hy > Math.max(...y) + 10) return null; return blocks(c, o, over[0].from, over[over.length - 1].to);
}

const ART = import.meta.glob('../screens/art/food-*.webp', { query: '?url', import: 'default', eager: true }) as Record<string, string>;

export class Scenery {
  readonly group = new THREE.Group();
  /** the lamps in the rock: where the light should be */
  readonly lamps: RockLamp[] = [];
  /** what falls on all that is drawn in scanned surfaces */
  readonly shine = new RailLight();
  readonly windows: Window[] = [];
  private readonly pieces: { from: number; to: number; group: THREE.Group }[] = [];
  private readonly shutters: THREE.InstancedMesh;
  private readonly rng = new Rng('six-ten');
  private readonly u = airUniforms();
  readonly air: Air = { ...AIR.rock };
  private readonly solid: THREE.MeshStandardNodeMaterial; private readonly rock: THREE.MeshStandardNodeMaterial; private readonly glow: THREE.MeshBasicNodeMaterial;

  constructor(readonly course: Course) {
    const tint = attribute('color', 'vec3') as unknown as ReturnType<typeof vec3>, grain = mx_noise_float(positionLocal.mul(1.7)).mul(0.16).add(mx_noise_float(positionLocal.mul(11)).mul(0.1)).add(0.95);
    this.solid = new THREE.MeshStandardNodeMaterial({ roughness: 0.78, metalness: 0.05 }); this.solid.colorNode = tint.mul(grain);
    this.rock = new THREE.MeshStandardNodeMaterial({ roughness: 0.92, metalness: 0, color: 0x2a2622 });
    this.glow = new THREE.MeshBasicNodeMaterial({ fog: true }); this.glow.colorNode = tint.mul(this.u.glow);
    if (course.power) this.homes = this.flats();
    this.line();
    this.shutters = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 1, 1), new THREE.MeshStandardNodeMaterial({ color: 0x59707a, roughness: 0.6, metalness: 0.4 }), Math.max(1, this.windows.length)); this.shutters.frustumCulled = false; this.shutters.castShadow = false; this.shutters.receiveShadow = true;
    this.shutters.name = 'shutter'; this.group.add(this.shutters); this.shut(0, 0, true);
    this.valley();
  }

  // ---------------------------------------------------------------- along the line
  /** the frame of the rails so far along: x to its left, z ahead, leaning as the train leans. (The line is where a coach's floor goes, and its rails are under that) */
  at(s: number): THREE.Matrix4 {
    const { points } = this.course, i = clamp(s, 1, points.length - 2), k = Math.floor(i), a = points[k - 1], b = points[k + 1], p = points[k], q = points[k + 1], u = i - k;
    const r = rollOf(b.x - a.x, b.y - a.y, b.z - a.z, this.course.bank(i));
    return new THREE.Matrix4().compose(new THREE.Vector3(lerp(p.x, q.x, u), lerp(p.y, q.y, u), lerp(p.z, q.z, u)), new THREE.Quaternion(r.x, r.y, r.z, r.w), new THREE.Vector3(1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(0, -CAR.rails, 0));
  }
  /** what waits for its scanned surfaces */
  private readonly dressed: THREE.Mesh[] = [];
  /** Puts the scanned surfaces on: before the first picture. Without it all is grey, which is enough for a check that only asks where things are */
  async dress(renderer: THREE.WebGPURenderer, phone = false, own?: Surfaces, /** the picture of the plate in the terminus, 4 wide by 1 high */ sign?: string): Promise<Surfaces> {
    const s = own ?? { scans: await Scans.load(renderer, RAIL_SCANS, phone), dirt: await dirtPictures() }; if (own) await own.scans.add(RAIL_SCANS);
    const skin = this.shine.skin(s); for (const m of this.dressed) m.material = skin; if (this.homes) await this.furnish(this.homes, s);
    await this.out.dress(this.course.power).catch((e: unknown) => { console.warn('the valley keeps its plain houses:', e); });
    if (this.course.power && sign) { const { s: far, at } = plate(this.course), hung = await prints([{ url: sign, at: [0, 0, 0], wide: 2.6, tall: 0.65, turn: -90 }]); hung.material = this.shine.wear(hung.material as THREE.MeshStandardNodeMaterial); hung.geometry.applyMatrix4(this.at(far).multiply(new THREE.Matrix4().makeTranslation(...at))); hung.name = 'the plate of the terminus'; this.group.add(hung); }
    return s;
  }
  private line(): void {
    const { course } = this, end = course.points.length - 1;
    for (let from = 0; from < end; from += PIECE) {
      const to = Math.min(end, from + PIECE), solid = new Bake(), rock = new Shape(), glow = new Bake();
      this.rails(solid, from, to);
      const here = about(course, (from + to) / 2).stretch.sort;
      // (a piece may begin in the rock and end in the open: each metre is what it is)
      tunnel(rock, course, (s) => this.at(s), from, to, this.lamps); this.masts(solid, glow, from, to); if (course.power) this.bays(from, to); else this.kitchens(solid, glow, from, to);
      for (const b of course.beams) if (b.s >= from && b.s < to) this.beam(solid, glow, b.s, b.gantry);
      const group = new THREE.Group();
      for (const [name, bake, mat, shadow] of [['built', solid, this.solid, here !== 'rock'], ['lit', glow, this.glow, false]] as const) if (!bake.empty) { const mesh = new THREE.Mesh(bake.geometry(), mat); mesh.name = `${name}, metres ${from} to ${to}`; mesh.receiveShadow = mat !== this.glow; mesh.castShadow = shadow; group.add(mesh); }
      if (rock.triangles) { const mesh = new THREE.Mesh(rock.build(), this.rock); mesh.name = `rock, metres ${from} to ${to}`; this.dressed.push(mesh); group.add(mesh); }
      this.group.add(group); this.pieces.push({ from, to, group });
    }
  }
  private rails(b: Bake, from: number, to: number): void {
    const iron = rgb(0x6d6862), wood = rgb(0x4a3b2c), deck = rgb(0x54504a);
    for (let s = from; s < to; s += 2) { const m = this.at(s + 1); for (const x of [-0.72, 0.72]) b.box(m, x, -0.07, 0, 0.035, 0.07, 1.03, iron); if (about(this.course, s).stretch.sort !== 'rock') { for (const x of [-1.5, 1.5]) b.box(m, x, -0.62, 0, 0.16, 0.42, 1.03, deck); } else b.box(m, 0, -0.42, 0, 2.6, 0.18, 1.06, rgb(0x2b2825)); }
    for (let s = from; s < to; s += 0.8) b.box(this.at(s), 0, -0.2, 0, 1.45, 0.07, 0.13, wood);
    // the walk beside it, its posts and its rail: near enough to him to run together
    for (let s = from; s < to; s += 2.5) if (about(this.course, s).stretch.sort === 'open') { const m = this.at(s); for (const x of [-1, 1]) { b.box(m, x * 2.75, 0.35, 0, 0.03, 0.62, 0.03, iron); b.box(this.at(s + 1.25), x * 2.75, 0.95, 0, 0.025, 0.025, 1.27, iron); } b.box(this.at(s + 1.25), 2.3, -0.24, 0, 0.42, 0.03, 1.2, deck); }
  }
  private masts(b: Bake, glow: Bake, from: number, to: number): void {
    const steel = rgb(0x3f4a48), wire = rgb(0x1c1e20);
    for (let s = Math.ceil(from / 14) * 14; s < to; s += 14) {
      if (about(this.course, s).stretch.sort !== 'open') continue;
      const m = this.at(s), side = (s / 14) % 2 ? 1 : -1;
      // (the arm is over the lens's space: lower, the lens went through it)
      b.box(m, side * 5.9, 3.5, 0, 0.11, 5.8, 0.11, steel); b.box(m, side * 3.95, 9.15, 0, 1.95, 0.05, 0.05, steel);
      glow.box(m, side * 2.0, 9.06, 0, 0.07, 0.035, 0.07, rgb(0xffc98a, 2));
    }
    // wires, hung from mast to mast, and at both ends from the wall there: straight pieces from one point of the curve to the next, so that nothing steps or stops in the air
    for (const c of this.course.stretches) if (c.sort === 'open') for (const side of [1, -1]) {
      const posts = [c.from]; for (let s = Math.ceil(c.from / 14) * 14; s < c.to; s += 14) if (((s / 14) % 2 ? 1 : -1) === side && s > c.from + 3 && s < c.to - 3) posts.push(s); posts.push(c.to);
      for (let i = 0; i < posts.length - 1; i++) { const [a, z] = [posts[i], posts[i + 1]]; if (a < from || a >= to) continue; const n = Math.max(3, Math.round((z - a) / 3.5)), low = 0.9 * ((z - a) / 28) ** 2;
        for (const y of [5.6, 6.3]) { const p = Array.from({ length: n + 1 }, (_, k) => { const u = k / n; return new THREE.Vector3(side * 5.75, y - low * (1 - (2 * u - 1) ** 2), 0).applyMatrix4(this.at(a + u * (z - a))); });
          for (let k = 0; k < n; k++) { const mid = p[k].clone().add(p[k + 1]).multiplyScalar(0.5), m = new THREE.Matrix4().lookAt(p[k + 1], p[k], new THREE.Vector3(0, 1, 0)).setPosition(mid); b.box(m, 0, 0, 0, 0.012, 0.012, p[k].distanceTo(p[k + 1]) / 2 + 0.01, wire); } } }
    }
  }
  /** The beam: it is what the ride is about, so it is painted, and it has two lamps on it */
  private beam(b: Bake, glow: Bake, s: number, gantry: boolean): void {
    const m = this.at(s), y = ROOF + (BEAM.low + BEAM.high) / 2, hy = (BEAM.high - BEAM.low) / 2, red = rgb(gantry ? 0x2c3236 : 0x8e2f22), pale = rgb(0xd8cdb2), n = 17, half = Math.min(BEAM.half, CAR.hx + about(this.course, s).left + 0.12);
    if (half === BEAM.half) for (const x of [-1, 1]) { b.box(m, x * (BEAM.half - 0.12), (y - 1.5) / 2, 0, 0.15, (y + 1.5) / 2, 0.17, red); b.box(m, x * (BEAM.half - 0.12), 0.1, -0.7, 0.07, 1, 0.07, red); }
    for (let i = 0; i < n; i++) b.box(m, half * ((2 * i + 1) / n - 1), y, 0, half / n + 0.002, hy, BEAM.thick / 2, i % 2 ? pale : red);
    for (const x of [-1.5, 1.5]) for (const z of [-1, 1]) glow.box(m, x, y - hy - 0.05, z * 0.12, 0.09, 0.05, 0.06, rgb(0xffa84a, 3.4));
    if (!gantry) return;
    // the signal: two heads over it and a blade of steel under it, like an axe
    for (const x of [-1.1, 1.1]) { b.box(m, x, y + 1, 0, 0.26, 0.72, 0.2, rgb(0x15181a)); for (const z of [-1, 1]) { glow.box(m, x, y + 1.32, z * 0.21, 0.15, 0.15, 0.015, rgb(0xff3322, 5)); glow.box(m, x, y + 0.75, z * 0.21, 0.13, 0.13, 0.015, rgb(0x0c3a28, 1)); } }
    b.box(m, 0, y + 1.85, 0, BEAM.half, 0.07, 0.6, rgb(0x2c3236)); for (const x of [-1, 1]) b.box(m, x * (BEAM.half - 0.12), y + 1, 0, 0.12, 1, 0.12, rgb(0x2c3236));
  }

  // ---------------------------------------------------------------- the flats
  private kitchens(b: Bake, glow: Bake, from: number, to: number): void {
    const { course, rng } = this, BAY = 3.4;
    for (let n = Math.ceil(from / BAY); n * BAY < to; n++) {
      const s = n * BAY, here = about(course, s).stretch; if (here.sort !== 'flats' || s < here.from + 1 || s > here.to - 1) continue;
      const m = this.at(s), crossing = here.crossing ?? 1, x0 = CAR.hx + GAP.flats, dark = !course.power, asleep = !dark && crossing === 1, top = ROOF + CEILING.flats, mid = Math.abs(s - (here.from + here.to) / 2) < BAY / 2;
      b.box(m, 0, top + 0.2, 0, x0 + 3, 0.2, BAY / 2 + 0.01, rgb(0x6b645a));
      if (n % 2) b.box(m, 0, top - 0.3, 0, x0, 0.12, 0.12, rgb(0x5a4a3c)); if (n % 5 === 0) { b.box(m, 0, top - 0.55, 0.5, x0, 0.06, 0.06, rgb(0x77603e)); for (let k = -2; k <= 2; k++) if (rng.next() > 0.3) b.box(m, k * 0.95, top - 1.05, 0.5, 0.36, 0.48, 0.015, rgb([0x9b3b2e, 0x2f5d73, 0xd8cfb8, 0xb98a3a, 0x496b4a][Math.floor(rng.next() * 5)])); }
      for (const side of [1, -1] as const) for (let row = -1; row <= 1; row++) {
        const y = ROOF + 1.35 + row * 3, family = row === 0 && side === 1 && mid, wall = rgb([0x8f8577, 0x7d8a86, 0x96806a, 0x86807c][Math.abs((n * 7 + row * 3 + side) % 4)], 0.9), WX = 1.12, WY = 0.82, x = side * (x0 + 0.1);
        b.box(m, x, y - WY - 0.34, 0, 0.1, 0.34, BAY / 2, wall); b.box(m, x, y + WY + 0.34, 0, 0.1, 0.34, BAY / 2, wall);
        for (const z of [-1, 1]) b.box(m, x, y, z * (WX + (BAY / 2 - WX) / 2), 0.1, WY, (BAY / 2 - WX) / 2, wall);
        b.box(m, side * (x0 + 0.04), y - WY, 0, 0.13, 0.04, WX + 0.08, rgb(0x3e4644));
        // the room behind it: warm where somebody is up
        const on = dark ? false : asleep ? rng.next() < 0.12 : family || rng.next() < 0.86, k = on ? (crossing === 3 ? 0.62 : 1) : 0.045, cool = rng.next() < 0.22, warm: Rgb = cool ? [0.55 * k, 0.75 * k, 0.72 * k] : [1.15 * k, 0.7 * k, 0.32 * k], deep = 2.4, X = (d: number): number => side * (x0 + 0.2 + d);
        const shade = (q: number): Rgb => [warm[0] * q, warm[1] * q, warm[2] * q];
        glow.box(m, X(deep), y, 0, 0.03, 1.4, BAY / 2 - 0.06, shade(0.62)); glow.box(m, X(deep / 2), y - 1.12, 0, deep / 2, 0.03, BAY / 2 - 0.06, shade(0.3)); glow.box(m, X(deep / 2), y + 1.14, 0, deep / 2, 0.03, BAY / 2 - 0.06, shade(0.5));
        for (const z of [-1, 1]) glow.box(m, X(deep / 2), y, z * (BAY / 2 - 0.08), deep / 2, 1.15, 0.03, shade(0.46));
        if (on) glow.box(m, X(1), y + 0.82, 0.1, 0.16, 0.07, 0.16, [warm[0] * 5, warm[1] * 5, warm[2] * 4]);
        // a stove, a shelf of jars, a table, a pan
        glow.box(m, X(deep - 0.35), y - 0.72, -0.6, 0.3, 0.42, 0.55, shade(0.22)); glow.box(m, X(deep - 0.2), y + 0.42, 0.2, 0.14, 0.02, 1.05, shade(0.2));
        for (let j = 0; j < 6; j++) glow.box(m, X(deep - 0.2), y + 0.55, -0.7 + j * 0.34, 0.07, 0.07 + 0.05 * rng.next(), 0.07, shade(0.15 + 0.75 * rng.next()));
        glow.box(m, X(0.85), y - 0.52, 0.35, 0.36, 0.025, 0.55, shade(0.34));
        if (dark && row === 0 && side === 1 && n % 3 === 0) this.lamps.push({ s, at: new THREE.Vector3(x0 - 0.35, y - 0.3, 0).applyMatrix4(m), k: 0.16 });
        if (family) this.family(glow, m, X, y, crossing, k); else if (on && row === 0 && rng.next() < 0.45) this.person(glow, m, X(1.35), y, -0.5 + rng.next(), 0.96, shade(0.2), shade(0.7), side);
        if (dark && row >= -1 && rng.next() < 0.7) { const z = -0.7 + rng.next() * 1.4; glow.box(m, X(-0.1), y - WY + 0.09, z, 0.025, 0.07, 0.025, rgb(0xd8cba8, 0.5)); glow.box(m, X(-0.1), y - WY + 0.2, z, 0.022, 0.045, 0.022, rgb(0xffb04a, 6)); glow.box(m, X(0.4), y - 0.1, z, 0.02, 0.5, 0.5, rgb(0x7a4414, 0.35)); this.person(glow, m, X(0.32), y - 0.1, z + 0.1, 0.95, rgb(0x24180e, 0.5), rgb(0xb8733c, 0.55), side); }
        if (row === 0) this.windows.push({ s, side, crossing, row, at: new THREE.Matrix4().makeTranslation(side * (x0 - 0.03), y, 0).premultiply(m), open: !asleep, shut: asleep && !on ? 1 : 0, family });
        if (row !== 0 && n % 3 === 0) b.box(m, side * (x0 + 0.12), y - 1.12, 0.9, 0.2, 0.22, 0.36, rgb(0x9a9c98));
      }
    }
  }
  // ---------------------------------------------------------------- the flats with somebody in them (rail-kitchens.ts)
  private homes: ReturnType<Scenery['flats']> | null = null; private readonly rooms = new RoomLight(); private readonly blown: Leaves[] = []; private steam: { value: number } | null = null;
  /** The same bays are passed on every crossing: what is a window and what a lamp, for each time by its own metre of the line */
  private bays(from: number, to: number): void {
    for (const c of this.course.stretches) {
      if (c.sort !== 'flats' || c.to < from || c.from > to) continue; const x0 = this.course.points[Math.round(c.from)].x, crossing = c.crossing!, way = c.way!;
      for (let i = 0; i < BAYS; i++) { const s = c.from + Math.abs(bayAt(i) - x0); if (s < from || s >= to) continue;
        for (const world of [1, -1] as const) { const side = (-world * way) as 1 | -1, family = i === FAMILY.bay && world === FAMILY.side, asleep = crossing === 1, on = awake(crossing, i, world), down = !on && (asleep || (crossing === 3 && !this.homes?.k.folk.has(`${i} ${world}`))); this.windows.push({ s, side, crossing, row: 0, at: new THREE.Matrix4().makeTranslation(side * (FACE - 0.03), LEVEL, 0).premultiply(this.at(s)), open: !asleep && !down, shut: down ? 1 : 0, family }); }
        if (i % 3 === 1) this.lamps.push({ s, at: new THREE.Vector3(0, ROOF + CEILING.flats - 0.4, 0).applyMatrix4(this.at(s)), k: 0.55, hue: 0xffd9a0 }); }
    }
  }
  private flats() {
    const k = kitchens(), group = new THREE.Group(), put = (g: THREE.BufferGeometry, name: string): THREE.Mesh => { const m = new THREE.Mesh(g, this.rock); m.name = name; m.frustumCulled = false; group.add(m); return m; };
    const all = { k, group, walls: put(k.walls, 'kitchens: walls'), rooms: put(k.rooms, 'kitchens: rooms'), family: k.family.map((g) => put(g, 'kitchens: family')) }; this.group.add(group); return all;
  }
  private async furnish({ k, group, walls, rooms, family }: NonNullable<Scenery['homes']>, s: Surfaces): Promise<void> {
    const { shine } = this, [things, pictures, leaf, cloth, signs] = await Promise.all([kitchenProps(PROPS), s.rooms ?? roomPictures(), leafSheet(), clothSheet(), prints(k.signs.map((q) => ({ ...q, url: ART[`../screens/art/${q.id}.webp`] })))]);
    // (under the slab the sky comes in only at its open end)
    const open = mix(float(0.42), float(1), smoothstep(-16, 1, positionLocal.x.sub(LINE.flats))), kit = scanMaterial(s.scans, s.dirt, shine.now), room = shine.wear(kit, { rooms: (c, own, n) => this.rooms.lit(c, own, n) });
    walls.material = shine.wear(kit, { open }); rooms.material = room; for (const f of family) f.material = room;
    const add = (g: THREE.BufferGeometry, m: THREE.Material, name: string): THREE.Mesh => { const q = new THREE.Mesh(g, m); q.name = name; q.frustumCulled = false; group.add(q); return q; }, leaves = leafMaterial(leaf), wash = clothMaterial(cloth); this.blown.push(leaves, wash);
    add(paneMesh(k.panes), shine.wear(paneMaterial(pictures, s.dirt.noise, shine.now), { open }), 'kitchens: panes'); add(k.cloth.build(), shine.wear(wash.material, { open }), 'kitchens: washing'); add(k.plants.build(), shine.wear(leaves.material, { open }), 'kitchens: plants');
    add(things.inside, shine.wear(things.material, { rooms: (c, own, n) => this.rooms.lit(c, own, n) }), 'kitchens: things in the rooms'); add(things.outside, shine.wear(things.material, { open }), 'kitchens: things on the walls');
    signs.material = shine.wear(signs.material as THREE.MeshStandardNodeMaterial, { open: open.mul(1.5) }); signs.name = 'kitchens: signs'; signs.frustumCulled = false; group.add(signs);
    const { mesh, time } = steamMesh(k.steam, [], s.dirt.noise, () => (shine.sky as ReturnType<typeof vec3>).mul(0.5).add(vec3(0.1, 0.075, 0.05))); this.steam = time; mesh.name = 'kitchens: steam'; group.add(mesh);
    // (what rolls down is ribbed: a box as high as it's drawn, its picture as high as a window)
    const slat = new Shape(); slat.box([-0.025, -0.5, -0.5], [0.025, 0.5, 0.5], { scan: 'metal-shutter', tint: [1.1, 1.15, 1.1], grime: 0.8 }); const g = slat.build(), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.3, uv.getY(i) * 1.68); this.shutters.geometry = g; this.shutters.material = walls.material;
  }
  /** who is up, and whether any of it is drawn */
  private live(dt: number, s: number, crossing: number): void {
    const h = this.homes; if (!h) return; this.rooms.set(Math.min(3, Math.max(1, crossing))); h.family[0].visible = crossing < 3; h.family[1].visible = crossing >= 3;
    h.group.visible = this.course.stretches.some((c) => c.sort !== 'rock' && s > c.from - 60 && s < c.to + 60); this.shutters.visible = h.group.visible;
    this.gone += dt; if (this.steam) this.steam.value = this.gone; const { stretch } = about(this.course, s), near = stretch.sort === 'flats', t = this.gone; for (const l of this.blown) l.wind({ now: { wind: near ? 5 : 1.5, from: (stretch.way ?? 1) > 0 ? 0 : Math.PI }, gust: 1, time: t } as Parameters<Leaves['wind']>[0]);
  }
  private gone = 0; private passed = 0;
  private static readonly head = new THREE.SphereGeometry(1, 12, 9);
  private static readonly body = new THREE.CapsuleGeometry(1, 1, 4, 12);
  /** somebody at home: a head, a neck, shoulders and an arm, for half a second */
  private person(b: Bake, m: THREE.Matrix4, x: number, y: number, z: number, tall: number, cloth: Rgb, skin: Rgb, side: number, arm = 0): void {
    const put = (g: THREE.BufferGeometry, X: number, Y: number, Z: number, sx: number, sy: number, sz: number, c: Rgb, tilt = 0): void => { b.add(g, new THREE.Matrix4().compose(new THREE.Vector3(x + X, y - 0.95 + Y * tall, z + Z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, 0)), new THREE.Vector3(sx, sy, sz)).premultiply(m), c); };
    const { head, body } = Scenery, hair: Rgb = [skin[0] * 0.08, skin[1] * 0.08, skin[2] * 0.1];
    put(body, 0, 0.88, 0, 0.13 * tall, 0.2 * tall, 0.2 * tall, cloth); put(body, 0, 1.2, 0, 0.05, 0.05, 0.05, skin); put(head, 0, 1.4, 0, 0.1, 0.125, 0.09, skin); put(head, side * 0.02, 1.44, 0, 0.108, 0.115, 0.1, hair);
    for (const e of [-1, 1]) put(body, -side * 0.06, 0.95 + (e > 0 ? arm * 0.3 : 0), e * 0.23 * tall, 0.045, 0.13, 0.045, cloth, e > 0 ? arm * 2 : 0);
    if (arm) put(head, -side * 0.1, 1.42, 0.36, 0.045, 0.06, 0.045, skin);
  }
  /** the one window that stays open: a child at breakfast. Later the three of them stand at it */
  private family(b: Bake, m: THREE.Matrix4, X: (d: number) => number, y: number, crossing: number, k: number): void {
    const side = Math.sign(X(1)), skin: Rgb = [0.95 * k, 0.6 * k, 0.4 * k], last = crossing === 3;
    this.person(b, m, X(last ? 0.35 : 0.75), y - (last ? 0.12 : 0.2), 0.3, 0.72, [0.85 * k, 0.16 * k, 0.1 * k], skin, side, last ? 1 : 0);
    if (!last) { b.box(m, X(0.62), y - 0.46, 0.3, 0.09, 0.04, 0.09, [0.95 * k, 0.92 * k, 0.8 * k]); this.person(b, m, X(1.7), y, -0.55, 0.97, [0.2 * k, 0.36 * k, 0.42 * k], skin, side); return; }
    this.person(b, m, X(0.6), y, -0.22, 0.98, [0.2 * k, 0.36 * k, 0.42 * k], skin, side); this.person(b, m, X(0.7), y, 0.85, 1.02, [0.42 * k, 0.4 * k, 0.34 * k], skin, side);
  }
  /** Shutters. On the second time over they slam ahead of him, one after another; one stays open. Gives those that slammed in this picture */
  shut(s: number, dt: number, all = false): Window[] {
    const slam: Window[] = [], m = new THREE.Matrix4();
    // (the same windows are passed each time over: only those of the time that is nearest are there, or the first night's shutters would hang before the third's breakfast)
    let now = 1, best = Infinity; for (const c of this.course.stretches) if (c.sort === 'flats') { const d = Math.max(c.from - s, s - c.to); if (d < best) { best = d; now = c.crossing!; } } if (now !== this.passed) { this.passed = now; all = true; }
    this.windows.forEach((w, i) => {
      if (!all && Math.abs(w.s - s) > 120) return;
      if (w.crossing === 2 && !w.family && this.course.power && w.open && w.s - s < 17 + (w.side > 0 ? 0 : 2.4)) { w.open = false; if (w.s > s) slam.push(w); }
      if (!w.open && w.shut < 1) w.shut = Math.min(1, w.shut + dt / 0.11);
      const there = w.crossing === now, h = lerp(0.1, 1.68, w.shut); this.shutters.setMatrixAt(i, (there ? m.makeScale(1, h, 2.3) : m.makeScale(1e-3, 1e-3, 1e-3)).setPosition(0, 0.84 - h / 2, 0).premultiply(w.at));
    });
    this.shutters.instanceMatrix.needsUpdate = true;
    return slam;
  }

  // ---------------------------------------------------------------- the valley (train-valley.ts)
  private valley(): void {
    const over = this.course.stretches.filter((c) => c.crossing === 1), rails = (s: number): number => this.course.points[Math.round(s)].y - CAR.rails, b = new Shape();
    // (on the way down with no power the line lies lower than the city has it: what stands across it there is left out. Of the other line tests/rides/scenery.test.ts knows that nothing does)
    const list = valleyBlocks().filter((o) => this.course.power || across(this.course, o) === null);
    this.out = new TrainValley(list, SUN, this.course.power ? undefined : (x, y, z, half, high) => across(this.course, { x, y, z, hx: half, hy: high, hz: half } as Parameters<typeof across>[1]) === null); this.group.add(this.out.group);
    const faces = cliffs(b, { west: rails(over[over.length - 1].to), east: rails(over[0].from) }); const rock = new THREE.Mesh(b.build(), this.out.stone); rock.name = 'cliffs'; this.group.add(rock);
    // the lanterns at the turns of the stairs up the cliffs, and of those who climb them before there is any light
    const mat = new THREE.Matrix4(), { lanterns, way } = this.out.grow(faces), ball = new THREE.SphereGeometry(0.3, 6, 5), glow = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(4, 2.3, 0.8) });
    this.hung = new THREE.InstancedMesh(ball, glow, lanterns.length); lanterns.forEach(([x, y, z], i) => this.hung!.setMatrixAt(i, mat.makeScale(0.6, 0.6, 0.6).setPosition(x, y, z))); this.hung.frustumCulled = false; this.hung.name = 'lanterns'; this.group.add(this.hung);
    const people = new THREE.InstancedMesh(ball, glow, Math.ceil(way.length / 2)); for (let i = 0; i < way.length; i += 2) people.setMatrixAt(i / 2, mat.makeTranslation(...way[i]));
    people.frustumCulled = false; people.name = 'stairs'; people.visible = !this.course.power; this.group.add(people);
  }
  private out!: TrainValley; private hung: THREE.InstancedMesh | null = null;
  /** which hour it is (train-valley.ts): at night on a dead train; else one crossing after the other, and it changes deep in the rock, where nobody sees it */
  private hour(s: number): number {
    if (!this.course.power) return 0; const here = about(this.course, s).stretch; if (here.crossing) return here.crossing;
    const next = this.course.stretches.find((c) => c.crossing && c.from > s)?.crossing, was = [...this.course.stretches].reverse().find((c) => c.crossing && c.to <= s); return was && (s - was.to < 90 || !next) ? was.crossing! : next ?? 1;
  }

  // ---------------------------------------------------------------- every picture
  private readonly eyes = new THREE.Matrix4();
  /** `s` where he is, `eye` the lens as the page draws it (`group.matrix` is set before); the air goes over to another in about so many seconds */
  update(dt: number, s: number, want: Air, secs: number, eye?: Vec): void {
    const { air, u } = this, k = secs <= 0 ? 1 : 1 - Math.exp((-3 * dt) / secs), a = new THREE.Color(), b = new THREE.Color();
    for (const key of Object.keys(want) as (keyof Air)[]) air[key] = ['high', 'low', 'fog', 'sky', 'ground', 'sun'].includes(key) ? a.setHex(air[key]).lerp(b.setHex(want[key]), Math.max(k, 0.02)).getHex() : air[key] + (want[key] - air[key]) * k;
    u.high.value.setHex(air.high); u.low.value.setHex(air.low); u.sky.value.setHex(air.sky); u.ground.value.setHex(air.ground); u.sun.value.setHex(air.sun).multiplyScalar(air.bright); u.line.value = air.line; u.lit.value = air.lit; u.hemi.value = air.hemi; u.t.value += dt;
    const hour = this.hour(s); this.out.at(hour); if (this.hung) this.hung.visible = hour < 2.5; this.live(dt, s, hour);
    const { shine } = this, inverse = this.eyes.copy(this.group.matrix).invert(); shine.eye.value.set(eye?.x ?? 0, eye?.y ?? 0, eye?.z ?? 0).applyMatrix4(inverse); this.out.look(shine.eye.value); shine.way.value.copy(SUN);
    shine.sky.value.setHex(air.sky).multiplyScalar(air.hemi * 0.32); shine.ground.value.setHex(air.ground).multiplyScalar(air.hemi * 0.32); shine.sun.value.setHex(air.sun).multiplyScalar(air.bright * 0.32);
    // (those far ahead count for less, so that none of them comes on at once)
    shine.set(this.lamps.filter((l) => l.s > s - 40 && l.s < s + 110).sort((p, q) => Math.abs(p.s - s - 25) - Math.abs(q.s - s - 25)).slice(0, LAMPS).map((l) => ({ at: l.at, hue: l.hue, k: l.k * 26 * clamp((66 - Math.abs(l.s - s - 25)) / 16, 0, 1) })));
    const inside = about(this.course, s).stretch.sort === 'rock';
    for (const p of this.pieces) p.group.visible = p.to > s - (inside ? 200 : 330) && p.from < s + (inside ? 240 : 430);
  }
  /** the lamps nearest to there along the line, nearest first */
  near(s: number, n: number): { at: THREE.Vector3; k: number }[] { return this.lamps.filter((l) => Math.abs(l.s - s) < 60).sort((a, b) => Math.abs(a.s - s) - Math.abs(b.s - s)).slice(0, n); }
  where(p: Vec): THREE.Vector3 { return new THREE.Vector3(p.x, p.y, p.z).applyMatrix4(this.group.matrix); }
}

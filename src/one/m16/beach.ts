// The room behind the steel door (missions/m16-m20.md, M16, step 5): sand, water that moves, a painted sky with one painted gull and a low line of hills, and a
// lamp as big as a house on four black chains. `Day` is its light: 0 is the noon it has had since it was built, 1 is the first night.
//
// Metres, y up. The door he comes in by is at +z, the water at -z, and the lamp hangs behind the hills over the far wall.
import * as THREE from 'three/webgpu';
import { positionLocal, uniform, mix, smoothstep } from 'three/tsl';
import type { BuildPlace, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import { Set4 } from '../../look/hall/build';
import { P, type Paint } from '../../look/hall/paints';
import { plate } from './signs';
import { V } from './talk';

const mark = (x: number, z: number, facing = Math.PI): Mark => ({ at: V(x, 0.05, z), facing });
export const ROOM = {
  hx: 23, z0: -36, z1: 24, high: 26, /** where the water begins, and how far in he may go */ shore: -5, wade: -8, /** the fallen door on the sand */ sheet: { x: 0, z: 18.4 }, plates: V(3.5, 0, 22.6), wheel: V(7.6, 0, -3.2), chair: V(-6.4, 0, -3), tse: V(2.4, 0, 1.4),
  /** the lamp: how large, how high at noon and when it is out, and where */ sun: { r: 3.1, noon: 17.5, down: -4.4, z: -34 },
} as const;
export const WHEEL = 'the iron wheel', PRINTS = 'one line of footprints', FILM = 'the film on the sky', DAY = 'the day of that room';
type Rgb = readonly [number, number, number];
/** what the light is at so much of the way down: the lamp itself, the sky low and high, how strong it falls, and how much is everywhere */
const TIMES: readonly { k: number; sun: Rgb; low: Rgb; high: Rgb; light: Rgb; falls: number; fill: number }[] = [
  { k: 0, sun: [14, 13, 10], low: [1.5, 1.75, 1.75], high: [0.3, 0.8, 1.45], light: [1, 0.93, 0.78], falls: 8.5, fill: 2.6 },
  { k: 0.4, sun: [8, 6.2, 2.6], low: [1.5, 1.1, 0.55], high: [0.3, 0.55, 0.9], light: [1, 0.76, 0.42], falls: 6, fill: 1.5 },
  { k: 0.7, sun: [6.5, 2.7, 0.6], low: [1.9, 0.66, 0.14], high: [0.34, 0.2, 0.52], light: [1, 0.5, 0.17], falls: 5.2, fill: 0.85 },
  { k: 0.92, sun: [3, 0.5, 0.1], low: [1.35, 0.2, 0.06], high: [0.13, 0.06, 0.26], light: [1, 0.24, 0.08], falls: 2.4, fill: 0.42 },
  { k: 1, sun: [0.03, 0.02, 0.02], low: [0.012, 0.014, 0.024], high: [0.005, 0.007, 0.016], light: [0.5, 0.6, 1], falls: 0, fill: 0.075 },
];
/** between two of them */
export function timeAt(k: number): (typeof TIMES)[number] { const q = Math.min(1, Math.max(0, k)), i = Math.max(1, TIMES.findIndex((t) => t.k >= q)), a = TIMES[i - 1]!, b = TIMES[i]!, f = (q - a.k) / (b.k - a.k), n = (x: number, y: number): number => x + (y - x) * f, c = (x: Rgb, y: Rgb): Rgb => [n(x[0], y[0]), n(x[1], y[1]), n(x[2], y[2])]; return { k: q, sun: c(a.sun, b.sun), low: c(a.low, b.low), high: c(a.high, b.high), light: c(a.light, b.light), falls: n(a.falls, b.falls), fill: n(a.fill, b.fill) }; }

export class Day {
  readonly group = new THREE.Group(); private k_ = -1; private t = 0;
  private readonly low = uniform(new THREE.Color()); private readonly high = uniform(new THREE.Color()); private readonly dim = uniform(1);
  private readonly lamp: THREE.Mesh; private readonly chains: THREE.Mesh[] = []; private readonly sun = new THREE.DirectionalLight(0xffffff, 0); private readonly fill = new THREE.HemisphereLight(0xffffff, 0xd8b98a, 0); private readonly water: THREE.Mesh; private readonly at0: Float32Array; private readonly hills: THREE.MeshBasicNodeMaterial; private readonly wheel = new THREE.Group();
  /** `city`: it lies in the city, where nobody adds a light: what it would shine with is told by `lit` */
  constructor(city = false) {
    const { hx, z0, z1, high, shore, sun, wheel } = ROOM, add = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.frustumCulled = false; this.group.add(o); return o; };
    // the painted sky: one box round everything, its colour only by its height
    const sky = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false }); sky.colorNode = mix(this.low, this.high, smoothstep(-0.42, 0.42, positionLocal.y.div(high))); add(new THREE.BoxGeometry(hx * 2, high, z1 - z0), sky, 0, high / 2 - 0.4, (z0 + z1) / 2);
    this.hills = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }); const line = new THREE.Shape(); line.moveTo(-hx, -1); for (let i = 0; i <= 44; i++) { const x = -hx + i * (hx / 22); line.lineTo(x, 1.3 + 1.5 * Math.sin(i * 0.31 + 1) ** 2 + 0.9 * Math.sin(i * 0.83) ** 2 + 0.25 * hash2(i, 5)); } line.lineTo(hx, -1); add(new THREE.ShapeGeometry(line), this.hills, 0, -0.1, -30.6); /* (and on along both walls, lower and lower, to where the sand begins) */ for (const side of [-1, 1]) { const low = new THREE.Shape(), long = shore + 30.6; low.moveTo(0, -1); for (let i = 0; i <= 24; i++) { const k = i / 24, first = 1.3 + 1.5 * Math.sin((side < 0 ? 0 : 44) * 0.31 + 1) ** 2 + 0.9 * Math.sin((side < 0 ? 0 : 44) * 0.83) ** 2; low.lineTo(k * long, (first + 0.8 * Math.sin(i * 0.7) * k) * (1 - k * k) - 0.1); } low.lineTo(long, -1); const o = add(new THREE.ShapeGeometry(low), this.hills, side * (hx - 0.12), -0.1, -30.6); o.rotation.y = -Math.PI / 2; }
    const gull = new THREE.Shape(); gull.moveTo(-1.5, 0.35); gull.quadraticCurveTo(-0.7, 0.75, 0, 0); gull.quadraticCurveTo(0.7, 0.75, 1.5, 0.35); gull.quadraticCurveTo(0.7, 0.42, 0, -0.22); gull.quadraticCurveTo(-0.7, 0.42, -1.5, 0.35); const white = new THREE.MeshBasicNodeMaterial({ fog: false }); white.colorNode = mix(this.low, uniform(new THREE.Color(1, 1, 1)), 0.55).mul(this.dim); add(new THREE.ShapeGeometry(gull, 8), white, -9, 15, z0 + 0.3);
    this.lamp = add(new THREE.SphereGeometry(sun.r, 40, 26), new THREE.MeshBasicNodeMaterial({ fog: false }), 0, sun.noon, sun.z); const iron = new THREE.MeshStandardNodeMaterial({ color: 0x0c0c0e, roughness: 0.6, metalness: 0.6 }); /* (a crown of iron on top, where the chains hold it: a lamp, however like a sun it goes down) */ const crown = new THREE.Mesh(new THREE.CylinderGeometry(sun.r * 0.3, sun.r * 0.52, sun.r * 0.24, 32), iron); crown.position.y = sun.r * 0.94; this.lamp.add(crown); for (let i = 0; i < 4; i++) this.chains.push(add(new THREE.CylinderGeometry(0.075, 0.075, 1, 7).translate(0, -0.5, 0), iron, (i % 2 ? 1 : -1) * 2.1, high - 0.5, sun.z + (i < 2 ? -0.9 : 0.9)));
    const { sun: light, fill } = this; light.castShadow = true; light.shadow.mapSize.set(2048, 2048); Object.assign(light.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 90 }); light.shadow.bias = -0.0006; light.shadow.normalBias = 0.05; light.target.position.set(0, 0, 6); if (!city) this.group.add(light, light.target, fill);
    const g = new THREE.PlaneGeometry(hx * 2, shore + 1.4 - z0, 56, 40).rotateX(-Math.PI / 2); this.water = add(g, new THREE.MeshStandardNodeMaterial({ color: 0x1d7f9c, roughness: 0.16, metalness: 0.1, transparent: true, opacity: 0.93 }), 0, -0.1, (shore + 1.4 + z0) / 2); this.water.receiveShadow = true; this.at0 = Float32Array.from(g.attributes.position!.array as Float32Array);
    // the wheel: a post with a red grip that nobody has ever worn
    const red = new THREE.MeshStandardNodeMaterial({ color: 0xb01812, roughness: 0.3 }), put = (o: THREE.BufferGeometry, m: THREE.Material): void => { const q = new THREE.Mesh(o, m); q.castShadow = true; this.wheel.add(q); }; put(new THREE.TorusGeometry(0.52, 0.045, 10, 34), red); for (let i = 0; i < 3; i++) put(new THREE.CylinderGeometry(0.028, 0.028, 1.02, 8).rotateZ((i * Math.PI) / 3), iron); put(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 14).rotateX(Math.PI / 2), iron); this.wheel.position.set(wheel.x, 1.16, wheel.z); this.wheel.name = WHEEL; this.group.add(this.wheel);
    this.group.name = DAY; this.group.userData.day = this; this.at(0);
  }
  get k(): number { return this.k_; }
  /** where the lamp hangs */ get hangs(): Vec { const { noon, down, z } = ROOM.sun; return V(0, noon + (down - noon) * this.k_, z); }
  at(k: number): void {
    if (Math.abs(k - this.k_) < 1e-5) return; this.k_ = Math.min(1, Math.max(0, k)); const t = timeAt(this.k_), { y, z } = this.hangs, c = (o: THREE.Color, v: Rgb): void => { o.setRGB(v[0], v[1], v[2]); }; this.lamp.position.y = y; for (const o of this.chains) o.scale.y = Math.max(0.1, ROOM.high - 0.5 - y - ROOM.sun.r * 0.7); this.wheel.rotation.z = -this.k_ * Math.PI * 10;
    c((this.lamp.material as THREE.MeshBasicNodeMaterial).color, t.sun); c(this.low.value, t.low); c(this.high.value, t.high); c(this.hills.color, [t.low[0] * 0.42, t.low[1] * 0.42, t.low[2] * 0.5]); this.dim.value = 1 - 0.9 * Math.max(0, (this.k_ - 0.9) / 0.1);
    c(this.sun.color, t.light); this.sun.intensity = t.falls; this.sun.position.set(0, Math.max(1.6, y), z); c(this.fill.color, t.high); this.fill.color.lerp(new THREE.Color(1, 0.96, 0.88), 0.7 - 0.25 * this.k_); this.fill.intensity = t.fill;
  }
  /** the light of that room now: how strong the lamp falls and in which colour, and what comes from the painted sky and back from the sand */
  get lit(): { colour: Rgb; falls: number; sky: Rgb; ground: Rgb } { const { sun, fill } = this, k = fill.intensity, c = (o: THREE.Color, m: number): Rgb => [o.r * m, o.g * m, o.b * m]; return { colour: c(sun.color, 1), falls: sun.intensity, sky: c(fill.color, k), ground: c(fill.groundColor, k) }; }
  draw(dt: number): void { this.t += dt; const { t } = this, p = this.water.geometry.attributes.position as THREE.BufferAttribute, a = p.array as Float32Array; for (let i = 0; i < p.count; i++) { const x = this.at0[i * 3]!, z = this.at0[i * 3 + 2]!; a[i * 3 + 1] = 0.05 * Math.sin(z * 1.1 + t * 1.3) + 0.025 * Math.sin(x * 0.9 + z * 0.5 + t * 1.9); a[i * 3 + 2] = z + 0.35 * Math.sin(t * 0.55) * (z > 12 ? 1 : 0); } p.needsUpdate = true; this.water.geometry.computeVertexNormals(); }
}

/** what stands still in there */
export function still(s: Set4): void {
  const { shape } = s, { hx, z0, z1, high, shore, wade, chair, plates, wheel, sheet } = ROOM, SAND: Paint = { scan: 'plain', tint: [0.86, 0.78, 0.62], wet: 0 }, WET: Paint = { scan: 'plain', tint: [0.6, 0.5, 0.36], wet: 0.55 }, WHITE: Paint = { scan: 'plain', tint: [0.86, 0.85, 0.8] }, IRON: Paint = { ...P.iron, tint: [0.24, 0.24, 0.26] };
  s.box(-hx, hx, -1, 0, shore, z1, SAND, { ghost: true }); s.floor(-hx, hx, 0, shore, z1 + 4, SAND, 1, { unseen: true }); s.floor(-hx, hx, -0.3, wade, shore, WET, 0.6); shape.box([-hx, -1.6, z0], [hx, -1.2, wade], WET); shape.box([-hx, -0.01, shore], [hx, 0.006, shore + 1.1], WET);
  // unseen walls, and one he can wade as far as; the wall with the hole he came in by is cast and painted like the sky
  for (const [a, b, c, d] of [[-hx - 1, -hx, z0, z1 + 4], [hx, hx + 1, z0, z1 + 4], [-hx, hx, wade - 0.6, wade]] as const) s.box(a, b, -1, 6, c, d, IRON, { unseen: true, clear: true }); for (const k of [-1, 1]) s.box(Math.min(k * 1.7, k * hx), Math.max(k * 1.7, k * hx), 0, high, z1 - 0.3, z1, { scan: 'plain', tint: [0.62, 0.66, 0.7] }); s.box(-1.7, 1.7, 3.3, high, z1 - 0.3, z1, { scan: 'plain', tint: [0.62, 0.66, 0.7] }); s.box(-1.7, 1.7, 0, 3.3, z1 + 3, z1 + 3.4, P.dark);
  // the steel sheet lies where it fell
  shape.at([sheet.x, 0.02, sheet.z], 4, () => { shape.box([-1.69, 0, -1.65], [1.69, 0.09, 1.65], { scan: 'metal-sheet', tint: [0.4, 0.42, 0.45], wet: 0.2, grime: 0.6 }, { bevel: 0.02 }); for (let i = -1; i < 2; i++) shape.box([-1.6, 0.09, i * 0.95 - 0.05], [1.6, 0.14, i * 0.95 + 0.05], IRON); });
  // forty beds in rows, on each a folded towel with a family's name on it
  const DYE: readonly (readonly [number, number, number])[] = [[0.78, 0.2, 0.14], [0.1, 0.36, 0.56], [0.9, 0.66, 0.16], [0.16, 0.5, 0.4], [0.85, 0.82, 0.76]]; let n = 0; for (let row = 0; row < 5; row++) for (let i = 0; i < 8; i++) { const x = (i < 4 ? -1 : 1) * (3 + (i % 4) * 2.9), z = 2.6 + row * 2.9, c = DYE[n % DYE.length]!; n++;
    shape.at([x, 0, z], 180, () => { for (const k of [-0.33, 0.33]) shape.box([k - 0.03, 0.28, -0.95], [k + 0.03, 0.34, 0.75], WHITE, { bevel: 0.01 }); for (const [a, b] of [[-0.85, -0.33], [-0.85, 0.33], [0.65, -0.33], [0.65, 0.33]] as const) shape.box([b - 0.025, 0, a - 0.025], [b + 0.025, 0.3, a + 0.025], WHITE); for (let k = 0; k < 8; k++) shape.box([-0.31, 0.33, -0.9 + k * 0.2], [0.31, 0.35, -0.74 + k * 0.2], WHITE); shape.box([-0.25, 0.35, -0.72], [0.25, 0.46, -0.32], { scan: 'plain', tint: c }, { bevel: 0.03 }); shape.box([-0.16, 0.46, -0.6], [0.16, 0.463, -0.44], WHITE); for (let k = 0; k < 3; k++) shape.box([-0.1 + k * 0.08, 0.463, -0.56], [-0.05 + k * 0.08, 0.465, -0.48], P.black); });
    s.box(x - 0.36, x + 0.36, 0, 0.42, z - 0.8, z + 0.95, WHITE, { unseen: true, clear: true }); }
  // his chair by the water, with a company jacket over its back
  shape.at([chair.x, 0, chair.z], 180, () => { for (const [x, z] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]] as const) shape.tube([[x * 1.25, 0, z * 1.25], [x, 1.5, z]], 0.04, WHITE, 8); shape.box([-0.42, 1.46, -0.42], [0.42, 1.52, 0.42], WHITE); shape.box([-0.42, 1.52, -0.45], [0.42, 2.3, -0.39], WHITE); shape.box([-0.36, 1.7, -0.5], [0.36, 2.34, -0.36], { scan: 'plain', tint: [0.1, 0.4, 0.42] }, { bevel: 0.05 }); for (const y of [0.45, 0.9]) shape.box([-0.47, y, 0.42], [0.47, y + 0.05, 0.47], WHITE); }); s.box(chair.x - 0.5, chair.x + 0.5, 0, 1.5, chair.z - 0.5, chair.z + 0.5, WHITE, { unseen: true, clear: true });
  // the cable comes in over the door, and runs along the roof to the lamp; the four chains run to the one wheel at the edge of the water
  shape.tube([[0.9, 5.5, z1 + 0.2], [0.9, 5.5, z1 - 0.6], [0.7, 18, z1 - 0.8], [0.5, high - 1.2, z1 - 3], [0, high - 1.2, ROOM.sun.z + 1], [0, high - 3, ROOM.sun.z]], 0.17, P.black, 10); for (let i = 0; i < 4; i++) { const x = (i % 2 ? 1 : -1) * 2.1, z = ROOM.sun.z + (i < 2 ? -0.9 : 0.9); shape.tube([[x, high - 0.6, z], [wheel.x + 0.05 * i, high - 0.6, wheel.z], [wheel.x + 0.05 * i - 0.07, 1.3, wheel.z + 0.2]], 0.017, P.black, 6); }
  s.box(wheel.x - 0.1, wheel.x + 0.1, 0, 1.2, wheel.z + 0.12, wheel.z + 0.3, IRON); shape.box([wheel.x - 0.35, 0, wheel.z], [wheel.x + 0.35, 0.06, wheel.z + 0.5], IRON);
  // the switch: two words, and the stump of a handle
  shape.box([plates.x - 0.32, 0.72, z1 - 0.42], [plates.x + 0.32, 1.12, z1 - 0.3], IRON, { bevel: 0.03 }); shape.box([plates.x - 0.05, 0.9, z1 - 0.47], [plates.x + 0.05, 0.96, z1 - 0.42], P.brass);
}
/** what is no shape: the light and the water, the sand, the plates by the door, her feet, the film */
export function things(city = false): THREE.Object3D[] {
  const { hx, z0, z1, shore, plates, sheet } = ROOM;
  // low swells in the sand, and what feet and a rake have left of it: nobody has walked here
  const sand = new THREE.PlaneGeometry(hx * 2, z1 - shore - 1, 200, 124).rotateX(-Math.PI / 2).translate(0, 0, (z1 + shore + 1) / 2), at = sand.attributes.position as THREE.BufferAttribute, tone = new Float32Array(at.count * 3); for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i), bend = 0.9 * Math.sin(x * 0.31 + 0.7 * Math.sin(z * 0.23)) + 0.35 * Math.sin(x * 0.83 + z * 0.4), far = Math.min(1, (z - shore - 1) / 1.6), y = far * (0.012 + 0.016 * (0.5 + 0.5 * Math.sin(z * 4.6 + bend * 2.6)) * (0.45 + 0.55 * Math.sin(x * 0.17 + z * 0.29) ** 2) + 0.02 * (0.5 + 0.5 * Math.sin(x * 0.5 + 1.3) * Math.sin(z * 0.41)) + 0.005 * hash2(i, 8)), k = 0.93 + 0.12 * hash2(i, 9); at.setY(i, y + 0.004); tone.set([0.9 * k, 0.79 * k, 0.6 * k], i * 3);
  } sand.setAttribute('color', new THREE.BufferAttribute(tone, 3)); sand.computeVertexNormals(); const grains = new THREE.Mesh(sand, new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 1 })); grains.receiveShadow = true; grains.frustumCulled = false;
  const all: THREE.Object3D[] = [new Day(city).group, grains], hang = (ids: readonly string[], w: number, h: number, x: number, y: number, o: Parameters<typeof plate>[3] = {}): void => { const p = plate(ids, w, h, { ground: '#b08a3c', ink: '#241a0c', ...o }); p.position.set(x, y, z1 - 0.32); p.rotation.y = Math.PI; all.push(p); };
  hang(['engine-4', 'this-room-only'], 0.95, 0.6, plates.x, 1.98); for (const [i, no] of ['2', '7', '9'].entries()) hang([], 0.27, 0.3, plates.x + 0.33 - i * 0.33, 1.48, { own: [no] }); for (const [id, x] of [['room', 0.17], ['city', -0.17]] as const) { const p = plate([id], 0.28, 0.09, { ground: '#d9d4c4' }); p.position.set(plates.x + x, 1.05, z1 - 0.43); p.rotation.y = Math.PI; all.push(p); }
  // the line of her feet, out over the fallen door: not there until she has gone
  const prints = new THREE.Group(), print = new THREE.MeshStandardNodeMaterial({ color: 0x6d5f49, roughness: 1 }); for (let i = 0; i < 26; i++) { const k = i / 25, m = new THREE.Mesh(new THREE.CircleGeometry(0.11, 14).scale(0.6, 1.35, 1).rotateX(-Math.PI / 2), print), side = i % 2 ? 0.1 : -0.1; m.position.set(2.6 - 2.6 * k + side, Math.abs(1 + 21 * k - sheet.z) < 1.7 ? 0.17 : 0.062, 1 + 21 * k); prints.add(m); } prints.name = PRINTS; prints.visible = false; all.push(prints);
  // the hole he came in by: outside it is evening (the painted sky goes behind it too)
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.3), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(0.012, 0.016, 0.03), fog: false })); hole.position.set(0, 1.65, z1 - 0.06); hole.rotation.y = Math.PI; all.push(hole);
  const film = new THREE.Mesh(new THREE.PlaneGeometry(25, 14), new THREE.MeshBasicNodeMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); film.position.set(0, 12.4, z0 + 0.7); film.name = FILM; film.visible = false; all.push(film);
  return all;
}
export const beach: BuildPlace = async () => {
  const s = new Set4(), { shape } = s, { hx, z1, wade, plates, wheel } = ROOM; still(s); const all = things();
  shape.lamp({ at: [0, 3, z1 + 1.5], colour: [0.5, 0.65, 1], power: 8, reach: 9, kind: 'lamp' });
  return {
    look: { shapes: { all: shape }, wet: s.wet }, ground: { solids: s.solids }, solids: s.light, lamps: shape.lamps, things: all, lights: { clock: 22, open: 0, faces: 1.1 }, draw(dt) { (all[0]!.userData.day as Day).draw(dt); },
    marks: { start: mark(0.8, 17.6), plates: mark(plates.x + 0.6, 21.2), wheel: mark(wheel.x, wheel.z + 1.5) }, box: { min: V(-hx, -0.6, wade), max: V(hx, 2, z1) },
  };
};

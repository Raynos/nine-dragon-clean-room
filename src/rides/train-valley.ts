// The valley a railway crosses (row K28): the city's own houses round the line, out of its model (valley-real.json), on the terraces they
// stand on, between the two cliffs with the tunnels' mouths. Near houses get floors, balconies and pipes (gorge-dress.ts), far ones are
// boxes with painted windows, and behind them stand the hills, the river and the low city of the sky (gorge-paint.ts). Four hours of one
// morning: 0 night, 1 grey before the sun, 2 the sun on the rim, 3 full sun.
//
// Cost: five draws: houses, ground, cliffs, river, sky.
import * as THREE from 'three/webgpu';
import { attribute, cameraPosition, hash, instanceIndex, mx_noise_float, normalGeometry, normalLocal, positionGeometry, positionLocal, positionView, positionWorld, varying } from 'three/tsl';
import type { Vec } from '../core/hook';
import { lerp, Rng, vnoise } from '../core/rng';
import { abs, dot, exp, float, length, max, mix, normalize, smoothstep, step, uniform, vec3, floor, fract, sin } from '../look/tsl';
import { lowCity } from '../look/light/hills';
import { Shape, type Paint, type V3 } from '../look/parts/shape';
import type { Block } from './cable-gorge';
import { dress } from './gorge-dress';
import { behind, gorgeAir, houseColour } from './gorge-paint';
import { towersOf } from '../look/towers/mesh';
import { hideUnseen } from '../look/towers/shipped';
import { CEILING, GAP, LINE } from './line';
import { plants, stairs, type Face } from './rail-wild';
import { CAR } from './train';
import real from './valley-real.json';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
type RGB = readonly [number, number, number];
interface Hour { lit: number; power: number; sky: RGB; ground: RGB; sun: RGB; /** the sun lies on what is higher than this over the rails (m) */ rim: number; haze: RGB; thick: number; high: RGB; low: RGB; strip: RGB; under: RGB; /** the lamps of the low city */ on: number }
export const HOURS: readonly Hour[] = [
  { lit: 0.12, power: 0.1, sky: [0.03, 0.04, 0.075], ground: [0.01, 0.01, 0.014], sun: [0, 0, 0], rim: 900, haze: [0.012, 0.016, 0.03], thick: 0.8, high: [0.008, 0.012, 0.03], low: [0.03, 0.036, 0.06], strip: [0.02, 0.02, 0.02], under: [0.012, 0.016, 0.03], on: 0.1 },
  { lit: 0.34, power: 0.6, sky: [0.2, 0.25, 0.37], ground: [0.045, 0.05, 0.065], sun: [0, 0, 0], rim: 900, haze: [0.11, 0.115, 0.185], thick: 0.85, high: [0.05, 0.065, 0.12], low: [0.2, 0.215, 0.28], strip: [0.3, 0.2, 0.16], under: [0.085, 0.098, 0.14], on: 0.75 },
  { lit: 0.2, power: 0.4, sky: [0.34, 0.4, 0.56], ground: [0.11, 0.095, 0.09], sun: [3.4, 1.75, 0.68], rim: 2, haze: [0.52, 0.34, 0.29], thick: 0.62, high: [0.13, 0.19, 0.36], low: [0.62, 0.42, 0.32], strip: [1.3, 0.62, 0.26], under: [0.17, 0.165, 0.235], on: 0.3 },
  { lit: 0.03, power: 0.06, sky: [0.4, 0.5, 0.68], ground: [0.22, 0.2, 0.165], sun: [2.3, 1.95, 1.42], rim: -900, haze: [0.4, 0.47, 0.58], thick: 0.62, high: [0.2, 0.36, 0.72], low: [0.72, 0.78, 0.86], strip: [0.5, 0.4, 0.28], under: [0.42, 0.48, 0.56], on: 0 },
];
/** the rails' own height here, the roofs' over it, and half the mouth of a tunnel */
const ROOF = CAR.roof + CAR.rails, MOUTH = 3.9;

/** All that stands there as boxes, in the line's own metres. One with a `slope` leans: an arch, a strut */
export type Leaning = Block & { slope?: number };
export function valleyBlocks(): Leaning[] {
  const out: Leaning[] = [], hues = real.hues as unknown as RGB[], y0 = LINE.high - CAR.rails;
  for (const [x, y, z, a, u, c, yaw, slope, kind, hue] of real.boxes) {
    const q = hues[hue], k = 0.62; out.push({ x: x / 10, y: y / 10, z: z / 10, hx: a / 20, hy: u / 20, hz: c / 20, yaw: (-yaw * Math.PI) / 180, ...(slope ? { slope: (slope * Math.PI) / 180 } : {}), kind: kind === 3 ? 0 : kind, hue: [q[0] * k, q[1] * k, q[2] * k] } as Block);
  }
  // the two blocks of flats the line goes through: their outside
  const block = (LINE.flats - LINE.west) / 2 - 1, cx = LINE.west + block, gap = CAR.hx + GAP.flats + 2.7, hue: RGB = [0.24, 0.2, 0.165], top = y0 + ROOF + CEILING.flats;
  for (const side of [1, -1]) out.push({ x: cx, y: 128, z: side * (gap + 9), hx: block, hy: 132, hz: 9, kind: 1, hue });
  out.push({ x: cx, y: (y0 - 3) / 2, z: 0, hx: block, hy: (y0 - 3) / 2, hz: gap, kind: 1, hue }, { x: cx, y: top + 14, z: 0, hx: block, hy: 13.4, hz: gap, kind: 1, hue });
  const path = Array.from({ length: 28 }, (_, i) => [LINE.flats + 2 + i * 11.2, LINE.high + 3, 0] as const); for (const q of dress(out.slice(), path, 42, 'valley')) out.push(q);
  // (nothing a balcony brings may reach into the way)
  return out.filter((b) => { const c = Math.abs(Math.cos(b.yaw ?? 0)), s = Math.abs(Math.sin(b.yaw ?? 0)), half = s * b.hx + c * b.hz, along = c * b.hx + s * b.hz; const inside = b.x + along < LINE.flats + 0.5; return Math.abs(b.z) - half > (inside ? gap - 0.05 : 6.1) || b.y + b.hy < y0 - (inside ? 2.9 : 1.2) || b.y - b.hy > (inside ? top + 0.3 : y0 + 12); });
}

/** The two cliffs with the mouths in them: hewn, heaped a little towards the valley, and a frame of cut stone round each hole */
export function cliffs(b: Shape, heights: { west: number; east: number }): Face[] {
  const faces: Face[] = [];
  const rock: Paint = { scan: 'rock-dark', tint: [1.15, 1.08, 0.97], grime: 0.6, wet: 0.35 }, stone: Paint = { scan: 'concrete-stained', tint: [0.9, 0.86, 0.8], grime: 0.8 };
  for (const [x, out, y] of [[LINE.west, 1, heights.west], [LINE.east, -1, heights.east]] as const) {
    const lo = y - 1.4, hi = y + ROOF + CEILING.rock + 0.5, zs: number[] = [], ys: number[] = [];
    for (let z = -66; z < -MOUTH - 1; z += Math.abs(z) > 24 ? 3 : 1.2) zs.push(z); zs.push(-MOUTH, MOUTH); for (let z = 66; z > MOUTH + 1; z -= Math.abs(z) > 24 ? 3 : 1.2) zs.push(z); zs.sort((p, q) => p - q);
    for (let v = 110; v < lo - 1; v += 2.4) ys.push(v); ys.push(lo); for (let v = lo + 1.4; v < hi - 1; v += 1.4) ys.push(v); ys.push(hi); for (let v = hi + 1.6; v < 300; v += 2.4) ys.push(v);
    const at = (z: number, v: number): V3 => { const hole = Math.hypot(Math.max(0, Math.abs(z) - MOUTH), Math.max(0, lo - v, v - hi)), k = Math.min(1, hole / 7), big = vnoise(z * 0.09 + x, v * 0.07), small = vnoise(z * 0.31 + 9, v * 0.27 + x); return [x + out * (0.05 + k * ((big - 0.25) * 6 + small * 2.4 - (v - y) * 0.05)), v, z]; };
    faces.push({ out: out as 1 | -1, at });
    const ids = ys.map((v) => zs.map((z) => { const e = 0.6, p = at(z, v), a = at(z + e, v), c = at(z, v + e), nx = 1, nz = -(a[0] - p[0]) / e, ny = -(c[0] - p[0]) / e, l = Math.hypot(nx, ny, nz) * out; return b.point(p, [nx / l, ny / l, nz / l], z, v, { ...rock, wet: vnoise(z * 0.2, v * 0.02) > 0.62 ? 0.8 : 0.15 }, 60, 60); }));
    for (let i = 0; i < ys.length - 1; i++) for (let k = 0; k < zs.length - 1; k++) { if (zs[k] >= -MOUTH && zs[k + 1] <= MOUTH && ys[i] >= lo && ys[i + 1] <= hi) continue; const [A, B, C, D] = [ids[i][k], ids[i][k + 1], ids[i + 1][k + 1], ids[i + 1][k]]; if (out > 0) { b.tri(A, C, B); b.tri(A, D, C); } else { b.tri(A, B, C); b.tri(A, C, D); } }
    const x0 = Math.min(x - 0.3, x + out * 0.7), x1 = Math.max(x - 0.3, x + out * 0.7); for (const e of [-1, 1]) b.box([x0, lo, e * (MOUTH + 0.45) - 0.55], [x1, hi, e * (MOUTH + 0.45) + 0.55], stone, { bevel: 0.05 }); b.box([x0, hi, -MOUTH - 1.4], [x1 + 0.1 * Math.max(0, out), hi + 1.1, MOUTH + 1.4], stone, { bevel: 0.06 });
  }
  return faces;
}

export class TrainValley {
  /** hewn stone with green on it, in the valley's own air: the terraces, and the cliffs */
  stone!: THREE.MeshBasicNodeMaterial;
  readonly group = new THREE.Group(); readonly air = gorgeAir(); private readonly on: N = uniform(1); private readonly eye: N = uniform(new THREE.Vector3()); private readonly sky: THREE.Mesh; hour = -1;
  /** `clear`: whether a piece of the ground may be there (its middle, and half its size) */
  constructor(readonly blocks: Block[], way: THREE.Vector3, private readonly clear: (x: number, y: number, z: number, half: number, high: number) => boolean = () => true) {
    this.air.way.value.copy(way); this.houses(blocks); this.ground();
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false, depthWrite: false }), d: N = normalize(positionGeometry), disc: N = pow220(max(dot(d, normalize(this.air.way as N)), 0));
    // (the low city lies along the line's z; its river then runs up the valley, as the real one does)
    m.colorNode = behind(this.air, d).add(lowCity(d, (this.eye as N).z, this.on, this.air.low)).add((this.air.sun as N).mul(disc).mul(4));
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1300, 32, 20), m); this.sky.name = 'sky'; this.sky.renderOrder = -10; this.sky.frustumCulled = false; this.group.add(this.sky); this.at(1);
  }
  /** which hour it is, 0 to 3, and all between */
  at(h: number): void {
    if (h === this.hour) return; this.hour = h; const { air } = this, i = Math.min(HOURS.length - 2, Math.floor(h)), u = h - i, a = HOURS[i], b = HOURS[i + 1], mixed = (p: RGB, q: RGB): [number, number, number] => [lerp(p[0], q[0], u), lerp(p[1], q[1], u), lerp(p[2], q[2], u)];
    for (const k of ['sky', 'ground', 'sun', 'haze', 'high', 'low', 'strip', 'under'] as const) (air[k].value as THREE.Color).setRGB(...mixed(a[k], b[k]), THREE.LinearSRGBColorSpace); for (const k of ['lit', 'power', 'rim', 'thick'] as const) air[k].value = lerp(a[k], b[k], u); this.on.value = lerp(a.on, b.on, u);
  }
  look(eye: Vec): void { this.eye.value.set(eye.x, eye.y, eye.z); this.sky.position.set(eye.x, eye.y, eye.z); }
  private far(c: N, P: N): N { return this.haze(c, length(P.sub(this.eye)), P.y); }
  /** `d` how far off, `y` how high */
  private haze(c: N, d: N, y: N): N { const low: N = float(1).sub(smoothstep(10, 150, y)), t: N = d.sub(30).max(0).div(330).mul(this.air.thick).mul(low.mul(0.85).add(1)); return mix(c, /* cool in the depth, and up where the sun is it has the sun's colour */ mix(this.air.under, this.air.haze, smoothstep(80, 270, y)), float(1).sub(exp(t.negate())).mul(0.96)); }
  /** what light does to a plain colour here: `n` its normal, `y` its height */
  private dark!: (c: N, n: N, y: N) => N;
  /** trees, bushes and stairs, once the cliffs are there. Gives the lanterns on the stairs, and the way up them */
  grow(faces: readonly Face[]): ReturnType<typeof stairs> {
    const leaf = new THREE.MeshBasicNodeMaterial({ fog: false }), P: N = positionLocal, n: N = varying(normalLocal as N), is: N = varying(attribute('aLeaf', 'float') as N), seed: N = varying(hash(instanceIndex) as N), clump: N = noise(P.mul(1.6)).mul(0.5).add(1);
    leaf.colorNode = this.far(this.dark(mix(vec3(0.07, 0.045, 0.03), mix(vec3(0.045, 0.085, 0.03), vec3(0.13, 0.14, 0.045), seed).mul(clump).mul(n.y.mul(0.35).add(0.75)), is), normalize(n), P.y), P);
    this.group.add(plants(real.ground, faces, this.blocks, leaf));
    const b = new Shape(), lit = stairs(b, faces), made = new THREE.MeshBasicNodeMaterial({ fog: false }), tint: N = varying((attribute('aTint', 'vec4') as N).xyz); made.colorNode = this.far(this.dark(tint, varying(normalGeometry as N), P.y), P); const mesh = new THREE.Mesh(b.build(), made); mesh.name = 'stairs on the cliffs'; mesh.frustumCulled = false; this.group.add(mesh); return lit;
  }
  /** The finished houses instead of the plain boxes, and the town on the slopes with them (valley-bake.ts): two draws, and two for what is round. Only what leans stays as it was */
  async dress(power: boolean): Promise<void> {
    const packs = await (await import('./valley-ready')).ready(power), y: N = (positionWorld as N).y.sub((cameraPosition as N).y).add((this.eye as N).y);
    this.group.remove(this.plain); this.plain.geometry.dispose(); this.houses(this.blocks.filter((b) => (b as Leaning).slope));
    // (whole houses are awake and whole houses asleep: the same share of lamps as before, but in clumps)
    for (const [name, k] of [['awake', 2.1], ['asleep', 0.12]] as const) { const mesh = hideUnseen(towersOf(packs[name], { air: { ...this.air, lit: (this.air.lit as N).mul(k) }, place: (at, own) => own.add(at.xyz), far: (c) => this.haze(c, length(positionView as N), y) })); mesh.name = `the valley's houses, ${name}`; this.group.add(mesh); }
  }
  private plain!: THREE.Mesh;
  private houses(list: readonly Block[]): void {
    const n = list.length, box = new THREE.BoxGeometry(2, 2, 2), g = new THREE.InstancedBufferGeometry(), at = new Float32Array(n * 4), size = new Float32Array(n * 4), turn = new Float32Array(n * 4), tint = new Float32Array(n * 3); g.index = box.index; for (const k of ['position', 'normal']) g.setAttribute(k, box.attributes[k]); g.instanceCount = n;
    list.forEach((b, i) => { const slope = (b as Block & { slope?: number }).slope ?? 0; at.set([b.x, b.y, b.z, (i * 0.6180339) % 1], i * 4); size.set([b.hx, b.hy, b.hz, b.kind ?? 1], i * 4); turn.set([Math.cos(b.yaw ?? 0), Math.sin(b.yaw ?? 0), Math.cos(slope), Math.sin(slope)], i * 4); tint.set(b.hue ?? [0.2, 0.19, 0.18], i * 3); });
    for (const [k, v, w] of [['iAt', at, 4], ['iSize', size, 4], ['iTurn', turn, 4], ['iTint', tint, 3]] as const) g.setAttribute(k, new THREE.InstancedBufferAttribute(v, w));
    const m = new THREE.MeshBasicNodeMaterial({ fog: false }), A: N = attribute('iAt', 'vec4'), S: N = attribute('iSize', 'vec4'), T: N = attribute('iTurn', 'vec4'), own: N = (positionGeometry as N).mul(S.xyz);
    const put = (v: N): N => { const x: N = v.x.mul(T.z).sub(v.y.mul(T.w)), y: N = v.x.mul(T.w).add(v.y.mul(T.z)); return vec3(x.mul(T.x).sub(v.z.mul(T.y)), y, x.mul(T.y).add(v.z.mul(T.x))); }, P: N = varying(put(own).add(A.xyz)); m.positionNode = P;
    m.colorNode = this.far(houseColour(this.air, { p: varying(own.add(vec3(0, A.y, 0))), flat: varying(normalGeometry as N), out: varying(put(normalGeometry as N)), y: P.y.sub(LINE.high), top: varying(S.y.sub(own.y)), seed: varying(A.w), kind: varying(S.w), tint: varying(attribute('iTint', 'vec3')) }), P);
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.name = 'valley'; this.group.add(mesh); this.plain = mesh;
  }
  /** the terraces: steps of stone, with green on what is level, and the river in the bottom */
  private ground(): void {
    const { step: STEP, n, x0, z0, heights } = real.ground, p: number[] = [], idx: number[] = [], rng = new Rng('terraces');
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) p.push(x0 + i * STEP + (rng.next() - 0.5) * 2.4, heights[j * n + i] - 0.3, z0 + j * STEP + (rng.next() - 0.5) * 2.4);
    // (not where the line goes into the rock: the cliffs stand before that)
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const x = x0 + (i + 0.5) * STEP, z = z0 + (j + 0.5) * STEP; if (Math.abs(z) < 44 && (x < LINE.west + 4 || x > LINE.east - 4)) continue; const a = j * n + i, hs = [a, a + 1, a + n, a + n + 1].map((k) => heights[k]), lo = Math.min(...hs), hi = Math.max(...hs); if (!this.clear(x, (lo + hi) / 2, z, STEP / 2 + 1.3, (hi - lo) / 2 + 0.3)) continue; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); const flat = g.toNonIndexed(); flat.computeVertexNormals(); flat.setIndex(Array.from({ length: flat.attributes.position.count }, (_, i) => i));
    const m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }), P: N = positionLocal, nn: N = varying(normalGeometry as N), { sky, ground, sun, way, rim } = this.air, level: N = smoothstep(0.6, 0.85, abs(nn.y)), away: N = length(P.sub(this.eye)), close: N = smoothstep(60, 15, away);
    // Beds of rock, each some metres thick and of its own tone, bent a little, with a dark line under the lip of each; now and then a tall cleft. Green lies on what is level, and on some of the lips. Fine grain only close by
    const bent: N = P.y.add(noise(vec3(P.x.mul(0.012), P.y.mul(0.004), P.z.mul(0.012))).mul(16)).add(noise(P.mul(0.07)).mul(1.6)), bed: N = bent.div(7.5), f: N = fract(bed), tone: N = fract(sin(floor(bed).mul(12.9898)).mul(43758.5)), lip: N = smoothstep(0.0, 0.07, f).mul(smoothstep(1, 0.86, f).mul(0.3).add(0.7)), cleft: N = smoothstep(0.03, 0.16, abs(noise(vec3(P.x.mul(0.045), P.y.mul(0.006), P.z.mul(0.045)).add(31))));
    const grain: N = noise(P.mul(0.02)).mul(0.3).add(noise(P.mul(vec3(1.1, 0.35, 1.1))).mul(0.3).mul(smoothstep(140, 40, away))).add(noise(P.mul(2.3)).mul(0.3).mul(close)).add(1).max(0.2), wall: N = float(1).sub(level);
    // Water comes over the lips and down in long dark tongues, narrower below. On what is level people have trodden ways, and there nothing grows
    const run: N = noise(vec3(P.x.mul(0.16), P.y.mul(0.012), P.z.mul(0.16)).add(70)), wet: N = smoothstep(0.12, 0.34, run.add(noise(vec3(P.x.mul(0.7), P.y.mul(0.03), P.z.mul(0.7))).mul(0.16)).sub(fract(bed.div(3)).oneMinus().mul(0.22))).mul(wall).mul(0.85), trod: N = smoothstep(0.045, 0.02, abs(noise(vec3(P.x.mul(0.021), 4, P.z.mul(0.021))))).mul(level);
    const green: N = level.mul(0.9).mul(trod.oneMinus()).max(smoothstep(0.72, 0.95, f).mul(smoothstep(-0.12, 0.2, noise(P.mul(vec3(0.06, 0.02, 0.06)).add(3)))).mul(0.8));
    const stone: N = mix(mix(vec3(0.115, 0.1, 0.082), vec3(0.19, 0.165, 0.132), tone), mix(vec3(0.05, 0.075, 0.03), vec3(0.12, 0.115, 0.085), smoothstep(-0.1, 0.25, noise(P.mul(0.05).add(7)))), green).mul(grain)
      .mul(mix(float(1), lip.mul(0.65).add(0.35).mul(cleft.mul(0.6).add(0.4)), wall)).mul(mix(float(1), float(0.42), wet)), late: N = (sun as N).mul(max(dot(nn, normalize(way as N)), 0)).mul(smoothstep((rim as N).sub(6), (rim as N).add(10), P.y.sub(LINE.high)));
    m.colorNode = this.far(stone.mul(mix(ground as N, sky as N, abs(nn.y).mul(0.6).add(0.35)).mul(mix(float(0.4), float(1), smoothstep(0, 190, P.y))).add(late)), P);
    this.stone = m; this.dark = (c: N, n: N, y: N): N => c.mul(mix(ground as N, sky as N, n.y.mul(0.5).add(0.5)).mul(mix(float(0.4), float(1), smoothstep(0, 190, y))).add((sun as N).mul(max(dot(n, normalize(way as N)), 0).mul(0.8).add(0.08)).mul(smoothstep((rim as N).sub(6), (rim as N).add(10), y.sub(LINE.high)))));
    const mesh = new THREE.Mesh(flat, m); mesh.name = 'terraces'; mesh.frustumCulled = false; this.group.add(mesh);
    const w = new THREE.MeshBasicNodeMaterial({ fog: false }), ripple: N = noise(vec3(P.x.mul(0.12), P.z.mul(0.03), 2)); w.colorNode = this.far((sky as N).mul(0.22).add((this.air.low as N).mul(smoothstep(0.05, 0.5, ripple)).mul(0.35)).add((sun as N).mul(smoothstep(0.3, 0.6, ripple)).mul(0.12).mul(step((rim as N), -300))), P);
    const river = new THREE.Mesh(new THREE.PlaneGeometry(500, 520).rotateX(-Math.PI / 2), w); river.position.y = 1.2; river.name = 'river'; river.updateMatrix(); river.geometry.applyMatrix4(river.matrix); river.position.set(0, 0, 0); this.group.add(river);
  }
}
const noise = (p: N): N => mx_noise_float(p) as N;
const pow220 = (v: N): N => v.pow(420);

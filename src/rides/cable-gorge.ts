// What goes by the cable car while the car itself stands still in its page: pylons, ropes, both walls of the city, its signs, and the
// river far below. Everything has a place along the line and is drawn at that place less `gone`, taken round every ROUND metres where
// the haze hides it, so it never ends and never jumps. Only for the eye: nothing here is solid.
//
// The last 380 m are the drawn city's own houses (gorge-real.json), down to the market: from `drift.end` less that much on they come from
// ahead, and the line goes down among them. The car stays level; the city rises past it. What repeats stays behind where they begin.
// They take the place of what repeats all at once, so whoever sets `end` does it under a cut.
//
// Cost: nine draws (houses, signs, river, ropes, pylons, the far hills), about 60,000 triangles; the houses' windows are a formula, no picture.
import * as THREE from 'three/webgpu';
import { abs, attribute, cameraPosition, cross, exp, float, floor, fract, fwidth, length, max, mix, mod, mx_noise_float, normalGeometry, normalize, positionGeometry, positionWorld, pow, sin, smoothstep, step, uniform, varying, vec2, vec3 } from 'three/tsl';
import { Rng } from '../core/rng';
import { CABLE_CAR } from '../move/cars';
import { LINE_UP, type CableLook } from './cable-look';
import { dress } from './gorge-dress';
import { CANVAS, marketAbove, type Glow } from './gorge-market';
import { behind, gorgeAir, houseColour, signGlow } from './gorge-paint';
import real from './gorge-real.json';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** the way round (m), a whole number of pylons; the river; the second line's place */
export const ROUND = 780, RIVER = -250, SECOND = 17.2, PYLONS = 60;
const HALF = ROUND / 2;
/** One house of the outline: its middle, half its sizes, and whether it has windows (1), is bare stone (0) or a lit terrace (2) */
export interface Block { x: number; y: number; z: number; hx: number; hy: number; hz: number; kind?: 0 | 1 | 2 | 4; /** which way its x runs, rad, from x to z */ yaw?: number; hue?: readonly [number, number, number] }
/** the metres of line that go through the drawn city */
export const REAL = real.line[real.line.length - 1][0];
/** The drawn city's houses, and signs on some of them where they look at the line */
/** The outline has left out most of what stands under a house: whatever hangs is carried down to what it finds there, or out of sight, but never across the car's way or into the market */
function carry(b: Block, all: readonly Block[]): void {
  const low = b.y - b.hy, round = Math.max(b.hx, b.hz), gap = Math.hypot(Math.max(Math.abs(b.x) - round, 0), Math.max(b.z - 350, -b.z, 0)); if (b.kind !== 1 || gap < 16 || Math.hypot(b.x + 16.3, b.z - 295.7) < 34 + round) return;
  let to = real.river; for (const o of all) { const oLow = o.y - o.hy, oTop = o.y + o.hy; if (o === b || oLow > low - 0.3 || Math.abs(o.x - b.x) > 60 || Math.abs(o.z - b.z) > 60) continue; const c = Math.cos(o.yaw!), s = Math.sin(o.yaw!), dx = b.x - o.x, dz = b.z - o.z; if (Math.abs(dx * c + dz * s) < o.hx + 0.5 && Math.abs(dz * c - dx * s) < o.hz + 0.5 && o.hx * o.hz > b.hx * b.hz * 0.5) to = Math.max(to, Math.min(oTop, low)); }
  if (low - to > 0.8) { const top = b.y + b.hy; b.y = (top + to) / 2; b.hy = (top - to) / 2; }
}
export function realCity(): { blocks: Block[]; signs: Sign[]; glows: Glow[] } {
  const raw = Uint8Array.from(atob(real.boxes), (c) => c.charCodeAt(0)), v = new DataView(raw.buffer), signs: Sign[] = [], rng = new Rng('real'), hues = [0xff1a55, 0xff2a3a, 0xff7a28, 0x38b6ff, 0xa04cff];
  let blocks: Block[] = [];
  for (let i = 0; i + 18 <= raw.length; i += 18) {
    const n = (k: number): number => v.getInt16(i + k * 2, true) / 10, c = v.getUint16(i + 16, true), storeys = v.getInt16(i + 14, true), b: Block = { x: n(0), y: n(1), z: n(2), hx: n(3) / 2, hy: n(4) / 2, hz: n(5) / 2, yaw: n(6) * Math.PI / 180, kind: storeys ? 1 : 0, hue: [(c >> 11) / 31, ((c >> 5) & 63) / 63, (c & 31) / 31] }; blocks.push(b);
    if (storeys > 2 && Math.abs(b.x) < 140 && rng.next() < (Math.abs(b.x) < 60 ? 0.3 : 0.13)) { const t = Math.atan2(-b.z + Math.max(0, Math.min(340, b.z)), -b.x), a = t - b.yaw!, out = Math.min(b.hx / Math.max(0.01, Math.abs(Math.cos(a))), b.hz / Math.max(0.01, Math.abs(Math.sin(a)))) + 1.3, h = Math.min(b.hy * 1.4, 4 + rng.next() * 10); signs.push({ x: b.x + Math.cos(t) * out, y: b.y + b.hy * (0.1 + rng.next() * 0.6) - h / 4, z: b.z + Math.sin(t) * out, w: h * 0.25, h, hue: hues[Math.floor(rng.next() * hues.length)], along: rng.next() < 0.7 }); }
  }
  for (const b of blocks) carry(b, blocks);
  // a walkway of which the outline has lost an end would float there like a plank: only those stay that go from something to something
  const meets = (b: Block, x: number, z: number): boolean => blocks.some((o) => { if (o === b || Math.abs(o.y - b.y) > o.hy + b.hy + 1.5) return false; const c = Math.cos(o.yaw!), s = Math.sin(o.yaw!), dx = x - o.x, dz = z - o.z; return Math.abs(dx * c + dz * s) < o.hx + 2 && Math.abs(dz * c - dx * s) < o.hz + 2; });
  const loose = new Set(blocks.filter((b) => { if (b.kind !== 0 || b.hy > 3 || Math.hypot(b.x + 16.3, b.z - 295.7) < 40) return false; const c = Math.cos(b.yaw!), s = Math.sin(b.yaw!), long = b.hx > b.hz ? [b.hx * c, b.hx * s] : [-b.hz * s, b.hz * c]; return !(meets(b, b.x + long[0], b.z + long[1]) && meets(b, b.x - long[0], b.z - long[1])); }));
  blocks = blocks.filter((b) => !loose.has(b));
  blocks.push(...dress(blocks, real.line.map((l) => [l[1], l[2] + 3, l[3]] as const)));
  const below = marketAbove({ at: [-16.3, real.square[1], 295.7], half: 9.4, deep: real.square[1] - real.lies[1], yaw: 45.8 * Math.PI / 180 }); blocks.push(...below.blocks);
  return { blocks, signs, glows: below.glows };
}
/** where the line is, so many metres into the drawn city: straight on before it begins */
export function lineAt(e: number, out = new THREE.Vector3()): THREE.Vector3 {
  const l = real.line; if (e <= 0) return out.set(0, 0, e); let i = 1; while (i < l.length - 1 && l[i][0] < e) i++; const a = l[i - 1], b = l[i], k = Math.min(1, (e - a[0]) / (b[0] - a[0])); return out.set(a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k);
}
export interface Sign { x: number; y: number; z: number; w: number; h: number; hue: number; /** it looks along the line, or across it */ along: boolean }

/** Two slopes of houses over houses, each row further back and higher; terraces with light under them; here and there a great pier. */
export function outline(seed = 'gorge'): { blocks: Block[]; signs: Sign[] } {
  const rng = new Rng(seed), r = (a: number, b: number): number => a + (b - a) * rng.next(), blocks: Block[] = [], signs: Sign[] = [], hues = [0xff1a55, 0xff2a3a, 0xff7a28, 0x38b6ff, 0xa04cff, 0xff3d8a];
  for (const side of [-1, 1]) for (let row = 0; row < 7; row++) {
    const near = (side > 0 ? 62 : 46) + row * 19;
    for (let z = -HALF; z < HALF;) {
      const wide = r(7, 17), deep = r(9, 16), x = side * (near + r(-6, 8)), top = side < 0 ? -56 - row * 15 + r(-9, 9) : -62 + row * 27 + r(-16, 22) + (rng.next() < 0.1 ? r(14, 38) : 0), foot = row < 2 || side < 0 ? RIVER : top - r(70, 120);
      blocks.push({ x, y: (top + foot) / 2, z: z + wide / 2, hx: deep / 2, hy: (top - foot) / 2, hz: wide / 2, kind: rng.next() < 0.07 && row > 1 ? 0 : 1 });
      // what everybody built on top of somebody else: a smaller house on it, one that stands out over the street
      if (rng.next() < 0.6) blocks.push({ x: x + r(-2, 2), y: top + 3, z: z + wide / 2 + r(-2, 2), hx: deep * r(0.2, 0.4), hy: r(2, 6), hz: wide * r(0.2, 0.42), kind: 1 });
      if (rng.next() < 0.5) { const y = top - r(8, 46); blocks.push({ x: x - side * (deep / 2 + 1.6), y, z: z + wide / 2, hx: 2.2, hy: r(1.6, 5), hz: wide * r(0.25, 0.5), kind: 1 }); }
      if (rng.next() < 0.42) { const y = top - r(5, 60); blocks.push({ x: x - side * (deep / 2 + 1.5), y, z: z + wide / 2, hx: 2, hy: 0.35, hz: wide * 0.62, kind: 2 }); }
      if (rng.next() < 0.2) { const h = r(5, 15), along = rng.next() < 0.7; signs.push({ x: x - side * (deep / 2 + (along ? 2.4 : 0.5)), y: top - r(4, 30), z: z + r(0, wide), w: h * r(0.2, 0.3), h, hue: hues[Math.floor(rng.next() * hues.length)], along }); }
      z += wide + (rng.next() < 0.16 ? r(3, 12) : r(-0.6, 0.8));
    }
  }
  // the side of the last light (-x) is open: low roofs that fall away, a few towers with wide gaps between them, and beyond them whatever stands behind it all
  for (const [z, x, top, wide] of [[-318, -74, 22, 8], [-196, -104, 36, 7], [-20, -88, 12, 9], [214, -70, 30, 7]] as const) { blocks.push({ x, y: (top + RIVER) / 2, z, hx: wide, hy: (top - RIVER) / 2, hz: wide * 0.8, kind: 1 }, { x: x + 1, y: top + 3, z: z - 1, hx: wide * 0.5, hy: 3, hz: wide * 0.4, kind: 1 }, { x, y: top + 13, z, hx: 0.15, hy: 8, hz: 0.15, kind: 0 }); signs.push({ x: x + wide + 2, y: top - 14, z: z + 2, w: 3.4, h: 13, hue: 0xff1a55, along: true }); }
  // the big ones: houses that stand out into the gorge with a sign on the roof, on two posts, at the height of the car; and small ones low down
  for (let i = 0; i < 9; i++) {
    const x = r(44, 58), z = -HALF + (i + 0.5) * ROUND / 9 + r(-24, 24), h = r(12, 19), w = h * r(0.3, 0.38), y = r(-9, 5), foot = y - h / 2 - r(2.5, 5), hue = [0xff2030, 0xff1a55, 0xff5a20, 0x38b6ff][i % 4];
    blocks.push({ x, y: (foot + RIVER) / 2, z, hx: r(4.5, 6.5), hy: (foot - RIVER) / 2, hz: r(5, 8), kind: 1 }); signs.push({ x, y, z: z - 0.35, w, h, hue, along: true });
    for (const e of [-1, 1]) blocks.push({ x: x + e * w * 0.52, y: (foot + y + h / 2 + 0.6) / 2, z, hx: 0.16, hy: (y + h / 2 + 0.6 - foot) / 2, hz: 0.16, kind: 0 }); for (let q = foot + 1; q < y + h / 2 + 0.5; q += 2.6) blocks.push({ x, y: q, z, hx: w * 0.52, hy: 0.09, hz: 0.09, kind: 0 });
  }
  for (let i = 0; i < 34; i++) { const side = i % 3 ? 1 : -1, h = r(3.5, 8); signs.push({ x: side * r(side > 0 ? 44 : 31, side > 0 ? 56 : 40), y: side > 0 ? r(-62, -18) : r(-95, -60), z: -HALF + (i + rng.next()) * ROUND / 34, w: h * r(0.22, 0.34), h, hue: hues[[0, 0, 5, 1, 4, 3][i % 6]], along: rng.next() < 0.75 }); }
  // bridges from wall to wall, well under the car, and piers that carry them
  for (let i = 0; i < 9; i++) { const z = -HALF + (i + 0.5) * ROUND / 9 + r(-20, 20), y = r(-150, -68); blocks.push({ x: 4, y, z, hx: 62, hy: 1.1, hz: 3.4, kind: 2 }, { x: 4, y: y + 2, z: z + 3.2, hx: 62, hy: 0.6, hz: 0.12, kind: 0 }); for (const x of [-26, 34]) blocks.push({ x, y: (y + RIVER) / 2, z, hx: 2.4, hy: (y - RIVER) / 2, hz: 2.6, kind: 0 }); }
  blocks.push(...dress(blocks, Array.from({ length: 53 }, (_, i) => [0, 3, -HALF + i * 15] as const), 56, seed));
  return { blocks, signs };
}

export class CableGorge {
  readonly group = new THREE.Group();
  /** what the light sets: how many windows are lit, their strength, the sky's own light on stone, and the haze into which it all goes */
  readonly air = gorgeAir();
  private readonly gone = uniform(0); private readonly t = uniform(0); private readonly pylons: THREE.Mesh[] = [];
  /** where the drawn city stands now: its beginning, and from where on ahead nothing repeats */
  private readonly there = uniform(new THREE.Vector3(0, 0, 1e6)); private readonly at0 = new THREE.Vector3(); private readonly at1 = new THREE.Vector3(); private readonly ropes = new THREE.Group(); private bed: THREE.Mesh | null = null; private last: THREE.Object3D[] = [];
  private readonly every: { sign: Sign; real: boolean }[] = [];
  constructor(private readonly look: CableLook, city = outline()) {
    const own = realCity(); this.houses(city.blocks, false); this.signs(city.signs, false); this.last = [this.houses(own.blocks, true), this.signs(own.signs, true), this.glows(own.glows)]; this.river();
    const pylon = look.pylon(SECOND, -RIVER), n = Math.floor(ROUND / PYLONS); for (let i = 0; i < n; i++) { const m = i ? new THREE.Mesh(pylon.geometry, pylon.material) : pylon; m.castShadow = false; m.receiveShadow = false; this.pylons.push(m); this.group.add(m); }
    // (the ropes are the same everywhere along them, so they stand still too)
    for (const x of [0, SECOND]) { const r = look.ropes(-HALF, HALF, CABLE_CAR.roof + LINE_UP); r.position.set(x, -CABLE_CAR.roof - LINE_UP, 0); r.frustumCulled = false; this.ropes.add(r); } this.ropes.position.y = CABLE_CAR.roof + LINE_UP; this.group.add(this.ropes);
    this.group.name = 'gorge'; this.update(0, { gone: 0 });
  }
  /** once a picture. `end`: the metre at which the line ends at the market, once that is known */
  update(dt: number, drift: { gone: number; end?: number | null }): void {
    const { at0, at1 } = this, from = drift.end === undefined || drift.end === null ? Infinity : drift.end - REAL, e = drift.gone - from, near = Number.isFinite(from);
    if (near) lineAt(e, at0); else at0.set(0, 0, 0);
    // (how far along z he has come: on the way down a metre of line is less than a metre of z)
    const z = near ? from + at0.z : drift.gone; this.t.value += dt; this.gone.value = ((z % ROUND) + ROUND) % ROUND; this.look.air.gone.value = z; this.there.value.set(-at0.x, -at0.y, near ? -at0.z : 1e6);
    for (const o of this.last) o.visible = near; if (this.bed) { this.bed.position.y = near ? real.river - at0.y : RIVER; this.bed.scale.x = near ? 4 : 1; }
    // the ropes lie along the line where he hangs on it
    if (near && e > 0) { lineAt(e + 9, at1).sub(lineAt(Math.max(0, e - 9), this.tmp)); this.ropes.rotation.x = -Math.atan2(at1.y, Math.max(1, at1.z)); } else this.ropes.rotation.x = 0;
    const n = this.pylons.length; this.pylons.forEach((m, i) => { const a = i * PYLONS, k = Math.round((z - a) / (n * PYLONS)), q = a + k * n * PYLONS - z; let y = 0; if (near && q + z > from) { const into = q + z - from, l = this.along(into); y = l === null ? -1e4 : l - at0.y; } m.position.set(0, y, q); m.visible = Math.abs(q) < 330 && y > -1e3; });
  }
  private readonly tmp = new THREE.Vector3();
  /** how high the line is, so many metres of z into the drawn city; null: too near its end for a pylon */
  private along(z: number): number | null { const l = real.line, end = l[l.length - 1][3]; if (z > end - 45) return null; let i = 1; while (i < l.length - 1 && l[i][3] < z) i++; const a = l[i - 1], b = l[i]; return a[2] + (b[2] - a[2]) * Math.min(1, Math.max(0, (z - a[3]) / (b[3] - a[3]))); }
  /** The big signs that are nearest just now, and their colour: for lamps that throw it on the roof */
  neon(n: number): { at: THREE.Vector3; colour: THREE.Color }[] {
    const t = this.there.value, g = this.gone.value, near = t.z < 1e5, all: { at: THREE.Vector3; colour: THREE.Color; d: number }[] = [];
    for (const { sign: s, real: own } of this.every) { if (own && !near) continue; const z = own ? s.z + t.z : ((((s.z - g + HALF) % ROUND) + ROUND) % ROUND) - HALF, y = s.y + t.y, x = s.x + (own ? t.x : 0); if (!own && z > t.z - 105) continue; const d = Math.hypot(x, y - 3, z); if (d < 130) all.push({ at: new THREE.Vector3(x, y, z), colour: new THREE.Color(s.hue), d }); }
    return all.sort((a, b) => a.d - b.d).slice(0, n);
  }
  /** where a thing of the line is now, taken round */
  private at(z: N): N { return mod(z.sub(this.gone).add(HALF), ROUND).sub(HALF); }
  /** the place of a thing: with the drawn city, or on what repeats (there it is nothing where the drawn city stands) */
  private stands(A: N, own: N, isReal: boolean): N { if (isReal) return own.add(A.xyz).add(this.there); const z: N = this.at(A.z), on: N = step(z, (this.there as N).z.sub(105)); return own.add(vec3(A.x, A.y.add((this.there as N).y), z)).mul(on).add(vec3(0, -5000, 0).mul(float(1).sub(on))); }
  /** into the haze, by how far off and how deep down */
  private far(c: N): N { const d: N = length((positionWorld as N).sub(cameraPosition)), low: N = smoothstep(-60, -240, positionWorld.y).mul(0.35).mul(this.air.thick), k: N = float(1).sub(exp(d.div(-330).mul(this.air.thick))).add(low).clamp(0, 1), gone: N = smoothstep(HALF * 0.72, HALF * 0.97, abs(positionWorld.z)); return mix(mix(c, this.air.haze, k.mul(0.93)), behind(this.air, normalize((positionWorld as N).sub(cameraPosition))), gone); }
  private houses(list: readonly Block[], isReal: boolean): THREE.Mesh {
    const n = list.length, box = new THREE.BoxGeometry(2, 2, 2), g = new THREE.InstancedBufferGeometry(), at = new Float32Array(n * 4), size = new Float32Array(n * 4), turn = new Float32Array(n * 2), tint = new Float32Array(n * 3); g.index = box.index; for (const k of ['position', 'normal']) g.setAttribute(k, box.attributes[k]); g.instanceCount = n;
    list.forEach((b, i) => { at.set([b.x, b.y, b.z, (i * 0.6180339) % 1], i * 4); size.set([b.hx, b.hy, b.hz, b.kind ?? 1], i * 4); turn.set([Math.cos(b.yaw ?? 0), Math.sin(b.yaw ?? 0)], i * 2); const q = (i * 0.6180339) % 1; tint.set(b.hue ? b.hue.map((c) => c * 0.5) : [0.17 + 0.07 * q, 0.17 + 0.03 * q, 0.18 - 0.01 * q], i * 3); }); g.setAttribute('iTurn', new THREE.InstancedBufferAttribute(turn, 2)); g.setAttribute('iTint', new THREE.InstancedBufferAttribute(tint, 3)); g.setAttribute('iAt', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('iSize', new THREE.InstancedBufferAttribute(size, 4));
    const m = new THREE.MeshBasicNodeMaterial({ fog: false }), A: N = attribute('iAt', 'vec4'), S: N = attribute('iSize', 'vec4'), own: N = (positionGeometry as N).mul(S.xyz); const T: N = attribute('iTurn', 'vec2'); m.positionNode = this.stands(A, vec3(own.x.mul(T.x).sub(own.z.mul(T.y)), own.y, own.x.mul(T.y).add(own.z.mul(T.x))), isReal);
    const p: N = varying(own.add(vec3(0, A.y, 0))), nn: N = varying(normalGeometry as N), seed: N = varying(A.w), kind: N = varying(S.w), top: N = varying(S.y.sub(own.y));
    const n0: N = normalGeometry, out: N = varying(vec3(n0.x.mul(T.x).sub(n0.z.mul(T.y)), n0.y, n0.x.mul(T.y).add(n0.z.mul(T.x))));
    const across: N = mix(p.x, p.z, step(0.5, seed));
    m.colorNode = this.far(houseColour(this.air, { p, flat: nn, out, y: (positionWorld as N).y, top, seed, kind: kind.mul(step(kind, 3)), tint: varying(attribute('iTint', 'vec3')) }).add((varying(attribute('iTint', 'vec3')) as N).mul(vec3(1.5, 0.95, 0.55)).mul(step(CANVAS - 0.5, kind)).mul(mix(float(1), step(0.5, fract(across.div(0.56))).mul(0.75).add(0.45), smoothstep(0.6, 0.2, fwidth(across.div(0.56))))).mul(mx_noise_float(p.mul(0.9)).mul(0.5).add(0.85)).mul(this.air.power))) as never;
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; this.group.add(mesh); return mesh;
  }
  private signs(list: readonly Sign[], isReal: boolean): THREE.Mesh {
    for (const sign of list) this.every.push({ sign, real: isReal });
    const n = list.length, quad = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(), at = new Float32Array(n * 4), size = new Float32Array(n * 4), hue = new Float32Array(n * 3), c = new THREE.Color(); g.index = quad.index; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, quad.attributes[k]); g.instanceCount = n;
    list.forEach((s, i) => { at.set([s.x, s.y, s.z, (i * 0.618) % 1], i * 4); size.set([s.w, s.h, s.along ? 1 : 0, 0], i * 4); c.setHex(s.hue).toArray(hue, i * 3); }); g.setAttribute('iAt', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('iSize', new THREE.InstancedBufferAttribute(size, 4)); g.setAttribute('iHue', new THREE.InstancedBufferAttribute(hue, 3));
    const m = new THREE.MeshBasicNodeMaterial({ fog: false, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), A: N = attribute('iAt', 'vec4'), S: N = attribute('iSize', 'vec4'), P: N = positionGeometry, wide: N = P.x.mul(S.x).mul(1.9), high: N = P.y.mul(S.y).mul(1.25);
    m.positionNode = this.stands(A, mix(vec3(0, high, wide), vec3(wide, high, 0), S.z), isReal);
    const u: N = varying(vec2(P.x.mul(1.9), P.y.mul(1.25))), id: N = varying(A.w);
    const d: N = length((positionWorld as N).sub(cameraPosition)), fade: N = exp(d.div(-300)).mul(smoothstep(HALF * 0.95, HALF * 0.7, abs(positionWorld.z))), flick: N = mix(float(1), step(0.2, fract(sin(floor((this.t as N).mul(9)).add(id.mul(99))).mul(431))), step(0.965, id));
    m.colorNode = (varying(attribute('iHue', 'vec3')) as N).mul(signGlow(u, varying(vec2(S.x, S.y)), id)).mul(fade).mul(this.air.power).mul(flick);
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 1; this.group.add(mesh); return mesh;
  }
  /** lamps too small and too many to be drawn as things: a bright middle and its glow, always turned to the eye. They belong to the drawn city */
  private glows(list: readonly Glow[]): THREE.Mesh {
    const n = list.length, quad = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(), at = new Float32Array(n * 4), hue = new Float32Array(n * 4), c = new THREE.Color(); g.index = quad.index; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, quad.attributes[k]); g.instanceCount = n;
    list.forEach((q, i) => { at.set([q.x, q.y, q.z, q.r], i * 4); c.setHex(q.hue).toArray(hue, i * 4); hue[i * 4 + 3] = q.k; }); g.setAttribute('iAt', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('iHue', new THREE.InstancedBufferAttribute(hue, 4));
    const m = new THREE.MeshBasicNodeMaterial({ fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), A: N = attribute('iAt', 'vec4'), H: N = varying(attribute('iHue', 'vec4')), P: N = positionGeometry, mid: N = A.xyz.add(this.there), to: N = normalize((cameraPosition as N).sub(mid)), side: N = normalize(cross(vec3(0, 1, 0), to)), up: N = cross(to, side);
    m.positionNode = mid.add(side.mul(P.x.mul(A.w))).add(up.mul(P.y.mul(A.w))) as never; const u: N = varying((P as N).xy), d: N = length(u);
    m.colorNode = H.rgb.mul(H.a).mul(smoothstep(0.24, 0.16, d).mul(step(0.9, H.a)).mul(1.6).add(pow(max(float(1).sub(d), 0), 2.4).mul(0.5))).mul(this.air.power).mul(exp(length((positionWorld as N).sub(cameraPosition)).div(-260))) as never;
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 1; this.group.add(mesh); return mesh;
  }
  private river(): void {
    const m = new THREE.MeshBasicNodeMaterial({ fog: false }), p: N = positionWorld, z: N = p.z.add(this.gone), t: N = this.t, wave: N = mx_noise_float(vec3(p.x.mul(0.16), z.mul(0.03), t.mul(0.25))), long: N = mx_noise_float(vec3(p.x.mul(0.05), z.mul(0.006), 3)), glint: N = smoothstep(0.16, 0.6, wave.add(long.mul(0.5)));
    m.colorNode = this.far(mix(vec3(0.03, 0.04, 0.07), this.air.sky, float(0.3)).add(mix(vec3(1, 0.5, 0.2), vec3(1, 0.12, 0.36), smoothstep(-0.2, 0.3, long)).mul(glint).mul(0.5).mul(this.air.power))) as never;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(100, ROUND).rotateX(-Math.PI / 2), m); mesh.position.set(10, RIVER, 0); mesh.frustumCulled = false; this.bed = mesh; this.group.add(mesh);
  }
}

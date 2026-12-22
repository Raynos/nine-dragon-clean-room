// What goes by the cable car while the car itself stands still in its page: pylons, ropes, both walls of the city, its signs, and the
// river far below. Everything has a place along the line and is drawn at that place less `gone`, taken round every ROUND metres where
// the haze hides it, so it never ends and never jumps. Only for the eye: nothing here is solid.
//
// The last 380 m are the drawn city's own houses (gorge-real.json), down to the market: from `drift.end` less that much on they come from
// ahead, and the line goes down among them. The car stays level; the city rises past it. What repeats stays behind where they begin.
// They take the place of what repeats all at once, so whoever sets `end` does it under a cut.
//
// Cost: eight draws (houses, signs, river, ropes, pylons, the far hills), about 60,000 triangles; the houses' windows are a formula, no picture.
import * as THREE from 'three/webgpu';
import { abs, attribute, cameraPosition, exp, float, floor, fract, fwidth, hash, length, max, mix, mod, mx_noise_float, normalGeometry, positionGeometry, positionWorld, sin, smoothstep, step, uniform, varying, vec2, vec3 } from 'three/tsl';
import { Rng } from '../core/rng';
import { CABLE_CAR } from '../move/cars';
import { LINE_UP, type CableLook } from './cable-look';
import real from './gorge-real.json';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** the way round (m), a whole number of pylons; the river; the second line's place */
export const ROUND = 780, RIVER = -250, SECOND = 17.2, PYLONS = 60;
const HALF = ROUND / 2;
/** One house of the outline: its middle, half its sizes, and whether it has windows (1), is bare stone (0) or a lit terrace (2) */
export interface Block { x: number; y: number; z: number; hx: number; hy: number; hz: number; kind?: 0 | 1 | 2; /** which way its x runs, rad, from x to z */ yaw?: number; hue?: readonly [number, number, number] }
/** the metres of line that go through the drawn city */
export const REAL = real.line[real.line.length - 1][0];
/** The drawn city's houses, and signs on some of them where they look at the line */
export function realCity(): { blocks: Block[]; signs: Sign[] } {
  const raw = Uint8Array.from(atob(real.boxes), (c) => c.charCodeAt(0)), v = new DataView(raw.buffer), blocks: Block[] = [], signs: Sign[] = [], rng = new Rng('real'), hues = [0xff1a55, 0xff2a3a, 0xff7a28, 0x38b6ff, 0xa04cff];
  for (let i = 0; i + 18 <= raw.length; i += 18) {
    const n = (k: number): number => v.getInt16(i + k * 2, true) / 10, c = v.getUint16(i + 16, true), storeys = v.getInt16(i + 14, true), b: Block = { x: n(0), y: n(1), z: n(2), hx: n(3) / 2, hy: n(4) / 2, hz: n(5) / 2, yaw: n(6) * Math.PI / 180, kind: storeys ? 1 : 0, hue: [(c >> 11) / 31, ((c >> 5) & 63) / 63, (c & 31) / 31] }; blocks.push(b);
    if (storeys > 2 && Math.abs(b.x) < 140 && rng.next() < 0.13) { const t = Math.atan2(-b.z + Math.max(0, Math.min(340, b.z)), -b.x), a = t - b.yaw!, out = Math.min(b.hx / Math.max(0.01, Math.abs(Math.cos(a))), b.hz / Math.max(0.01, Math.abs(Math.sin(a)))) + 1.3, h = Math.min(b.hy * 1.4, 4 + rng.next() * 10); signs.push({ x: b.x + Math.cos(t) * out, y: b.y + b.hy * (0.1 + rng.next() * 0.6) - h / 4, z: b.z + Math.sin(t) * out, w: h * 0.25, h, hue: hues[Math.floor(rng.next() * hues.length)], along: rng.next() < 0.7 }); }
  }
  return { blocks, signs };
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
      const wide = r(7, 17), deep = r(9, 16), x = side * (near + r(-6, 8)), top = -62 + row * 27 + r(-16, 22) + (rng.next() < 0.1 ? r(14, 38) : 0), foot = row < 2 ? RIVER : top - r(70, 120);
      blocks.push({ x, y: (top + foot) / 2, z: z + wide / 2, hx: deep / 2, hy: (top - foot) / 2, hz: wide / 2, kind: rng.next() < 0.07 ? 0 : 1 });
      // what everybody built on top of somebody else: a smaller house on it, one that stands out over the street
      if (rng.next() < 0.6) blocks.push({ x: x + r(-2, 2), y: top + 3, z: z + wide / 2 + r(-2, 2), hx: deep * r(0.2, 0.4), hy: r(2, 6), hz: wide * r(0.2, 0.42), kind: 1 });
      if (rng.next() < 0.5) { const y = top - r(8, 46); blocks.push({ x: x - side * (deep / 2 + 1.6), y, z: z + wide / 2, hx: 2.2, hy: r(1.6, 5), hz: wide * r(0.25, 0.5), kind: 1 }); }
      if (rng.next() < 0.42) { const y = top - r(5, 60); blocks.push({ x: x - side * (deep / 2 + 1.5), y, z: z + wide / 2, hx: 2, hy: 0.35, hz: wide * 0.62, kind: 2 }); }
      if (rng.next() < 0.2) { const h = r(5, 15), along = rng.next() < 0.7; signs.push({ x: x - side * (deep / 2 + (along ? 2.4 : 0.5)), y: top - r(4, 30), z: z + r(0, wide), w: h * r(0.2, 0.3), h, hue: hues[Math.floor(rng.next() * hues.length)], along }); }
      z += wide + (rng.next() < 0.16 ? r(3, 12) : r(-0.6, 0.8));
    }
  }
  // bridges from wall to wall, well under the car, and piers that carry them
  for (let i = 0; i < 9; i++) { const z = -HALF + (i + 0.5) * ROUND / 9 + r(-20, 20), y = r(-150, -42); blocks.push({ x: 4, y, z, hx: 62, hy: 1.1, hz: 3.4, kind: 2 }, { x: 4, y: y + 2, z: z + 3.2, hx: 62, hy: 0.6, hz: 0.12, kind: 0 }); for (const x of [-26, 34]) blocks.push({ x, y: (y + RIVER) / 2, z, hx: 2.4, hy: (y - RIVER) / 2, hz: 2.6, kind: 0 }); }
  return { blocks, signs };
}

export class CableGorge {
  readonly group = new THREE.Group();
  /** what the light sets: how many windows are lit, their strength, the sky's own light on stone, and the haze into which it all goes */
  readonly air = { lit: uniform(0.42), power: uniform(1), sky: uniform(new THREE.Color(0x5b6a94)), ground: uniform(new THREE.Color(0x3a2c34)), haze: uniform(new THREE.Color(0x474a68)), thick: uniform(1) };
  private readonly gone = uniform(0); private readonly t = uniform(0); private readonly pylons: THREE.Mesh[] = [];
  /** where the drawn city stands now: its beginning, and from where on ahead nothing repeats */
  private readonly there = uniform(new THREE.Vector3(0, 0, 1e6)); private readonly at0 = new THREE.Vector3(); private readonly at1 = new THREE.Vector3(); private readonly ropes = new THREE.Group(); private bed: THREE.Mesh | null = null; private last: THREE.Object3D[] = [];
  private readonly every: { sign: Sign; real: boolean }[] = [];
  constructor(private readonly look: CableLook, city = outline()) {
    const own = realCity(); this.houses(city.blocks, false); this.signs(city.signs, false); this.last = [this.houses(own.blocks, true), this.signs(own.signs, true)]; this.river();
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
    for (const o of this.last) o.visible = near; if (this.bed) this.bed.position.y = near ? real.river - at0.y : RIVER;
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
  private far(c: N): N { const d: N = length((positionWorld as N).sub(cameraPosition)), low: N = smoothstep(-60, -240, positionWorld.y).mul(0.35), k: N = float(1).sub(exp(d.div(-330).mul(this.air.thick))).add(low).clamp(0, 1), gone: N = smoothstep(HALF * 0.72, HALF * 0.97, abs(positionWorld.z)); return mix(c, this.air.haze, max(k.mul(0.93), gone)); }
  private houses(list: readonly Block[], isReal: boolean): THREE.Mesh {
    const n = list.length, box = new THREE.BoxGeometry(2, 2, 2), g = new THREE.InstancedBufferGeometry(), at = new Float32Array(n * 4), size = new Float32Array(n * 4), turn = new Float32Array(n * 2), tint = new Float32Array(n * 3); g.index = box.index; for (const k of ['position', 'normal']) g.setAttribute(k, box.attributes[k]); g.instanceCount = n;
    list.forEach((b, i) => { at.set([b.x, b.y, b.z, (i * 0.6180339) % 1], i * 4); size.set([b.hx, b.hy, b.hz, b.kind ?? 1], i * 4); turn.set([Math.cos(b.yaw ?? 0), Math.sin(b.yaw ?? 0)], i * 2); const q = (i * 0.6180339) % 1; tint.set(b.hue ? b.hue.map((c) => c * 0.5) : [0.17 + 0.07 * q, 0.17 + 0.03 * q, 0.18 - 0.01 * q], i * 3); }); g.setAttribute('iTurn', new THREE.InstancedBufferAttribute(turn, 2)); g.setAttribute('iTint', new THREE.InstancedBufferAttribute(tint, 3)); g.setAttribute('iAt', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('iSize', new THREE.InstancedBufferAttribute(size, 4));
    const m = new THREE.MeshBasicNodeMaterial({ fog: false }), A: N = attribute('iAt', 'vec4'), S: N = attribute('iSize', 'vec4'), own: N = (positionGeometry as N).mul(S.xyz); const T: N = attribute('iTurn', 'vec2'); m.positionNode = this.stands(A, vec3(own.x.mul(T.x).sub(own.z.mul(T.y)), own.y, own.x.mul(T.y).add(own.z.mul(T.x))), isReal);
    const p: N = varying(own.add(vec3(0, A.y, 0))), nn: N = varying(normalGeometry as N), seed: N = varying(A.w), kind: N = varying(S.w), top: N = varying(S.y.sub(own.y)), { sky, ground, lit, power } = this.air;
    const flat: N = step(abs(nn.y), 0.5), across: N = mix(p.x, p.z, step(0.5, abs(nn.x))), cell: N = vec2(across.div(seed.mul(1.1).add(1.7)).add(seed.mul(17)), p.y.div(3)), id: N = floor(cell), f: N = fract(cell), blur: N = max(fwidth(cell.x), fwidth(cell.y)), fine: N = smoothstep(0.9, 0.3, blur);
    const w: N = hash(id.x.mul(31.7).add(id.y.mul(517.3)).add(seed.mul(9173))), w2: N = fract(w.mul(97.3)), w3: N = fract(w.mul(391.7)), pane: N = smoothstep(0.17, 0.22, f.x).mul(smoothstep(0.83, 0.78, f.x)).mul(smoothstep(0.24, 0.3, f.y)).mul(smoothstep(0.84, 0.78, f.y)).mul(flat).mul(step(0.5, kind)).mul(step(kind, 1.5));
    const slab: N = smoothstep(0.93, 1, f.y).add(smoothstep(0.05, 0, f.y)).mul(flat).mul(fine), stain: N = (mx_noise_float(vec3(across.mul(0.35), p.y.mul(0.05), seed.mul(40))) as N).mul(0.3).add((mx_noise_float(vec3(across.mul(0.09), p.y.mul(0.09), seed.mul(9))) as N).mul(0.3)).add(0.95);
    const stone: N = (varying(attribute('iTint', 'vec3')) as N).mul(stain).mul(float(1).sub(slab.mul(0.3))), day: N = mix(ground, sky, nn.y.mul(0.5).add(0.5)).mul(mix(float(0.55), float(1), abs(nn.x))).mul(smoothstep(-250, -10, p.y).mul(0.7).add(0.3));
    const hue: N = mix(mix(vec3(1, 0.52, 0.2), vec3(1, 0.74, 0.42), w2), vec3(0.5, 0.78, 1), step(0.87, w3)), on: N = step(float(1).sub(lit), w), room: N = hue.mul(w2.mul(1.3).add(0.35)).mul(f.y.mul(0.5).add(0.65));
    // (where a window is less than a dot there is the mean of them, or they would swim as they go by)
    const windows: N = mix(vec3(1, 0.6, 0.3).mul(lit).mul(0.3), room.mul(on).mul(pane), fine).mul(flat).mul(step(0.5, kind)).mul(step(kind, 1.5)).mul(power);
    // a terrace: shops under it, one long bright strip; and what falls from it on the wall below
    const strip: N = vec3(1, 0.55, 0.24).mul(step(1.5, kind)).mul(mix(float(0.25), smoothstep(0.25, 0.4, fract(across.div(2.2))).mul(0.8).add(0.3), fine)).mul(flat.mul(0.9).add(step(nn.y, -0.5).mul(1.5))).mul(power);
    const crown: N = smoothstep(1.4, 0.2, top).mul(flat).mul(0.16);
    m.colorNode = this.far(stone.mul(day.add(crown)).mul(mix(float(1), float(0.4), pane.mul(fine))).add(windows).add(strip)) as never;
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; this.group.add(mesh); return mesh;
  }
  private signs(list: readonly Sign[], isReal: boolean): THREE.Mesh {
    for (const sign of list) this.every.push({ sign, real: isReal });
    const n = list.length, quad = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(), at = new Float32Array(n * 4), size = new Float32Array(n * 4), hue = new Float32Array(n * 3), c = new THREE.Color(); g.index = quad.index; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, quad.attributes[k]); g.instanceCount = n;
    list.forEach((s, i) => { at.set([s.x, s.y, s.z, (i * 0.618) % 1], i * 4); size.set([s.w, s.h, s.along ? 1 : 0, 0], i * 4); c.setHex(s.hue).toArray(hue, i * 3); }); g.setAttribute('iAt', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('iSize', new THREE.InstancedBufferAttribute(size, 4)); g.setAttribute('iHue', new THREE.InstancedBufferAttribute(hue, 3));
    const m = new THREE.MeshBasicNodeMaterial({ fog: false, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), A: N = attribute('iAt', 'vec4'), S: N = attribute('iSize', 'vec4'), P: N = positionGeometry, wide: N = P.x.mul(S.x).mul(1.9), high: N = P.y.mul(S.y).mul(1.25);
    m.positionNode = this.stands(A, mix(vec3(0, high, wide), vec3(wide, high, 0), S.z), isReal);
    // strokes as of written words, in a frame of tube, with a glow round it. No word one could read
    const u: N = varying(vec2(P.x.mul(1.9), P.y.mul(1.25))), s: N = varying(vec2(S.x, S.y)), id: N = varying(A.w), ax: N = abs(u.x), ay: N = abs(u.y), inside: N = step(ax, 0.5).mul(step(ay, 0.5)), letters: N = u.y.add(0.5).mul(s.y).div(s.x.mul(1.05)), row: N = floor(letters), q: N = vec2(u.x.add(0.5).mul(5), fract(letters).mul(5)), k: N = hash(floor(q.x).add(floor(q.y).mul(7.1)).add(row.mul(53.3)).add(id.mul(977)));
    const blur: N = max(fwidth(q.x), fwidth(q.y)), stroke: N = mix(float(0.36), smoothstep(0.5, 0.6, k).mul(smoothstep(0.02, 0.2, fract(q.x))).mul(smoothstep(0.02, 0.2, fract(q.y))).mul(step(ax, 0.4)), smoothstep(1, 0.35, blur)), rim: N = smoothstep(0.42, 0.45, max(ax, ay.mul(s.y).sub(s.y.sub(s.x).mul(0.5)).div(s.x))).mul(inside), aura: N = exp(max(ax.sub(0.42), 0).mul(-9)).mul(exp(max(ay.sub(0.46), 0).mul(-16))).mul(0.16);
    const d: N = length((positionWorld as N).sub(cameraPosition)), fade: N = exp(d.div(-300)).mul(smoothstep(HALF * 0.95, HALF * 0.7, abs(positionWorld.z))), flick: N = mix(float(1), step(0.2, fract(sin(floor((this.t as N).mul(9)).add(id.mul(99))).mul(431))), step(0.965, id));
    m.colorNode = (varying(attribute('iHue', 'vec3')) as N).mul(stroke.mul(inside).mul(2.4).add(rim.mul(1.5)).add(aura)).mul(fade).mul(this.air.power).mul(flick);
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 1; this.group.add(mesh); return mesh;
  }
  private river(): void {
    const m = new THREE.MeshBasicNodeMaterial({ fog: false }), p: N = positionWorld, z: N = p.z.add(this.gone), t: N = this.t, wave: N = mx_noise_float(vec3(p.x.mul(0.16), z.mul(0.03), t.mul(0.25))), long: N = mx_noise_float(vec3(p.x.mul(0.05), z.mul(0.006), 3)), glint: N = smoothstep(0.16, 0.6, wave.add(long.mul(0.5)));
    m.colorNode = this.far(mix(vec3(0.03, 0.04, 0.07), this.air.sky, float(0.3)).add(mix(vec3(1, 0.5, 0.2), vec3(1, 0.12, 0.36), smoothstep(-0.2, 0.3, long)).mul(glint).mul(0.5).mul(this.air.power))) as never;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(420, ROUND).rotateX(-Math.PI / 2), m); mesh.position.y = RIVER; mesh.frustumCulled = false; this.bed = mesh; this.group.add(mesh);
  }
}

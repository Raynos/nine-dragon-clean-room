// The towers as one draw: every block of a list (clothe.ts) as a box, painted by formula (paint.ts). For the gorge by the cable car, the
// valley round the train and whatever else shows many houses at once.
//
//   const mesh = towers(blocks, { air, line, place: (at, own) => own.add(at.xyz), far: (colour) => haze(colour) });
//
// The blocks nearest to `line` are drawn first, so that the chip leaves out most of what stands behind them.
//
// A place that never changes is packed beforehand, and then nothing is reckoned on the page: towersOf(packs, { air, place, far }).
//
// Cost: one draw, 12 triangles a block; a second one where there are round things, 80 triangles each.
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { Fn, normalLocal, varying } from 'three/tsl';
import { abs, attribute, cameraPosition, dot, float, fract, fwidth, mix, normalGeometry, positionGeometry, positionWorld, smoothstep, step, vec3, vec4 } from '../tsl';
import { mx_noise_float } from 'three/tsl';
import { houseColour, noiseWhere, type Air } from './paint';
import type { Piece } from './clothe';

type N = any;
export interface Towers {
  air: Air; /** points an eye goes past: what is near them is drawn first */ line: readonly (readonly [number, number, number])[];
  /** the place of a corner: `at` the block's middle and its seed, `own` the corner from there, already turned */ place: (at: N, own: N) => N;
  /** what the air does to a colour on the way to the eye */ far: (colour: N) => N;
  /** signs drawn elsewhere that light the walls round them; the list's own neon does so by itself. `hy` half its height, `hue` 0 to 1 */ lamps?: readonly Lamp[];
}
export interface Lamp { x: number; y: number; z: number; hy: number; hue: readonly [number, number, number] }
/** how far a sign's light is reckoned, m */
const REACH = 18;
/** For each block the one lamp that lights it most: its number, or -1. Looked up in slices along z, or it would be fifty million pairs */
function nearest(list: readonly Piece[], lamps: readonly Lamp[]): Int32Array {
  const best = new Int32Array(list.length).fill(-1), away = new Float32Array(list.length).fill(REACH), slices = new Map<number, number[]>(), S = 12;
  lamps.forEach((l, i) => { for (let k = Math.floor((l.z - REACH) / S); k <= Math.floor((l.z + REACH) / S); k++) { const s = slices.get(k); if (s) s.push(i); else slices.set(k, [i]); } });
  list.forEach((b, i) => {
    if (b.kind === 7) return; const r = Math.hypot(b.hx, b.hz), seen = new Set<number>();
    for (let k = Math.floor((b.z - r) / S); k <= Math.floor((b.z + r) / S); k++) for (const j of slices.get(k) ?? []) {
      const l = lamps[j]; if (seen.has(j) || Math.abs(l.x - b.x) > r + REACH) continue; seen.add(j);
      const dx = l.x - b.x, dz = l.z - b.z, c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0), d = Math.hypot(Math.max(0, Math.abs(dx * c + dz * s) - b.hx), Math.max(0, Math.abs(l.y - b.y) - b.hy - l.hy), Math.max(0, Math.abs(dz * c - dx * s) - b.hz)) / Math.sqrt(0.4 + Math.min(1, l.hy / 4));
      if (d < away[i]) { away[i] = d; best[i] = j; }
    }
  });
  return best;
}
const ends = (q: number): number => (q * 0.6180339) % 1;
/** a ball with a few dents, for crowns, lanterns and heads: 80 triangles */
function ball(): THREE.BufferGeometry { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.93 + 0.11 * Math.sin(x * 5 + y * 3) * Math.sin(z * 4 + y * 5); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; }
/** Towers ready to be drawn: `n` of them in `bytes`, 36 each, list after list just as the graphics chip reads them, so that a file of them needs no unpacking.
 *  place and seed (4 x int16, a whole is `span` m), half sizes and kind (4 x uint16, `wide` m and 16), the nearest lamp on the block's own axes and half its height (4 x int16, NEAR m),
 *  cosine and sine of the turn (2 x int16), the lamp's colour (4 x uint8), the block's own (4 x uint8, its root) */
export interface Packed { n: number; span: number; wide: number; round: boolean; bytes: ArrayBuffer; from: number; /** the ball round them all: middle and radius, m, where they were packed. Whoever moves them moves it too with the mesh (its `userData.pack`), and lets the renderer leave out what is not in view */ ball?: readonly [number, number, number, number] }
const LAMP_SPAN = 200, EACH = 36;
/** The slow part, a second for fifty thousand: for a place that never changes do it beforehand and ship the bytes */
/** `most`: in groups that stand close together, so many in each at most, so that those out of view cost nothing. One draw each */
export function pack(all: readonly Piece[], line: Towers['line'], signs: readonly Lamp[] = [], most = Infinity, original?: readonly Piece[]): Packed[] {
  // (a tube of neon of two metres and more lights what stands near it)
  const lamps = [...signs, ...all.filter((b) => b.kind === 7 && b.hue && Math.max(b.hy, b.hx, b.hz) > 0.9).map((b): Lamp => ({ x: b.x, y: b.y, z: b.z, hy: b.hy, hue: b.hue! })), ...all.filter((b) => b.kind === 3).flatMap((b): Lamp[] => { const w = Math.max(b.hx, b.hz), n = Math.max(1, Math.round(w / 3)), c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0); return Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n * 2 - 1) * w, u = b.hx > b.hz ? a : 0, v = b.hx > b.hz ? 0 : a; return { x: b.x + u * c - v * s, y: b.y, z: b.z + u * s + v * c, hy: 1, hue: [1, 0.55, 0.24] as const }; }); })];
  return [false, true].flatMap(round => {
    const list = all.filter(b => !!b.round === round);
    if (!list.length) return [];
    // Cutting a doorway can split the widest wall. Keep the packing
    // scale for its neighbours and still allow a taller new centre.
    const scale = original ? list.concat(original.filter(b => !!b.round === round)) : list;
    return (round || list.length <= most ? [list] : groups(list, most)).map(l => lay(l, line, lamps, round, scale));
  });
}
/** halved along its longest side until each is small enough */
function groups(list: readonly Piece[], most: number): Piece[][] {
  if (list.length <= most) return [[...list]]; const long = (['x', 'y', 'z'] as const).map((k) => { let a = Infinity, b = -Infinity; for (const p of list) { a = Math.min(a, p[k]); b = Math.max(b, p[k]); } return { k, long: b - a }; }).reduce((a, b) => b.long > a.long ? b : a).k, by = [...list].sort((a, b) => a[long] - b[long]), half = by.length >> 1;
  return [...groups(by.slice(0, half), most), ...groups(by.slice(half), most)];
}
function ballRound(list: readonly Piece[]): [number, number, number, number] {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (const b of list) { const q = Math.hypot(b.hx, b.hz); [b.x, b.y, b.z].forEach((v, i) => { const h = i === 1 ? b.hy : q; lo[i] = Math.min(lo[i], v - h); hi[i] = Math.max(hi[i], v + h); }); }
  const m = lo.map((v, i) => (v + hi[i]) / 2); let r = 0; for (const b of list) r = Math.max(r, Math.hypot(Math.abs(b.x - m[0]) + Math.hypot(b.hx, b.hz), Math.abs(b.y - m[1]) + b.hy, Math.abs(b.z - m[2]) + Math.hypot(b.hx, b.hz))); return [m[0], m[1], m[2], r].map((v) => Math.round(v * 10) / 10) as [number, number, number, number];
}
function lay(list: readonly Piece[], line: Towers['line'], lamps: readonly Lamp[], round: boolean, whole: readonly Piece[]): Packed {
  // (all groups on one scale, so that they share one material)
  let span = 1, wide = 1; for (const b of whole) { span = Math.max(span, Math.abs(b.x), Math.abs(b.y), Math.abs(b.z)); wide = Math.max(wide, b.hx, b.hy, b.hz); }
  const n = list.length, bytes = new ArrayBuffer(n * EACH), { at, size, by, turn, dye, tint } = lists({ n, bytes, from: 0 }), lit = nearest(list, lamps), S = 32767, one = (v: number): number => Math.round(Math.min(1, Math.max(-1, v)) * S), byte = (v: number): number => Math.round(Math.min(1, Math.max(0, v)) * 255);
  const few = line.filter((_, i) => i % 4 === 0 || i === line.length - 1), away = Float32Array.from(list, (b) => { let d = Infinity; for (const p of few) d = Math.min(d, Math.hypot(p[0] - b.x, p[1] - b.y, p[2] - b.z)); return d - Math.max(b.hx, b.hz); }), order = Array.from(list, (_, i) => i).sort((a, b) => away[a] - away[b]);
  order.forEach((from, i) => {
    const b = list[from], q = ends(from), c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0), l = lamps[lit[from]]; at.set([one(b.x / span), one(b.y / span), one(b.z / span), one(q)], i * 4); size.set([b.hx, b.hy, b.hz].map((v) => Math.max(1, Math.round(v / wide * 65535))), i * 4); size[i * 4 + 3] = Math.round((b.kind ?? 1) / 16 * 65535); turn.set([one(c), one(s)], i * 2);
    if (l) { by.set([(l.x - b.x) * c + (l.z - b.z) * s, l.y - b.y, (l.z - b.z) * c - (l.x - b.x) * s, l.hy].map((v) => one(v / LAMP_SPAN)), i * 4); dye.set(l.hue.map(byte), i * 4); }
    // (a lamp's colour is its own; a wall's is half of what was asked, for the light on it is bright)
    tint.set((b.hue ? b.hue.map((v) => b.kind === 7 ? v : v * 0.5) : [0.17 + 0.07 * q, 0.17 + 0.03 * q, 0.18 - 0.01 * q]).map((v) => byte(Math.sqrt(Math.max(0, v)))), i * 4);
  });
  return { n, span, wide, round, bytes, from: 0, ball: ballRound(list) };
}
/** the lists inside the bytes */
function lists({ n, bytes, from }: Pick<Packed, 'n' | 'bytes' | 'from'>) { return { at: new Int16Array(bytes, from, n * 4), size: new Uint16Array(bytes, from + n * 8, n * 4), by: new Int16Array(bytes, from + n * 16, n * 4), turn: new Int16Array(bytes, from + n * 24, n * 2), dye: new Uint8Array(bytes, from + n * 28, n * 4), tint: new Uint8Array(bytes, from + n * 32, n * 4) }; }
export const packedSize = (n: number): number => n * EACH;
export const towers = (all: readonly Piece[], how: Towers): THREE.Mesh => towersOf(pack(all, how.line, how.lamps), how);
export function towersOf(packs: readonly Packed[], how: Omit<Towers, 'line' | 'lamps'>): THREE.Mesh {
  const looks = new Map<string, THREE.Material>(), [first, ...more] = packs.map((p) => { const m = draw(p, how, p.round ? ball() : new THREE.BoxGeometry(2, 2, 2), looks); m.userData.pack = p; m.name = p.round ? 'round things on the towers' : 'towers'; return m; }); if (more.length) first.add(...more); return first;
}
function draw(p0: Packed, { air, place, far }: Omit<Towers, 'line' | 'lamps'>, box: THREE.BufferGeometry, looks: Map<string, THREE.Material>): THREE.Mesh {
  const g = new THREE.InstancedBufferGeometry(), l = lists(p0); if (box.index) g.index = box.index; for (const k of ['position', 'normal']) g.setAttribute(k, box.attributes[k]); g.instanceCount = p0.n;
  for (const [name, a, k] of [['iAt', l.at, 4], ['iSize', l.size, 4], ['iTurn', l.turn, 2], ['iLamp', l.by, 4], ['iDye', l.dye, 4], ['iTint', l.tint, 4]] as const) g.setAttribute(name, new THREE.InstancedBufferAttribute(a, k, true));
  const id = `${p0.round} ${p0.span} ${p0.wide}`, known = looks.get(id); if (known) { const mesh = new THREE.Mesh(g, known); mesh.frustumCulled = false; return mesh; }
  const m = new THREE.MeshBasicNodeMaterial({ fog: false }), A: N = (attribute('iAt', 'vec4') as N).mul(vec4(p0.span, p0.span, p0.span, 1)), S: N = (attribute('iSize', 'vec4') as N).mul(vec4(p0.wide, p0.wide, p0.wide, 16)), T: N = attribute('iTurn', 'vec2'), tint0: N = (attribute('iTint', 'vec4') as N).rgb, own: N = (positionGeometry as N).mul(S.xyz), round = (v: N): N => vec3(v.x.mul(T.x).sub(v.z.mul(T.y)), v.y, v.x.mul(T.y).add(v.z.mul(T.x)));
  // (the slopes have to turn with the boxes, or the shade in corners takes every turned wall for a rough one and strews it with grain)
  m.positionNode = (Fn as N)(() => { (normalLocal as N).assign(round(normalGeometry)); return place(A, round(own)); })();
  // (a chip passes at most 16 values from corners to a pixel, and a page's own passes need some of them: so these go four to a list, and what follows from another isn't passed)
  const from: N = varying(vec4(own, A.y)), much: N = varying(vec4(S.w, S.y, A.w, S.x.min(S.z))), out: N = varying(round(normalGeometry)), p: N = vec3(from.x, from.y.add(from.w), from.z), flat: N = varying(normalGeometry as N), kind: N = much.x, hue: N = varying(tint0.mul(tint0)), across: N = mix(p.x, p.z, step(0.5, abs(flat.x)));
  // the nearest neon: a tube upright, so its light falls off with the way to its nearest point; a wall that looks away gets none
  const L: N = varying((attribute('iLamp', 'vec4') as N).mul(LAMP_SPAN)), dye: N = varying((attribute('iDye', 'vec4') as N).rgb), to: N = L.xyz.sub(from.xyz), up: N = to.y.sub(to.y.clamp(L.w.negate(), L.w)), way: N = vec3(to.x, up, to.z), r2: N = dot(way, way), neon: N = dye.mul(smoothstep(-0.6, 0.4, dot(flat, way.div(r2.add(0.05).sqrt())))).mul(float(1).div(r2.div(13).add(1))).mul(smoothstep(REACH * REACH, 60, r2)).mul(2.2);
  const wall: N = houseColour(air, { p, flat, out, y: (positionWorld as N).y, top: much.y.sub(from.y), seed: much.z, kind, tint: hue, neon, broad: much.w });
  // the market's canvas, lit from beneath, in stripes
  const awning: N = step(abs(kind.sub(4)), 0.4), canvas: N = hue.mul(vec3(1.5, 0.95, 0.55)).mul(awning).mul(mix(float(1), step(0.5, fract(across.div(0.56))).mul(0.75).add(0.45), smoothstep(0.6, 0.2, fwidth(across.div(0.56))))).mul(noiseWhere(awning, p.mul(0.9)).mul(0.5).add(0.85)).mul(air.power);
  m.colorNode = far(wall.add(canvas));
  // a tree's crown is no ball: leaves stand out at its edge, and one sees through it here and there
  if (!box.index) { const eye: N = (cameraPosition as N).sub(positionWorld).normalize(), rim: N = abs(dot(out.normalize(), eye)), holes: N = (mx_noise_float(p.mul(3.1)) as N).mul(0.6).add((mx_noise_float(p.mul(8.5)) as N).mul(0.5)); m.side = THREE.DoubleSide; m.alphaTest = 0.5; m.opacityNode = step(step(abs(kind.sub(10)), 0.4).mul(float(0.62).sub(rim).add(holes.mul(0.9))), 0.18); }
  looks.set(id, m); const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; return mesh;
}

// The gorge's rock (row L12): tilted beds of broken stone, wet runs with rust and lime, moss, and old fig roots over the edge. One
// painted wall (rock.webp) and the form that belongs to it (rock-form.webp and .json, tools/look/green/rock.py): the same painting
// says where a ledge stands out, how it catches the light and where it shines. All rock of a place is one `Rock`: one mesh, one draw.
//
//   const rock = new Rock(); rock.at(where, turn, () => cliff(rock, green, { seed, wide, high, near }));
//   const stone = rockMaterial(await rockSheets()); add(rock.build(), stone);
//
// A face has the middle of its foot at the origin, faces +z and stands out up to about 3 m. What is green goes into the place's `Green`.
import { common } from '../common';
import * as THREE from 'three/webgpu';
import { sheet } from '../sheet';
import { cameraPosition } from 'three/tsl';
import { dFdx, dFdy, dot, float, floor, fract, length, max, mix, normalGeometry, normalize, positionView, positionWorld, sin, smoothstep, texture, transformNormalToView, uv, vec2, vec3 } from '../tsl';
import { grad } from '../parts/grad';
import type { V3 } from '../parts/shape';
import { dice } from '../stand/street';
import { between } from '../things/make';
import type { Green } from './green';
import { climber } from './plants';
import form from './rock-form.json';
import formUrl from './rock-form.ktx2?url';
import paintUrl from './rock.ktx2?url';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
export interface Cliff { seed: number; wide: number; high: number; /** 1 within 25 m: a corner every .4 m. 0 beyond: every 1.6 m */ near: 0 | 1; /** metres it leans back from its foot to its top */ lean?: number; /** its top is not the top of the wall: no roots, no leaves over it */ cut?: boolean; /** 0 to 1: how much hangs over its top, .5 if left out */ green?: number }

const OUT = form.out.map((row) => row.split(' ').map(Number)), smooth = (t: number): number => t * t * (3 - 2 * t), odd = (a: number, b: number): number => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
/** how far the painted stone stands out, 0 to 1, at a place on the sheet */
const stands = (u: number, v: number): number => { const x = u * form.nx - .5, y = v * (form.ny - 1), i = Math.floor(x), j = Math.min(form.ny - 2, Math.floor(y)), f = x - i, g = y - j, at = (a: number, b: number): number => OUT[Math.min(form.ny - 1, Math.max(0, b))]![((a % form.nx) + form.nx) % form.nx]!; return ((at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g) / 99; };
const cloud = (x: number, y: number, s: number): number => { const i = Math.floor(x), j = Math.floor(y), f = smooth(x - i), g = smooth(y - j), q = (a: number, b: number): number => odd(a + s * 17, b + s * 5); return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g; };

/** where on the sheet a point of a face lies: `down` in metres from its top. Below the first half the lower half comes again and again */
const sheetAt = (down: number): number => { const v = down / form.high; return v < 1 ? v : form.half + ((v - form.half) % (1 - form.half)); };
/** how far the rock stands out at (x, y), for whoever hangs something on it */
export function standsOut(o: Cliff): (x: number, y: number) => number {
  const r = dice(o.seed * 53 + 17), shift = r(), lean = o.lean ?? o.high * .06, skip = o.cut ? form.half * form.high : 0;
  return (x, y) => { const big = (cloud(x * .09, y * .06, o.seed) - .5) * 2.4 + (cloud(x * .27, y * .2, o.seed + 3) - .5) * .7; return Math.max(-.7, .55 + big + stands(shift + x / form.wide - Math.floor(shift + x / form.wide), sheetAt(o.high - y + skip)) * 1.25 - lean * y / o.high); };
}

export class Rock {
  private p: number[] = []; private n: number[] = []; private t: number[] = []; private index: number[] = []; private m = new THREE.Matrix4(); private readonly stack: THREE.Matrix4[] = []; private readonly v = new THREE.Vector3();
  get triangles(): number { return this.index.length / 3; }
  at(where: V3, turn: number, draw: () => void): void { this.stack.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(...where), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn * Math.PI / 180), new THREE.Vector3(1, 1, 1))); try { draw(); } finally { this.m = this.stack.pop()!; } }
  point(at: V3, n: V3, u: number, v: number): number { this.v.set(...at).applyMatrix4(this.m); this.p.push(this.v.x, this.v.y, this.v.z); this.v.set(...n).transformDirection(this.m); this.n.push(this.v.x, this.v.y, this.v.z); this.t.push(u, 1 - v); return this.p.length / 3 - 1; }
  tri(a: number, b: number, c: number): void { this.index.push(a, b, c); }
  build(): THREE.BufferGeometry { const g = new THREE.BufferGeometry(), count = this.p.length / 3, n = new Int8Array(count * 4); for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) n[i * 4 + k] = Math.round(this.n[i * 3 + k]! * 127); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2)); g.setIndex(count > 65535 ? new THREE.Uint32BufferAttribute(this.index, 1) : new THREE.Uint16BufferAttribute(this.index, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
}

export function cliff(rock: Rock, g: Green | null, o: Cliff): void {
  const { wide, high, near } = o, r = dice(o.seed * 53 + 17), shift = r(), z = standsOut(o), step = near ? .4 : 1.6, cols = Math.max(2, Math.round(wide / step)), skip = o.cut ? form.half * form.high : 0, d = step * .6;
  // rows from the top down, with a row more wherever the sheet begins again
  const stops: { y: number; v: number }[][] = [[]], loop = (1 - form.half) * form.high, first = form.high - skip; { const n = Math.max(2, Math.round(high / step)), ys = Array.from({ length: n + 1 }, (_, i) => i / n * high); for (let e = first; e < high; e += loop) ys.push(e, e + 1e-6); ys.sort((a, b) => a - b); let was = sheetAt(skip); for (const down of ys) { const turns = (down - first) / loop, end = turns > -1e-9 && Math.abs(turns - Math.round(turns)) < 1e-9, v = end ? 1 : sheetAt(down + skip); if (v < was - .2) stops.push([]); stops[stops.length - 1]!.push({ y: high - down, v }); was = v; } }
  const xs = Array.from({ length: cols + 1 }, (_, i) => (i / cols - .5) * wide), rim = (x: number): number => (cloud(x * .35, 1, o.seed + 7) - .5) * .9; // (its top edge is no ruled line)
  const place = (x: number, y: number): V3 => [x, y + (o.cut ? 0 : rim(x) * smooth(Math.min(1, Math.max(0, (y - high + 3) / 3)))), z(x, y)];
  const facing = (x: number, y: number): V3 => { const n: V3 = [-(z(x + d, y) - z(x - d, y)) / (2 * d), -(z(x, y + d) - z(x, y - d)) / (2 * d), 1], l = Math.hypot(...n); return [n[0] / l, n[1] / l, n[2] / l]; };
  for (const part of stops) { let was: number[] | null = null; for (const { y, v } of part) { const now = xs.map((x) => rock.point(place(x, y), facing(x, y), shift + x / form.wide, v)); if (was) for (let i = 0; i < cols; i++) { rock.tri(was[i]!, now[i]!, now[i + 1]!); rock.tri(was[i]!, now[i + 1]!, was[i + 1]!); } was = now; } }
  // the top runs back, and both ends are closed
  const back = -1.2, lid = (a: V3[], n: V3, u: (q: V3) => number, v: (q: V3) => number, turned: boolean): void => { let was: [number, number] | null = null; for (const q of a) { const b: V3 = [q[0], q[1], back], now: [number, number] = [rock.point(q, n, u(q), v(q)), rock.point(b, n, u(b), v(b))]; if (was) { if (turned) { rock.tri(was[0], now[0], now[1]); rock.tri(was[0], now[1], was[1]); } else { rock.tri(was[0], now[1], now[0]); rock.tri(was[0], was[1], now[1]); } } was = now; } };
  lid(xs.map((x) => place(x, high)), [0, 1, 0], (q) => shift + q[0] / form.wide, (q) => form.half + .05 + (q[2] - back) / form.high, true);
  const rows = Math.max(2, Math.round(high / step)); for (const e of [-1, 1] as const) lid(Array.from({ length: rows + 1 }, (_, i) => place(e * wide / 2, high * (1 - i / rows))), [e, 0, 0], (q) => shift + e * wide / 2 / form.wide - e * (q[2] - back) / form.wide, (q) => { const v = form.half + .02 + ((high - q[1]) / form.high) % (1 - form.half - .04); return v; }, e > 0);
  // leaves that hang over the top and out of ledges: real ones, or its outline would be bare against the sky
  if (g && !o.cut) { const hang = o.green ?? .5; for (let i = 0, n = Math.round(wide * hang * (near ? .4 : .16)); i < n; i++) { const x = between(r, -.47, .47) * wide, y = r() < .6 ? high : high - between(r, 1, Math.min(9, high * .5)), q = place(x, y); g.at([q[0], q[1], q[2] - .12], 0, () => climber(g, { seed: Math.floor(r() * 1e6), near: 0, wide: between(r, .8, 2.4), drop: between(r, .6, 2.6), out: .35, crown: between(r, .2, .5) })); } }
}

export async function rockSheets(): Promise<{ paint: THREE.Texture; form: THREE.Texture }> { const load = (url: string, colour: boolean): Promise<THREE.Texture> => sheet(url, (t) => { t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.MirroredRepeatWrapping; /* (for the fine grain; the wall itself never leaves the sheet) */ t.anisotropy = 8; }); const [paint, shape] = await Promise.all([load(paintUrl, true), load(formUrl, false)]); return { paint, form: shape }; }
/** `wet` 0 to 1: rain on all of it. Where water runs in the painting it always shines. */
export function rockMaterial(sheets: { paint: THREE.Texture; form: THREE.Texture }): THREE.MeshStandardNodeMaterial & { wet: { value: number } } {
  const mat = new THREE.MeshStandardNodeMaterial() as THREE.MeshStandardNodeMaterial & { wet: { value: number } }, rain = common(0), st: N = uv(), P: N = positionView, away: N = length(positionWorld.sub(cameraPosition));
  mat.name = 'rock'; mat.wet = rain as unknown as { value: number }; mat.metalness = 0;
  // The sheet comes again every 14 m, and its wet runs would stand like the bars of a cage. So the wall lies in patches of 5 to 15 m, one
  // going softly over into the next, and each shows the same height of the sheet from another place along it. Never mirrored: layers of rock all dip the same way
  const W: N = positionWorld, grey = (c: N): N => dot(c, vec3(.3, .59, .11)), drift: N = sin(W.x.mul(.071).sub(W.z.mul(.053)).add(W.y.mul(.09))).mul(.5).add(sin(W.y.mul(.047).add(W.x.mul(.11)).add(.6)).mul(.5));
  const patch: N = sin(W.x.mul(.29).add(W.z.mul(.37)).add(sin(W.y.mul(.23)).mul(1.3))).add(sin(W.y.mul(.31).add(W.x.mul(.17)).sub(W.z.mul(.13)).add(1.7))).mul(.5), at: N = patch.mul(.9).add(drift.mul(2.6)).add(20), first: N = floor(at);
  const lay = (n: N): { paint: N; shape: N } => { const to: N = vec2(st.x.add(fract(n.mul(.381966))), st.y); return { paint: grad(sheets.paint, to, st).rgb, shape: grad(sheets.form, to, st).rgb }; };
  const one = lay(first), next = lay(first.add(1)), swap: N = smoothstep(.36, .64, fract(at).add(grey(next.paint).sub(grey(one.paint)).mul(.2)));
  const tone: N = mix(vec3(.7, .75, .8), vec3(1.18, 1.09, .98), sin(W.x.mul(.043).add(W.z.mul(.061)).sub(W.y.mul(.052)).add(2.1)).mul(.3).add(drift.mul(.2)).add(.5)); // (wide soft changes of colour, 60 to 100 m)
  // (the moss is painted a bright green, and glowed in daylight: it is as light as before, and olive)
  const both: N = mix(one.paint, next.paint, swap), moss: N = smoothstep(.01, .09, both.g.sub(max(both.r, both.b)));
  const paint: N = mix(both, vec3(.92, .98, .46).mul(grey(both)), moss.mul(.75)).mul(tone), shape: N = mix(one.shape, next.shape, swap), close: N = smoothstep(4, 16, away).oneMinus();
  // close by the painting is too coarse: its own grain, six times smaller, goes on where it ends
  const fine: N = texture(sheets.paint, st.mul(vec2(6.3, 5.7)).add(vec2(.37, .11))).rgb, grain: N = dot(fine, vec3(.3, .59, .11)).div(.115), fineForm: N = texture(sheets.form, st.mul(vec2(6.3, 5.7)).add(vec2(.37, .11))).rg.sub(.5);
  // and once more for a lens that hangs right before the rock, as it does on every narrow path along it
  const nearest: N = smoothstep(1.2, 4.5, away).oneMinus(), tiny: N = st.mul(vec2(31.7, 28.9)).add(vec2(.71, .23)), dust: N = grey(texture(sheets.paint, tiny).rgb).div(.115), dustForm: N = texture(sheets.form, tiny).rg.sub(.5);
  const wet: N = max(shape.b, rain.mul(.75)), own: N = paint.mul(mix(float(1), grain.clamp(.45, 1.7), close.mul(.55))).mul(mix(float(1), dust.clamp(.4, 1.8), nearest.mul(.6)));
  mat.colorNode = own.mul(.92).mul(float(1).sub(rain.mul(shape.b.oneMinus()).mul(.42)));
  mat.roughnessNode = mix(float(.93), mix(float(.3), float(.5), smoothstep(12, 45, away)), wet);
  const slope: N = shape.rg.sub(.5).mul(3.4).mul(wet.mul(.35).oneMinus()).add(fineForm.mul(1.5).mul(close)).add(dustForm.mul(1.6).mul(nearest)), px: N = dFdx(P), py: N = dFdy(P), ux: N = dFdx(st), uy: N = dFdy(st), turn: N = ux.x.mul(uy.y).sub(uy.x.mul(ux.y)).sign(), right: N = normalize(px.mul(uy.y).sub(py.mul(ux.y)).mul(turn)), up: N = normalize(py.mul(ux.x).sub(px.mul(uy.x)).mul(turn));
  mat.normalNode = normalize(transformNormalToView(normalGeometry).sub(right.mul(slope.x)).add(up.mul(slope.y)));
  return mat;
}

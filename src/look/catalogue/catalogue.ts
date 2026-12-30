// Props of the art catalogue (tools/look/catalogue/make.mjs made them small): stalls, carts, scales, a payphone. All of them wear one
// material with one page of pictures, so everything that stands still in a place is one mesh and one draw.
//
//   const props = await openProps(), g = new Green();
//   g.at([2, 0, -4], 90, () => props.put(g, 'tea-cart', { near: 2, paint: 'cream' }));
//   place.things = [props.mesh(g)];
//
// A prop stands with the middle of its foot at the origin and its front to +z. One for the wall (`wall` in the table) has the middle of
// its back there, at its lowest point, and one that hangs (`hang`) its top. `PROPS` says the size of each in metres, and its paints.
import { turn } from '../../core/breath';
import * as THREE from 'three/webgpu';
import { once, ownPicture } from '../one-text';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { Green } from '../green/green';
import { attribute, float, max, mix, normalView, normalWorldGeometry, positionWorld, smoothstep, step, texture, vec3 } from '../tsl';
import { bakeNoise } from '../noise';
import few from './few.json';
import type { Forms } from './forms';
import binUrl from './market.bin?url';
import list from './market.json';
import pageUrl from './market.ktx2?url';
import { pictureAt } from '../pictures';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
export type PropName = keyof typeof list.props;
interface Level { corners: number; triangles: number; v: number[]; i: number[] }
export interface PropFacts { /** metres: wide, high, deep */ size: number[]; wall: boolean; /** it hangs: its origin is at its top, so that it can swing */ hang?: boolean; /** metres from the floor of its storey up to its lowest point */ rise?: number; /** how much of each material may wear a colour of the place, 0 to 1 */ painted?: number[]; /** 'own' is what it wears if nothing is said */ paints: string[]; reach: number; steps: number[]; /** from far off, in between if it has that, at hand */ near: Level[] }
export const PROPS = list.props as unknown as Readonly<Record<PropName, PropFacts>>;
export const PROP_NAMES = Object.keys(PROPS) as PropName[];

export interface PutProp {
  /** 2: at hand. 0: from about 25 m, flat pictures of its sides (nearer than 20 m you see the change). 1: between them, for the few big things that have it; the others then wear 2. Left out: 2, and from far off 0 by itself (forms.ts) */ near?: 0 | 1 | 2;
  /** another of its paints; a name it does not have is an error */ paint?: string;
  /** how dirty, 0 to 1: .5 if left out */ dirt?: number;
}
/** what is laid out for one fineness of one prop: read once, then copied as often as it stands somewhere */
interface Read { place: Float32Array; normal: Float32Array; at: Float32Array; mat: Uint8Array; rough: Uint8Array; open: Uint8Array; metal: Uint8Array; edge: Uint8Array; /** its own colour over the picture */ own: Float32Array; index: Uint32Array }

/** the triangles of the light forms, for each lot of props that is being drawn, and how many numbers its full ones are */
const lights = new WeakMap<Green, { far: number[]; full: number }>();

/** ms: how long what was unpacked for a place is kept */ const TIDY = 8000;
/** the props of one list */
export class Props<K extends string = PropName> {
  private readonly read = new Map<string, Read>();
  private paint: THREE.MeshStandardNodeMaterial | null = null;
  constructor(private readonly facts: Readonly<Record<K, PropFacts>>, private readonly bytes: Uint8Array, private readonly page: THREE.Texture) {}

  /** For fittings made to measure before a prop is turned into place (the eyepieces in telescope.ts). All copies share these arrays. */
  corners(name: K): Readonly<Read> { return this.level(name, 2); }

  /** Draws a prop into `g`. Returns its triangles */
  put(g: Green, name: K, o: PutProp = {}): number {
    const p = this.facts[name], q = this.level(name, o.near ?? 2), way = o.paint === undefined ? 0 : p.paints.indexOf(o.paint), dirt = o.dirt ?? .5; if (way < 0) throw new Error(`${name} has no paint ${o.paint}, only ${p.paints.join(', ')}`);
    const first = this.points(g, p, q, way, dirt); for (let i = 0; i < q.index.length; i += 3) g.tri(first + q.index[i]!, first + q.index[i + 1]!, first + q.index[i + 2]!);
    let of = lights.get(g); if (!of) lights.set(g, of = { far: [], full: 0 }); of.full += q.index.length; /* (what has one form only wears it from everywhere) */ const l = o.near === undefined && p.near.length > 1 ? this.level(name, 0) : q, at = l === q ? first : this.points(g, p, l, way, dirt); for (const i of l.index) of.far.push(at + i);
    return q.index.length / 3;
  }
  private points(g: Green, p: PropFacts, q: Read, way: number, dirt: number): number {
    return g.copies(q, dirt, (mat) => way * p.steps[mat]!);
  }
  /**
   * One prop by itself, for whoever draws many of it with a material of their own: position, normal, uv and `paint`. Multiply the page's
   * colour by paint.xyz (its own colour, and the shade in its corners); paint.w, 0 to 1, says how much of a colour of yours goes on top.
   */
  geometry(name: K, near: 0 | 1 | 2 = 2): THREE.BufferGeometry {
    const q = this.level(name, near), n = q.mat.length, g = new THREE.BufferGeometry(), paint = new Float32Array(n * 4), painted = this.facts[name].painted;
    for (let i = 0; i < n; i++) { const shade = .35 + .65 * q.open[i]! / 255; for (let e = 0; e < 3; e++) paint[i * 4 + e] = q.own[i * 3 + e]! ** 2 * shade; paint[i * 4 + 3] = painted?.[q.mat[i]!] ?? 0; }
    g.setAttribute('position', new THREE.BufferAttribute(q.place, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q.normal, 3)); g.setAttribute('uv', new THREE.BufferAttribute(q.at, 2)); g.setAttribute('paint', new THREE.BufferAttribute(paint, 4)); g.setIndex(new THREE.BufferAttribute(q.index, 1)); g.name = name; return g;
  }
  get picture(): THREE.Texture { return this.page; }
  /** Everything that was put into `g`, as one mesh. Its light forms lie behind the full ones in the same index (`userData.forms`): a tenth of the triangles or less. Whoever draws it says which (forms.ts) */
  mesh(g: Green): THREE.Mesh {
    const m = new THREE.Mesh(g.build(), this.material()), { far = [], full = 0 } = lights.get(g) ?? {}, index = m.geometry.index!;
    /* (something else is drawn in it as well: that has no light form, and all stays as it is) */ if (index.count === full && far.length < full * .7) { const Kind = index.array.constructor as new (n: number) => Uint16Array | Uint32Array, both = new Kind(full + far.length); both.set(index.array as Uint16Array); both.set(far, full); m.geometry.setIndex(new THREE.BufferAttribute(both, 1)); m.geometry.setDrawRange(0, full); m.geometry.userData.forms = { full, light: far.length } satisfies Forms; }
    m.name = 'props of the catalogue'; m.castShadow = m.receiveShadow = true; return m;
  }
  material(): THREE.MeshStandardNodeMaterial { return this.paint ??= propsMaterial(this.page); }

  /** (while a place is laid out the same thing is asked for many times; afterwards nobody needs its loose numbers, and whoever does has them unpacked again) */ private tidies: ReturnType<typeof setTimeout> | undefined;
  private level(name: K, near: 0 | 1 | 2): Read {
    const key = `${name} ${near}`, had = this.read.get(key); if (!this.tidies) this.tidies = setTimeout(() => { this.tidies = undefined; this.read.clear(); }, TIDY); if (had) return had;
    const p = this.facts[name], { corners: n, triangles, v, i } = p.near[near === 2 ? p.near.length - 1 : Math.min(near, p.near.length - 1)]!, raw = new Uint8Array(n * 20), index = new Uint32Array(triangles * 3), look = new DataView(raw.buffer), k = p.reach / 32767;
    MeshoptDecoder.decodeVertexBuffer(raw, n, 20, this.bytes.subarray(v[0]!, v[0]! + v[1]!)); MeshoptDecoder.decodeIndexBuffer(new Uint8Array(index.buffer), index.length, 4, this.bytes.subarray(i[0]!, i[0]! + i[1]!));
    const r: Read = { place: new Float32Array(n * 3), normal: new Float32Array(n * 3), at: new Float32Array(n * 2), mat: new Uint8Array(n), rough: new Uint8Array(n), open: new Uint8Array(n), metal: new Uint8Array(n), edge: new Uint8Array(n), own: new Float32Array(n * 3), index };
    for (let c = 0; c < n; c++) { const b = c * 20; for (let e = 0; e < 3; e++) { r.place[c * 3 + e] = look.getInt16(b + e * 2, true) * k - (e === 1 ? p.hang ? p.size[1]! : -(p.rise ?? 0) : 0); r.normal[c * 3 + e] = look.getInt8(b + 8 + e) / 127; } r.mat[c] = raw[b + 6]!; r.rough[c] = raw[b + 7]!; r.open[c] = raw[b + 11]!; r.at[c * 2] = look.getUint16(b + 12, true) / 65535; r.at[c * 2 + 1] = look.getUint16(b + 14, true) / 65535; r.metal[c] = raw[b + 16]!; r.edge[c] = raw[b + 17]!; const own = look.getUint16(b + 18, true); r.own[c * 3] = (own >> 11) / 31; r.own[c * 3 + 1] = (own >> 5 & 63) / 63; r.own[c * 3 + 2] = (own & 31) / 31; }
    this.read.set(key, r); return r;
  }
}

/** where the things of each place's small file lie in it (tools/look/catalogue/few.mjs), and those files */
const FEW = few as unknown as Readonly<Record<string, Readonly<Record<string, Readonly<Record<string, readonly { v: number[]; i: number[] }[]>>>>>>, FILES = import.meta.glob<string>('./few/*.bin', { query: '?url', import: 'default', eager: true }), had = new Map<string, Promise<Uint8Array>>();
const bytesOf = (file: string): Promise<Uint8Array> => fetch(file).then((r) => { if (!r.ok) throw new Error(`props: ${r.status}`); return r.arrayBuffer(); }).then((b) => new Uint8Array(b));
/** a place's file: once, however many lists have things in it */
const fewOf = (place: string): Promise<Uint8Array> => { let is = had.get(place); if (!is) { is = bytesOf(FILES[`./few/${place}.bin`]!); had.set(place, is); is.catch(() => had.delete(place)); } return is; };

/** the things he names, and no others; or the whole list */
export interface Opens<K extends string> { <N extends K>(first: N, ...names: N[]): Promise<Props<N>>; (...names: readonly K[]): Promise<Props<K>> }

/** How a list is opened: its shapes and its page are fetched once, however often it is asked for. Whoever says what he needs of it, `openFinds('street-shrine')`, gets that alone, out of the small
 *  file of a place that has all of it; if there is none, or the list is here already, he gets the list. `list`: its name in few.json */
export function opener<K extends string>(facts: Readonly<Record<K, PropFacts>>, bin: string, pageAt: string, list = ''): Opens<K> {
  let opened: Promise<Props<K>> | null = null, page: Promise<THREE.Texture> | null = null; const some = new Map<string, Promise<Props<K>>>();
  const paged = (): Promise<THREE.Texture> => page ??= pictureAt(pageAt).then((p) => { p.colorSpace = THREE.SRGBColorSpace; p.flipY = false; p.anisotropy = 4; p.name = 'props of the catalogue'; p.needsUpdate = true; return p; }).catch((e: Error) => { page = null; throw e; });
  const made = (its: Readonly<Record<K, PropFacts>>, bytes: Promise<Uint8Array>): Promise<Props<K>> => Promise.all([bytes, paged(), MeshoptDecoder.ready]).then(([b, p]) => new Props(its, b, p));
  const whole = (): Promise<Props<K>> => opened ??= made(facts, bytesOf(bin)).catch((e: Error) => { opened = null; throw e; });
  const part = (place: string): Promise<Props<K>> => { let is = some.get(place); if (!is) { const its = Object.fromEntries(Object.entries(FEW[place]![list]!).map(([name, at]) => { const f = facts[name as K]; return [name, { ...f, near: f.near.map((l, n) => ({ ...l, ...at[n] })) }]; })) as Record<K, PropFacts>; is = made(its, fewOf(place)); some.set(place, is); is.catch(() => some.delete(place)); } return is; };
  return async (...names: readonly K[]) => { const place = opened || !names.length ? undefined : Object.keys(FEW).find((p) => FEW[p]![list] && names.every((n) => n in FEW[p]![list]!)); const is = await (place ? part(place) : whole()); /* (it is laid out next, in one go) */ await turn(); return is; };
}
export const openProps = opener(PROPS, binUrl, pageUrl);

/** how bright lit paper is: at its rim, and in the middle with the lamp behind it */
const RIM = 1.4, MIDDLE = 4.5;
/** They come new from the painter. Here the market gets at them: grime in the corners and along the foot, rubbed edges, a wet film on top */
export function propsMaterial(page: THREE.Texture, /** where the grime is looked up: positionLocal for what slides past */ place: N = positionWorld): THREE.MeshStandardNodeMaterial {
  // The catalogues share a sampler and surface treatment. The luggage van can
  // clone its own material without copying the atlas into userData.
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, map: page }); m.name = 'props'; m.userData.hangs = true;
  return Object.assign(m, once([propsMaterial, place], () => propsNodes(page, place)));
}
/** one noise for all of them: it was baked twice for every page of every district */ let baked: THREE.Texture | null = null;
function propsNodes(page: THREE.Texture, place: N): Pick<THREE.MeshStandardNodeMaterial, 'colorNode' | 'metalnessNode' | 'aoNode' | 'emissiveNode' | 'roughnessNode'> {
  const grain = baked ??= bakeNoise(), tint: N = attribute('aTint', 'vec4'), wear: N = attribute('aWind', 'vec4'), P: N = place, up: N = normalWorldGeometry.y, noise: N = texture(grain, P.xz.add(P.yy.mul(.73)).mul(.55)), fine: N = texture(grain, P.xy.add(P.zz.mul(.61)).mul(2.3));
  const open: N = tint.a, dirt: N = tint.r, edge: N = tint.g, rough: N = wear.x, metal: N = wear.y.mul(1.004), over: N = vec3(tint.b, wear.z, wear.w), own: N = ownPicture(page, 'map').rgb.mul(over.mul(over)), glows: N = step(rough, .002);
  // grime: thickest where little gets at it, in torn patches elsewhere; paint is off along edges where the noise says so
  const grime: N = smoothstep(.35, .95, open.oneMinus().mul(1.15).add(noise.r.mul(.62)).add(fine.r.mul(.18)).sub(.08)).mul(dirt).mul(1.3).min(.85), off: N = edge.mul(smoothstep(.5, .72, fine.r.add(noise.g.sub(.5).mul(.5)))).mul(dirt.mul(1.5).min(1)).mul(rough.oneMinus().mul(.5).add(.5));
  const worn: N = mix(own, own.mul(.45).add(vec3(.085, .078, .07)), off), held: N = mix(worn, worn.mul(.22).add(vec3(.012, .0095, .007)), grime);
  const colorNode = held.mul(mix(float(.93), float(1.07), noise.g)).mul(glows.oneMinus()); const metalnessNode = metal.mul(grime.oneMinus()).max(off.mul(.35)); const aoNode = mix(float(.3), float(1), open);
  // lit paper and bulbs have their own light, and paper does not shine
  const emissiveNode = own.mul(glows).mul(mix(float(RIM), float(MIDDLE), normalView.z.abs().pow(1.6)));
  // what lies open and level is damp from the hall's roof
  const film: N = smoothstep(.6, .95, up).mul(smoothstep(.4, .7, noise.r)).mul(open).mul(.5); const roughnessNode = max(mix(mix(rough, float(.86), grime.mul(.8)), float(.16), film), mix(float(.1), float(.92), glows));
  return { colorNode, metalnessNode, aoNode, emissiveNode, roughnessNode };
}

// Reads a head that tools/faces/pack.py made: 16-bit places, moves kept only where the skin moves, three pictures. On the site its shapes are packed once more (tools/packed-heads.ts).
// Millimetres in the file, metres on the page. Y is up, the face looks along +Z, the origin lies between the eyes.
import { Few } from './few';
import { listMoves } from './list';
import { expression, unfold, type Skin } from './expression';
import { tailoring } from '../town/tailoring';
import { atOnce, between, seen } from '../core/breath';
import { unpack } from '../core/packed';
import * as THREE from 'three/webgpu';
import { joints } from '../draw/joints';
import { whole } from '../look/let-go';
import { faceAt } from '../look/pictures';
import { bitmapAt } from '../look/bitmap';
import type { Look } from './person';

/** a phone's screen shows no pores: it gets the pictures of half the size for the close head too */
export const PHONE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

type Run = [offset: number, count: number];
type Places = [offset: number, count: number, reach: number];
export interface Piece {
  /** which .bin it lies in */
  file: string;
  points: number; triangles: number; index: Run; place: Places; normal: Run; uv?: Run; same?: Run;
  moves: Record<string, { at: Run; by: Places }>;
  shade?: Run; strip?: Run; along?: Run; low?: Run;
  /** hair: the piece of skin it rides on, and the point each of its own points moves with */
  rides?: string; root?: Run;
  /** hair: the two joints it hangs on (0 is the head), and how much it belongs to the second */
  bone?: Run; share?: Run;
}
export interface HeadFile {
  cards?: boolean;
  eyes: [number, number, number][]; radius: number; moves: string[]; parts: Record<string, Piece>;
  /** the edge of each lid from corner to corner: his right eye's upper and lower, then his left's */
  lids: [number, number, number][][];
  /** a strip of cloth tied round the head: rows of points, the upper edge first (mm) */
  band?: [number, number, number][][];
  /** how he looks (person.ts), if the shared table does not say it */
  look?: Look;
  lips: Record<'seam' | 'under nose' | 'chin', [number, number, number]>; crown: number;
  /** the painted colour of the neck (linear, before sun): bare skin of the body under it takes this tone */
  skin?: [number, number, number];
  /** long hair: joints from the head down (mm), and how thick the hair is round each */
  chains: { joints: [number, number, number][]; fat: number[]; swing?: number[]; front?: number }[];
}
export interface Head { file: HeadFile; data: Record<string, ArrayBuffer>; color: THREE.Texture; detail: THREE.Texture; mask: THREE.Texture; teeth: THREE.Texture; locks: THREE.Texture; cane?: THREE.Texture; diction?: boolean }

const urls = import.meta.glob<string>('./heads/**/*.{json,bin,webp,ktx2}', { query: '?url', import: 'default', eager: true });
const url = (path: string): string => { const u = urls[`./heads/${path}`]; if (!u) throw new Error(`No such file: heads/${path}`); return u; };

const pictures = new Map<string, Promise<THREE.Texture>>();
/** Each file once, by its address: the hair's sheet is the same for many heads, and the teeth are the same picture in every head's folder, which has one address once the site is
 *  built. (By its folder it lay on the graphics chip once for every head) */
function picture(path: string, colour: boolean): Promise<THREE.Texture> {
  const at = url(path); let is = pictures.get(at); if (!is) { is = fetched(path, colour); pictures.set(at, is); is.catch(() => pictures.delete(at)); } return is;
}
/** Ren Tao and Zhen, whom the lens gets nearest to, keep the relief of their skin uncompressed for the close head */
const skinOf = (name: string, what: string): string => (urls[`./heads/${name}/${what}.webp`] ? `${name}/${what}.webp` : `${name}/${what}.ktx2`);
/** Nobody is on the screen (he goes to another place): the heads' pictures leave the graphics card, for each person with a close head some 8 MB on Macs and phones and 17 on most PCs, for everybody else a quarter of that. The next body that wears them has them fetched again (let-go.ts) */
export function headsRest(): void { for (const p of pictures.values()) void p.then((t) => t.dispose()).catch(() => { /* (it never came) */ }); }
/** The hair's sheets and the teeth lie uncompressed: with half the edge they are 5 MB of a phone's graphics chip instead of 21. (Its alpha is how thick the hair is, so the colours are not multiplied by it.) Where it can't be done the picture stays as it is */
export async function halved(t: THREE.Texture): Promise<THREE.Texture> {
  const i = t.image as HTMLImageElement | ImageBitmap; if (typeof createImageBitmap !== 'function' || !(i.width > 1)) return t;
  try {
    t.image = await createImageBitmap(i, { resizeWidth: i.width >> 1, resizeHeight: i.height >> 1, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    t.needsUpdate = true;
    if ('close' in i) i.close();
  } catch { /* (as it came) */ }
  return t;
}
async function fetched(path: string, colour: boolean): Promise<THREE.Texture> {
  const p = await (path.endsWith('.ktx2') ? faceAt(url(path), !path.includes('-half.')) : bitmapAt(url(path), false).then((t) => (PHONE ? halved(t) : t)));
  p.flipY = false; p.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; p.anisotropy = 8;
  return p;
}

/** `sizes`: only the files needed, 'play' for the game's size, 'far' for a figure seen whole, 'close' and 'hair' for the full one. Without 'close' the pictures of the skin come at half their size */
export function readHead(name: string, sizes: string[]): Promise<Head> {
  const key = [name, ...sizes].join(); let one = read.get(key);
  if (!one) { one = load(name, sizes); read.set(key, one); one.catch(() => read.delete(key)); } // (a second body with the same head shares its files and pictures)
  return one.then(async (h) => { /* (off the card since: back before he shows his face) */ await Promise.all([h.color, h.detail, h.mask, h.cane].map((t) => t && whole(t).catch(() => undefined))); return h; });
}
const read = new Map<string, Promise<Head>>();
async function load(name: string, sizes: string[]): Promise<Head> {
  const size = sizes.includes('close') && !PHONE ? '' : '-half';
  const get = async (f: string): Promise<Response> => { const r = await fetch(url(`${name}/${f}`)); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r; };
  const info = get('head.json').then((r) => r.json() as Promise<HeadFile>);
  const [file, bins, color, detail, mask, teeth, locks, cane] = await Promise.all([
    info, Promise.all(sizes.map((f) => get(`${f}.bin`).then((r) => r.arrayBuffer()).then(unpack))),
    picture(`${name}/color${size}.ktx2`, true), picture(skinOf(name, `detail${size}`), false), picture(`${name}/mask${size}.ktx2`, false), picture(`${name}/teeth.webp`, true), info.then((f) => picture(f.cards ? 'cards.webp' : 'locks.webp', false)),
    name === 'ren-tao' ? picture(`${name}/cane${size}.ktx2`, false) : undefined,
  ]);
  return { file, data: Object.fromEntries(sizes.map((f, i) => [f, bins[i]])), color, detail, mask, teeth, locks, cane,
    diction: (name === 'ho' || name === 'officer') && !file.moves.includes('mouthPucker') };
}

/** `turn` also turns the normals with each move; hair and teeth do without. `slim`: for a body that has shoulders of its own */
export function geometry(head: Head, name: string, turn: boolean, slim = false): THREE.BufferGeometry {
  const key = `${name} ${turn} ${slim}`, had = ahead.get(head)?.get(key); if (had) { ahead.get(head)!.delete(key); return had; }
  return atOnce(shape(head, name, turn, slim));
}
/** shapes made beforehand, each for one body: `geometry` hands them out */
const ahead = new WeakMap<Head, Map<string, THREE.BufferGeometry>>();
// The street crew and its scene may ask for the same body while
// it is loading. Share the immutable result, never the drawing geometry.
const working = new WeakMap<Head, Map<string, Promise<Skin | undefined>>>();
async function turns(head: Head, name: string, turn: boolean, slim: boolean, key: string): Promise<Skin | undefined> {
  if (!seen() || typeof Worker === 'undefined' || !(head.file.parts[name]?.points >= 1000)) return;
  let jobs = working.get(head);
  if (!jobs) working.set(head, jobs = new Map());
  const active = jobs.get(key);
  if (active) return active;
  try {
    const next = tailoring().skin(expression(head, name, turn, slim));
    jobs.set(key, next);
    return await next;
  } catch { return; } // Workers can be disabled even when the constructor exists.
  finally { jobs.delete(key); }
}
/** The same shape a few milliseconds a picture, while something is on the screen: a face's moves take 60 to 130 ms, which in one go is a jerk. Before that nobody waits for a picture, and it is made at once */
export async function geometryAhead(head: Head, name: string, turn: boolean, slim = false, /** before the first picture too: the page only waits for the network just then */ early = false): Promise<void> {
  if (!early) if (typeof document === 'undefined' || document.documentElement.dataset?.shown !== 'yes') return;
  const key = `${name} ${turn} ${slim}`;
  if (ahead.get(head)?.has(key)) return;
  const prepared = await turns(head,name,turn,slim,key);
  const g = await between(shape(head, name, turn, slim, true, prepared));
  let all = ahead.get(head); if (!all) ahead.set(head, (all = new Map()));
  all.set(key, g);
}
/** it stops for breath after every move of the face */
function* shape(head: Head, name: string, turn: boolean, slim: boolean, prepare = false, prepared?: Skin): Generator<undefined, THREE.BufferGeometry> {
  const p = head.file.parts[name], g = new THREE.BufferGeometry();
  if (!p) throw new Error(`This head has no part named ${name}`);
  const data = head.data[p.file];
  const result = prepared ?? (yield* unfold({head, name, turn, slim}));
  const {place, normal: n} = result;
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(data, ...p.index), 1));
  g.setAttribute('position', new THREE.BufferAttribute(place, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  if (p.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(data, p.uv[0], p.uv[1]), 2, true));
  const scalar = (run: Run): THREE.BufferAttribute => {
    const from = new Uint8Array(data, ...run), values = new Float32Array(from.length);
    for (let i = 0; i < from.length; i++) values[i] = from[i] / 255;
    return new THREE.BufferAttribute(values, 1);
  };
  if (p.shade) g.setAttribute('shade', scalar(p.shade));
  if (p.low) g.setAttribute('low', scalar(p.low));
  // Each strand brings exactly four bytes of mask coordinates and three
  // signed bytes for its direction. Native normalisation keeps those values
  // through the vertex input without four float words for each channel.
  if (p.strip) g.setAttribute('strip', new THREE.BufferAttribute(new Uint8Array(data, ...p.strip), 4, true));
  if (p.along) { // as the tangent, so that it turns with the bones
    const from = new Int8Array(data, ...p.along);
    // snorm clamps -128/127. Preserve an out-of-range file verbatim.
    const compact = !from.includes(-128), unit = compact ? 127 : 1;
    const to = compact ? new Int8Array(p.points * 4) : new Float32Array(p.points * 4);
    for (let i = 0; i < p.points; i++) {
      for (let c = 0; c < 3; c++) to[i * 4 + c] = from[i * 3 + c] * unit / 127;
      to[i * 4 + 3] = unit;
    }
    g.setAttribute('tangent', new THREE.BufferAttribute(to, 4, compact));
  }
  // bone 0 is the body, 1 the head, then the joints of the hair
  const pair = p.bone && new Uint8Array(data, p.bone[0], p.bone[1]), share = p.share && new Uint8Array(data, p.share[0], p.share[1]);
  // The source stores two bytes per root. Only an index of 255
  // crosses the byte boundary when shifted past the body joint.
  const Index = pair && share && pair.includes(255) ? Uint16Array : Uint8Array;
  const bones = new Index(p.points * 4), chin = head.file.lips.chin[1] / 1000;
  const much = pair && share ? new Uint8Array(p.points * 4) : new Float32Array(p.points * 4);
  for (let i = 0; i < p.points; i++) {
    if (pair && share) { bones[i * 4] = pair[i * 2] + 1; bones[i * 4 + 1] = pair[i * 2 + 1] + 1; much[i * 4 + 1] = share[i]; much[i * 4] = 255 - share[i]; continue; }
    const s = Math.max(0, Math.min(1, (place[i * 3 + 1] - chin + .050) / .046)), w = s * s * (3 - 2 * s); // the neck twists between them
    bones[i * 4 + 1] = 1; much[i * 4] = 1 - w; much[i * 4 + 1] = w;
  }
  g.setAttribute('skinIndex', joints(bones)); g.setAttribute('skinWeight', new THREE.BufferAttribute(much, 4, much instanceof Uint8Array));
  g.morphTargetsRelative = true;
  g.morphAttributes.position = result.by.map(d => new Few(d));
  if (result.tilt) g.morphAttributes.normal = result.tilt.map(d => new Few(d));
  // Include the half-float table in the same budget as the shape. Making
  // it during assembly used to stall the first meeting with the wearer.
  if (prepare) g.userData.listed = result.listed ?? (yield* listMoves(g));
  return g;
}

// Reads a head that tools/faces/pack.py made: 16-bit places, moves kept only where the skin moves, three pictures. On the site its shapes are packed once more (tools/packed-heads.ts).
// Millimetres in the file, metres on the page. Y is up, the face looks along +Z, the origin lies between the eyes.
import { Few } from './few';
import { listMoves } from './list';
import { diction } from './diction';
import { atOnce, between } from '../core/breath';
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

const places = (data: ArrayBuffer, [at, count, reach]: Places): Float32Array => {
  const from = new Int16Array(data, at, count), to = new Float32Array(count), k = reach / 32767 / 1000;
  for (let i = 0; i < count; i++) to[i] = from[i] * k;
  return to;
};

/** Expand only the points that move. Creating a new typed array view per
 * point made even the play head allocate tens of thousands in one load. */
function offsets(data: ArrayBuffer, move: Piece['moves'][string], to: Float32Array): void {
  const points = new Uint16Array(data, ...move.at), [start, count, reach] = move.by;
  const from = new Int16Array(data, start, count), k = reach / 32767 / 1000;
  for (let i = 0; i < points.length; i++) {
    const p = points[i] * 3;
    to[p] = from[i * 3] * k; to[p + 1] = from[i * 3 + 1] * k; to[p + 2] = from[i * 3 + 2] * k;
  }
}

/** Smooth normals of a mesh whose texture seams are joined by `same`. */
function normals(place: Float32Array, index: Uint16Array, same: Uint16Array): Float32Array {
  const n = new Float32Array(place.length);
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3;
    const ux = place[b] - place[a], uy = place[b + 1] - place[a + 1], uz = place[b + 2] - place[a + 2];
    const vx = place[c] - place[a], vy = place[c + 1] - place[a + 1], vz = place[c + 2] - place[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (let j = i; j < i + 3; j++) { const q = same[index[j]] * 3; n[q] += x; n[q + 1] += y; n[q + 2] += z; }
  }
  for (let i = 0; i < same.length; i++) {
    const q = same[i] * 3;
    if (same[i] === i) { const l = Math.sqrt(n[q] ** 2 + n[q + 1] ** 2 + n[q + 2] ** 2) || 1; n[q] /= l; n[q + 1] /= l; n[q + 2] /= l; } else { n[i * 3] = n[q]; n[i * 3 + 1] = n[q + 1]; n[i * 3 + 2] = n[q + 2]; }
  }
  return n;
}

/** Below the jaw the neck goes straight on down instead of widening to the shoulders: the game's bodies have collars, and shoulders of their own. */
function straight(place: Float32Array, chin: number): void {
  // where it is narrowest from behind, a little above the chin's height: below that it may only get a touch wider, or a ledge stands over the collar
  const mid = -.088; let top = chin, wide = Infinity, back = 0;
  for (let y = chin + .035; y > chin - .012; y -= .004) {
    let w = 0, b = 0, n = 0;
    for (let i = 0; i < place.length; i += 3) if (Math.abs(place[i + 1] - y) < .008 && place[i + 2] < -.070) { n++; w = Math.max(w, Math.abs(place[i])); if (Math.abs(place[i]) < .02) b = Math.max(b, mid - place[i + 2]); }
    if (n > 5 && b && w < wide) { wide = w; top = y; back = b; }
  }
  if (!back) return;
  const ease = (x: number): number => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); }, front = Math.max(.044, back), soft = .05;
  for (let i = 0; i < place.length; i += 3) {
    const y = place[i + 1]; if (y > top) continue;
    const z = place[i + 2] - mid, r = Math.hypot(place[i] / wide, z / (z < 0 ? back : front)); if (r <= 1) continue;
    // (above the chin's height only the back of it: the jaw stays)
    const u = ease((top - y) / .016) * Math.max(ease((chin - .004 - y) / .012), ease((-.045 - place[i + 2]) / .030)), k = 1 + ((1 + soft * (1 - Math.exp((1 - r) / soft))) / r - 1) * u;
    place[i] *= k; place[i + 2] = mid + z * k;
  }
}

/** `turn` also turns the normals with each move; hair and teeth do without. `slim`: for a body that has shoulders of its own */
export function geometry(head: Head, name: string, turn: boolean, slim = false): THREE.BufferGeometry {
  const key = `${name} ${turn} ${slim}`, had = ahead.get(head)?.get(key); if (had) { ahead.get(head)!.delete(key); return had; }
  return atOnce(shape(head, name, turn, slim));
}
/** shapes made beforehand, each for one body: `geometry` hands them out */
const ahead = new WeakMap<Head, Map<string, THREE.BufferGeometry>>();
/** The same shape a few milliseconds a picture, while something is on the screen: a face's moves take 60 to 130 ms, which in one go is a jerk. Before that nobody waits for a picture, and it is made at once */
export async function geometryAhead(head: Head, name: string, turn: boolean, slim = false, /** before the first picture too: the page only waits for the network just then */ early = false): Promise<void> {
  if (!early) if (typeof document === 'undefined' || document.documentElement.dataset?.shown !== 'yes') return;
  const key = `${name} ${turn} ${slim}`;
  if (ahead.get(head)?.has(key)) return;
  const g = await between(shape(head, name, turn, slim, true));
  let all = ahead.get(head); if (!all) ahead.set(head, (all = new Map()));
  all.set(key, g);
}
/** it stops for breath after every move of the face */
function* shape(head: Head, name: string, turn: boolean, slim: boolean, prepare = false): Generator<undefined, THREE.BufferGeometry> {
  const p = head.file.parts[name], g = new THREE.BufferGeometry();
  if (!p) throw new Error(`This head has no part named ${name}`);
  const data = head.data[p.file];
  const place = places(data, p.place), index = new Uint16Array(data, p.index[0], p.index[1]), same = p.same ? new Uint16Array(data, p.same[0], p.same[1]) : null;
  const before = slim ? place.slice() : null; if (slim) straight(place, head.file.lips.chin[1] / 1000);
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.setAttribute('position', new THREE.BufferAttribute(place, 3));
  const small = new Int8Array(data, p.normal[0], p.normal[1]), n = new Float32Array(small.length);
  for (let i = 0; i < n.length; i++) n[i] = small[i] / 127;
  // the packed normals come from the fine shape. Where the neck was moved they are reckoned anew; anywhere else that would draw the coarse triangles, on the brow as a hard edge
  if (before && same) {
    const anew = normals(place, index, same);
    for (let i = 0; i < n.length; i += 3) {
      const k = Math.min(1, Math.hypot(place[i] - before[i], place[i + 1] - before[i + 1], place[i + 2] - before[i + 2]) / .001); if (!k) continue;
      const x = n[i] + (anew[i] - n[i]) * k, y = n[i + 1] + (anew[i + 1] - n[i + 1]) * k, z = n[i + 2] + (anew[i + 2] - n[i + 2]) * k, l = Math.hypot(x, y, z) || 1; n[i] = x / l; n[i + 1] = y / l; n[i + 2] = z / l;
    }
  }
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  if (p.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(data, p.uv[0], p.uv[1]), 2, true));
  const scalar = (run: Run): THREE.BufferAttribute => new THREE.BufferAttribute(Float32Array.from(new Uint8Array(data, ...run), v => v / 255), 1);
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
  const bones = new Uint16Array(p.points * 4), chin = head.file.lips.chin[1] / 1000;
  const much = pair && share ? new Uint8Array(p.points * 4) : new Float32Array(p.points * 4);
  for (let i = 0; i < p.points; i++) {
    if (pair && share) { bones[i * 4] = pair[i * 2] + 1; bones[i * 4 + 1] = pair[i * 2 + 1] + 1; much[i * 4 + 1] = share[i]; much[i * 4] = 255 - share[i]; continue; }
    const s = Math.max(0, Math.min(1, (place[i * 3 + 1] - chin + .050) / .046)), w = s * s * (3 - 2 * s); // the neck twists between them
    bones[i * 4 + 1] = 1; much[i * 4] = 1 - w; much[i * 4 + 1] = w;
  }
  g.setAttribute('skinIndex', joints(bones)); g.setAttribute('skinWeight', new THREE.BufferAttribute(much, 4, much instanceof Uint8Array));
  g.morphTargetsRelative = true;
  const rest = turn && same ? normals(place, index, same) : null, by: THREE.BufferAttribute[] = [], tilt: THREE.BufferAttribute[] = [];
  const under = p.rides ? head.file.parts[p.rides] : undefined;
  const skin = under && p.root ? { under, roots: new Uint16Array(data, ...p.root), shift: new Float32Array(under.points * 3) } : undefined;
  let direct: Float32Array | undefined;
  const moved = rest ? new Float32Array(place.length) : undefined;
  const add = (d: Float32Array, roots?: Uint16Array): void => {
    by.push(new Few(d, 0, roots));
    if (rest && same && moved) {
      for (let i = 0; i < place.length; i += 3) {
        const j = roots ? roots[i / 3] * 3 : i;
        moved[i] = place[i] + d[j]; moved[i + 1] = place[i + 1] + d[j + 1]; moved[i + 2] = place[i + 2] + d[j + 2];
      }
      const delta = normals(moved, index, same);
      for (let i = 0; i < delta.length; i++) delta[i] -= rest[i];
      tilt.push(new Few(delta));
    }
  };
  for (const move of head.file.moves) {
    const rides = skin?.under.moves[move] ? skin : undefined;
    const d = (rides?.shift ?? (direct ??= new Float32Array(place.length))).fill(0);
    if (rides) offsets(head.data[rides.under.file], rides.under.moves[move], d);
    else if (p.moves[move]) offsets(data, p.moves[move], d);
    add(d, rides?.roots);
    yield;
  }
  const face = skin?.under ?? p;
  if (head.diction && face.shade && face.moves.jawOpen) {
    const raw = head.data[face.file], jaw = (skin?.shift ?? direct!).fill(0);
    offsets(raw, face.moves.jawOpen, jaw);
    for (const d of diction(head.file, skin ? places(raw, face.place) : place, jaw)) {
      add(d, skin?.roots);
      yield;
    }
  }
  g.morphAttributes.position = by;
  if (rest) g.morphAttributes.normal = tilt;
  // Include the half-float table in the same budget as the shape. Making
  // it during assembly used to stall the first meeting with the wearer.
  if (prepare) g.userData.listed = yield* listMoves(g);
  return g;
}

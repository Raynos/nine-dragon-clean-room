// Pictures that lie compressed on the graphics card (KTX2, ETC1S): an eighth of the memory of a plain one on Macs and phones, a quarter on most PCs.
// Made by tools/look/catalogue/compress.py. On the site the sharpest step, two thirds of the bytes, is a file of its own (tools/cut-pictures.ts), named behind the `#` of the
// address: every picture begins without it and gets it while he plays, when it is its turn (finer.ts). What the card can read is asked of the browser here, so a caller needs no renderer.
import * as THREE from 'three/webgpu';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { decoders, type Idle } from '../draw/idle';
import { whole } from '../core/ktx-cut';
import { hasMoved } from '../core/moves';
import { finer, RANK, swaps } from './finer';
import { isOff, letsGo } from './let-go';
import { asked, plain } from './plain';

/** three's names for what a card can read, as KTX2Loader asks for them, and what they are called in WebGL */
const IN_GL: Readonly<Record<string, string>> = { 'texture-compression-astc': 'WEBGL_compressed_texture_astc', 'texture-compression-etc2': 'WEBGL_compressed_texture_etc',
  'texture-compression-s3tc': 'WEBGL_compressed_texture_s3tc', 'texture-compression-bc': 'EXT_texture_compression_bptc' };

async function readable(): Promise<(name: string) => boolean> {
  if (ask('pictures') === 'plain') return () => false; // as on a card that reads none of them: the decoder then gives plain colours
  const gl = ask('gl') === '1', gpu = (navigator as { gpu?: { requestAdapter(): Promise<{ features: ReadonlySet<string> } | null> } }).gpu;
  const adapter = gl ? null : await gpu?.requestAdapter().catch(() => null); if (adapter) return (name) => adapter.features.has(name);
  const probe = document.createElement('canvas').getContext('webgl2'), has = new Set(Object.keys(IN_GL).filter((name) => probe?.getExtension(IN_GL[name]!)));
  probe?.getExtension('WEBGL_lose_context')?.loseContext(); return (name) => has.has(name);
}
const ask = (word: string): string | null => new URLSearchParams(globalThis.location?.search ?? '').get(word);
let loader: Promise<KTX2Loader> | null = null; const idle = new WeakMap<KTX2Loader, Idle>();
/** ms after which a decoder that says nothing is given up: its worker can die without a word */ const SILENT = 45_000;
const file = async (url: string): Promise<ArrayBuffer> => await new THREE.FileLoader().setResponseType('arraybuffer').loadAsync(url) as ArrayBuffer;
/** the address of its sharpest step, if that is a file of its own */ const sharpOf = (url: string): string | null => { const [at, name] = url.split('#'); return name ? at!.replace(/[^/]*$/, name) : null; };
type Get = (url: string, /** with its sharpest step */ all?: boolean) => Promise<THREE.Texture>;
const decoded: Get = async (url, all = true) => {
  const sharp = all ? sharpOf(url) : null, at = url.split('#')[0]!;
  return parsed(sharp ? await Promise.all([file(at), file(sharp)]).then(([a, b]) => whole(new Uint8Array(a), new Uint8Array(b)).buffer) : await file(at), at);
};
async function parsed(bytes: ArrayBuffer, url: string): Promise<THREE.Texture> {
  /* (its threads are counted from the start: said only after the first picture, a phone opened four for the first ones, each with a decoder of its own, just when all else was largest) */
  const mine = loader ??= readable().then((hasFeature) => { const by = new KTX2Loader().detectSupport({ isWebGPURenderer: true, hasFeature } as unknown as THREE.WebGPURenderer); idle.set(by, decoders(by)); return by; });
  let bell: ReturnType<typeof setTimeout> | undefined;
  try {
    const by = await mine; return await new Promise<THREE.Texture>((done, no) => { bell = setTimeout(() => no(new Error(`the decoder says nothing: ${url}`)), SILENT); by.parse(bytes, done, no); }).finally(() => { idle.get(by)?.rests(); });
  } catch (e) { /* (a decoder that did not come whole fails for ever: the next try gets a new one) */ if (loader === mine) loader = null; throw e; } finally { clearTimeout(bell); }
}
/** A picture out of a .ktx2 file, all its smaller sizes with it. It can't be drawn on or read back, and its bytes leave the page once it is up (let-go.ts). If it never comes, or can't be read, a plain one stands in its place, as for all others (plain.ts) */
export async function compressed(url: string, get: Get = decoded, rests?: readonly number[], stand: (url: string) => THREE.Texture = (u) => new THREE.CanvasTexture(plain(u) as unknown as HTMLCanvasElement), /** when it is its turn to get finer (finer.ts); 'at once': it comes whole */ rank: number | 'at once' = hasMoved() ? RANK.beside : RANK.near): Promise<THREE.Texture> {
  let all = !sharpOf(url) || rank === 'at once'; const comes = (): Promise<THREE.CompressedTexture> => asked(() => get(url, all) as Promise<THREE.CompressedTexture>, rests);
  try {
    const t = letsGo(await comes(), comes);
    if (!all) finer(rank as number, async () => { all = true; return isOff(t) ? null : comes(); }, async (more) => { if (more) await swaps(t, more); }); return t;
  } catch (e) { console.warn(`this picture did not come, and a plain one stands in its place: ${url}`, e); return stand(url); }
}
/** A picture of somebody's face. `close`: the large one, for a lens right before it. After the first start those are for scenes, which may open on a face: they come whole */
export const faceAt = (url: string, close: boolean): Promise<THREE.Texture> => compressed(url, undefined, undefined, undefined, close && hasMoved() ? 'at once' : RANK.face);
/** What stands about (props, leaves, cloth, rooms behind panes) has half the edge on a phone: its sharpest step is never fetched, two thirds of the bytes and three quarters of the memory. Faces, and sheets with
 *  writing on them, ask `compressed` themselves and get all of it (24 December 2026, round the Night Market 45 MB) */
export const stepFor = (url: string, phone: boolean): string => (phone ? url.split('#')[0]! : url);
const PHONE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
/** Any picture, by its address: compressed if it's a .ktx2. Those are not turned upside down while loading; who needs that has it packed so. */
export const pictureAt = (url: string): Promise<THREE.Texture> => /\.ktx2([?#]|$)/.test(url) ? compressed(stepFor(url, PHONE)) : new THREE.TextureLoader().loadAsync(url);

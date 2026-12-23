// Pictures that lie compressed on the graphics card (KTX2, ETC1S): an eighth of the memory of a plain one on Macs and phones, a quarter on most PCs.
// Made by tools/look/catalogue/compress.py. What the card can read is asked of the browser here, so a caller needs no renderer.
import * as THREE from 'three/webgpu';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { decoders, type Idle } from '../draw/idle';
import { letsGo } from './let-go';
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
async function decoded(url: string): Promise<THREE.Texture> {
  const bytes = await new THREE.FileLoader().setResponseType('arraybuffer').loadAsync(url) as ArrayBuffer;
  const mine = loader ??= readable().then((hasFeature) => new KTX2Loader().detectSupport({ isWebGPURenderer: true, hasFeature } as unknown as THREE.WebGPURenderer));
  let bell: ReturnType<typeof setTimeout> | undefined;
  try {
    const by = await mine; return await new Promise<THREE.Texture>((done, no) => { bell = setTimeout(() => no(new Error(`the decoder says nothing: ${url}`)), SILENT); by.parse(bytes, done, no); }).finally(() => { let i = idle.get(by); if (!i) idle.set(by, i = decoders(by)); i.rests(); });
  } catch (e) { /* (a decoder that did not come whole fails for ever: the next try gets a new one) */ if (loader === mine) loader = null; throw e; } finally { clearTimeout(bell); }
}
/** A picture out of a .ktx2 file, all its smaller sizes with it. It can't be drawn on or read back, and its bytes leave the page once it is up (let-go.ts). If it never comes, or can't be read, a plain one stands in its place, as for all others (plain.ts) */
export async function compressed(url: string, get = decoded, rests?: readonly number[], stand: (url: string) => THREE.Texture = (u) => new THREE.CanvasTexture(plain(u) as unknown as HTMLCanvasElement)): Promise<THREE.Texture> {
  const comes = (): Promise<THREE.CompressedTexture> => asked(() => get(url) as Promise<THREE.CompressedTexture>, rests); try { return letsGo(await comes(), comes); } catch (e) { console.warn(`this picture did not come, and a plain one stands in its place: ${url}`, e); return stand(url); }
}
/** Any picture, by its address: compressed if it's a .ktx2. Those are not turned upside down while loading; who needs that has it packed so. */
export const pictureAt = (url: string): Promise<THREE.Texture> => /\.ktx2(\?|$)/.test(url) ? compressed(url) : new THREE.TextureLoader().loadAsync(url);

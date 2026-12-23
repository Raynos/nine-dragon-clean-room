// Pictures that lie compressed on the graphics card (KTX2, ETC1S): an eighth of the memory of a plain one on Macs and phones, a quarter on most PCs.
// Made by tools/look/catalogue/compress.py. What the card can read is asked of the browser here, so a caller needs no renderer.
import type * as THREE from 'three/webgpu';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';

/** three's names for what a card can read, as KTX2Loader asks for them, and what they are called in WebGL */
const IN_GL: Readonly<Record<string, string>> = { 'texture-compression-astc': 'WEBGL_compressed_texture_astc', 'texture-compression-etc2': 'WEBGL_compressed_texture_etc',
  'texture-compression-s3tc': 'WEBGL_compressed_texture_s3tc', 'texture-compression-bc': 'EXT_texture_compression_bptc' };

async function readable(): Promise<(name: string) => boolean> {
  const gl = new URLSearchParams(globalThis.location?.search ?? '').get('gl') === '1', gpu = (navigator as { gpu?: { requestAdapter(): Promise<{ features: ReadonlySet<string> } | null> } }).gpu;
  const adapter = gl ? null : await gpu?.requestAdapter().catch(() => null); if (adapter) return (name) => adapter.features.has(name);
  const probe = document.createElement('canvas').getContext('webgl2'), has = new Set(Object.keys(IN_GL).filter((name) => probe?.getExtension(IN_GL[name]!)));
  probe?.getExtension('WEBGL_lose_context')?.loseContext(); return (name) => has.has(name);
}
let loader: Promise<KTX2Loader> | null = null;
/** A picture out of a .ktx2 file, all its smaller sizes with it. It can't be drawn on or read back. */
export async function compressed(url: string): Promise<THREE.CompressedTexture> {
  loader ??= readable().then((hasFeature) => new KTX2Loader().detectSupport({ isWebGPURenderer: true, hasFeature } as unknown as THREE.WebGPURenderer));
  return await (await loader).loadAsync(url) as THREE.CompressedTexture;
}

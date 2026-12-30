import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RGFormat } from 'three/webgpu';
import { positionWorld, texture, vec2 } from '../../look/tsl';
import url from './shade.bin?url';

// Two channels for the entire deck, 32 samples per metre. It belongs
// only to this district's damp paving. See tools/look/bake-paving.mjs.
export async function floorShade() {
  if (typeof document === 'undefined') return;
  try {
    const file = await fetch(url);
    if (!file.ok || !file.body) return;
    const stream = file.body.pipeThrough(new DecompressionStream('gzip'));
    const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    if (bytes.length !== 44 * 64 * 32 * 32 * 2) return;
    const map = new DataTexture(bytes, 44 * 32, 64 * 32, RGFormat);
    map.generateMipmaps = true;
    map.magFilter = LinearFilter;
    map.minFilter = LinearMipmapLinearFilter;
    map.needsUpdate = true;
    return {
      cover: () => texture(map, positionWorld.xz.sub(vec2(-21, 82)).div(vec2(44, 64))).rg,
      dispose: () => map.dispose(),
    };
  } catch {
    // A dropped request should leave the ordinary wet pavement in place.
    return;
  }
}

// A painted sheet, loaded once for the whole page and kept: every place he comes to wears the same leaves, cloth and goods. Loaded anew by each place, and
// freed by none, they filled the graphics card from one change of place to the next. So nobody disposes of one, and nobody changes one after `set`.
import type * as THREE from 'three/webgpu';
import { pictureAt } from './pictures';
import { bitmapAt } from './bitmap';

const kept = new Map<string, Promise<THREE.Texture>>();
export function sheet(url: string, set: (t: THREE.Texture) => void): Promise<THREE.Texture> {
  let is = kept.get(url);
  if (!is) {
    // Let the browser unpack the wall posters while the district arrives.
    const load = /\.webp([?#]|$)/.test(url) ? bitmapAt(url, true) : pictureAt(url);
    is = load.then((t) => { set(t); return t; }); kept.set(url, is);
    is.catch(() => kept.delete(url));
  }
  return is;
}

// A painted sheet, loaded once for the whole page and kept: every place he comes to wears the same leaves, cloth and goods. Loaded anew by each place, and
// freed by none, they filled the graphics card from one change of place to the next. So nobody disposes of one, and nobody changes one after `set`.
import * as THREE from 'three/webgpu';

const kept = new Map<string, Promise<THREE.Texture>>();
export function sheet(url: string, set: (t: THREE.Texture) => void): Promise<THREE.Texture> {
  let is = kept.get(url);
  if (!is) { is = new THREE.TextureLoader().loadAsync(url).then((t) => { set(t); return t; }); kept.set(url, is); /* (not loaded: the next one who asks tries again) */ is.catch(() => kept.delete(url)); }
  return is;
}

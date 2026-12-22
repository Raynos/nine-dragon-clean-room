// Pictures that came from a file: heads, catalogue pages, painted sheets, signs. They are kept in memory for the whole page, so that nobody loads them twice, but
// the graphics card needs them only while a place shows them. `frees` takes all of them off the card, for the moment between two places: whichever the next
// one wears goes up again by itself, from memory. What a canvas or the renderer made is not touched: that belongs to whoever made it.
import type * as THREE from 'three/webgpu';

interface Counts { createTexture(t: THREE.Texture): void; destroyTexture(t: THREE.Texture): void }
export class Filed {
  private readonly held = new Set<THREE.Texture>();
  constructor(renderer: { info: unknown }) {
    const info = renderer.info as Counts, made = info.createTexture.bind(info), gone = info.destroyTexture.bind(info);
    info.createTexture = (t) => { made(t); if (t.image instanceof HTMLImageElement) this.held.add(t); }; info.destroyTexture = (t) => { gone(t); this.held.delete(t); };
  }
  /** how many there were */
  frees(): number { const all = [...this.held]; for (const t of all) t.dispose(); return all.length; }
}

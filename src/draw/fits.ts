// No picture is larger than the graphics chip takes. One that is, is refused, and with it everything that was to be drawn in the same go: on 24 December 2026 one sheet of
// signs, 8,784 pixels high, left the whole city black, with a HUD that looked well. Here such a picture is squeezed to what fits before it is sent, only along the side that is
// too long. What reads from it goes by shares of a side and still finds its place. A blurred sign is better than no city; the console says which one it is.
//
//   fits(renderer);        // once, after renderer.init()
import type * as THREE from 'three/webgpu';

type Drawn = HTMLCanvasElement | HTMLImageElement | ImageBitmap | OffscreenCanvas;
interface Sends { updateTexture(t: THREE.Texture, options?: object): unknown }
interface Inner { _textures: Sends | null; backend: { device?: { limits: { maxTextureDimension2D: number } } } }
/** the size it is given, or null if it fits as it is */
export function squeezed(wide: number, high: number, most: number): readonly [number, number] | null { return wide <= most && high <= most ? null : [Math.min(wide, most), Math.min(high, most)]; }

export function fits(renderer: THREE.WebGPURenderer): void {
  const { _textures: textures, backend } = renderer as unknown as Inner, most = backend.device?.limits.maxTextureDimension2D ?? 0; if (!textures || !most) return;
  const sends = textures.updateTexture, known = new WeakMap<THREE.Texture, { from: Drawn; to: HTMLCanvasElement; version: number }>();
  textures.updateTexture = function (t, options) {
    const had = known.get(t), image = (had && t.image === had.to ? had.from : t.image) as (Drawn & { data?: unknown }) | null | undefined;
    if (image && image.width > 0 && t.version > 0 && had?.version !== t.version && !('data' in image)) {
      const size = squeezed(image.width, image.height, most);
      if (size) {
        const to = had?.to ?? document.createElement('canvas'); [to.width, to.height] = size; to.getContext('2d')!.drawImage(image, 0, 0, ...size); known.set(t, { from: image, to, version: t.version }); t.image = to;
        if (!had) console.warn(`the picture "${t.name || 'without a name'}" has ${image.width} x ${image.height} pixels, and this graphics chip takes ${most} at most: it was squeezed to ${size.join(' x ')}. Lay it out in columns`);
      }
    }
    return sends.call(this, t, options);
  };
}

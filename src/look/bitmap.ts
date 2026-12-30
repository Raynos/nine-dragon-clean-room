import * as THREE from 'three/webgpu';

/** Decode the bytes before drawing. Even a loaded HTML image can spend a
 * whole frame being unpacked by the first texture copy. Making a bitmap
 * from that image has the same cost. Starting with the blob lets the
 * browser unpack it in the background. */
export async function bitmapAt(url: string, flipY: boolean): Promise<THREE.Texture> {
  if (typeof createImageBitmap === 'function') {
    try {
      const response = await fetch(url);
      if (response.ok) {
        const image = await createImageBitmap(await response.blob(), {
          imageOrientation: flipY ? 'flipY' : 'from-image', premultiplyAlpha: 'none', colorSpaceConversion: 'none',
        });
        const t = new THREE.Texture(image);
        // WebGL cannot flip an ImageBitmap on upload. Both renderers get the pixels already turned.
        t.flipY = false; t.needsUpdate = true;
        return t;
      }
    } catch { /* The ordinary loader below has retries and a stand-in for a missing picture. */ }
  }
  const t = await new THREE.TextureLoader().loadAsync(url);
  t.flipY = flipY;
  return t;
}

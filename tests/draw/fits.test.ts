import * as THREE from 'three/webgpu';
import { afterEach, expect, it, vi } from 'vitest';
import { fits, squeezed } from '../../src/draw/fits';

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
it('squeezes only the side that is too long', () => { expect(squeezed(512, 8192, 8192)).toBe(null); expect(squeezed(512, 8784, 8192)).toEqual([512, 8192]); expect(squeezed(9000, 9000, 8192)).toEqual([8192, 8192]); });
it('sends a picture that is too high in a size the chip takes, says so once, and draws it again when it was painted anew', () => {
  const drawn: unknown[] = []; vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ({ drawImage: (...a: unknown[]) => drawn.push(a[0]) }) }) }); const said = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const sent: number[] = [], renderer = { _textures: { updateTexture: (t: THREE.Texture) => { sent.push((t.image as { height: number }).height); } }, backend: { device: { limits: { maxTextureDimension2D: 8192 } } } }; fits(renderer as never);
  const big = { width: 512, height: 8784 }, t = new THREE.Texture(big as never), send = (x: THREE.Texture): void => renderer._textures.updateTexture(x); t.needsUpdate = true; send(t); send(t); expect(sent).toEqual([8192, 8192]); expect(drawn).toEqual([big]);
  t.needsUpdate = true; send(t); expect(drawn).toEqual([big, big]); expect(said).toHaveBeenCalledTimes(1);
  const small = new THREE.Texture({ width: 512, height: 512 } as never); small.needsUpdate = true; send(small); expect(sent.at(-1)).toBe(512); expect(drawn.length).toBe(2);
});

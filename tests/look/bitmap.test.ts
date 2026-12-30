import { afterEach, expect, test, vi } from 'vitest';
import * as THREE from 'three/webgpu';
import { halved } from '../../src/faces/file';
import { bitmapAt } from '../../src/look/bitmap';
import { sheet } from '../../src/look/sheet';

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

test.each([true, false])('decode the file bytes before upload and turn the sheet exactly once (flip %s)', async (flip) => {
  const file = new Blob(['pixels']), image = { width: 2048, height: 2048 };
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, blob: async () => file })));
  const decode = vi.fn(async () => image);
  vi.stubGlobal('createImageBitmap', decode);
  const t = await bitmapAt('detail.webp', flip);
  expect(decode).toHaveBeenCalledWith(file, {
    imageOrientation: flip ? 'flipY' : 'from-image', premultiplyAlpha: 'none', colorSpaceConversion: 'none',
  });
  expect(t.image).toBe(image);
  expect(t.flipY).toBe(false);
  expect(t.version).toBeGreaterThan(0);
});

test('on a phone only the smaller sheet remains live, with the original alpha convention', async () => {
  const full = { width: 1792, height: 1536, close: vi.fn() }, small = { width: 896, height: 768 };
  const resize = vi.fn(async () => small);
  vi.stubGlobal('createImageBitmap', resize);
  const t = await halved(new THREE.Texture(full as unknown as ImageBitmap));
  expect(resize).toHaveBeenCalledWith(full, {
    resizeWidth: 896, resizeHeight: 768, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none',
  });
  expect(t.image).toBe(small);
  expect(full.close).toHaveBeenCalledOnce();
});

test('a browser unable to decode the file still uses the ordinary retrying picture loader', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, blob: async () => new Blob() })));
  vi.stubGlobal('createImageBitmap', async () => { throw new Error('not supported'); });
  const original = new THREE.Texture<HTMLImageElement>(), fallback = vi.spyOn(THREE.TextureLoader.prototype, 'loadAsync').mockResolvedValue(original);
  const t = await bitmapAt('locks.webp', false);
  expect(fallback).toHaveBeenCalledWith('locks.webp');
  expect(t).toBe(original);
  expect(t.flipY).toBe(false);
});

test('two districts use one decoded poster sheet with its lettering the right way up', async () => {
  const file = new Blob(['ink']), image = { width: 2048, height: 1536 };
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, blob: async () => file })));
  const decode = vi.fn(async () => image);
  vi.stubGlobal('createImageBitmap', decode);
  vi.spyOn(THREE.TextureLoader.prototype, 'loadAsync').mockResolvedValue(new THREE.Texture<HTMLImageElement>());
  const set = vi.fn((t: THREE.Texture) => { t.colorSpace = THREE.SRGBColorSpace; });
  const [a, b] = await Promise.all([sheet('posters.webp?x', set), sheet('posters.webp?x', set)]);
  expect(a).toBe(b);
  expect(a.image).toBe(image);
  expect(a.colorSpace).toBe(THREE.SRGBColorSpace);
  expect(a.flipY).toBe(false);
  expect(set).toHaveBeenCalledOnce();
  expect(decode).toHaveBeenCalledOnce();
  expect(decode).toHaveBeenCalledWith(file, expect.objectContaining({ imageOrientation: 'flipY' }));
});

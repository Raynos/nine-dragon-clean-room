import * as THREE from 'three/webgpu';
import { it, expect, vi } from 'vitest';
import { pictureAt } from '../../../src/look/pictures';
import { roofPicture } from '../../../src/look/light/kowloon/roofs';

vi.mock('../../../src/look/pictures', () => ({ pictureAt: vi.fn() }));

it('releases a failed decode and leaves the unpainted roof in charge', async () => {
  const stand = new THREE.Texture(), disposed = vi.fn();
  stand.addEventListener('dispose', disposed);
  vi.mocked(pictureAt).mockResolvedValueOnce(stand);
  expect(await roofPicture()).toBeUndefined();
  expect(disposed).toHaveBeenCalledOnce();
});

it('marks the decoded sheet as sRGB and leaves ownership with the screen', async () => {
  const sheet = new THREE.CompressedTexture([],512,512), disposed = vi.fn();
  sheet.addEventListener('dispose', disposed);
  vi.mocked(pictureAt).mockResolvedValueOnce(sheet);
  expect(await roofPicture()).toBe(sheet);
  expect(sheet.colorSpace).toBe(THREE.SRGBColorSpace);
  expect(disposed).not.toHaveBeenCalled();
  sheet.dispose();
});

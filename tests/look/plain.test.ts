import { expect, it, vi } from 'vitest';
import type * as THREE from 'three/webgpu';
import { compressed } from '../../src/look/pictures';
import { imageAt, picturesCome, plainOf } from '../../src/look/plain';

const image = (name: string) => ({ name }) as unknown as HTMLImageElement;
const asked = async (fails: number): Promise<{ got: unknown; times: number }> => {
  vi.stubGlobal('navigator', { onLine: true }); const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); let times = 0;
  const loader = { load(url: string, done?: (x: HTMLImageElement) => void, _on?: unknown, failed?: (e: unknown) => void) { const mine = times++; setTimeout(() => (mine < fails ? failed?.('no') : done?.(image(url)))); return image(url); } };
  picturesCome([1, 1, 1], (url) => image(`plain ${url}`), loader); const got = await new Promise((r, no) => loader.load('a.webp', r, undefined, no)); warn.mockRestore(); vi.unstubAllGlobals(); return { got, times };
};
it('asks again for a picture that fails, and takes a plain one when it never comes', async () => {
  expect(await asked(0)).toEqual({ got: { name: 'a.webp' }, times: 1 }); expect(await asked(3)).toEqual({ got: { name: 'a.webp' }, times: 4 }); expect(await asked(99)).toEqual({ got: { name: 'plain a.webp' }, times: 4 });
});
it('does not hang grey boards where leaves or hair were', () => { expect(plainOf('/x/leaf-3.webp')).toBe('#0000'); expect(plainOf('/x/brick.webp')).toBe('#77736c'); expect(plainOf('/x/brick-normal.webp')).toBe('#8080ff'); });
it('does the same for a compressed picture, whatever its decoder says', async () => {
  vi.stubGlobal('navigator', { onLine: true }); const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}), named = (name: string) => ({ name }) as unknown as THREE.Texture;
  const come = async (fails: number): Promise<unknown> => { let n = 0; const got = await compressed('a.ktx2', async (url) => { if (n++ < fails) throw new Error('no'); return named(url); }, [1, 1, 1], (url) => named(`plain ${url}`)); return [got.name, n]; };
  expect(await come(0)).toEqual(['a.ktx2', 1]); expect(await come(3)).toEqual(['a.ktx2', 4]); expect(await come(99)).toEqual(['plain a.ktx2', 4]); warn.mockRestore(); vi.unstubAllGlobals();
});
it('asks again for a picture that goes on a sheet of our own, and says which one never came', async () => {
  vi.stubGlobal('navigator', { onLine: true }); let n = 0; const load = (fails: number) => { n = 0; return async (url: string) => { if (n++ < fails) throw new Error('The source image cannot be decoded.'); return image(url); }; };
  expect(await imageAt('wire.webp', [1, 1, 1], load(1))).toEqual({ name: 'wire.webp' }); expect(n).toBe(2); await expect(imageAt('wire.webp', [1, 1, 1], load(99))).rejects.toThrow('this picture did not come: wire.webp'); expect(n).toBe(4); vi.unstubAllGlobals();
});
it('leaves no black awnings, which have no holes', () => { expect(plainOf('/x/awnings-Ab1.ktx2')).toBe('#77736c'); expect(plainOf('/x/hair-Ab1.ktx2')).toBe('#0000'); });

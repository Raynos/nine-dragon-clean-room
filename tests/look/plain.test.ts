import { expect, it, vi } from 'vitest';
import { picturesCome, plainOf } from '../../src/look/plain';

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

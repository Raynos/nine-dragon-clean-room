import * as THREE from 'three/webgpu';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { gently } from '../../src/core/moves';
import { compressed } from '../../src/look/pictures';

const of = (size: number): THREE.CompressedTexture => new THREE.CompressedTexture([{ data: new Uint8Array(size), width: size, height: size }] as never, size, size);
const wide = (t: THREE.Texture): number => (t.image as { width: number }).width, AT = 'https://x.y/assets/lane-AAAAAAAA.ktx2#lane.sharp-BBBBBBBB.bin';
/** as much of a page as src/core/moves.ts looks at */ const eyes = new Set<() => void>(); let cover = false;
const covers = (on: boolean): void => { cover = on; for (const e of [...eyes]) e(); };
beforeEach(() => {
  vi.stubGlobal('document', { body: { classList: { contains: (c: string) => c === 'loading' && cover } } });
  vi.stubGlobal('MutationObserver', class { constructor(private readonly tells: () => void) {} observe(): void { eyes.add(this.tells); } disconnect(): void { eyes.delete(this.tells); } });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); cover = false; eyes.clear(); });

it('a picture begins without its sharpest step while the cover is up, and gets it once he can move', async () => {
  vi.useFakeTimers(); covers(true); const asked: boolean[] = [], get = async (_: string, all = true): Promise<THREE.Texture> => { asked.push(all); return of(all ? 8 : 4); };
  const [a, b] = await Promise.all([compressed(AT, get), compressed(AT, get)]); expect([wide(a), wide(b)]).toEqual([4, 4]); await vi.advanceTimersByTimeAsync(5000); expect(asked).toEqual([false, false]);
  covers(false); await vi.advanceTimersByTimeAsync(1510); expect([wide(a), wide(b)]).toEqual([8, 8]);
});
it('comes whole at once when he can move already, and when it was never cut', async () => {
  const asked: boolean[] = [], get = async (_: string, all = true): Promise<THREE.Texture> => { asked.push(all); return of(8); };
  await compressed(AT, get); covers(true); await compressed('/src/look/x.ktx2', get); expect(asked).toEqual([true, true]);
});
it('stays as it is when its sharpest step does not come', async () => {
  vi.useFakeTimers(); covers(true); vi.spyOn(console, 'warn').mockImplementation(() => {}); const get = async (_: string, all = true): Promise<THREE.Texture> => { if (all) throw new Error('no'); return of(4); };
  const t = await compressed(AT, get, [1]); covers(false); await vi.advanceTimersByTimeAsync(4000); expect(wide(t)).toBe(4);
});
it('what costs something is done one by one, with a rest between, and one that fails holds up nobody', async () => {
  vi.useFakeTimers(); const done: string[] = [], a = gently(() => { done.push('a'); throw new Error('no'); }).catch(() => {}), b = gently(async () => { done.push('b'); return 2; }), c = gently(() => { done.push('c'); });
  await a; await vi.advanceTimersByTimeAsync(50); expect(done).toEqual(['a']); await vi.advanceTimersByTimeAsync(20); expect(await b).toBe(2); expect(done).toEqual(['a', 'b']); await vi.advanceTimersByTimeAsync(100); await c; expect(done).toEqual(['a', 'b', 'c']);
});

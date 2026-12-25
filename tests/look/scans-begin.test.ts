// The page goes on with the first surface, and the cover waits for the last.
import * as THREE from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import { likest, SCANS, Scans, scansAfter, scansAhead } from '../../src/look/scans/scans';

const ids = SCANS.map((s) => s.id), renderer = { isWebGPURenderer: true, hasFeature: () => false } as unknown as THREE.WebGPURenderer;
const picture = (n: number): THREE.CompressedTexture => new THREE.CompressedTexture([{ data: new Uint8Array(4).fill(n), width: 2, height: 2 }] as never, 2, 2);
const comes = (ms: (id: string) => number, no?: string) => vi.spyOn(Scans.prototype as unknown as { fetch(id: string, kind: string): Promise<THREE.CompressedTexture> }, 'fetch').mockImplementation(async (id) => { await new Promise((r) => { setTimeout(r, ms(id)); }); if (id === no) throw new Error('did not come'); return picture(ids.indexOf(id) + 1); });

it('ends with the first surface, in a picture with room for all; each of the others goes into its own layer', async () => {
  const got = comes((id) => (id === ids[3] ? 1 : 60)), s = await Scans.begin(renderer, ids), { data } = (s.colour.mipmaps as unknown as { data: Uint8Array }[])[0]!;
  expect(data.length).toBe(4 * ids.length); expect([...data].filter((x) => x).length).toBe(4); expect(data[3 * 4]).toBe(4); expect(s.nodes.colour && s.nodes.relief).toBeTruthy();
  /* the graphics chip has it as it is now: from here on every layer is named */ s.colour.onUpdate!(s.colour); await s.all; expect([...data].filter((_, i) => i % 4 === 0)).toEqual(ids.map((_, i) => i + 1)); expect(s.colour.layerUpdates.size).toBe(ids.length - 1); got.mockRestore();
});
it('one that is refused is drawn as the likest that is here, and takes its own place when it comes', async () => {
  const told = vi.spyOn(console, 'warn').mockImplementation(() => undefined); let no: string | undefined = ids[5]; vi.useFakeTimers();
  const got = vi.spyOn(Scans.prototype as unknown as { fetch(id: string): Promise<THREE.CompressedTexture> }, 'fetch').mockImplementation(async (id) => { if (id === no) throw new Error('503'); return picture(ids.indexOf(id) + 1); });
  const s = await Scans.begin(renderer, ids); await s.all; const layer = (): number[] => (['colour', 'relief'] as const).map((k) => (s[k].mipmaps as unknown as { data: Uint8Array }[])[0]!.data[5 * 4]!);
  const as = likest(ids[5]!, new Set(ids))!; expect(SCANS[ids.indexOf(as)]!.kind).toBe(SCANS[5]!.kind); expect(layer()).toEqual([ids.indexOf(as) + 1, ids.indexOf(as) + 1]);
  await vi.advanceTimersByTimeAsync(5000); expect(layer()[0], 'refused once more').toBe(ids.indexOf(as) + 1); no = undefined; await vi.advanceTimersByTimeAsync(15000); expect(layer()).toEqual([6, 6]);
  vi.useRealTimers(); got.mockRestore(); told.mockRestore();
});
it('whoever waits for all hears of it when many do not come', async () => {
  const got = vi.spyOn(Scans.prototype as unknown as { fetch(id: string): Promise<THREE.CompressedTexture> }, 'fetch').mockImplementation(async (id) => { if (ids.indexOf(id) > 16) throw new Error('did not come'); return picture(1); });
  const s = await Scans.begin(renderer, ids); await expect(s.all).rejects.toThrow('did not come'); got.mockRestore();
});
it('if none comes at all, so does whoever began it', async () => { const got = vi.spyOn(Scans.prototype as unknown as { fetch(): Promise<never> }, 'fetch').mockRejectedValue(new Error('no network')); await expect(Scans.begin(renderer, ids)).rejects.toThrow('no network'); got.mockRestore(); });
it('on a slow line all but the first eight wait for what the street is built of, and are asked for once', async () => {
  const asked: string[] = [], soon = () => new Promise((r) => { setTimeout(r, 20); }); let come = (): void => undefined;
  vi.stubGlobal('location', { href: 'https://a.test/' }); vi.stubGlobal('fetch', async (u: string) => { asked.push(u); return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) }; });
  /* 16 files of 120 kB in 0.8 s: 19 Mbit */ const told = vi.spyOn(performance, 'getEntriesByName').mockReturnValue([{ responseStart: 100, responseEnd: 900, transferSize: 120_000 }] as never);
  scansAfter(new Promise<void>((r) => { come = r; })); scansAhead(ids); await soon(); expect(asked).toHaveLength(16); come(); await soon(); expect(asked).toHaveLength(ids.length * 2); expect(new Set(asked).size).toBe(asked.length); told.mockRestore(); vi.unstubAllGlobals();
});

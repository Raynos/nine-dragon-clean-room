import * as THREE from 'three/webgpu';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { finer, MOST, Pace, play, RANK, slices } from '../../src/look/finer';
import { compressed, stepFor } from '../../src/look/pictures';

const of = (size: number): THREE.CompressedTexture => new THREE.CompressedTexture([{ data: new Uint8Array(size), width: size, height: size }] as never, size, size);
const wide = (t: THREE.Texture): number => (t.image as { width: number }).width, AT = 'https://x.y/assets/lane-AAAAAAAA.ktx2#lane.sharp-BBBBBBBB.bin';
/** as much of a page as src/core/moves.ts looks at */ const eyes = new Set<() => void>(); let cover = false;
const covers = (on: boolean): void => { cover = on; for (const e of [...eyes]) e(); };
beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (f: (t: number) => void) => setTimeout(() => f(performance.now()), 16));
  vi.stubGlobal('document', { body: { classList: { contains: (c: string) => c === 'loading' && cover } } });
  vi.stubGlobal('MutationObserver', class { constructor(private readonly tells: () => void) {} observe(): void { eyes.add(this.tells); } disconnect(): void { eyes.delete(this.tells); } });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); cover = false; eyes.clear(); });

it('a picture begins without its sharpest step while the cover is up, and gets it once he can move', async () => {
  vi.useFakeTimers(); covers(true); const asked: boolean[] = [], get = async (_: string, all = true): Promise<THREE.Texture> => { asked.push(all); return of(all ? 8 : 4); };
  const [a, b] = await Promise.all([compressed(AT, get), compressed(AT, get)]); expect([wide(a), wide(b)]).toEqual([4, 4]); await vi.advanceTimersByTimeAsync(5000); expect(asked).toEqual([false, false]);
  covers(false); await vi.advanceTimersByTimeAsync(1800); expect([wide(a), wide(b)]).toEqual([8, 8]);
});
it('comes whole at once when it was never cut, and when that is asked for', async () => {
  const asked: boolean[] = [], get = async (_: string, all = true): Promise<THREE.Texture> => { asked.push(all); return of(8); };
  await compressed('/src/look/x.ktx2', get); await compressed(AT, get, undefined, undefined, 'at once'); expect(asked).toEqual([true, true]);
});
it('never asks for the sharpest step of a prop on a phone, and does on a computer', async () => {
  vi.useFakeTimers(); covers(false); const asked: string[] = [], get = async (url: string, all = true): Promise<THREE.Texture> => { asked.push(`${url.includes('#') ? 'cut' : 'as it is'} ${all}`); return of(4); };
  await compressed(stepFor(AT, true), get); await vi.advanceTimersByTimeAsync(4000); expect(asked).toEqual(['as it is true']); expect(stepFor(AT, false)).toBe(AT);
});
it('stays as it is when its sharpest step does not come', async () => {
  vi.useFakeTimers(); covers(true); vi.spyOn(console, 'warn').mockImplementation(() => {}); const get = async (_: string, all = true): Promise<THREE.Texture> => { if (all) throw new Error('no'); return of(4); };
  const t = await compressed(AT, get, [1]); covers(false); await vi.advanceTimersByTimeAsync(4000); expect(wide(t)).toBe(4);
});
it('faces first, then what is round him, then the walls, then the streets beside, the newest of them first; one that fails holds up nobody', async () => {
  vi.useFakeTimers(); vi.spyOn(console, 'warn').mockImplementation(() => {}); covers(true); const done: string[] = [], job = (rank: number, name: string): void => { finer(rank, async () => { if (name === 'bad') throw new Error('no'); return name; }, async (x) => { done.push(x); }); };
  job(RANK.walls, 'wall'); job(RANK.beside, 'far'); job(RANK.beside, 'newer'); job(RANK.near, 'stall'); job(RANK.near, 'bad'); job(RANK.near, 'sign'); job(RANK.face, 'face'); await vi.advanceTimersByTimeAsync(3000); expect(done).toEqual([]);
  covers(false); await vi.advanceTimersByTimeAsync(3000); expect(done).toEqual(['face', 'stall', 'sign', 'wall', 'newer', 'far']);
});
it('cuts a picture into slices under the ceiling, whole and without a gap', () => {
  const steps = [2048, 1024, 512, 256, 128, 64, 32, 16, 8, 4, 2, 1].map((n) => ({ width: n, height: n, data: new Uint8Array(Math.ceil(n / 4) ** 2 * 16) })), all = slices(steps)!;
  for (const s of all) expect(s.reduce((n, p) => n + p.rows * p.across, 0)).toBeLessThanOrEqual(MOST);
  for (const [level, { height }] of steps.entries()) { let next = 0; for (const p of all.flat().filter((x) => x.level === level)) { expect(p.from).toBe(next); next += p.rows; } expect(next).toBe(Math.ceil(height / 4)); }
  expect(slices([{ width: 4, height: 4, data: new Uint8Array(64) }])).toBeNull();
});
it('sends nothing in a picture that comes late, while the lens turns quickly, or in a fight', () => {
  const p = new Pace(), lens = new THREE.Quaternion(), turned = (a: number): THREE.Quaternion => lens.clone().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a);
  for (let i = 0; i < 30; i++) p.good(16.7, turned(0)); expect(p.good(16.7, turned(0))).toBe(true); expect(p.good(50, turned(0))).toBe(false); expect(p.good(16.7, turned(0.2))).toBe(false); expect(p.good(16.7, turned(0.205))).toBe(true);
  play.fights = true; expect(p.good(16.7, turned(0.205))).toBe(false); play.fights = false;
  const slow = new Pace(); for (let i = 0; i < 40; i++) slow.good(33); expect(slow.good(34)).toBe(true); expect(slow.good(60)).toBe(false);
});

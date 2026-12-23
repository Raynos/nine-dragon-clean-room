// The city's file asked for before the page is ready for it.
import { afterEach, expect, it, vi } from 'vitest';
import type { Packed } from '../../src/page/city-file';

const asked = vi.hoisted(() => ({ n: 0, fails: 0 }));
vi.mock('../../src/page/city-file', () => ({ builtCity: (file: Packed) => ({ of: file }), fetchCity: (_: unknown, __: string, far: (k: number) => void) => { const n = ++asked.n; far(0.5); return n <= asked.fails ? Promise.reject(new Error('the network')) : Promise.resolve({ n }); } }));
vi.mock('../../src/zone/city/undress', () => ({ undress: () => undefined })); vi.mock('../../src/zone/city/open', () => ({}));
vi.mock('../../src/zone/city/files', () => ({ folder: () => '', waysFile: () => null, landFile: () => null }));
vi.stubGlobal('fetch', () => Promise.reject(new Error('no net in a test')));
const { early, takes } = await import('../../src/zone/city/early');
afterEach(() => { asked.n = asked.fails = 0; });
const file = async (): Promise<unknown> => (await takes(() => undefined)).file;

it('asked for early, it is fetched once, and the next place that takes it fetches its own', async () => { early(); early(); expect(await file()).toEqual({ n: 1 }); expect(await file()).toEqual({ n: 2 }); });
it('nobody asked early: it is fetched when it is taken', async () => { expect(await file()).toEqual({ n: 1 }); });
it('the network failed: once more by itself, and only then whoever waits hears of it', async () => { asked.fails = 1; early(); expect(await file()).toEqual({ n: 2 }); asked.n = 0; asked.fails = 9; early(); await expect(file()).rejects.toThrow('the network'); });

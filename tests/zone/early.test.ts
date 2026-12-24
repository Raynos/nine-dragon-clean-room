// The city's file asked for before the page is ready for it.
import { afterEach, expect, it, vi } from 'vitest';
import type { Packed } from '../../src/page/city-file';

const asked = vi.hoisted(() => ({ n: 0, fails: 0 }));
vi.mock('../../src/page/city-file', () => ({ builtCity: (file: Packed) => ({ of: file }), fetchCity: (_: unknown, __: string, far: (k: number) => void) => { const n = ++asked.n; far(0.5); return n <= asked.fails ? Promise.reject(new Error('the network')) : Promise.resolve({ n }); } }));
vi.mock('../../src/zone/city/undress', () => ({ undress: () => undefined })); vi.mock('../../src/zone/city/open', () => ({}));
vi.mock('../../src/zone/city/files', () => ({ folder: () => '', waysFile: () => null, landFile: () => null, raisedIn: () => null, roofsFile: () => null }));
const drawn = vi.hoisted(() => [] as string[]);
vi.mock('../../src/zone/city/shapes', () => ({ hasShapes: (id: string) => id !== 'gates', shapesOf: (id: string, { phone }: { phone: boolean }) => { drawn.push(`${id}${phone ? ' for a phone' : ''}`); return Promise.reject(new Error('no worker here')); } }));
vi.mock('../../src/zone/city/district', async (real) => ({ ...(await real<object>()), codeOf: () => Promise.reject(new Error('not needed here')) }));
vi.stubGlobal('fetch', () => Promise.reject(new Error('no net in a test')));
const { early, takes } = await import('../../src/zone/city/early');
const { CARDS, settle, whose } = await import('../../src/zone/city/district'), { came, MARKS } = await import('../../src/zone/city/marks');
afterEach(() => { asked.n = asked.fails = 0; drawn.length = 0; came.byName = false; });
const file = async (): Promise<unknown> => (await takes()).file;

it('asked for early, it is fetched once, and the next place that takes it fetches its own', async () => { early(); early(); expect(await file()).toEqual({ n: 1 }); expect(await file()).toEqual({ n: 2 }); });
it('nobody asked early: it is fetched when it is taken', async () => { expect(await file()).toEqual({ n: 1 }); });
it('the network failed: once more by itself, and only then whoever waits hears of it', async () => { asked.fails = 1; early(); expect(await file()).toEqual({ n: 2 }); asked.n = 0; asked.fails = 9; early(); await expect(file()).rejects.toThrow('the network'); });
it('the district he comes in by is drawn meanwhile, before its neighbours: the one he travels to by name, or where he stood, or the square', async () => {
  settle(() => true); const stop = CARDS.find((c) => c.open && c.id === 'west-market')!, stood = MARKS['temple-street/stop']!.at, own = whose(stood, null)!.id;
  for (const [told, first] of [[{ comes: () => 'west-market/stop', stood: () => stood }, stop.id], [{ comes: () => null, stood: () => stood }, own], [{ comes: () => null, stood: () => null }, 'dragon-gate'], [{}, 'dragon-gate']] as const) {
    drawn.length = 0; came.byName = false; early({ ...told, phone: false }); await file(); expect(drawn[0]).toBe(first); expect(new Set(drawn).size).toBe(drawn.length); expect(drawn.length).toBeLessThan(6);
  }
  drawn.length = 0; early({ phone: true }); await file(); expect(drawn[0]).toBe('dragon-gate for a phone'); settle(() => false);
});

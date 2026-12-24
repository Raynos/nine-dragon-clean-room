// The city's file asked for before the page is ready for it.
import { afterEach, expect, it, vi } from 'vitest';
import type { Packed } from '../../src/page/city-file';

const asked = vi.hoisted(() => ({ n: 0, fails: 0 }));
vi.mock('../../src/page/city-file', () => ({ builtCity: (file: Packed) => ({ of: file, geo: { solids: [] } }), fetchCity: (_: unknown, __: string, far: (k: number) => void) => { const n = ++asked.n; far(0.5); return n <= asked.fails ? Promise.reject(new Error('the network')) : Promise.resolve({ n }); } }));
vi.mock('../../src/zone/city/undress', () => ({ undress: () => undefined })); vi.mock('../../src/zone/city/open', () => ({}));
vi.mock('../../src/zone/city/files', () => ({ folder: () => '', waysFile: () => null, landFile: () => null, raisedIn: () => null, roofsFile: () => null }));
const drawn = vi.hoisted(() => [] as string[]);
vi.mock('../../src/zone/city/shapes', () => ({ hasShapes: (id: string) => id !== 'gates', shapesOf: (id: string, { phone }: { phone: boolean }) => { drawn.push(`${id}${phone ? ' for a phone' : ''}`); return Promise.reject(new Error('no worker here')); } }));
vi.mock('../../src/zone/city/district', async (real) => ({ ...(await real<object>()), codeOf: () => Promise.reject(new Error('not needed here')) }));
const laid = vi.hoisted(() => ({ n: 0 }));
vi.mock('../../src/zone/city/stream', () => ({ cellsAhead: () => { laid.n++; return Promise.resolve(); } })); vi.mock('../../src/zone/city/land', () => ({ landAhead: () => Promise.resolve(null) })); vi.mock('../../src/zone/city/bodies', () => ({ hollows: (l: unknown) => l, bodiesOf: () => Promise.resolve([]) }));
vi.mock('../../src/yard/parts', () => ({ heroParts: () => Promise.resolve(undefined) })); vi.mock('../../src/faces/worn', () => ({ Worn: { files: () => Promise.resolve(), ahead: () => Promise.resolve() } }));
vi.stubGlobal('fetch', () => Promise.reject(new Error('no net in a test')));
const { early, takes } = await import('../../src/zone/city/early');
const { CARDS, settle, whose } = await import('../../src/zone/city/district'), { came, MARKS } = await import('../../src/zone/city/marks');
afterEach(() => { asked.n = asked.fails = 0; drawn.length = 0; came.byName = false; });
const file = async (): Promise<unknown> => (await takes()).file;

it('asked for early, it is fetched once, and the next place that takes it fetches its own', async () => { early(); early(); expect(await file()).toEqual({ n: 1 }); expect(await file()).toEqual({ n: 2 }); });
it('nobody asked early: it is fetched when it is taken', async () => { expect(await file()).toEqual({ n: 1 }); });
it('while the page still waits, the cells are laid out; once the city is being opened, nothing is begun a second time', async () => {
  const waits = () => new Promise((r) => { setTimeout(r, 60); }); laid.n = 0; early({ phone: false }); await vi.waitFor(() => expect(laid.n).toBe(1), { timeout: 20000 }); await file();
  laid.n = 0; early({ phone: false }); await file(); await waits(); expect(laid.n).toBe(0);
});
it('the network failed: once more by itself, and only then whoever waits hears of it', async () => { asked.fails = 1; early(); expect(await file()).toEqual({ n: 2 }); asked.n = 0; asked.fails = 9; early(); await expect(file()).rejects.toThrow('the network'); });
it('the district he comes in by is drawn meanwhile, before its neighbours: the one he travels to by name, or where he stood, or the square', async () => {
  settle(() => true); const stop = CARDS.find((c) => c.open && c.id === 'west-market')!, stood = MARKS['temple-street/stop']!.at, own = whose(stood, null)!.id;
  for (const [told, first] of [[{ comes: () => 'west-market/stop', stood: () => stood }, stop.id], [{ comes: () => null, stood: () => stood }, own], [{ comes: () => null, stood: () => null }, 'dragon-gate'], [{}, 'dragon-gate']] as const) {
    drawn.length = 0; came.byName = false; early({ ...told, phone: false }); await file(); expect(drawn[0]).toBe(first); expect(new Set(drawn).size).toBe(drawn.length); expect(drawn.length).toBeLessThan(6);
  }
  drawn.length = 0; early({ phone: true }); await file(); expect(drawn[0]).toBe('dragon-gate for a phone'); settle(() => false);
});

// On a phone the helpers take turns: one at a time, whoever is needed most first. On a computer nothing changes.
import { afterEach, expect, it } from 'vitest';
import { HANDS, isWanted, RANKS, takesTurn } from '../../src/core/hands';
import { SureWorker } from '../../src/core/sure-worker';

afterEach(() => { HANDS.phone = false; });
class Fake { static alive = 0; static most = 0; static told: unknown[] = []; onmessage: ((e: MessageEvent) => void) | null = null; onerror: ((e: ErrorEvent) => void) | null = null; constructor() { Fake.alive++; Fake.most = Math.max(Fake.most, Fake.alive); } postMessage(m: unknown): void { Fake.told.push(m); queueMicrotask(() => { this.onmessage?.({ data: m } as MessageEvent); }); } terminate(): void { Fake.alive--; } }
const works = (all: readonly [string, number][]): Promise<string[]> => { const out: string[] = []; return Promise.all(all.map(([say, rank]) => new Promise<void>((done) => { const w = new SureWorker(() => new Fake() as unknown as Worker, rank); w.onmessage = ({ data }) => { out.push(data as string); w.terminate(); done(); }; w.postMessage(say); }))).then(() => out); };
const LOT = [['music', RANKS.music], ['tiles', RANKS.tiles], ['people', RANKS.people], ['shapes', RANKS.shapes]] as const;

it('gives a computer all of them at once', async () => { Fake.alive = Fake.most = 0; expect(await works(LOT.map((x) => [...x]))).toHaveLength(4); expect(Fake.most).toBe(4); expect(Fake.alive).toBe(0); });
it('gives a phone one at a time, by need, and loses no message', async () => {
  HANDS.phone = true; Fake.alive = Fake.most = 0; /* (the first one finds nobody at work) */ expect(await works(LOT.map((x) => [...x]))).toEqual(['music', 'shapes', 'people', 'tiles']); expect(Fake.most).toBe(1); expect(Fake.alive).toBe(0);
});
it('goes on when somebody who waits is no longer wanted, or gives back twice', () => {
  HANDS.phone = true; const on: string[] = [], turn = (s: string, r: number): (() => void) => takesTurn(r, () => { on.push(s); }), a = turn('a', 1), b = turn('b', 0), c = turn('c', 2); expect(isWanted(1)).toBe(true); expect(isWanted(0)).toBe(false);
  b(); a(); a(); expect(on).toEqual(['a', 'c']); b(); expect(on).toEqual(['a', 'c']); c(); const d = turn('d', 4); expect(on.at(-1)).toBe('d'); d();
});
it('goes on when a helper never comes', () => {
  HANDS.phone = true; const all: Fake[] = [], w = new SureWorker(() => { const f = new Fake(); all.push(f); return f as unknown as Worker; }, 0); let came = false, wrong = ''; w.onerror = (e) => { wrong = e.message; };
  const gives = takesTurn(4, () => { came = true; }); expect(came).toBe(false); all[0]!.onerror?.({ message: 'has a fault' } as ErrorEvent); expect([came, wrong]).toEqual([true, 'has a fault']); gives();
});

// On a phone the music keeps the fight's piece, and any other only as long as it is wanted or heard.
import { afterEach, expect, it, vi } from 'vitest';
import { Music } from '../../src/sound/music';
import { FIGHT, HEIGHTS } from '../../src/sound/score';

const node = (): object => { const p = { value: 0, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} }; const n = { gain: p, connect: (to: unknown) => to, disconnect() {}, start() {}, stop() {}, addEventListener() {} }; return n; };
const context = () => ({ currentTime: 0, createGain: node, createBufferSource: node, createBuffer: (_c: number, length: number) => ({ length, copyToChannel() {} }) });
const holds = (m: Music): string[] => [...(m as unknown as { book: Map<string, unknown> }).book.keys()], soon = (): Promise<void> => new Promise((r) => { setTimeout(r, 30); });
afterEach(() => { vi.restoreAllMocks(); });
it('fetches a calm piece when it is wanted, plays it, and lets it go when nobody hears it', async () => {
  const plays = [...new Set(HEIGHTS.map((h) => h.play))].filter((p) => p.startsWith('made:') && p !== FIGHT.play); if (plays.length < 2 || !FIGHT.play.startsWith('made:')) return expect(plays.length).toBeGreaterThan(1);
  const ctx = context(), m = new Music(ctx as never, node() as never, () => new Float32Array(4) as never, true), want = (play: string): void => { m.wants({ play, up: {} }); }; await m.ready(); expect(holds(m)).toEqual([FIGHT.play]);
  want(plays[0]!); expect(m.deck.voices.length).toBe(0); await soon(); expect(holds(m)).toEqual([FIGHT.play, plays[0]]); expect(m.deck.voices.map((v) => v.play)).toEqual([plays[0]]);
  ctx.currentTime = 200; want(plays[1]!); await soon(); ctx.currentTime = 400; m.wants(null); ctx.currentTime = 500; want(FIGHT.play); expect(holds(m)).toEqual([FIGHT.play]);
});

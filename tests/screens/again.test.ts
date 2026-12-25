// A film whose line broke goes on where it was
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { comesAgain, type Film } from '../../src/screens/again';

beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { vi.useRealTimers(); });
const film = (): Film & { says(what: string): void; loads: number; plays: number; currentSrc: string } => {
  const heard = new Map<string, () => void>(); return { currentTime: 0, currentSrc: 'a.mp4', loads: 0, plays: 0, load() { this.loads++; this.currentTime = 0; }, async play() { this.plays++; }, says: (what: string) => heard.get(what)?.(), addEventListener: ((what: string, does: () => void) => { heard.set(what, does); }) as Film['addEventListener'] };
};
it('asks for it again and plays on from there', async () => { const v = film(); comesAgain(v, () => true); v.currentTime = 7; v.says('timeupdate'); v.says('error'); await vi.advanceTimersByTimeAsync(499); expect(v.loads).toBe(0); await vi.advanceTimersByTimeAsync(1); expect([v.loads, v.plays, v.currentTime]).toEqual([1, 1, 7]); });
it('gives up after four tries, leaves another film alone, and does not start one that waits', async () => {
  const v = film(); comesAgain(v, () => false); for (let i = 0; i < 9; i++) { v.says('error'); await vi.advanceTimersByTimeAsync(20_000); } expect(v.loads).toBe(4); expect(v.plays).toBe(0);
  const w = film(); comesAgain(w, () => true); w.says('error'); w.currentSrc = 'b.mp4'; await vi.advanceTimersByTimeAsync(20_000); expect(w.loads).toBe(0);
});

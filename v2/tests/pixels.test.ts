// The picture's size against a card that is too slow, too busy for a while, or not the trouble at all.
import { describe, expect, it } from 'vitest';
import { PixelGovernor } from '../src/render/frames';
import { fullRatio, TIERS } from '../src/render/tier';

const BEAT = 1000 / 60;
/**
 * A 60 Hz display and a card that needs `cost(t)` ms for a frame of full size, a fifth of it whatever the size. Up to three frames
 * wait their turn at the card; then the page waits too. `own(t)`: the main thread's ms.
 */
function play(secs: number, cost: (t: number) => number, o: { own?: (t: number) => number; moving?: (t: number) => boolean; blind?: boolean; fps?: 30 | 60 } = {}) {
  const fps = o.fps ?? 60, g = new PixelGovernor(fps), least = 1000 / fps, changes: { t: number; scale: number }[] = [], gaps: { t: number; gap: number }[] = [];
  let t = 0, free = 0, last = 0, card = 0;
  while (t < secs * 1000) {
    const own = o.own?.(t) ?? 5, need = cost(t) * (0.2 + 0.8 * g.scale ** 2);
    free = Math.max(free, t + own) + need;
    card = free - (t + own);
    // the next beat at which the page is done and the card has room
    const ready = Math.max(t + own, free - 2 * Math.max(need, least));
    last = t; t = Math.max(t + least, Math.ceil(ready / BEAT - 1e-6) * BEAT);
    gaps.push({ t, gap: t - last });
    if (g.frame(t - last, own, o.blind ? null : card, o.moving?.(t) ?? true)) changes.push({ t: t / 1000, scale: g.scale });
  }
  const late = (a: number, b: number): number => { const l = gaps.filter((x) => x.t >= a * 1000 && x.t < b * 1000); return l.filter((x) => x.gap > least * 1.35).length / l.length; };
  return { changes, late, scale: g.scale };
}

describe('the pixel governor', () => {
  it('leaves a card alone that keeps up', () => { expect(play(60, () => 14).changes).toEqual([]); });

  it('comes down within a second for a card that does not, to a size it holds', () => {
    for (const cost of [18, 21, 25, 30, 35]) {
      const r = play(5, () => cost);
      expect(r.changes[0].t, `${cost} ms`).toBeLessThan(1);
      expect(r.late(2.5, 5), `${cost} ms: ${JSON.stringify(r.changes)}`).toBeLessThan(0.03);
    }
  });

  it('does the same where nobody can ask the card', () => { const r = play(5, () => 25, { blind: true }); expect(r.changes[0].t).toBeLessThan(1); expect(r.late(2.5, 5)).toBeLessThan(0.03); });

  it('never swings: a card just too slow for a size is asked less and less often', () => {
    for (const cost of [17, 19, 22, 27]) {
      const r = play(600, () => cost), at = (a: number, b: number): number => r.changes.filter((c) => c.t >= a && c.t < b).length;
      expect(at(0, 600), `${cost} ms: ${JSON.stringify(r.changes.map((c) => [Math.round(c.t), c.scale]))}`).toBeLessThanOrEqual(16);
      expect(at(300, 600), `${cost} ms, later`).toBeLessThanOrEqual(5);
    }
  });

  it('goes back to the full size when the load has passed, and only while the view moves', () => {
    const busy = (t: number): number => (t < 10_000 ? 30 : 10);
    expect(play(90, busy).scale).toBe(1);
    const still = play(90, busy, { moving: () => false });
    expect(still.scale).toBeLessThan(1);
    expect(still.changes.every((c, i) => !i || c.scale < still.changes[i - 1].scale)).toBe(true);
  });

  it('does not take pixels away for what the main thread did', () => {
    expect(play(30, () => 8, { own: () => 24 }).changes).toEqual([]);
    expect(play(30, () => 8, { own: (t) => (t % 2000 < 200 ? 60 : 5) }).changes).toEqual([]);
    expect(play(30, () => 8, { own: () => 24, blind: true }).changes).toEqual([]);
  });

  it('holds the phone to its 30 the same way', () => {
    expect(play(30, () => 28, { fps: 30 }).changes).toEqual([]);
    const r = play(6, () => 45, { fps: 30 });
    expect(r.changes[0].t).toBeLessThan(1.2);
    expect(r.late(3, 6)).toBeLessThan(0.05);
  });

  it('a stop in the background says nothing about the card', () => {
    const g = new PixelGovernor(60);
    for (let i = 0; i < 200; i++) expect(g.frame(i % 20 ? BEAT : 3000, 5, i % 20 ? 10 : 3000, true)).toBe(false);
  });
});

describe('the full size', () => {
  it('is the display\'s own, 1.5 at most on the desktop and 2 on the phone, and no more than the tier\'s pixels', () => {
    const { phone, desktop } = TIERS;
    expect(fullRatio(desktop, 1440, 900, 2)).toBe(1.5);
    expect(fullRatio(desktop, 1440, 900, 1)).toBe(1);
    expect(fullRatio(desktop, 1920, 1080, 1)).toBe(1);
    expect(fullRatio(phone, 402, 874, 3)).toBe(2);
    expect(fullRatio(phone, 874, 402, 3)).toBe(2);
    expect(fullRatio(desktop, 3840, 2160, 1) ** 2 * 3840 * 2160).toBeCloseTo(desktop.pixels, -2);
  });
});

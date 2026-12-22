// The words of mission 2's climb, said by the page's own Moving with voices as long as the recorded ones: however fast he climbs.
import { describe, expect, it } from 'vitest';
import { ClimbWords, ROOF, type Stretch } from '../../src/one/m2/climb-words';
import { LINES } from '../../src/talk/book';
import { Moving, type Caption } from '../../src/talk/moving';

const LONG: Record<string, number> = { legs: 2.1, left: 2.7, trains: 2.7, back: 1.4, street: 2.1, candles: 4.2, names: 3.4, fair: 3.3, sorry: 2, there: 1.7 }, DT = 1 / 60;
const idOf = (c: Caption): string => c.said.voice!.split('.')[1];
/** `at`: when he comes to the burnt stair, the piece above it, the ledge and the roof (s) */
function climb(at: readonly [number, number, number, number], falls: readonly number[] = []) {
  const had = new Map<string, Set<string>>([['wall', new Set(['kilos'])]]), begun: string[] = [], cut: string[] = []; let on: { id: string; m: Moving } | null = null, t = 0;
  const keep = (): void => { if (on) had.set(on.id, new Set([...had.get(on.id) ?? [], ...on.m.said])); };
  const enter = (id: string | null): void => {
    if (on?.id === id) return; keep(); if (on?.m.caption) cut.push(idOf(on.m.caption)); on = null; if (!id) return;
    const m: Moving = new Moving('m2', LINES.m2.scenes.find((s) => s.id === id)!, undefined, { line: (c) => { begun.push(idOf(c)); m.lasts(LONG[idOf(c)]); } }, had.get(id)); on = { id, m };
  };
  const words = new ClimbWords({ said: (s: string, l?: string) => { keep(); return !!had.get(s)?.has(l!); }, get saying() { return on?.m.caption?.said.voice ?? null; }, enter } as never), stretch = (): Stretch => (t < at[0] ? 'carried' : t < at[1] ? 'burnt' : t < at[2] ? 'fair' : 'alone');
  for (;; t += DT) {
    if (falls.some((f) => Math.abs(f - t) < DT / 2)) enter(null);
    words.tick(DT, stretch()); if (t >= at[3] && words.ready(DT)) break;
    (on as { m: Moving } | null)?.m.tick(DT, { fight: false }); if (t > 200) throw new Error('nobody lets him off the roof');
  }
  const last = (on as { m: Moving } | null)?.m.caption; return { begun, cut: [...cut, ...last ? [idOf(last)] : []], waited: t - at[3] };
}
const SCRIPT = ['legs', 'left', 'trains', 'back', 'street', 'candles', 'names', 'fair', 'sorry', 'there'];

describe('the words of the climb', () => {
  it('says all of it in the order of the script to whoever takes his time, and does not hold him on the roof', () => { const c = climb([25, 40, 60, 70]); expect(c.begun).toEqual(SCRIPT); expect(c.cut).toEqual([]); expect(c.waited).toBeLessThan(0.1); });
  it('puts the burnt stair and the ledge first, and what is left from below behind them', () => {
    const c = climb([8, 13, 24, 36]); expect(c.begun).toEqual(['legs', 'left', 'trains', 'candles', 'names', 'back', 'street', 'there', 'fair', 'sorry']); expect(c.cut).toEqual([]);
  });
  it('cuts nothing off and keeps nobody longer than it may, at any pace', () => {
    // (18 s is what the bot needs, who never looks for his way)
    for (let s = 18; s < 70; s += 1.7) {
      const c = climb([s * 0.5, s * 0.61, s * 0.83, s]), i = (l: string) => c.begun.indexOf(l); expect(c.cut, `${s} s`).toEqual([]); expect(c.waited, `${s} s`).toBeLessThanOrEqual(ROOF + 0.1);
      expect(new Set(c.begun).size).toBe(c.begun.length); expect(c.begun).toContain('there'); expect(c.begun).toContain('names');
      for (const [q, a] of [['left', 'trains'], ['back', 'street']]) if (i(q) >= 0) expect(i(a), `${s} s: ${a}`).toBe(i(q) + 1);
    }
  });
  it('goes on after a fall with the line he fell on', () => { const c = climb([25, 40, 60, 70], [5]); expect(c.begun.filter((l) => l === 'left')).toHaveLength(2); expect(new Set(c.begun).size).toBe(10); });
});

// The words of mission 2's climb, said by the page's own Moving with voices as long as the recorded ones: however fast he climbs.
import { describe, expect, it } from 'vitest';
import { ClimbWords, MUST, ROOF, type Stretch } from '../../src/one/m2/climb-words';
import { LINES } from '../../src/talk/book';
import type { Scene } from '../../src/talk/lines';
import { lineOf } from '../../src/talk/mission';
import { Moving, type Caption } from '../../src/talk/moving';

const LONG: Record<string, number> = { legs: 2.1, left: 2.7, trains: 2.7, back: 1.4, street: 2.1, candles: 4.2, names: 3.4, fair: 3.3, sorry: 2, there: 1.7 }, DT = 1 / 60;
const idOf = (c: Caption): string => c.said.voice!.split('.')[1];
/** `at`: when he comes to the burnt stair, the piece above it, the ledge and the roof (s) */
function climb(at: readonly [number, number, number, number], falls: readonly number[] = [], slower = 1, more?: number) {
  const had = new Map<string, Set<string>>([['wall', new Set(['kilos'])]]), begun: string[] = [], cut: string[] = []; let on: { id: string; m: Moving } | null = null, one: { id: string; m: Moving } | null = null, t = 0;
  const all = (id: string): Scene => LINES.m2.scenes.find((s) => s.id === id)!, tell = (m: () => Moving) => ({ line: (c: Caption) => { begun.push(idOf(c)); m().lasts(LONG[idOf(c)] * slower); } });
  const keep = (): void => { for (const x of [on, one]) if (x) had.set(x.id, new Set([...had.get(x.id) ?? [], ...x.m.said])); };
  const enter = (id: string | null): void => {
    if ((on?.id ?? null) === id) return; keep(); if (on?.m.caption) cut.push(idOf(on.m.caption)); on = null; if (!id) return;
    const m: Moving = new Moving('m2', all(id), undefined, tell(() => m), had.get(id)); on = { id, m };
  };
  const says = (id: string): (() => void) => { const [, scene, line] = /^m2\/([^.]+)\.(.+)$/.exec(id)!, m: Moving = new Moving('m2', lineOf(all(scene), line), undefined, tell(() => m)); one = { id: scene, m }; return () => {}; };
  const words = new ClimbWords({ said: (s: string, l?: string) => { keep(); return !!had.get(s)?.has(l!); }, get saying() { return (one?.m.caption ?? on?.m.caption)?.said.voice ?? null; }, enter, says } as never, more), stretch = (): Stretch => (t < at[0] ? 'carried' : t < at[1] ? 'burnt' : t < at[2] ? 'fair' : 'alone');
  for (;; t += DT) {
    if (falls.some((f) => Math.abs(f - t) < DT / 2)) enter(null);
    words.tick(DT, stretch()); if (t >= at[3] && words.ready(DT)) break;
    const o = one as { m: Moving } | null; if (o) { o.m.tick(DT, { fight: false }); if (o.m.quiet) { keep(); one = null; } } else (on as { m: Moving } | null)?.m.tick(DT, { fight: false }); if (t > 200) throw new Error('nobody lets him off the roof');
  }
  const last = (one as { m: Moving } | null)?.m.caption ?? (on as { m: Moving } | null)?.m.caption; return { begun, cut: [...cut, ...last ? [idOf(last)] : []], waited: t - at[3] };
}

describe('the words of the climb', () => {
  it('says all of it to whoever takes his time, the fire at the burnt stair, and does not hold him on the roof', () => {
    const c = climb([35, 50, 62, 72]); expect(c.begun).toEqual(['legs', 'left', 'trains', 'fair', 'sorry', 'back', 'street', 'candles', 'names', 'there']); expect(c.cut).toEqual([]); expect(c.waited).toBeLessThan(0.1);
  });
  it('never loses what the story comes back to, cuts nothing off and keeps nobody longer than it may, at any pace', () => {
    for (const slower of [1, 1.25]) for (let s = 12; s < 70; s += 0.7) {
      // (the quickest bot: 8.6, 10.3, 14.8 and at least 16 s)
      const c = climb([s * 0.54, s * 0.64, s * 0.92, s], [], slower), i = (l: string) => c.begun.indexOf(l), what = `${s.toFixed(1)} s, voices x ${slower}`;
      expect(c.cut, what).toEqual([]); for (const [, l] of MUST) if (l !== 'kilos') expect(c.begun, what).toContain(l); /* (that one stands on black before) */ if (s > 15.9) expect(c.waited, what).toBeLessThanOrEqual(ROOF + (slower > 1 ? 4 : 0.1));
      expect(new Set(c.begun).size, what).toBe(c.begun.length); if (i('sorry') >= 0) expect(i('sorry'), what).toBe(i('fair') + 1);
      for (const [q, a] of [['left', 'trains'], ['back', 'street'], ['candles', 'names']]) if (i(q) >= 0) expect(i(a), `${what}: ${a}`).toBe(i(q) + 1);
    }
  });
  it('would lose one of them to slow voices if the roof waited for nothing longer', () => {
    expect(MUST.map(([, l]) => l).sort()).toEqual(['fair', 'kilos', 'names']); const lost = (more?: number): string[] => { const c = climb([6.5, 7.7, 11, 12], [], 1.5, more); return MUST.map(([, l]) => l).filter((l) => l !== 'kilos' && (!c.begun.includes(l) || c.cut.includes(l))); };
    expect(lost()).toEqual([]); expect(lost(0)).not.toEqual([]);
  });
  it('goes on after a fall with the line he fell on', () => { const c = climb([35, 50, 62, 76], [5]); expect(c.begun.filter((l) => l === 'left')).toHaveLength(2); expect(new Set(c.begun).size).toBe(10); });
});

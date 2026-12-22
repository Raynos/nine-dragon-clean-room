// Mission 1's end: what the lines bring with them, also when they are tapped through fast, or skipped.
import { describe, expect, it } from 'vitest';
import { says } from '../../src/one/cabin';
import { END, Turns } from '../../src/one/fong';
import { TALKS } from '../../src/talk/book';
import { isLine } from '../../src/talk/data';

const DT = 1 / 60, run = (t: Turns, secs: number, line: string | null, over = false): void => { for (let i = 0; i < secs / DT; i++) t.tick(DT, line, over); };
describe('the end of mission 1', () => {
  it('shows her for a moment before she speaks', () => { const t = new Turns(); t.out = 0; run(t, END.bulb, null); expect(t.seen).toBe(false); run(t, END.looks + 0.1, null); expect(t.seen).toBe(true); });
  it('leaves the lamps off through her first line, and brings them with the next', () => { const t = new Turns(); run(t, 5, null); run(t, 3, 'light'); expect(t.lit).toBe(-1); run(t, DT, 'eleven'); expect(t.lit).toBeGreaterThanOrEqual(0); expect(t.steps).toBe(-1); });
  it('brings them in the pause after it too', () => { const t = new Turns(); run(t, 1, 'light'); run(t, DT, null); expect(t.lit).toBeGreaterThanOrEqual(0); });
  it('takes his step after "You do now.", then the knee, and does not go on to his side', () => {
    const t = new Turns(); for (const s of TALKS['m1/wreck'].steps) if (isLine(s) && s.id !== 'far') run(t, 0.1, s.id); expect(t.steps).toBe(-1);
    run(t, END.step / 2, 'far'); expect(t.step).toBeGreaterThan(0.3); expect(t.knee).toBeNull(); run(t, 9, 'far'); expect(t.knee).toBeLessThan(1.15); expect(t.over).toBe(true);
  });
  it('has it all when she is skipped before a word', () => { const t = new Turns(); run(t, DT, null, true); expect(t.lit).toBeGreaterThanOrEqual(0); expect(t.steps).toBeGreaterThanOrEqual(0); expect(t.over).toBe(false); });
  it('hangs on lines that the talk has', () => { const ids = TALKS['m1/wreck'].steps.flatMap((s) => (isLine(s) ? [s.id] : [])); for (const id of ['light', 'eleven', 'now', 'far']) expect(ids).toContain(id); expect(says('m1/wreck', 'light')).toBe('fong'); });
  it('knows both who speak in the cabin', () => { const who = new Set(TALKS['m1/bucket'].steps.flatMap((s) => (isLine(s) ? [s.who] : []))); expect(who).toContain('ho'); expect(who).toContain('sergeant'); });
});

import { expect, it } from 'vitest';
import { Thunder } from '../../src/audio/thunder';
import type { PlayOpts, SfxId } from '../../src/audio/types';
import { RECIPES } from '../../src/audio/sfx';
import { RECORDED } from '../../src/audio/recorded';
import { takes } from '../../src/sound/book';

it.each([30, 60, 120])('lets the wave meet the moving listener at %i Hz, then hears the high channel', hz => {
  let t = 0;
  const clips: SfxId[] = [];
  const events: { id: SfxId; at: PlayOpts['pos']; t: number }[] = [];
  const s = new Thunder({
    prepare: (...ids) => clips.push(...ids),
    play: (id, opts) => events.push({ id, at: opts?.pos, t }),
  });
  const source = { x: 1715, z: 0, pattern: 2 };
  s.strike(1715, source);
  expect(clips).toEqual(['bay-peal', 'bay-roll']);
  for (const id of clips) {
    expect(RECIPES[id].fixed).toBe(true);
    expect(takes('effects', RECORDED[id]![0]).length).toBeGreaterThan(0);
  }
  for (let i = 0; i < 8 * hz; i++) {
    t = (i + 1) / hz;
    s.tick(1 / hz, { x: t * 8, y: 266, z: 42 });
  }
  expect(events.map(e => e.id)).toEqual(clips);
  for (const { at, t } of events) {
    expect(at?.x).toBe(source.x); expect(at?.z).toBe(source.z);
    const diff = t - Math.hypot(at!.x - 8 * t, at!.y - 266, at!.z - 42) / 343;
    expect(diff).toBeGreaterThanOrEqual(-1e-9); expect(diff).toBeLessThan(1.03 / hz);
  }
  expect(events[0].t).toBeLessThan(5);
  expect(events[1].t).toBeGreaterThan(5.35);
});

it('keeps overlapping storms separate during a pause or a rapid climb', () => {
  const calls: number[] = [];
  const s = new Thunder({ prepare() {}, play: (_, o) => calls.push(o!.pos!.x) });
  s.strike(1100, { x: 1100, z: 0, pattern: 1 });
  s.strike(1800, { x: -1800, z: 0, pattern: 2 });
  const ear = { x: 0, y: 258, z: 0 };
  s.tick(3, ear);
  for (let i = 0; i < 200; i++) s.tick(0, ear);
  expect(calls.length).toBe(0);
  s.tick(.5, ear);
  expect(calls).toEqual([1100]);
  for (let i = 0; i < 200; i++) s.tick(.04, ear);
  expect(calls).toEqual([1100, 1100, -1800, -1800]);
});

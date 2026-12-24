// The counter at the top of the screen: what it writes, and that a player's choice is kept.
import { expect, it } from 'vitest';
import { FrameStats } from '../../src/render/frames';
import { fpsLine } from '../../src/ui/fps';
import { DEFAULTS, readSettings } from '../../src/ui/settings';

const after = (gap: number, n = 200) => { const s = new FrameStats(60); for (let i = 1; i <= n; i++) s.add(i * gap); return fpsLine(s.read())!; };
it('says how many pictures came in the last second, how long one took and the longest', () => {
  expect(after(1000 / 60)).toMatchObject({ text: '60 FPS', is: 'good' }); expect(after(25)).toMatchObject({ text: '40 FPS', is: 'fair' }); expect(after(50)).toMatchObject({ text: '20 FPS', is: 'slow' });
  expect(after(25).rest).toBe('  25.0 ms  longest 25 ms'); expect(fpsLine(null)).toBeNull();
});
it('is there until he takes it away, and that is kept', () => {
  expect(DEFAULTS.fps).toBe(true); expect(readSettings('{"fps":false}').fps).toBe(false); expect(readSettings('{"fps":"no"}').fps).toBe(true);
});

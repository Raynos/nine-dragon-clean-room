// The counter at the top of the screen: what it writes, and that a player's choice is kept.
import { expect, it } from 'vitest';
import { FrameStats } from '../../src/render/frames';
import { fpsLine } from '../../src/ui/fps';
import { change, DEFAULTS, readSettings, settings } from '../../src/ui/settings';

const after = (gap: number, n = 200) => { const s = new FrameStats(60); for (let i = 1; i <= n; i++) s.add(i * gap); return fpsLine(s.read())!; };
it('says how many pictures came in the last second, how long one took and the longest', () => {
  expect(after(1000 / 60)).toMatchObject({ text: '60 FPS', is: 'good' }); expect(after(25)).toMatchObject({ text: '40 FPS', is: 'fair' }); expect(after(50)).toMatchObject({ text: '20 FPS', is: 'slow' });
  expect(after(25).rest).toBe('  25.0 ms  longest 25 ms'); expect(fpsLine(null)).toBeNull();
});
it('starts with the counter off and respects a saved choice in either direction', () => {
  expect(DEFAULTS.fps).toBe(false);
  for (const raw of [null, '', '{}', '{', '{"fps":"yes"}', '{"fps":1}']) expect(readSettings(raw).fps).toBe(false);
  expect(readSettings('{"fps":true}').fps).toBe(true);
  expect(readSettings('{"fps":false}').fps).toBe(false);
});
it('keeps the counter and full meters independent across saving and reset', () => {
  const was = { ...settings };
  try {
    change({ fps: true, meters: false });
    expect(readSettings(JSON.stringify(settings))).toMatchObject({ fps: true, meters: false });
    change({ fps: false, meters: true });
    expect(readSettings(JSON.stringify(settings))).toMatchObject({ fps: false, meters: true });
    change('usual');
    expect(settings).toMatchObject({ fps: false, meters: false });
    expect(readSettings('{"meters":"no"}').meters).toBe(false);
  } finally { change(was); }
});

import { expect, it } from 'vitest';
import { keysPage, settingsPage } from '../../src/menu/pages/settings';
import { metersNeeded } from '../../src/mmo/hud/quiet';
import { change, readSettings, settings } from '../../src/ui/settings';

it('only rests when health and breath are full and the danger has passed', () => {
  expect(metersNeeded(5, 120, 120, 100, 100, false, false)).toBe(false);
  expect(metersNeeded(0, 120, 120, 100, 100, false, false)).toBe(true);
  expect(metersNeeded(2.4, 120, 120, 100, 100, false, false)).toBe(true);
  expect(metersNeeded(3, 119, 120, 100, 100, false, false)).toBe(true);
  expect(metersNeeded(3, 120, 120, 99, 100, false, false)).toBe(true);
  expect(metersNeeded(3, 120, 120, 100, 100, true, false)).toBe(true);
  expect(metersNeeded(3, 120, 120, 100, 100, false, true)).toBe(true);
});

it('offers full meters in Settings, separately from the frame counter', () => {
  const was = { ...settings };
  try {
    change('usual');
    const row = settingsPage().rows().find(r => 'pick' in r && r.pick === 'Health and breath');
    if (!row || !('pick' in row)) throw new Error('No health display setting');
    expect(row.get()).toBe('false');
    row.set('true');
    expect(readSettings(JSON.stringify(settings))).toMatchObject({ meters: true, fps: false });
    expect(JSON.stringify(keysPage().rows())).toContain('Tab');
  } finally { change(was); }
});

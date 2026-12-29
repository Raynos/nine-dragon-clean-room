import { expect, it } from 'vitest';
import { paused } from '../../pages/one/pause';
import type { Go } from '../../src/menu/data';

it('offers an immediate exit from practice and shows only the bindings that work here', () => {
  const calls: string[] = [];
  function menu(arc: boolean, drill: boolean) {
    return paused({
      shelf: null, here: '', arc, resume() { calls.push('resume'); }, ease: () => 'normal', setEase() {},
      unstuck() { calls.push('unstuck'); }, leaves() { calls.push('leave mission'); },
      gear: () => { throw Error('Gear opened during practice'); },
      endPractice: drill ? () => calls.push('counter') : undefined,
    }).rows();
  }
  for (const fitted of [false, true]) {
    const rows = menu(fitted, false);
    expect(rows.some(r => 'go' in r && r.go === 'Gear')).toBe(true);
    const settings = (rows.find(r => 'go' in r && r.go === 'Settings') as Go).open();
    const keys = (settings.rows().find(r => 'go' in r && r.go === 'Change the keys') as Go).open();
    expect(keys.rows().some(r => 'key' in r && r.key === 'Draw or stow Arc')).toBe(fitted);
    expect(keys.rows().some(r => 'key' in r && r.key === 'Reload Arc')).toBe(fitted);
    expect(keys.rows().some(r => 'key' in r && /cycle ranged/i.test(r.key))).toBe(false);
  }
  const rows = menu(true, true);
  expect(rows.map(r => 'act' in r ? r.act : 'go' in r ? r.go : '')).toEqual(['Go on', 'Back to smith', 'Settings']);
  if ('act' in rows[1]) rows[1].do();
  expect(calls).toEqual(['resume', 'counter']);
});

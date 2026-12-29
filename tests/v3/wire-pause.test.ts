import { expect, it } from 'vitest';
import { USUAL } from '../../src/core/keys';
import { callsWith, connectWire, wireKey, wireRows } from '../../src/zone/wire/pause';

it('the city lends a page to pause only during an open interval and takes it back on exit', () => {
  let quiet = true;
  const line = { available: () => !quiet, keys: () => USUAL, open: () => ({ id: 'wire', title: 'Street Wire', rows: () => [] }) };
  const first = connectWire(line);
  const end = connectWire({ ...line });
  try {
    first();
    expect(wireRows()).toEqual([]);
    quiet = false;
    expect(wireRows()[0]?.open().id).toBe('wire');
    expect(wireRows()[0]?.note).toContain('Y');
  } finally { end(); }
  expect(wireRows()).toEqual([]);
});

it('the advertised shortcut always yields to bindings, held keys, browser chords and typing', () => {
  const keys = { ...USUAL, attack: 'KeyY' };
  const event = (data: Partial<KeyboardEvent>) => ({ code: 'KeyU', ...data }) as KeyboardEvent;
  expect(wireKey(keys)).toBe('KeyU');
  expect(callsWith(event({ code: 'KeyY' }), keys)).toBe(false);
  expect(callsWith(event({}), keys)).toBe(true);
  for (const flag of ['defaultPrevented', 'repeat', 'isComposing', 'altKey', 'ctrlKey', 'metaKey', 'shiftKey']) {
    expect(callsWith(event({ [flag]: true }), keys)).toBe(false);
  }
  expect(callsWith(event({ target: { closest: () => true } as unknown as Element }), keys)).toBe(false);
  expect(wireKey({ ...keys, fly: 'KeyU', parry: 'KeyH' })).toBeUndefined();
});

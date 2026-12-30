// A part of a mission that did not load left him with a sentence of 10 s, and the main quest was gone until he opened the page again by himself (25 December 2026).
import { expect, test } from 'vitest';
import { DEEDS, USUAL } from '../../src/core/keys';
import { keyOf, LoadAgain, READS } from '../../pages/one/load-again';

const page = (): { o: { waits: boolean; free: boolean; answers: boolean; opened: number }; is: LoadAgain } => { const o = { waits: true, free: true, answers: true, opened: 0 }; return { o, is: new LoadAgain('The Door', { waits: () => o.waits, free: () => o.free, answers: () => (o.answers ? Promise.resolve(true) : Promise.reject(new Error('no line'))), opens: () => { o.opened++; } }) }; };
test('it says which mission, and the button stays when the sentence has been read', () => {
  const { is } = page(); expect(is.looks).toBe('none'); is.tick(200); expect(is.looks).toBe('whole'); expect(is.says).toContain('The Door'); for (let t = 0; t < READS; t += 200) is.tick(200); expect(is.looks).toBe('button'); for (let t = 0; t < 600000; t += 200) is.tick(200); expect(is.looks).toBe('button');
});
test('in a fight, a talk or a menu it is not there and can not be pressed, and afterwards it is there again', async () => { const { o, is } = page(); is.tick(200); o.free = false; is.tick(200); expect(is.looks).toBe('none'); expect(await is.press()).toBe(false); o.free = true; is.tick(200); expect(await is.press()).toBe(true); expect(o.opened).toBe(1); });
test('it opens the page once', async () => { const { o, is } = page(); is.tick(200); const first = is.press(); expect(await is.press()).toBe(false); expect(await first).toBe(true); expect(await is.press()).toBe(false); expect(o.opened).toBe(1); });
test('the mission is over, or he has left it: it goes', async () => { const { o, is } = page(); is.tick(200); o.waits = false; is.tick(200); expect(is.over).toBe(true); expect(await is.press()).toBe(false); });
test('without a line he stays in the game, is told so, and can press it again', async () => { const { o, is } = page(); is.tick(200); o.answers = false; expect(await is.press()).toBe(false); expect(o.opened).toBe(0); expect(is.says).toContain('does not answer'); is.tick(200); expect(is.looks).toBe('whole'); o.answers = true; expect(await is.press()).toBe(true); expect(o.opened).toBe(1); });
test('its key is nobody else\'s, even when all the spare letters have been assigned', () => {
  const held: Record<string,string> = { ...USUAL };
  for (const k of ['KeyL', 'KeyO', 'KeyN', 'Digit0', 'Digit9']) {
    expect(Object.values(DEEDS).map(d => d[1])).not.toContain(k);
    expect(keyOf(held)).toBe(k);
    held[k] = k;
  }
  expect(keyOf(held)).toBeNull();
  // Moving the shutter elsewhere must not change the reload prompt to B.
  expect(keyOf({ ...held, photo: 'Digit8' })).toBeNull();
  expect(keyOf({ ...USUAL, map: 'KeyL' })).toBe('KeyO');
});

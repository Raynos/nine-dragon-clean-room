// What a lesson says to him is in the words of what he plays on: a keyboard has no stick, a phone has no keys.
import { expect, it } from 'vitest';
import { USUAL, type Keys } from '../../src/core/keys';
import { press, type Device } from '../../src/core/sheet';
import { moveHints } from '../../src/moves/hints';
import { Moves } from '../../src/moves/moves';
import { FORM_LINES, LINES } from '../../src/moves/page/lines';
import { BOOK } from '../../src/moves/school';
import { words } from '../../src/moves/words';
import { ground, knowing } from './ground';

const DEVICES: readonly Device[] = ['desktop', 'gamepad', 'touch'];
/** words that are nothing on this one */
const NOT: Record<Device, RegExp> = { desktop: /stick|thumb|[{}]/i, gamepad: /thumb|mouse|click|\bkey|hold \w+ or \w+|[{}]/i, touch: /stick|mouse|click|\bkey|hold \w+ or \w+|[{}]/i };
const wrong = (say: (on: Device) => string): string[] => DEVICES.flatMap((on) => { const s = say(on); return NOT[on].test(s) ? [`${on}: ${s}`] : []; });

it('every line of the practice page, on all three', () => {
  expect(Object.keys(LINES).sort()).toEqual(BOOK.lessons.map((l) => l.id).sort());
  for (const l of Object.values(LINES)) {
    for (const s of [l.next, l.zhen]) expect(wrong((on) => words(s, on, USUAL))).toEqual([]);
    for (const on of DEVICES) for (const w of l.ways) expect(press(w, on, USUAL).caps.join()).not.toBe('');
  }
});
it('and those of the second forms and the finishers', () => {
  expect(Object.keys(FORM_LINES).sort()).toEqual(BOOK.forms.map((f) => f.id).filter((id) => id !== 'sink').sort());
  for (const l of Object.values(FORM_LINES)) { expect(wrong((on) => words(l.next, on, USUAL))).toEqual([]); for (const on of DEVICES) for (const w of l.ways) expect(press(w, on, USUAL).caps.join()).not.toBe(''); }
});
it('and what the game says, once, of every lesson, second form and finisher', async () => {
  const g = await ground(knowing()), m = new Moves(g.fight, knowing());
  let on: Device = 'desktop';
  const hints = moveHints(m, () => ({ on, keys: USUAL }));
  expect(hints.map((h) => h.id).sort()).toEqual([...BOOK.lessons, ...BOOK.forms].map((l) => l.id).filter((id) => id !== 'sink').sort());
  for (const h of hints) expect(wrong((d) => { on = d; return h.say; }), h.id).toEqual([]);
});
it('with his own keys, if he has changed them', () => {
  const keys = { ...USUAL, left: 'KeyJ', right: 'KeyL' } as Keys;
  expect(words('Parry, then {aside}', 'desktop', keys)).toBe('Parry, then hold J or L');
});
it('and the line that was there is found out', () => { expect(wrong(() => 'Parry, then lean the stick.')).toEqual(['desktop: Parry, then lean the stick.', 'touch: Parry, then lean the stick.']); });

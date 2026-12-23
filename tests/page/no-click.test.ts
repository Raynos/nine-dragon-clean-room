import { expect, it } from 'vitest';
import { noClick } from '../../src/ui/no-click';

const taps = (box: EventTarget): boolean => { const e = new Event('touchstart', { cancelable: true }); box.dispatchEvent(e); return e.defaultPrevented; };

it('takes the click with a box that acts when the finger comes down, and leaves it to what listens for one', () => {
  const answer = new EventTarget(), talk = new EventTarget(); let atTop = false; noClick(answer); noClick(talk, () => !atTop); expect([taps(answer), taps(talk)]).toEqual([true, true]); atTop = true; expect(taps(talk)).toBe(false);
});

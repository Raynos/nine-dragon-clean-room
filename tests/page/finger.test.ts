import { expect, it } from 'vitest';
import { byFinger } from '../../pages/one/finger';

function stage(touch = true) {
  const box = new EventTarget(), page = new EventTarget(), did: boolean[] = []; byFinger(box, page, () => touch, (on) => did.push(on));
  const says = (to: EventTarget, type: string, pointerId?: number): void => { to.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { pointerId })); };
  return { did, down: (id: number) => says(box, 'pointerdown', id), up: (id: number, how = 'pointerup') => says(page, how, id), left: (how: string) => says(page, how) };
}

it('lets go when the finger is lifted, though the word under it is gone from the page, and the next tap counts at once', () => {
  const { did, down, up } = stage(); down(4); /* (the lift arrives at the window only: never at the box) */ up(4); down(7); up(7); expect(did).toEqual([true, false, true, false]);
});
it('goes on holding while another finger is lifted, and lets go when the phone takes the touch away', () => {
  const { did, down, up } = stage(); down(4); up(1); expect(did).toEqual([true]); up(4, 'pointercancel'); expect(did).toEqual([true, false]); up(4); expect(did).toEqual([true, false]);
});
it('lets go when he leaves the page with the finger down, and the first tap after it counts', () => {
  for (const how of ['blur', 'pagehide']) { const { did, down, up, left } = stage(); down(4); left(how); expect(did).toEqual([true, false]); down(5); up(5); expect(did).toEqual([true, false, true, false]); }
});
it('keeps the click that follows a lift from whatever lies behind the sign', () => {
  const ends = (touch: boolean): boolean => { const box = new EventTarget(), e = new Event('touchend', { cancelable: true }); byFinger(box, new EventTarget(), () => touch, () => undefined); box.dispatchEvent(e); return e.defaultPrevented; };
  expect([ends(true), ends(false)]).toEqual([true, false]);
});
it('takes a new finger for the old one, and a mouse for none', () => {
  const { did, down, up } = stage(); down(4); down(5); up(4); expect(did).toEqual([true, false, true]); up(5); expect(did).toEqual([true, false, true, false]);
  const mouse = stage(false); mouse.down(1); mouse.up(1); expect(mouse.did).toEqual([]);
});

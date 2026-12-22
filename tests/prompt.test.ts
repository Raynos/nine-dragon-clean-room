import { afterEach, beforeEach, expect, test } from 'vitest';
import type { Action } from '../src/core/input';
import { pressable, promptPlace } from '../src/ui/prompt';
import { thumbLayout } from '../src/ui/thumbs';

const PHONES = [[844, 390], [390, 844], [932, 430], [430, 932], [667, 375], [375, 667], [640, 360], [360, 640], [320, 568]] as const;
const SIDE = { top: 0, right: 47, bottom: 21, left: 47 }, UP = { top: 47, right: 0, bottom: 34, left: 0 }, NONE = { top: 0, right: 0, bottom: 0, left: 0 };

test('the prompt lies over the discs, on the hand that is free, on every phone and for both hands', () => {
  for (const [w, h] of PHONES) for (const safe of [NONE, w > h ? SIDE : UP]) for (const left of [false, true]) {
    const l = thumbLayout(w, h, safe, left), at = promptPlace(w, h, l), is = `${w} by ${h}${left ? ', left' : ''}${safe === NONE ? '' : ', notch'}`;
    // (two lines of its writing at most)
    const box = { x0: left ? at.side : w - at.side - at.wide, x1: left ? at.side + at.wide : w - at.side, y0: h - at.bottom - 60, y1: h - at.bottom };
    expect(at.wide, is).toBeGreaterThanOrEqual(112);
    expect(box.y0, is).toBeGreaterThanOrEqual(safe.top);
    expect(box.x0 >= (left ? safe.left : 0) && box.x1 <= w - (left ? 0 : safe.right), is).toBe(true);
    expect(box.x1 <= l.stickZone.x0 || box.x0 >= l.stickZone.x1, `${is}: clear of the stick`).toBe(true);
    for (const [name, b] of Object.entries(l.buttons)) {
      const dx = Math.max(box.x0 - b.x, 0, b.x - box.x1), dy = Math.max(box.y0 - b.y, 0, b.y - box.y1);
      expect(Math.hypot(dx, dy), `${is}: clear of ${name}`).toBeGreaterThanOrEqual(b.r + 8);
    }
  }
});

const kept = globalThis.addEventListener;
let glass: EventTarget;
beforeEach(() => { glass = new EventTarget(); globalThis.addEventListener = glass.addEventListener.bind(glass) as typeof kept; });
afterEach(() => { globalThis.addEventListener = kept; });
const finger = (type: string, id: number): Event => Object.assign(new Event(type, { cancelable: true }), { pointerId: id, pointerType: 'touch', button: 0 });

function button() {
  const el = new EventTarget(), told: string[] = [], input = { device: 'desktop' as const, set: (a: Action, down: boolean) => { told.push(`${a} ${down ? 'down' : 'up'}`); } };
  return { el, told, input, press: pressable(el as HTMLElement, input) };
}

test('a finger on it is the action for as long as it is there', () => {
  const { el, told, input, press } = button();
  el.dispatchEvent(finger('pointerdown', 4));
  expect(told, 'nothing is offered').toEqual([]);
  press.on('interact');
  el.dispatchEvent(finger('pointerdown', 4));
  expect([told, input.device]).toEqual([['interact down'], 'touch']);
  for (let i = 0; i < 100; i++) press.on('interact');
  glass.dispatchEvent(finger('pointerup', 9));
  expect(told, 'the thumb on the stick is another finger').toEqual(['interact down']);
  glass.dispatchEvent(finger('pointerup', 4));
  expect(told).toEqual(['interact down', 'interact up']);
});

test('what goes away under a finger, or turns into something else, is let go', () => {
  const { el, told, press } = button();
  press.on('interact'); el.dispatchEvent(finger('pointerdown', 1)); press.on(null);
  expect(told).toEqual(['interact down', 'interact up']);
  press.on('interact');
  expect(press.held, 'the same finger does not press what comes next').toBe(false);
  el.dispatchEvent(finger('pointerdown', 2)); press.on('attack');
  glass.dispatchEvent(finger('pointerup', 2));
  expect(told.slice(2)).toEqual(['interact down', 'interact up']);
});

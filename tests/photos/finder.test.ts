import { afterEach, expect, it, vi } from 'vitest';
import { Input } from '../../src/core/input';
import { Finder } from '../../src/photos/finder';
import { Viewpoint } from '../../pages/one/viewpoint';

afterEach(() => vi.unstubAllGlobals());

it('zooms optically across object distances and wide and narrow lenses', () => {
  const lens = new Finder();
  for (const fov of [38,65,89,102]) {
    expect(lens.fov(fov)).toBe(fov);
    for (const n of [2,3,1]) {
      lens.next();
      expect(lens.power).toBe(n);
      expect(Math.tan(lens.fov(fov)*Math.PI/360) * n).toBeCloseTo(Math.tan(fov*Math.PI/360),7);
    }
  }
});

it('borrows a view while composing and leaves both player preferences alone', () => {
  const view = new Viewpoint();
  expect(view.begin('move',true,false,true)).toBe(true);
  expect(view.begin('move',true,false)).toBe(false);
  view.toggle();
  expect(view.begin('move',true,false,false)).toBe(false);
  expect(view.begin('move',true,false)).toBe(true);
  expect(view.begin('move',true,true,true)).toBe(false);
});

it('spends a whole shutter or zoom press, keeps the stick and returns both hands cleanly', () => {
  const win = new EventTarget(), buttons = Array.from({ length:16 }, () => ({ pressed:false }));
  vi.stubGlobal('window',win);
  vi.stubGlobal('document',new EventTarget());
  vi.stubGlobal('navigator',{ getGamepads:() => [{ connected:true, index:0, buttons, axes:[.53,0,0,0] }] });
  const controls = new Input(new EventTarget() as HTMLCanvasElement);
  const lens = controls.finder = new Finder();
  controls.set('attack',true);
  controls.tap('heavy');
  controls.tap('view');
  lens.read(controls);
  expect(lens.eyes).toBe(false);
  expect(controls.consume('photo')).toBe(true);
  expect(controls.consume('attack')).toBe(false);
  expect(controls.isHeld('attack')).toBe(false);
  expect(controls.consumeRelease('heavy')).toBe(-1);
  expect(lens.power).toBe(2);
  controls.set('attack',false);
  buttons[7].pressed = true;
  buttons[6].pressed = true;
  controls.update(.1);
  lens.read(controls);
  expect(controls.consumeRelease('attack')).toBe(-1);
  expect(controls.consume('photo')).toBe(true);
  expect(controls.move.x).toBe(.53);
  expect(lens.power).toBe(3);
  controls.update(.15);
  lens.read(controls);
  expect(controls.consume('photo')).toBe(false);
  expect(controls.consume('parry')).toBe(false);
  buttons[7].pressed = buttons[6].pressed = false;
  controls.update(.2);
  controls.finder = null;
  controls.tap('attack');
  expect(controls.consume('attack')).toBe(true);
});

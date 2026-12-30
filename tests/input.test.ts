import { afterEach, describe, expect, it, vi } from 'vitest';
import { Input } from '../src/core/input';
import { rebind, USUAL } from '../src/core/keys';

afterEach(() => vi.unstubAllGlobals());

function harness() {
  const canvas = Object.assign(new EventTarget(), { requestPointerLock: vi.fn(() => Promise.resolve()) });
  const win = new EventTarget(), doc = Object.assign(new EventTarget(), { hidden: false, pointerLockElement: null as EventTarget | null });
  const buttons = Array.from({ length: 16 }, () => ({ pressed: false }));
  const pad = { axes: [0, 0, 0, 0], buttons, connected: true, index: 0 };
  vi.stubGlobal('document', doc);
  vi.stubGlobal('window', win);
  vi.stubGlobal('navigator', { getGamepads: () => [pad] });
  const input = new Input(canvas as unknown as HTMLElement);
  const event = (on: EventTarget, type: string, props = {}) => on.dispatchEvent(Object.assign(new Event(type), props));
  const key = (code: string, down: boolean) => event(win, down ? 'keydown' : 'keyup', { code, repeat: false });
  const mouse = (button: number, down: boolean) => event(down ? canvas : win, down ? 'mousedown' : 'mouseup', { button });
  const lock = (on: boolean) => { doc.pointerLockElement = on ? canvas : null; event(doc, 'pointerlockchange'); };
  return { canvas, input, buttons, pad, event, key, mouse, lock, doc, win };
}

describe('ownership of physical controls', () => {
  it.each([20, 30, 60, 120])('takes the whole coalesced swipe without pitching through 40 degrees at once, %i Hz', hz => {
    const { input } = harness(), move = { x: 0, y: 0 };
    for (let i = 0; i < 6; i++) input.addTouchLook(-.35, 16);
    let x = 0, y = 0;
    for (let i = 0; i < Math.ceil(hz * .17) + 1; i++) {
      input.consumeLook(move, 1 / hz);
      if (!i) expect(move.y).toBeGreaterThan(.026);
      expect(Math.hypot(move.x, move.y)).toBeLessThan(.165);
      x += move.x; y += move.y;
    }
    const k = input.touchSens * (.75 + Math.hypot(.35, 16) * .035);
    expect(y).toBeCloseTo(96 * k, 6);
    expect(x).toBeCloseTo(-2.1 * k, 6);
    expect(move).toEqual({ x: 0, y: 0 });
  });

  it.each([20, 60, 120])('preserves a full about-turn and stops at the finger, %i Hz', hz => {
    const { input } = harness(), move = { x: 0, y: 0 };
    const width = Math.PI / (input.touchSens * 1.85);
    input.addTouchLook(width, 0);
    let turned = 0;
    for (let i = 0; i < Math.ceil(hz * .2); i++) {
      input.consumeLook(move, 1 / hz);
      expect(move.x).toBeLessThanOrEqual(Math.PI / 4 + .0001);
      turned += move.x;
    }
    expect(turned).toBeCloseTo(Math.PI, 6);
    input.consumeLook(move, 1 / hz);
    expect(move.x).toBe(0);
  });

  it('keeps precise thumb placement, reversals, pause and mouse aim immediate', () => {
    const { input, lock, win, event } = harness(), move = { x: 0, y: 0 };
    input.addTouchLook(0, 3); input.consumeLook(move, 1 / 60);
    expect(move.y).toBeCloseTo(3 * input.touchSens * .855, 6);
    input.addTouchLook(0, 70); input.consumeLook(move, 1 / 60);
    input.addTouchLook(0, -7); input.consumeLook(move, 1 / 60);
    expect(move.y).toBeLessThan(0);
    input.addTouchLook(0, -101); input.consumeLook(move, 1 / 60);
    input.letGo(); input.consumeLook(move, 1 / 60); expect(move.y).toBe(0);
    lock(true); event(win, 'mousemove', { movementX: 200, movementY: 0 });
    input.consumeLook(move, 1 / 60);
    expect(move.x).toBeCloseTo(200 * input.mouseSens, 6);
  });
  it('uses the chosen keys and look settings on mouse, touch and gamepad without scaling twice', () => {
    const { input, key, event, win, lock, pad } = harness();
    const controls = { keys: { ...USUAL }, turn: .5, invert: true };
    expect(rebind(controls.keys, 'forward', 'KeyB')).toBe('photo');
    const turn = { x: 0, y: 0 };
    input.controls(controls);
    key('KeyW', true); input.update(1/60);
    expect(input.move.y).toBe(0);
    expect(input.consume('photo')).toBe(true);
    key('KeyW', false);
    key('KeyB', true); input.controls(controls); input.update(2/60);
    expect(input.consume('photo')).toBe(false);
    expect(input.move.y).toBe(1);
    lock(true); event(win, 'mousemove', { movementX: 10, movementY: 20 }); input.consumeLook(turn);
    expect(turn.x).toBeCloseTo(.0115);
    expect(turn.y).toBeCloseTo(-.023);
    input.addTouchLook(0, 10); input.consumeLook(turn);
    expect(turn.y).toBeCloseTo(-.0052 * .5 * 10 * (.75 + .35));
    pad.axes[2] = .8; pad.axes[3] = .6; input.update(3); input.consumeLook(turn);
    expect(turn.x).toBeCloseTo(.8 * .045 * .5);
    expect(turn.y).toBeCloseTo(-.6 * .035 * .5);
    controls.keys.forward = 'KeyN'; input.controls(controls); input.update(4);
    expect(input.move.y).toBe(0);
    key('KeyN', true); input.update(5);
    expect(input.move.y).toBe(1);
  });
  it('counts a phone as one before the first tap, so that nobody tells it a key', () => {
    expect(harness().input.device).toBe('desktop');
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q === '(pointer: coarse)' })); const { input, key } = harness(); expect(input.device).toBe('touch');
    key('KeyW', true); expect(input.device).toBe('desktop');
  });
  it('knows whether the mouse was given back here or taken by Escape, and gives back none it has not got', () => {
    const { input, doc, lock } = harness(), exits = vi.fn(() => { lock(false); }); Object.assign(doc, { exitPointerLock: exits });
    input.frees(); expect(exits).not.toHaveBeenCalled(); lock(true); input.frees(); expect(exits).toHaveBeenCalledTimes(1); expect(input.gaveBack).toBe(true); expect(input.pointerLocked).toBe(false);
    lock(true); expect(input.gaveBack).toBe(false); lock(false); expect(input.gaveBack).toBe(false);
  });
  it('takes no mouse from a finger, whatever window he shuts, and takes it again from who plays with one', () => {
    const { input, canvas, key } = harness(); input.setTouchMove(0, 1, true); input.lock(); expect(canvas.requestPointerLock).not.toHaveBeenCalled();
    key('KeyW', true); input.lock(); expect(canvas.requestPointerLock).toHaveBeenCalledTimes(1);
  });
  it('uses the first right click after unlock, keeping the usual left click to recapture', () => {
    const { input, canvas, mouse, lock } = harness();
    input.rangedMode = true;
    mouse(0, true);
    expect(input.consume('fire')).toBe(false);
    mouse(2, true);
    expect(canvas.requestPointerLock).toHaveBeenCalledTimes(2);
    lock(true);
    mouse(2, false);
    expect(input.consume('aim')).toBe(true);
    expect(input.isHeld('aim')).toBe(false);
    mouse(2, true);
    expect(input.consume('aim')).toBe(true);
  });

  it('retains each alternative key until it lifts, even when the weapon changes', () => {
    const { input, key, mouse, lock, buttons } = harness();
    lock(true);
    input.rangedMode = true;
    key('KeyC', true);
    mouse(0, true);
    buttons[7].pressed = true;
    input.update(0.01);
    expect(input.consume('fire')).toBe(true);
    input.rangedMode = false;
    mouse(0, false);
    key('KeyC', false);
    expect(input.isHeld('fire')).toBe(true);
    expect(input.consume('fire')).toBe(false);
    buttons[7].pressed = false;
    input.update(0.02);
    expect(input.isHeld('fire')).toBe(false);

    key('ShiftLeft', true); key('ShiftRight', true); key('ShiftLeft', false);
    expect(input.isHeld('dodge')).toBe(true);
    key('ShiftRight', false);
    expect(input.isHeld('dodge')).toBe(false);
  });

  it('drops only the pointer on unlock and cancels a detached controller', () => {
    const { input, mouse, lock, pad, buttons, key } = harness();
    lock(true);
    key('Space', true);
    mouse(0, true);
    buttons[4].pressed = true;
    input.update(0.01);
    input.addLookRadians(0.25, 0.1);
    lock(false);
    pad.connected = false;
    input.update(0.02);
    const look = { x: 0, y: 0 }; input.consumeLook(look);
    expect(look).toEqual({ x: 0, y: 0 });
    expect(input.consume('attack')).toBe(false);
    expect(input.isHeld('attack')).toBe(false);
    expect(input.consume('grapple')).toBe(false);
    expect(input.isHeld('grapple')).toBe(false);
    expect(input.isHeld('jump')).toBe(true);
  });

  it('neutralizes movement, look and action edges when a menu or the system interrupts', () => {
    const { input, event, win, doc, key, buttons } = harness();
    const reset = vi.fn(), look = { x: 0, y: 0 };
    input.onLetGo = reset;
    key('KeyW', true);
    buttons[4].pressed = true;
    input.update(0.01);
    expect(input.move.y).toBe(1);
    input.setTouchMove(0.8, 0.5, true);
    input.addTouchLook(10, 10);
    input.blocked = true;
    key('KeyD', true);
    input.blocked = false;
    input.update(0.02);
    input.consumeLook(look);
    expect(reset).toHaveBeenCalledOnce();
    expect(input.move).toEqual({ x: 0, y: 0 });
    expect(look).toEqual({ x: 0, y: 0 });
    expect(input.consume('grapple')).toBe(false);
    expect(input.isHeld('grapple')).toBe(false);
    buttons[4].pressed = false; input.update(0.03);
    buttons[4].pressed = true; input.update(0.04);
    expect(input.consume('grapple')).toBe(true);
    input.set('fire', true);
    doc.hidden = true;
    event(doc, 'visibilitychange');
    expect(input.isHeld('fire')).toBe(false);
    expect(input.consume('fire')).toBe(false);
    event(win, 'pagehide');
    expect(reset).toHaveBeenCalledTimes(3);
  });
});

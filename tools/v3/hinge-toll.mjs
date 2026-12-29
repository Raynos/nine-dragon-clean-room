// The men in the yard are still collecting their toll. Use the ordinary
// signs and keys from the street walks, keeping even the turn on the mouse.
import { eyes } from '../zone/by-keys.mjs';

export function streetFights({ read, send, face, nap }) {
  const event = (code, type) => {
    const key = code === 'Space' ? ' ' : code === 'ShiftLeft' ? 'Shift' : code[3].toLowerCase();
    const windowsVirtualKeyCode = key === 'Shift' ? 16 : key.toUpperCase().charCodeAt(0);
    return send('Input.dispatchKeyEvent', { type, code, key, windowsVirtualKeyCode });
  };
  const down = code => event(code, 'keyDown'), up = code => event(code, 'keyUp');
  const keyboard = {
    down, up, async press(code, { delay }) {
      await down(code);
      try { await nap(delay); } finally { await up(code); }
    },
  };
  // eyes reads the screen with a nullary function and sends a signed
  // delta to turn. Only evaluate the read. The delta goes through CDP.
  const driver = {
    keyboard, waitForTimeout: nap,
    async evaluate(see, delta) {
      if (delta === undefined) return read('(' + see + ')()');
      return face(await read('one.game.cam.yaw') + delta);
    },
  };
  return eyes(driver, () => {}, { still: true });
}

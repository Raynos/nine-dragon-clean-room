// A mission's walk on an upright phone: the same parts, but what they press is a finger on the page. The mission's own hands (tests/one/m<N>-keys.ts) do that by themselves on glass
// (tests/one/by-fingers.ts); here are the keys the parts press on their own: E is the button that names what he can do there, or a touch that lets the talk go on, W A S D the stick.
//
//   import { byFinger } from '../zone/by-finger.mjs';   import * as walk from './the-rent.mjs';
//   export const { save, url, brings } = walk, touch = true, size = UPRIGHT;   export default byFinger(walk.default);
export const UPRIGHT = { width: 390, height: 844 }, ACROSS = { width: 844, height: 390 };
const PUSH = 54, /** px: a full run, and past the rim, which sprints */ SPRINT = 80, STICK = 1;
export const byFinger = (parts) => parts.map(([name, secs, play]) => [name, secs, Object.assign(async (w) => {
  const down = new Set(); let base = null, talked = 0;
  const middle = (what) => w.p.evaluate((q) => { const box = [...document.querySelectorAll(q)].map((e) => e.getBoundingClientRect()).find((c) => c.width > 0); return box ? [box.x + box.width / 2, box.y + box.height / 2] : null; }, what);
  const stick = async () => {
    const x = Number(down.has('KeyD')) - Number(down.has('KeyA')), y = Number(down.has('KeyS')) - Number(down.has('KeyW')), l = Math.hypot(x, y), far = down.has('ShiftLeft') ? SPRINT : PUSH;
    if (!l) { if (base) { base = null; await w.finger.up(STICK); } return; } if (!base) { base = await middle('#touch .ring'); if (!base) throw new Error('no stick on the page'); await w.finger.down(STICK, ...base); } await w.finger.move(STICK, base[0] + (far * x) / l, base[1] + (far * y) / l);
  };
  const DISC = { Space: 'jump', KeyQ: 'grapple', KeyX: 'parry', KeyC: 'attack', ShiftLeft: 'dodge' };
  const key = async (code) => {
    if (code === 'KeyE' || code === 'Enter') { const talks = await middle('.talk-words'), at = talks ?? await middle('.hint-box.pressed-here'); if (!at) { w.check(`a button for ${code}`, false, await w.words(300)); return; } /* (played here with pictures: what he sees before he touches it) */ if (talks ? talked++ % 4 === 0 : true) await w.shot?.(`${name} ${code}`); await w.tap(at[0], at[1]); return; }
    if (DISC[code]) { await w.thumb(DISC[code]); return; } throw new Error(`no finger for ${code}`);
  };
  const keyboard = { down: async (code) => { down.add(code); await stick(); }, up: async (code) => { down.delete(code); await stick(); }, press: key };
  const glass = Object.create(w, { key: { value: key }, p: { get: () => new Proxy(w.p, { get: (page, what) => { if (what === 'keyboard') return keyboard; const it = page[what]; return typeof it === 'function' ? it.bind(page) : it; } }) }, check: { value: w.check, writable: true } });
  await play(glass);
}, play)]);

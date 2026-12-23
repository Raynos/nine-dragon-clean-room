// The way of playing on a phone: do fingers arrive, the left one on the stick and another on a button at the same time?
export const touch = true, save = 'after-mission-6';

export default [
  ['opens', 120, (w) => w.open()],
  ['fingers', 30, async (w) => {
    w.check('it is a phone to the page', await w.p.evaluate(() => matchMedia('(pointer: coarse)').matches && document.body.classList.contains('touch')));
    const was = await w.is(), held = () => w.p.evaluate(() => { const { move } = window.one.input; return { x: move?.x, y: move?.y, jump: window.one.input.isHeld('jump'), device: window.one.input.device }; });
    await w.finger.down(1, 150, 260); await w.wait(100); await w.finger.move(1, 150, 200); await w.wait(700); const one = await held(), at = await w.is(); w.check('the stick walks him', Math.hypot(at.x - was.x, at.z - was.z) > 0.5 && one.device === 'touch', `${JSON.stringify(one)}, ${w.text(was)} to ${w.text(at)}`);
    const b = await w.p.evaluate(() => { const c = document.querySelector('#touch .button.jump')?.getBoundingClientRect(); return c?.width ? [c.x + c.width / 2, c.y + c.height / 2] : null; }); if (!w.check('there is a jump button', !!b)) return;
    await w.finger.down(2, ...b); await w.wait(50); const two = await held(); await w.finger.up(2); await w.wait(50); const then = await held(); w.check('two fingers at once, and one lifts alone', two.jump && Math.hypot(two.x, two.y) > 0.3 && !then.jump && Math.hypot(then.x, then.y) > 0.3, `${JSON.stringify(two)} then ${JSON.stringify(then)}`);
    await w.finger.up(1); await w.wait(50); const off = await held(); w.check('no finger, no step', Math.hypot(off.x, off.y) < 0.05, JSON.stringify(off));
  }],
];

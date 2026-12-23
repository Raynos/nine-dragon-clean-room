// The tables one sits down at, as somebody with a mouse meets them: the game has his mouse, he presses E, and the table gives it back to him for its buttons. The
// pause menu must not come over it then: he throws, gets up with one key, and walks away. The square's dice and the quay's. No picture is drawn.
export const save = 'after-mission-6', as = { level: 8, coins: 600 };

const says = (w, words) => w.p.evaluate((t) => document.body.innerText.includes(t), words), holds = (w) => w.p.evaluate(() => !!document.pointerLockElement);
/** `by`: he is put there first, where the way from the stop has corners */
const plays = (stop, x, z, by) => async (w) => {
  if (!(await w.arrives(stop))) return; await w.wait(800); await w.tap(720, 300); await w.wait(900); w.check('the game has his mouse', await holds(w));
  if (by) await w.put(by, w.EAST, 800); await w.e.walk(x, z, 0.5, 9); const v = await w.until((q) => /dice/.test(q.use ?? ''), 5); if (!w.check('he can sit down', /dice/.test(v.use ?? ''), w.text(v))) return;
  await w.key('KeyE'); await w.wait(2500); if (!w.check('he sits at the table', await says(w, 'Get up'), await w.words(300))) return;
  w.check('and no pause menu lies over it', !(await says(w, 'Go on')), await w.words(500));
  await w.key('Digit1'); await w.wait(5000); const is = await w.is(); w.check('one key throws the dice', is.coins !== v.coins, `${v.coins} to ${is.coins}`);
  await w.key('KeyE'); await w.wait(2500); w.check('one key, and he has got up', !(await says(w, 'Get up')), await w.words(300));
  const a = await w.is(); await w.p.keyboard.down('KeyS'); await w.wait(1200); await w.p.keyboard.up('KeyS'); const b = await w.is(); w.check('and he walks away', Math.hypot(a.x - b.x, a.z - b.z) > 1, `${w.text(a)}, then ${w.text(b)}`);
};

export default [
  ['square', 150, plays('dragon-gate/stop', -23.7, 147.8, [-25.4, 250.1, 147.8])],
  ['quay', 110, plays('riverside/stop', -65, -76)],
];

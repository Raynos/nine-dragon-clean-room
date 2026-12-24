// The sailmakers' yard by keys: in from the washers' bank, through to its end and back; the winch, and the sail that goes up; the thread; the rope cutters.
export const save = 'after-mission-2', as = { level: 7, coins: 40 }, opens = ['sail-yard'];
const Y = 64.03, heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
const go = async (w, what, way) => {
  for (const [i, [x, z, near = .5]] of way.entries()) { await heals(w); await w.e.walk(x, z, near, 14, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .6 || Math.abs(v.y - Y) > .5) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x}, ${z}; is ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
};
const THROUGH = [[-33, -172.5], [-28.4, -172.4], [-24.6, -174.4], [-20.4, -176.2], [-17.4, -178.4], [-5, -177.4], [1, -176.6], [6.4, -175.4], [12, -176.6]], END = [[18, -175], [24.4, -175], [25.4, -168.4], [25.4, -164.8]];
/** (what has to be held is offered as a prompt) */
const asks = async (w, words) => { let is = null; for (let i = 0; i < 40; i++) { is = await w.p.evaluate(() => { const p = window.one.playing?.prompt; return p?.hold ? p.text : null; }); if (words.test(is ?? '')) break; await w.wait(100); } return is; };
export default [
  ['through', 170, async (w) => { if (!(await w.arrives('sail-yard/stop'))) return; await w.put([-34.4, Y, -176.6], Math.PI / 2, 2000); await go(w, 'in from the washers and through', THROUGH); await go(w, 'to its end', END); await go(w, 'back', [...END].reverse()); await go(w, 'and out again', [...THROUGH].reverse()); }],
  ['winch', 60, async (w) => {
    await w.put([-14, Y, -179.8], Math.PI / 2, 1500); await go(w, 'to the winch', [[-12.4, -180.2], [-9.7, -180.9, .4]]); let says = await asks(w, /hoist/i); w.check('the winch is there to turn', /hoist/i.test(says ?? ''), String(says)); await w.p.keyboard.down('KeyE'); await w.wait(2000); await w.p.keyboard.up('KeyE'); await w.wait(8000); says = await asks(w, /down/i); w.check('the sail is up, and he can let it down', /down/i.test(says ?? ''), String(says));
  }],
  ['work', 120, async (w) => {
    await w.put([-17.8, Y, -176.2], 0, 1500); const v = await w.until((q) => /work/i.test(q.use ?? ''), 6); w.check('there is work to be had', /work/i.test(v.use ?? ''), w.text(v)); if (!v.use) return; await w.key('KeyE'); await w.wait(900); w.check('he takes "Out of thread"', await w.press('Out of thread'), (await w.words(900)).slice(0, 200)); await w.wait(700);
    await w.put([9, Y, -176.4], Math.PI / 2, 1200); await go(w, 'to the thread', [[11.4, -178.6, .4]]); let n = await w.until((q) => /thread/i.test(q.use ?? ''), 4); w.check('the thread is there to take', /thread/i.test(n.use ?? ''), w.text(n)); await w.key('KeyE'); await w.wait(400);
    await go(w, 'to the women who sew', [[6.4, -175.6], [-5, -177.6], [-11, -178.6, .4]]); n = await w.until((q) => /thread/i.test(q.use ?? ''), 4); w.check('he hands it over', /thread/i.test(n.use ?? ''), w.text(n)); const had = n.coins; await w.key('KeyE'); await w.wait(1500); n = await w.is(); w.check('and it is paid', (n.coins ?? 0) > had, w.text(n));
  }],
  ['gang', 200, async (w) => {
    await heals(w); await w.put([-17.8, Y, -176.2], 0, 1500); const v = await w.until((q) => q.use === 'Look for work', 6); w.check('the board has work', v.use === 'Look for work', w.text(v)); if (v.use === 'Look for work') { await w.key('KeyE'); await w.wait(900); w.check('he takes "Cut rope, cut fingers"', await w.press('Cut rope, cut fingers'), (await w.words(900)).slice(0, 200)); await w.wait(700); }
    await w.put([13.4, Y, -176.6], Math.PI / 2, 2000); await w.gang('sail-yard.takers', [20.4, Y, -175.4], Math.PI / 2, { men: 3 });
  }],
];

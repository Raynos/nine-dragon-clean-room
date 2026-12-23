// The way of playing itself, in a mission's page: is its time held, do keys arrive, and does a module that a walk brings share the page's own ones?
// And does the next page open at a beat, with the save so far?
export const brings = ['src/core/input.ts', 'tests/one/m14-player.ts'], url = '?m=1';

export default [
  ['opens', 120, (w) => w.open()],
  ['time', 20, async (w) => {
    const at = () => w.p.evaluate(() => window.one.screen.pictures), from = await at(), t = Date.now(); await w.wait(1000); const n = (await at()) - from; w.check('a second has 60 pictures', n === 60 && Date.now() - t === 1000, `${n} pictures, ${Date.now() - t} ms`);
    await new Promise((r) => { setTimeout(r, 1500); }); w.check('between two waits it stands still', (await at()) - from === n);
  }],
  ['keys', 10, async (w) => { const is = () => w.p.evaluate(() => window.one.input.isHeld('parry')); await w.p.keyboard.down('KeyX'); await w.wait(50); const on = await is(); await w.p.keyboard.up('KeyX'); await w.wait(50); w.check('a key arrives and is let go', on && !(await is())); }],
  ['brings', 20, async (w) => {
    const r = await w.p.evaluate(async ([input, player]) => { const a = await import(input), b = await import(player); return { same: Object.values(a).some((C) => typeof C === 'function' && C.prototype && window.one.input instanceof C), has: Object.keys(b) }; }, Object.values(w.brings));
    w.check("it is the page's own module", r.same); w.check("a test's player is there", r.has.includes('player'), r.has.join(', '));
  }],
  ['beat', 90, async (w) => {
    await w.p.evaluate(() => { localStorage.setItem('walk', 'was here'); }); await w.open('?m=9&at=cup'); const v = await w.is(); w.check('a mission opens at its beat', v.beat === 'cup' && v.phase === 'on', `${v.beat} ${v.phase}`);
    w.check('the save went along', await w.p.evaluate(() => localStorage.getItem('walk') === 'was here'));
  }],
];

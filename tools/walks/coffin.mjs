// Mission 8, at the coffin: whoever holds the key forward against it comes no nearer than its foot, and it goes on for him all the same. It is still shut in the game; ?m=8 opens it.
export const url = '?m=8&at=flowers';
export default [['leans', 200, async (w) => {
  await w.open(); await w.until((q) => q.phase === 'on' && q.beat === 'flowers', 60); const from = Date.now(); let far = -1e9;
  await w.p.evaluate(() => { window.one.game.cam.yaw = -Math.PI / 2; }); await w.p.keyboard.down('KeyW');
  const v = await w.until((q) => { if (q.beat === 'flowers' && q.x !== undefined) far = Math.max(far, q.x); return q.beat !== 'flowers'; }, 40); await w.p.keyboard.up('KeyW');
  w.check('he does not walk through the coffin', far > 28 && far < 30.4, `he came to x ${far.toFixed(2)}, its foot is at 30.3`); w.check('it goes on while he holds the key', v.beat === 'sit', `${v.beat} after ${((Date.now() - from) / 1000).toFixed(0)} s`);
}]];

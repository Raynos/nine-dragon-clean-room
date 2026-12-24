// The kite makers' street by keys, for somebody of level 17: from the Kite Roofs' travel stop round the engine house, along the lip to the flying ground, back through the yard and the hall; the
// climb over the drying floors to the case on the yard's roof; the string men; and a kite fight, with a hand that steers over the other line and pulls.
export const save = 'after-mission-6', as = { level: 17, coins: 300 }, opens = ['kite-makers'];
const Y = 395.13, GANG = 'kite-makers.string';
const here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x, y, z }; });
async function goes(w, what, way) {
  for (const [x, z] of way) { await w.e.walk(x, z, 1, 22, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 3 || Math.abs(q.y - Y) > .6) { w.check(what, false, `on the way to ${x}, ${z}: ${JSON.stringify(q)}`); return false; } }
  w.check(what, true, JSON.stringify(await here(w))); return true;
}
export default [
  ['round', 330, async (w) => {
    if (!(await w.arrives('kite-roofs/stop'))) return;
    await goes(w, 'from the travel stop along the lip to the flying ground', [[170.6, -168], [170.6, -178], [170.8, -190], [171.2, -203], [173, -212], [176.8, -221.4], [181, -228.6], [190, -233.4], [199.5, -233]]);
    await goes(w, 'by the yard and through the hall back to the street', [[196.6, -226], [196, -217], [194, -205.6], [193.4, -196], [188.4, -195.6], [182.8, -196.6], [179, -196.8], [178.8, -203.6], [175.4, -204.8], [171.2, -203]]);
    await goes(w, 'and home to the first street', [[170.8, -190], [170.6, -178], [170.6, -168]]);
  }],
  ['climb', 120, async (w) => {
    await w.put([185.7, Y, -181.4], w.EAST, 1500); await w.p.keyboard.up('KeyW');
    for (const [x, z, up] of [[187.2, -183.6, 1.25], [189.3, -183.9, 2.5], [191.4, -184.2, 3.75], [193.5, -184.5, 5], [193.3, -188.8, 6.2]]) {
      let q = await here(w); for (let i = 0; i < 6 && q.y < Y + up - .15; i++) {
        await w.p.evaluate(([tx, tz]) => { const g = window.one.game, p = g.hero.pos; g.cam.yaw = Math.atan2(tx - p.x, tz - p.z) + Math.PI; }, [x, z]); await w.wait(120); await w.p.keyboard.down('KeyW'); await w.wait(120); await w.key('Space', 160); await w.wait(900); await w.p.keyboard.up('KeyW'); await w.wait(500); q = await here(w);
      }
      if (!w.check(`he is on the floor ${up} m up`, q.y > Y + up - .15, JSON.stringify(q))) return; if (up < 6) await w.e.walk(x, z, .35, 5, { flat: true });
    }
    await w.e.walk(195.5, -192.2, .9, 12, { flat: true }); const v = await w.until((q) => q.use, 5); w.check('the case on the roof is to be had', !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(1800); }
  }],
  ['kites', 200, async (w) => {
    await w.put([181.6, Y, -233], w.WEST, 2000); await w.e.walk(180.7, -233.8, .8, 10, { flat: true }); const v = await w.until((q) => /line/.test(q.use ?? ''), 8); if (!w.check('a line is offered', /line/.test(v.use ?? ''), w.text(v))) return; const was = v.coins; await w.key('KeyE'); await w.wait(1200);
    const keys = { KeyA: false, KeyD: false, KeyE: false }, hold = async (k, on) => { if (keys[k] !== on) { keys[k] = on; await w.p.keyboard[on ? 'down' : 'up'](k); } }; let last = '', right = true, turned = Date.now(), shot = false;
    // (what a player reads: the words on the button and the numbers over it. To the other side for as long as they say cross; back when the line is too short)
    for (const end = Date.now() + 150_000; Date.now() < end;) {
      const [text, count] = await w.p.evaluate(() => [window.one.playing?.prompt?.text ?? '', window.one.playing?.count ?? '']); if (!count) break; last = count; const short = /short|run out/.test(text), on = /^Crossed/.test(text); right = !short;
      await hold('KeyE', on); await hold('KeyD', right); await hold('KeyA', !right); if (on && !shot) { shot = true; await w.shot?.('kites'); } await w.wait(80); if (Date.now() - turned > 100_000) break;
    }
    for (const k of Object.keys(keys)) await hold(k, false); await w.wait(1500); const says = await w.words(900), n = Number(/(\d+) kites? cut/.exec(says)?.[1] ?? 0), is = await w.is(); w.say('   at the end:', last); w.check('the fight ends with its result, and a cut kite is paid', /kites? cut/.test(says) && (n === 0 || is.coins > was), `${n} cut, ${was} to ${is.coins} coins. ${says.slice(0, 300)}`);
    await w.press('Leave'); await w.wait(900); const free = await w.until((q) => /line/.test(q.use ?? ''), 6); w.check('he has his hands back', /line/.test(free.use ?? ''), w.text(free));
  }],
  ['gang', 240, async (w) => { await w.put([193.6, Y, -204.4], w.NORTH, 1500); await w.until((q) => q.men, 60, GANG); await w.gang(GANG, [193.8, Y, -206.4], w.NORTH, { men: 3, pays: false }); }],
  ['again', 90, async (w) => { await w.put([190, Y, -232], w.SOUTH, 1500); await w.again('on the flying ground'); }],
];

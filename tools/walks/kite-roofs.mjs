// Kite Roofs, for somebody of level 17: he comes by the travel stop, has tea, beats the gang at the bridge stair and is paid. On the street, on the wind
// engine and in the net the page is closed and opened again. Then the case in the net, the wind under his umbrella, and leaps over the edges.
export const save = 'after-mission-6', as = { level: 17, coins: 600 }, opens = ['kite-roofs'];
/** the street */ const Y = 395.1;

export default [
  ['arrive', 150, (w) => w.arrives('kite-roofs/stop')],
  ['tea', 25, (w) => w.counter([175.3, Y, -136.45], w.EAST, 'tea counter')],
  ['gang', 130, (w) => w.gang('kite-roofs.toll', [175, Y, -134], w.SOUTH, { men: 3 })],
  ['street', 90, (w) => w.again('on the street')],
  ['engine', 90, async (w) => { await w.put([179.8, 423, -172.6], w.SOUTH, 1800); const v = await w.is(); w.check('he lands on the wind engine', Math.abs(v.y - 420.8) < 0.5, w.text(v)); await w.again('on the engine'); }],
  ['net', 90, async (w) => { await w.put([164.6, 393, -152], w.SOUTH, 1800); const v = await w.is(); w.check('he lies in the net', Math.abs(v.y - 390.45) < 0.5, w.text(v)); /* (his save sets him on the street above, not in the net) */ await w.again('in the net', [171.3, Y, -150]); }],
  ['finds', 25, (w) => w.find([164.4, 390.7, -171.5], w.WEST, 'case in the net')],
  ['wind', 40, async (w) => {
    await w.put([171.2, Y, -158], w.WEST, 700); await w.p.keyboard.down('KeyW'); await w.wait(300); await w.p.keyboard.down('Space'); let top = 0, v = {}; const way = [];
    for (let i = 0; i < 90 && top <= 408; i++) { v = await w.is(); if (v.x < 166) await w.p.keyboard.up('KeyW'); if (i % 4 === 0) way.push(`${v.x.toFixed(1)} ${v.y.toFixed(1)} ${v.st}`); top = Math.max(top, v.y); await w.wait(100); }
    w.say('   his way:', way.join(' | ')); await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('Space'); w.check('the wind takes him up over the roofs', top > 405, `as high as ${top.toFixed(1)}, now ${w.text(v)}`);
    await w.key('Space'); let was = Infinity; v = await w.until((q) => { const still = q.st === 'move' && Math.abs(q.y - was) < 0.02; was = q.y; return still; }, 12); w.check('he folds the umbrella and comes down alive, in the net or higher', v.hp > 0 && v.st === 'move' && v.y > 390, w.text(v));
  }],
  // the checker's two cases of 23 December: with the stick at rest he left the wind at its top, for a corner where a wall hid him; and a second leap that is held opened nothing
  ['rest', 60, async (w) => {
    await w.put([171.2, Y, -158], w.WEST, 700); await w.p.keyboard.down('KeyW'); await w.wait(300); await w.p.keyboard.down('Space'); let v = {}, opened = false, far = 0, high = 0;
    for (let i = 0; i < 60 && !opened; i++) { v = await w.is(); if (v.x < 166) await w.p.keyboard.up('KeyW'); opened = v.st === 'glide' && v.x < 166; await w.wait(80); } await w.p.keyboard.up('KeyW'); await w.wait(6000);
    for (let i = 0; i < 80; i++) { v = await w.is(); far = Math.max(far, Math.hypot(v.x - 164.8, v.z + 158)); high = Math.max(high, v.y); await w.wait(100); }
    await w.p.keyboard.up('Space'); w.check('steering nowhere he stays in the middle of the wind, up at its top', opened && v.st === 'glide' && far < 1.5 && high > 412 && high < 418, `${w.text(v)}, at most ${far.toFixed(2)} m from the middle, as high as ${high.toFixed(1)}`);
  }],
  ['twice', 40, async (w) => {
    await w.put([171.2, Y, -158], w.WEST, 700); await w.p.keyboard.down('KeyW'); await w.wait(450); await w.key('Space', 80); await w.wait(180); await w.p.keyboard.down('Space');
    const v = await w.until((q) => q.st === 'glide', 3); await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('Space'); w.check('leapt, let go, leapt again and held: the umbrella opens', v.st === 'glide', w.text(v));
  }],
  ['leaps', 60, async (w) => {
    for (const [what, at, facing, low] of [['the lip', [169.6, 395.2, -147], w.WEST, 389.5], ['the south end', [178, 395.2, -101], w.SOUTH, 394.5], ['the north end', [170.5, 395.2, -176], w.NORTH, 389], ['the engine roof, west', [176.4, 421, -174.2], w.WEST, 417], ['the engine roof, east', [183.2, 421, -174.2], w.EAST, 417], ['the stair', [171.4, 404.5, -131.7], w.EAST, 394.5]]) await w.leaps(what, at, facing, low);
  }],
];

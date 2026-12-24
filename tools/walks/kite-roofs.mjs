// Kite Roofs, for somebody of level 17: he comes by the travel stop, has tea, beats the gang at the bridge stair and is paid. On the street, on the wind
// engine and in the net the page is closed and opened again. Then the case in the net, the wind under his umbrella, and leaps over the edges.
export const save = 'after-mission-6', as = { level: 17, coins: 600 }, opens = ['kite-roofs'];
/** the street */ const Y = 395.1;
const well = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
const tasks = (w) => w.p.evaluate(() => (window.one.mmo.tasks ?? []).map((k) => `${k.name}: ${k.lines.map((l) => l.text).join(', ')}`).join(' | '));

export default [
  ['arrive', 150, (w) => w.arrives('kite-roofs/stop')],
  ['tea', 25, (w) => w.counter([175.3, Y, -136.45], w.EAST, 'tea counter')],
  ['tailor', 40, async (w) => { const was = await w.is(); await w.put([173.9, Y, -155.8], w.EAST, 1000); const v = await w.until((q) => q.use, 5); if (!w.check('the tailor serves him', !!v.use, w.text(v))) return; await w.key('KeyE'); await w.wait(1500); w.say('   it says:', await w.words()); await w.key('ArrowDown'); await w.key('Enter'); await w.wait(1200); await w.key('Enter'); await w.wait(5000); const is = await w.is(); w.check('he has bought a coat, and paid for it', is.coins < was.coins, `${was.coins}, now ${is.coins}`); /* (the window shuts by itself: Escape would open the menu, and the game stands still) */ await w.wait(500); }],
  ['gang', 130, (w) => w.gang('kite-roofs.toll', [175, Y, -134], w.SOUTH, { men: 3 })],
  // the second contract is no fight: a kite from the seller on the street up to the wind engine, where only the wind or an iron takes him (here he is put there)
  ['kite', 60, async (w) => {
    await w.put([172.1, Y, -149.6], w.EAST, 1500); let v = await w.until((q) => q.use, 8); if (!w.check('he can take the kite', v.use === 'Take the kite', `${w.text(v)}; ${await tasks(w)}`)) return; const was = v.coins; await w.key('KeyE'); await w.wait(1200);
    await w.put([179.8, 421, -172.4], w.SOUTH, 1800); v = await w.until((q) => q.use, 6); w.check('he can tie it on', v.use === 'Tie it on', `${w.text(v)}; ${await tasks(w)}`); await w.key('KeyE'); v = await w.until((q) => q.coins > was, 6); w.check('the kite is paid', v.coins > was, `${was} to ${v.coins}`);
  }],
  // behind the houses, with their head man; only after that contract does the ridge's come
  ['cutters', 150, async (w) => { await well(w); await w.gang('kite-roofs.glass', [188, 395.1, -126.8], w.EAST, { men: 3 }); }],
  ['warning', 70, async (w) => {
    await w.put([185, 423.3, -218.7], w.SOUTH, 1500); let v = await w.until((q) => q.use, 8); if (!w.check('he can start the run', v.use === 'Start running', `${w.text(v)}; ${await tasks(w)}`)) return; const was = v.coins; await w.key('KeyE'); await w.p.keyboard.down('ShiftLeft');
    for (const [x, z] of [[182.3, -210], [180.7, -199], [180.3, -191], [180, -184], [180.4, -180.4], [180.7, -178.7], [181.9, -174.7], [182.9, -171.6], [184.75, -169.5], [188.1, -164.2], [191.4, -159], [194.8, -153.7], [198.3, -148]]) await w.e.walk(x, z, 1, 7, { flat: true });
    await w.p.keyboard.up('ShiftLeft'); v = await w.until((q) => q.coins > was, 6); w.check('the warning is there in time, and paid', v.coins > was, `${w.text(v)}; ${was} to ${v.coins}; ${await tasks(w)}`);
  }],
  ['watch', 60, async (w) => { await well(w); await w.gang('kite-roofs.watch', [179.9, 423.3, -182.3], w.NORTH, { men: 2, pays: false }); }],
  ['more-finds', 60, async (w) => { await w.find([186.1, 423.3, -221.2], w.NORTH, 'kitbag at the end of the ridge'); await w.find([198.5, 395.1, -129], w.NORTH, 'case behind the cutters'); await w.find([196.3, 404.3, -116.2], w.SOUTH, 'case under the red bridge'); }],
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
  // the gardeners' stair on foot, from the street through the lane, three flights up into the gardens, and back down
  ['gardens', 90, async (w) => {
    /* (every quarter of a second where he is and how: told only if a corner fails) */ await w.p.evaluate(() => { window.__trail = []; const look = () => { const h = window.one?.game?.hero; if (h) window.__trail.push(`${h.pos.x.toFixed(1)} ${h.pos.y.toFixed(1)} ${h.pos.z.toFixed(1)} ${h.st}${h.grounded ? '' : ' air'}`); window.__looks = setTimeout(look, 250); }; clearTimeout(window.__looks); look(); });
    const fails = async (what, why) => { w.say('   he came by', (await w.p.evaluate(() => window.__trail.splice(0))).filter((x, i, l) => x !== l[i - 1]).join(' | ')); return w.check(what, false, why); };
    const go = async (what, way, y) => { for (const [i, [x, z, up = y]] of way.entries()) { await w.e.walk(x, z, 0.5, 9, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > 1.2 || Math.abs(v.y - up) > 1.2 || v.hp <= 0) return fails(`${what}: corner ${i + 1} of ${way.length}`, `meant ${x}, ${up}, ${z}; is ${w.text(v)}`); } const v = await w.is(); w.check(what, Math.abs(v.y - y) < 0.5, w.text(v)); };
    const up = [[203.55, -140.6, 395], [203.55, -130, 400.7], [204.95, -129.8, 400.7], [204.95, -140.3, 406.3], [203.55, -140.4, 406.3], [203.55, -129.9, 412], [208.3, -129.8, 412]];
    /* (not among the walls of the house beside it) */ await w.put([201.6, 395.1, -140.4], w.EAST, 1000);
    /* (the stair is the gardens': on foot from the stop it is long there, but set down here at once he ran through where it was yet to stand) */ const stands = () => w.p.evaluate(() => { const q = window.__city?.dress.all.get('cloud-gardens'); return !!q && typeof q !== 'string' && !q.entering; }); for (let i = 0; i < 80 && !(await stands()); i++) await w.wait(500); if (!w.check('the stair stands', await stands())) return;
    await go('up the gardeners\' stair into the Cloud Gardens', up, 412); await w.wait(1500); await go('and down it again', [...up].reverse(), 395); await go('and away from its foot, back to the street', /* (between two houses: the lane is 1.5 m wide there) */ [[199, -141.2], [188, -140.8], [184.4, -139.8], [181, -139.8], [174.2, -139.8]], 395);
  }],
  // from the court beside the engine house along the three red strings to the stair's foot, and back
  ['strings', 90, async (w) => {
    const way = [[177, -163.5], [184, -160.3], [189, -160], [194.5, -159.6], [194.6, -154], [194.9, -148], [195.9, -141.6], [199, -140.8], [203.55, -141.2]], goes = async (what, all) => { for (const [i, [x, z]] of all.entries()) { await w.e.walk(x, z, .5, 9, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > 1.2 || Math.abs(v.y - 395) > .6) return w.check(`${what}: corner ${i + 1} of ${all.length}`, false, `meant ${x}, ${z}; is ${w.text(v)}`); } w.check(what, true, w.text(await w.is())); };
    await well(w); await w.put([173, Y, -163.5], w.EAST, 1500); await goes('under the dyed strings and along the red ones to the gardeners\' stair', way); await goes('and back to the court', [...way].reverse());
  }],
  // the ridge: up from the engine house, along it to the north end, off it into a net and up the boards again; the footbridge down and up; opened again up there
  ['ridge', 110, async (w) => {
    const go = async (what, way, y) => { for (const [i, [x, z]] of way.entries()) { await w.e.walk(x, z, 0.7, 9, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > 1.4 || v.hp <= 0) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x}, ${z}; is ${w.text(v)}`); } const v = await w.is(); return w.check(what, Math.abs(v.y - y) < 0.6, w.text(v)); };
    await w.put([174.8, 419.9, -178.4], w.NORTH, 1200); await go('from the engine house up on to the ridge', [[175, -179.6], [179.8, -180], [179.9, -184]], 423.15); await go('along the ridge to its north end', [[180.3, -191], [180.7, -199], [182.3, -210], [186.5, -221]], 423.15); /* (his place is noted once a second: he stands still first) */ await w.wait(2200); /* (the company's two men may be after him: then he would be moved: he stands out of their sight) */ await w.put([175.4, 423.2, -179.8], w.NORTH, 6000); await w.again('on the ridge');
    await w.put([180.4, 423.3, -198.4], w.EAST, 700); await w.p.keyboard.down('KeyW'); await w.wait(1100); await w.p.keyboard.up('KeyW'); await w.wait(2200); const v = await w.is(); w.check('off the ridge he lies in the net', v.hp > 0 && v.y > 417.5 && v.y < 421, w.text(v));
    await w.put([184.75, 419.9, -169.7], w.SOUTH, 900); await go('down the footbridge', [[188.1, -164.2], [191.4, -159], [194.8, -153.7], [198.5, -147.6]], 410.03); await go('and up again', [[194.8, -153.7], [191.4, -159], [188.1, -164.2], [184.4, -170.2]], 419.7);
  }],
  ['leaps', 60, async (w) => {
    for (const [what, at, facing, low] of [['the lip', [169.6, 395.2, -147], w.WEST, 389.5], ['the south end', [178, 395.2, -101], w.SOUTH, 394.5], ['the north end', [170.5, 395.2, -176], w.NORTH, 389], ['the engine roof, west', [176.4, 421, -174.2], w.WEST, 388], /* (over a rail he may go: his umbrella takes him down to the street) */ ['the engine roof, east', [183.2, 421, -174.2], w.EAST, 388], ['the stair', [171.4, 404.5, -131.7], w.EAST, 394.5]]) await w.leaps(what, at, facing, low);
  }],
];

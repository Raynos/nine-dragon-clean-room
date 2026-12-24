// Night Market, for somebody new: down the stair from the square by keys, through the hall between its people, round both fruit counters, up again.
// In the hall the page is closed and opened again. Then a bowl at the noodle counter and at the tea cart, the trader,
// both contracts (ice against the clock, and the stall with the false scale), the sack in the corner and the table where they bet.
/** the square, and the hall's floor */ const UP = 250.05, DOWN = 226.05;
const FLIGHTS = [[12.6, 90.6], [19.2, 90.6], [19.2, 87.4], [12.6, 87.4]];
/** he goes there on his own feet, one corner after the other; false at the first he does not reach */
const goes = async (w, what, way, ends) => {
  for (const [x, z] of way) { await w.e.walk(x, z, .5, 9); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > .9) return w.check(what, false, `on his way to ${x}, ${z}: ${w.text(v)}`); }
  const v = await w.is(); return w.check(what, v.hp > 0 && (ends === undefined || Math.abs(v.y - ends) < .4), w.text(v));
};
const tasks = (w) => w.p.evaluate(() => (window.one.mmo.tasks ?? []).map((k) => `${k.name}: ${k.lines.map((l) => l.text).join(', ')}`).join(' | '));
/** the first contract comes by itself, the next one is taken at the bills on the pillar */
const has = async (w, name) => {
  await w.put([-.3, DOWN, 94], w.EAST, 1500); let t = await tasks(w); if (t.includes(name)) return w.check(`"${name}" has come by itself`, true, t);
  const v = await w.until((q) => q.use, 6); if (!w.check('the bills have work', v.use === 'Look for work', `${w.text(v)}; tasks: ${t}`)) return false;
  await w.key('KeyE'); await w.wait(900); w.say('   it says:', await w.words(400)); const is = await w.press(name); await w.wait(900); t = await tasks(w); return w.check(`he takes "${name}"`, is && t.includes(name), t);
};

export default [
  ['down', 170, async (w) => { await w.open(); await goes(w, 'from the square down into the hall', [[3, 90.7], [9.5, 90.7], ...FLIGHTS, ...FLIGHTS, ...FLIGHTS, ...FLIGHTS.slice(0, 3), [12.8, 87.4]], DOWN); }],
  ['aisle', 60, async (w) => { await w.put([7.5, DOWN, 88.6], w.WEST); await goes(w, 'through the whole aisle and back', [[1, 88.4], [-6, 88.4], [1, 88.4], [8, 88.6]], DOWN); }],
  ['counters', 60, async (w) => { await w.put([7.5, DOWN, 89.4], w.WEST); await goes(w, 'round the fruit counters to the shops', [[1.45, 89.8], [1.45, 92.6], [5.6, 93.3], [1.45, 92.6], [1.45, 89.4]], DOWN); }],
  ['again', 100, async (w) => { await w.put([1, DOWN, 88.4], w.WEST, 1500); await w.again('in the hall'); }],
  ['noodles', 25, (w) => w.counter([5.8, DOWN, 93.6], w.SOUTH, 'noodle counter')],
  ['tea', 25, (w) => w.counter([1.9, DOWN, 95.4], w.SOUTH, 'tea cart')],
  ['trader', 25, (w) => w.counter([-7, DOWN, 90.15], w.SOUTH, 'trader')],
  ['ice', 60, async (w) => {
    if (!(await has(w, 'Before it melts'))) return; const was = await w.is(); await w.put([1, DOWN, 86.6], w.NORTH, 900); let v = await w.until((q) => q.use, 4); if (!w.check('there is ice under its sign', v.use === 'Take the ice', w.text(v))) return;
    await w.key('KeyE'); await w.wait(300); w.say('   tasks:', await tasks(w)); await goes(w, 'with it to the goldfish', [[1.4, 88.8], [-5.2, 89.6], [-5.3, 92.8], [-6.9, 93.4], [-7.1, 97.6], [-8.9, 99.3], [-11.4, 98.9]], DOWN);
    v = await w.until((q) => q.use, 3); w.check('it is not melted yet', v.use === 'Tip it in', `${w.text(v)}; tasks: ${await tasks(w)}`); await w.key('KeyE'); v = await w.until((q) => q.coins > was.coins, 6); w.check('"Before it melts" is paid', v.coins > was.coins, `${was.coins} to ${v.coins} coins`);
  }],
  ['scale', 60, async (w) => {
    if (!(await has(w, 'A light pound'))) return; const was = await w.is(); let paid = false;
    for (const [x, z, f] of [[-3.1, 94.1, w.SOUTH], [3.4, 90.2, w.SOUTH], [-1.2, 86.6, w.NORTH], [5.4, 86.6, w.NORTH]]) {
      await w.put([x, DOWN, z], f, 900); const v = await w.until((q) => q.use, 4); w.check(`a scale can be checked at ${x}, ${z}`, v.use === 'Check the scale', w.text(v)); await w.key('KeyE'); await w.wait(1600); paid = (await w.is()).coins > was.coins; w.say('   tasks:', await tasks(w)); if (paid) break;
    }
    w.check('"A light pound" is paid', paid, `${was.coins} to ${(await w.is()).coins} coins`);
  }],
  ['corner', 25, (w) => w.find([9.7, DOWN, 84.05], w.WEST, 'sack in the corner by the rail')],
  ['beads', 30, async (w) => {
    await w.put([-7.05, DOWN, 101], w.SOUTH, 1200); const v = await w.until((q) => q.use, 5); if (!w.check('there is a table to bet at', v.use === 'Sit down and bet on the beads', w.text(v))) return; await w.key('KeyE'); await w.wait(1800); w.say('   it says:', await w.words()); 
    // (Escape at a table is the pause, as everywhere: the game stands still until the menu is shut. Up he gets by E, and then he walks)
    const menu = () => w.p.evaluate(() => document.body.classList.contains('paused')); await w.key('Escape'); await w.wait(800); w.check('Escape opens the pause at the table', await menu()); await w.key('Escape'); await w.wait(800); w.check('and shuts it again', !(await menu()));
    await w.key('KeyE'); await w.wait(1200); await goes(w, 'he gets up by E and walks away', [[-7, 98.4], [-5.4, 92.4]], DOWN);
  }],
  ['ice man', 300, async (w) => {
    // (nobody calls him: he comes by himself within four minutes, breaks his ice in the lane between the shops, somebody carries some of it off, and he goes)
    const now = () => w.p.evaluate(() => { const r = [...window.one.game.extras].find((e) => e.round)?.round; if (!r) return null; const m = r.walkers()[3]; return { leg: r.leg, off: r.off, tubs: r.tubs.size, helps: r.place.size, x: +m.x.toFixed(1), z: +m.z.toFixed(1) }; });
    await w.put([-5.25, DOWN, 90.8], w.SOUTH, 900); const seen = []; let tubs = 0, helps = 0, r = await now(); if (!w.check('there is an ice man', !!r)) return; const from = Date.now(); let last = 'none';
    while (Date.now() - from < 280e3) { r = await now(); tubs = Math.max(tubs, r.tubs); helps = Math.max(helps, r.helps); if (r.leg !== last) { last = r.leg; seen.push(`${last} after ${Math.round((Date.now() - from) / 1000)} s at ${r.x}, ${r.z}`); if (last === 'none') break; } await w.wait(250); }
    w.say('   ', seen.join('; '), `; ${helps} came to help, ${tubs} carried some off`); w.check('the ice man comes by himself, breaks it, laughs and goes', ['comes', 'sets', 'breaks', 'laughs', 'goes', 'none'].every((leg, i) => seen[i]?.startsWith(leg)), seen.join('; ')); w.check('somebody carries some of it off', tubs > 0);
  }],
  ['great floor', 120, async (w) => {
    await w.put([-7.5, DOWN, 90], w.WEST, 1500);
    await goes(w, 'round the whole floor, past the middle and the great sign', [[-15, 92], [-24, 92], [-24, 115], [-24, 131], [-14.6, 131], [-14.6, 124.6], [-6, 125.4], [-4, 135.8], [6, 131], [11.6, 124.4], [25.4, 124.2], [25.6, 108], [25.6, 97], [23.5, 90], [23.5, 97], [21, 103.8], [13, 105.6], [1, 106.6]], DOWN);
  }],
  // out between the columns onto the square in the north, up on both roofs, to its northern edge, and back in by the kitchens' street
  ['north square', 170, async (w) => {
    await w.put([-24.6, DOWN, 94], w.NORTH, 1500); await goes(w, 'out onto the square', [[-24.6, 80], [-25, 71]], DOWN);
    await goes(w, 'up on the western roof', [[-35.4, 72.6], [-35.4, 81.4], [-38.4, 81.2]], DOWN + 3.4); await goes(w, 'and down again', [[-35.4, 81.4], [-35.4, 72.6]], DOWN);
    await goes(w, 'to the northern edge', [[-16, 71], [-1, 71], [0, 58.4]], DOWN); { await w.e.walk(0, 52, .5, 6); const v = await w.is(); w.check('and its railing holds him', v.z > 55.6 && Math.abs(v.y - DOWN) < 1.4, w.text(v)); }
    await goes(w, 'over to the east', [[0, 71], [15.6, 70.6], [27.6, 71.4], [35, 72.6]], DOWN); await goes(w, 'up on the eastern roof', [[35, 81.4], [38, 81.2]], DOWN + 3.6); await goes(w, 'down, and to the eastern end', [[35, 81.4], [35, 72.6], [57, 71]], DOWN);
    await goes(w, 'and in again by the kitchens', [[34, 72.4], [27.4, 76], [25.6, 90], [25.6, 97]], DOWN);
  }],
  ['iron stairs', 120, async (w) => {
    const UPWARDS = [[8.8, 107.4], [8.8, 121.4], [6.4, 121.45], [-5.6, 121.45], [-6.75, 120.9], [-6.75, 109.6], [-6.75, 106.25], [-5.3, 106.25], [8.5, 106.25], [8.5, 103]];
    await w.put([5.6, DOWN, 107], w.EAST, 1500); await goes(w, 'from the market up the iron stairs to the square', UPWARDS, UP); await goes(w, 'and down again', [...UPWARDS].reverse(), DOWN);
  }],
  ['travels', 170, async (w) => {
    // (out of the market by its own stop, and back into it: M, the district's card, its button)
    const by = async (id, name) => {
      await w.key('KeyM'); await w.wait(900); await w.p.evaluate((d) => { const m = window.one.hud.map; m.wide(true); m.city.at = d; }, id); await w.wait(900);
      const words = await w.p.evaluate(() => [...document.querySelectorAll('.mmo-city button')].filter((b) => b.getBoundingClientRect().width).map((b) => b.textContent.trim())), to = words.find((t) => /^(Travel|By train)/.test(t) && t.includes(name)); return w.check(`the card of ${name} has a button to go there`, !!to, words.join(' | ')) && w.press(to);
    };
    await w.put([7.6 - 3.5, DOWN, -.6 + 89], w.WEST, 1500); if (!(await by('dragon-gate', 'Dragon Gate'))) return; let v = await w.until((q) => q.ready && q.y > 249, 60); if (!w.check('from the market up to the square', v.ready && v.y > 249, w.text(v))) return;
    await w.wait(2500); if (!(await by('night-market', 'Night Market'))) return; v = await w.until((q) => q.ready && Math.abs(q.y - DOWN) < .4, 60); w.check('and back to the stop in the market', v.ready && Math.hypot(v.x - 4.1, v.z - 88.4) < 2 && Math.abs(v.y - DOWN) < .4, w.text(v)); await w.wait(1500); await goes(w, 'and down the aisle from there', [[1, 88.4], [-6, 88.4]], DOWN);
  }],
  // (the hall has no walls to the west and east any more: he comes out onto the great floor on all three sides, and its railings hold him)
  ['ends', 60, async (w) => {
    for (const [what, x, z, to] of [['west', -16.5, 89, -31], ['south-west', -15, 99.4, -31], /* (at 99 the railing has the gate to the dyers' stair) */ ['south-east', 16, 102.5, 33]]) {
      await w.put([x, DOWN, z], to < 0 ? w.WEST : w.EAST, 600); await w.e.walk(to, z, .5, 7); const v = await w.is(); w.check(`${what} he crosses the great floor, and the railing holds him`, v.x > -30.3 && v.x < 32.3 && Math.abs(v.x) > 26 && Math.abs(v.y - DOWN) < 1.4, w.text(v));
    }
  }],
  ['stair rail', 120, async (w) => {
    // (over the rail between the flights, half way up: wherever he comes down, he walks on from there by himself. And out from behind the stair at its foot)
    const out = async (what) => { const v = await w.is(); w.say(`   ${what}: he is at`, w.text(v)); if (v.y > DOWN + 1.5) return w.check(`${what}: he stands on the stair`, v.hp > 0, w.text(v)); for (const [x, z] of [[18.6, 87.4], [12.6, 87.4], [12.6, 90.6], [18.6, 90.6]]) { await w.e.walk(x, z, .6, 7); const n = await w.is(); if (n.x < 13.4 || n.y < DOWN - 1.5) return w.check(`${what}: he walks out`, true, w.text(n)); } return w.check(`${what}: he walks out`, false, w.text(await w.is())); };
    for (const x of [15.5, 17.5, 18.5]) { await w.put([x, 226.03 + 12 + (x + 3.5 - 17.1) / 4.33 * 3, 87.6], w.SOUTH, 900); await w.p.keyboard.down('KeyW'); await w.wait(150); await w.key('Space'); await w.wait(1200); await w.key('Space'); await w.wait(1800); await w.p.keyboard.up('KeyW'); await w.wait(1200); await out(`over the rail at ${x}`); }
    await w.put([18.6, DOWN, 89], w.WEST, 900); await out('from behind the stair');
  }],
  ['up', 90, async (w) => { await w.put([8, DOWN, 88.6], w.EAST); await goes(w, 'from the hall up to the square', [[12.8, 87.4], ...[...FLIGHTS.slice(0, 3)].reverse(), ...[...FLIGHTS].reverse(), ...[...FLIGHTS].reverse(), ...[...FLIGHTS].reverse(), [9.5, 90.7], [3, 90.7]], UP); }],
];

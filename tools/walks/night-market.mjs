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
    await w.put([-7.05, DOWN, 101], w.SOUTH, 1200); const v = await w.until((q) => q.use, 5); if (!w.check('there is a table to bet at', v.use === 'Sit down and bet on the beads', w.text(v))) return; await w.key('KeyE'); await w.wait(1800); w.say('   it says:', await w.words()); await w.key('Escape'); await w.wait(800); const n = await w.is(); w.check('he gets up again', n.hp > 0 && Math.abs(n.y - DOWN) < .4, w.text(n));
  }],
  // (beyond the closed ends of the passages the city has solid things that nobody sees: how far out he comes is asked. Whoever is stuck leaps, and may stand on a crate)
  ['ends', 60, async (w) => {
    for (const [what, x, z, to] of [['west', -16.5, 89, -27], ['south-west', -15, 99.4, -27], ['south-east', 16, 99, 28], ['behind the stair', 18.6, 89, 28]]) {
      await w.put([x, DOWN, z], to < 0 ? w.WEST : w.EAST, 600); await w.e.walk(to, z, .5, 5); const v = await w.is(); w.check(`the end of the passage ${what} holds him`, v.x > -19.6 && v.x < 21 && v.y > DOWN - .4 && v.y < DOWN + 2, w.text(v));
    }
  }],
  ['up', 90, async (w) => { await w.put([8, DOWN, 88.6], w.EAST); await goes(w, 'from the hall up to the square', [[12.8, 87.4], ...[...FLIGHTS.slice(0, 3)].reverse(), ...[...FLIGHTS].reverse(), ...[...FLIGHTS].reverse(), ...[...FLIGHTS].reverse(), [9.5, 90.7], [3, 90.7]], UP); }],
];

// The First Station, for somebody of level 11: before mission 12 the map must not offer its stop. Then he is there, eats, looks into the six hidden things, beats the
// hoarders for "One table", takes the other two contracts from the board and is paid for both, and the page is closed and opened again. No picture is drawn.
export const save = 'after-mission-6', as = { level: 11, coins: 600 };
/** the hall's floor */ const Y = 7.25, STORE = 'first-station.stores', UP = [-58.4, Y, -28.5];
/** who may be asked about the tag, as in the district's zone.ts */ const ASKED = [[-69.5, Y, -25.8], [-77.9, Y, -30], [-77.9, Y, -24.6], [-59.4, Y, -8.4]];

const tasks = (w) => w.p.evaluate(() => (window.one.mmo.tasks ?? []).map((k) => `${k.name}: ${k.lines.map((l) => l.text).join(', ')}`).join(' | '));
/** from the board, by its words */
const takes = async (w, name) => {
  await w.put([-58.2, Y, -25.3], w.EAST, 1000); const v = await w.until((q) => q.use, 6); if (!w.check('the board has work', v.use === 'Look for work', `${w.text(v)}; tasks: ${await tasks(w)}`)) return false;
  await w.key('KeyE'); await w.wait(900); const is = await w.press(name); await w.wait(900); const t = await tasks(w); return w.check(`he takes "${name}"`, is && t.includes(name), t);
};
/** the men that stand there now, beaten; he gets his health back first. Where each is that is left over goes into the log */
const beats = async (w, what) => {
  await w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; }); const ok = await w.gang(STORE, UP, w.NORTH, { pays: false, most: 60 });
  w.say(`   ${what}, who is left:`, await w.p.evaluate((den) => window.one.game.fight.dens.of(den).filter((m) => m.alive).map((m) => `${m.name} ${m.pos.x.toFixed(1)} ${m.pos.z.toFixed(1)} yielded ${!!m.yielded} awake ${!!m.awake}`).join(' | ') || 'nobody', STORE)); return ok;
};
/** far enough away for the next ones to come, and a minute */
const next = async (w) => { await w.put([-75, 12.95, 11], w.NORTH, 2500); await w.p.evaluate((den) => window.one.visit.city.hurry(den, 1, 60), STORE); await w.wait(2500); };

export default [
  ['hidden', 120, async (w) => {
    await w.open(); const s = await w.p.evaluate(() => { const s = window.one.mmo.city?.stops.find((q) => q.id.endsWith('first-station/stop')); return s ? { found: s.found } : null; }); w.check('before mission 12 the map does not count the stop as found', !s?.found, JSON.stringify(s));
  }],
  ['arrive', 90, (w) => w.arrives('first-station/stop')],
  ['soup', 25, (w) => w.counter([-65.6, Y, -4], w.SOUTH, 'soup')],
  ['trader', 25, (w) => w.counter([-57.6, Y, -16.6], w.EAST, 'trader')],
  ['finds', 110, async (w) => { await w.find([-75.6, Y, -43.1], -2.27, 'satchel behind the cable'); await w.find([-62.6, Y, 5.5], w.SOUTH, 'bundle behind the rice'); await w.find([-77, 12.95, 10.95], -1.05, 'box by the front door');
    await w.find([-77.9, Y, -3.6], -1.57, 'bundle where the bunks end'); await w.find([-69, Y, -55.2], -1.57, 'satchel behind the lockers'); await w.find([-37.6, Y, -56.4], 2.36, 'box in the corner of the nave'); }],
  // (the way-finder's floors have a seam across the nave at x -61.5, and one further on: does a body feel them?)
  ['nave', 90, async (w) => {
    await w.put([-64, Y, -56], w.EAST, 900); for (const [x, z] of [[-59.5, -56], [-54, -56.2], [-48, -55], [-43.4, -53.2], [-41, -48.4]]) { await w.e.walk(x, z, 0.5, 8, { flat: true }); const v = await w.is(); w.check(`along the nave to ${x}, ${z}`, Math.hypot(v.x - x, v.z - z) < 1.2 && Math.abs(v.y - Y) < 0.5, w.text(v)); }
    for (const [x, z] of [[-46, -48], [-54, -48.4], [-60, -48], [-64, -48]]) { await w.e.walk(x, z, 0.5, 9, { flat: true }); const v = await w.is(); w.check(`and back to ${x}, ${z}`, Math.hypot(v.x - x, v.z - z) < 1.2, w.text(v)); }
  }],
  ['table', 110, async (w) => { await w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; }); await w.gang(STORE, UP, w.NORTH, { men: 3, most: 60 }); }],
  // those who walk along the bunks: he waits for them half way
  ['sleepers', 130, async (w) => {
    if (!(await takes(w, 'Under the pillow'))) return; const was = await w.is(); await w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; }); await w.gang('first-station.tags', [-76.4, Y, -17], w.NORTH, { men: 3, most: 60, pays: false });
    const v = await w.until((q) => q.coins > was.coins, 8); w.check('"Under the pillow" is paid', v.coins > was.coins, `${was.coins} to ${v.coins}; tasks: ${await tasks(w)}`);
  }],
  // and those who roll up the wire, in the nave's far end between two of its pillars
  ['wire', 130, async (w) => {
    if (!(await takes(w, 'Laid by hand'))) return; const was = await w.is(); await w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; }); await w.gang('first-station.wire', [-52, Y, -55.8], w.EAST, { men: 3, most: 60, pays: false });
    const v = await w.until((q) => q.coins > was.coins, 8); w.check('"Laid by hand" is paid', v.coins > was.coins, `${was.coins} to ${v.coins}; tasks: ${await tasks(w)}`);
  }],
  ['tag', 70, async (w) => {
    if (!(await takes(w, 'One tag left'))) return; const was = await w.is(); let paid = false;
    for (const at of ASKED) { await w.put(at, w.NORTH, 900); const v = await w.until((q) => q.use, 4); w.check(`somebody can be asked at ${at[0]}, ${at[2]}`, v.use === 'Ask', w.text(v)); await w.key('KeyE'); await w.wait(1600); paid = (await w.is()).coins > was.coins; w.say('   tasks:', await tasks(w)); if (paid) break; }
    w.check('"One tag left" is paid', paid, `${was.coins} to ${(await w.is()).coins}`);
  }],
  ['six', 170, async (w) => {
    if (!(await takes(w, 'Open the stores'))) return; const was = await w.is(); await next(w); await beats(w, 'the second gang'); w.say('   tasks:', await tasks(w)); await next(w); await beats(w, 'the third gang');
    const v = await w.until((q) => q.coins > was.coins, 8); w.check('"Open the stores" is paid', v.coins > was.coins, `${was.coins} to ${v.coins}; tasks: ${await tasks(w)}`);
  }],
  ['rivet', 25, async (w) => { await w.put([-57.6, Y, -28.3], w.EAST, 1000); const v = await w.until((q) => q.use, 5); w.check('the round at the trunk begins there', v.use === 'Find the bad rivet', w.text(v)); }],
  ['again', 100, async (w) => { await w.put([-67.5, Y, -30], w.NORTH, 1500); await w.again('in the hall'); }],
];

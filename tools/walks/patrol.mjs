// Station Road, for somebody of level 4: the company's patrol with its sergeant and the contract on him, and the Night Porter under the arch, who leaves a
// thing of his own.
export const save = 'after-mission-6', as = { level: 4, coins: 100 }, brings = ['src/zone/parts/jobs.ts'];
const Y = 250.2, D = 'station-road';
const has = (w) => w.p.evaluate(() => { const g = window.one.visit.gear; return { rewards: g.rewards.length, bag: g.bag.length + Object.keys(g.worn).length, parts: g.parts }; });
/** what keeps a gang away */
const why = (w, id) => w.p.evaluate((den) => {
  const { fight } = window.one.game, d = fight.dens.live.get(den); if (!d) return { known: [...fight.dens.live.keys()] };
  return { here: d.in, men: d.foes.length, places: d.den.foes.length, level: d.den.level, first: d.first, cleared: d.clearedAt, now: fight.time, retry: d.retryAt, tries: d.tries, waits: d.den.waits?.() ?? null, rests: fight.dens.rests.has(den), floor: d.den.foes.map((f) => [fight.ready(f.at), !!fight.nav.nearest(f.at, 1.2)]) };
}, id);
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });

export default [
  ['arrive', 170, async (w) => { if (await w.open('?city=city&clock=22')) await w.arrives(`${D}/travel`); }],
  // (the district ends in the south at z 58: who comes from there should not see them step out of the air)
  ['border', 60, async (w) => {
    await w.put([197, Y, 74], w.NORTH, 1500); const men = () => w.p.evaluate((id) => { const { game } = window.one, h = game.hero.pos, all = game.fight.dens.of(id); return { z: h.z, n: all.length, far: Math.min(...all.map((m) => Math.hypot(m.pos.x - h.x, m.pos.z - h.z))) }; }, `${D}.patrol`);
    let v = await men(); for (let z = 72; z >= 50 && !v.n; z--) { await w.e.walk(196.5, z, 0.5, 4); v = await men(); } w.say('   the patrol is there when he stands at', JSON.stringify(v));
  }],
  ['sergeant', 150, async (w) => {
    await w.p.evaluate(async ([at, d]) => { const { default: jobs } = await import(at); window.one.visit.file.hero.get(jobs).on = { [d]: { id: `${d}.badge`, have: 0 } }; }, [w.brings[brings[0]], D]);
    const was = await has(w); /* (whoever walked in over the border with his eyes on them has to look away first) */ await w.put([194.2, Y, 26], w.NORTH, 1500); if (!(await w.gang(`${D}.patrol`, [194.2, Y, 41], w.SOUTH))) w.say('   why:', JSON.stringify(await why(w, `${D}.patrol`))); w.say('   his things:', JSON.stringify(was), JSON.stringify(await has(w)));
  }],
  ['porter', 200, async (w) => {
    await heals(w); await w.put([152, Y, -37], w.WEST, 1500);
    // (he is out from nine in the evening to five, on six days in ten: from one evening to the next until it is one of them)
    const den = () => w.p.evaluate(() => { const m = window.one.game.fight.foes.find((q) => q.alive && q.rare); return m ? m.den : null; }); let is = null; for (let i = 0; i < 12 && !is; i++) { await w.wait(2000); is = await den(); if (!is) await w.p.evaluate(() => { const { clock } = window.one.visit.city; clock.tick(clock.until(clock.hour() - 0.05)); }); }
    if (!is) { w.say('   he is not out at this hour'); return; }
    const was = await has(w), won = await w.gang(is, [152, Y, -37], w.WEST, { pays: false }); await w.wait(2500); const now = await has(w); if (won) w.check('he leaves a thing of his own', now.rewards > was.rewards, `${JSON.stringify(was)} to ${JSON.stringify(now)}`); w.say('   it says:', await w.words());
  }],
];

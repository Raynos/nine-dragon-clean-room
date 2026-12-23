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
  ['sergeant', 150, async (w) => {
    await w.p.evaluate(async ([at, d]) => { const { default: jobs } = await import(at); window.one.visit.file.hero.get(jobs).on = { [d]: { id: `${d}.badge`, have: 0 } }; }, [w.brings[brings[0]], D]);
    const was = await has(w); if (!(await w.gang(`${D}.patrol`, [196.3, Y, 62], w.NORTH))) w.say('   why:', JSON.stringify(await why(w, `${D}.patrol`))); w.say('   his things:', JSON.stringify(was), JSON.stringify(await has(w)));
  }],
  ['porter', 200, async (w) => {
    await heals(w); await w.put([152, Y, -37], w.WEST, 1500);
    // (he is out from nine in the evening to five, on six days of seven)
    const den = () => w.p.evaluate(() => { const m = window.one.game.fight.foes.find((q) => q.alive && q.rare); return m ? m.den : null; }); let is = null; for (let i = 0; i < 60 && !is; i++) { is = await den(); if (!is) await w.wait(1000); }
    if (!is) { w.say('   he is not out at this hour'); return; }
    const was = await has(w), won = await w.gang(is, [152, Y, -37], w.WEST, { pays: false }); await w.wait(2500); const now = await has(w); if (won) w.check('he leaves a thing of his own', now.rewards > was.rewards, `${JSON.stringify(was)} to ${JSON.stringify(now)}`); w.say('   it says:', await w.words());
  }],
];

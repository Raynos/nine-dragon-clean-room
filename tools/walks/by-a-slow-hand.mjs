// How hard a fight of the open city is for a person: by real keys, by what is drawn alone, with a hand that knows a sign after 0.38 s, is off by 0.1 s and misses one in three (HANDS.slow).
// It says how each fight went and asks only what has to hold: that each begins and ends. Whether he wins is chance: read several runs. He is to beat Tsang within three tries nine
// times in ten, and a patrol of his own level most times. (Counted without a picture: tests/foes/tsang.test.ts)
import { HANDS, eyes } from '../zone/by-keys.mjs';
export const save = 'after-mission-6', as = { level: 3, coins: 300 }, brings = ['tests/foes/ledger.ts'];
const how = (r) => `${r.won ? 'won' : r.down ? 'down' : 'neither'} in ${r.secs} s, lowest ${r.low} of ${r.max}, ${r.blows} blows, ${r.answers} answers, ${r.missed} missed ${JSON.stringify(r.by)}`;
const beaten = (w, id) => w.p.evaluate((who) => window.one.visit.won.heads.includes(who), id);
/** whatever is said is clicked on, until he may fight */
const begins = async (w, name) => {
  const v = await w.until((q) => q.use?.includes(name), 15); if (!w.check(`${name} can be spoken to`, !!v.use?.includes(name), w.text(v))) return false; await w.key('KeyE');
  for (let i = 0; i < 40; i++) { await w.wait(700); if (await w.p.evaluate((who) => window.one.game.fight.foes.some((f) => f.name === who && f.awake), name)) return true; if (await w.p.evaluate(() => !!window.one.words?.talking)) await w.key('KeyE', 60); }
  return w.check('the fight begins', false, w.text(await w.is()));
};
/** up to three goes at the head of a district, each from his way in */
const bout = (name, id, stop) => async (w) => {
  if (!await w.arrives(stop)) return; await w.wait(1500); const e = eyes(w.p, (...x) => w.say('  ', ...x), HANDS.slow), goes = [], way = `${stop.split('/')[0]}/${id}-in`; let won = false;
  for (let i = 1; i <= 3 && !won; i++) {
    const m = await w.p.evaluate((at) => { const m = window.one.game.marks[at]; return m ? { at: [m.at.x, m.at.y, m.at.z], facing: m.facing } : null; }, way); if (!w.check(`there is a way in to ${name}`, !!m, way)) return; await w.put(m.at, m.facing, 2500); if (!await begins(w, name)) return;
    await w.p.evaluate(async ([at, who]) => { window.book = (await import(at)).keeps(window.one.game, who); }, [w.brings[brings[0]], name]); const r = await e.fight(170), has = await w.p.evaluate((who) => { const f = window.one.game.fight.foes.find((x) => x.name === who); return f ? `${Math.round(f.hp)} of ${Math.round(f.maxHp)}, level ${f.level}` : 'none'; }, name);
    won = r.won || await beaten(w, id); goes.push(r); w.say('   ', await w.p.evaluate(() => window.book?.text)); w.say(`   try ${i}, ${name} has ${has}:`, how(r)); await w.wait(5000);
  }
  w.check('every fight with him had an end', goes.every((r) => r.won || r.down || won), won ? `beaten at try ${goes.length}` : 'not beaten');
};
export default [
  ['opens', 60, async (w) => { await w.open(); }],
  ['tsang', 600, bout('Tsang', 'tsang', 'station-road/travel')],
  ['luk', 600, bout('Luk', 'luk', 'west-market/stop')],
  // (three fights with the same patrol, he whole each time; it comes back 90 s after it is beaten)
  ['patrol', 700, async (w) => {
    if (!await w.arrives('station-road/travel')) return; await w.wait(1500); const den = 'station-road.patrol', Y = 250.2, e = eyes(w.p, (...x) => w.say('  ', ...x), HANDS.slow), comes = async () => { await w.put([194.2, Y, 26], w.NORTH, 1500); await w.put([194.2, Y, 41], w.SOUTH, 800); };
    const men = () => w.p.evaluate((id) => window.one.game.fight.dens.of(id).filter((f) => f.alive && !f.yielded).length, den); let won = 0, met = 0;
    for (let i = 1; i <= 3; i++) {
      await w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; }); await comes();
      for (let k = 1; k <= 110 && !(await men()); k++) { if (k % 20 === 0) await comes(); await w.wait(1000); }
      const n = await men(); if (!n) { w.say(`   fight ${i}: the patrol is not there`); continue; }
      // (they walk their beat and look ahead: he goes up to the nearest until one of them has seen him)
      const near = () => w.p.evaluate((id) => { const { fight, hero } = window.one.game, d = (f) => Math.hypot(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z), f = fight.dens.of(id).filter((x) => x.alive).sort((a, b) => d(a) - d(b))[0]; return f && { x: f.pos.x, z: f.pos.z, awake: f.awake }; }, den);
      for (let k = 0; k < 20; k++) { const f = await near(); if (!f || f.awake) break; await e.walk(f.x, f.z, 2.5, 2); }
      const r = await e.fight(90), left = await men(); if (r.blows) met++; if (!r.down && !left) won++; w.say(`   fight ${i}, ${n} men, ${left} left:`, how(r)); await w.wait(6000);
    }
    w.check('he has fought the patrol each time', met === 3, `${won} of ${met} won`);
  }],
];

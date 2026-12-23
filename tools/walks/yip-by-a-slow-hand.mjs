// How hard Captain Yip is (mission 12, src/one/m12/yip.ts) for a person: by real keys, by what is drawn, with the slow hand of by-a-slow-hand.mjs. Several times up to three goes; each time
// the page is opened again, so that she knows nothing of the time before. About half of the single goes should be won, and nearly every time within three. (Counted without a page:
// tests/one/m12-yip.test.ts.) By script: the save (missions 1 to 11 done), and that mission 12 stands at her fight.
import { HANDS, eyes } from '../zone/by-keys.mjs';
export const save = 'after-mission-6', as = { level: 12, coins: 600 }, url = '?city=city&stories=all', opens = ['first-station', 'first-station-wheels'];
const beat = (w) => w.p.evaluate(() => window.one.visit.file.mine.live.get('beat')?.at.m12 ?? ''), all = [];
const stands = (w) => w.p.evaluate(() => { const o = window.one, f = o.game.fight; return !!o.playing?.fight && !o.veiled && !f.fighter.down && f.fighter.hp >= f.fighter.maxHp * 0.98 && f.foes.some((x) => x.name === 'Captain Yip' && x.awake); });
const till = async (w, yes, secs) => { for (const end = Date.now() + secs * 1000; Date.now() < end;) { if (await yes()) return true; await w.wait(200); } return false; };
const goes = (n) => [`time ${n}`, 560, async (w) => {
  await w.p.evaluate(() => { const at = window.one.visit.file.mine.live.get('beat').at; at.m12 = 'yip'; at['m12 amid'] = 'yes'; }); if (!(await w.open())) return; const e = eyes(w.p, (...x) => w.say('  ', ...x), HANDS.slow); let won = false;
  for (let i = 1; i <= 3 && !won; i++) {
    if (!w.check(`she stands before him, try ${i}`, await till(w, () => stands(w), 60), await beat(w))) return; const r = await e.fight(240); won = await till(w, async () => (await beat(w)) === 'doors', r.down ? 0.5 : 8); all.push({ i, won });
    w.say(`   try ${i}: ${won ? 'won' : r.down ? 'down' : 'neither'} in ${r.secs} s, lowest ${r.low} of ${r.max}, ${r.blows} blows, ${r.answers} answers, ${r.missed} missed ${JSON.stringify(r.by)}`); if (!w.check('it had an end', won || r.down)) return; await w.wait(2500);
  }
  w.say(`   so far ${all.filter((x) => x.won).length} of ${all.length} single goes won`);
}];
export default [
  ['opens', 150, async (w) => {
    await w.open(); await w.p.evaluate(() => { const s = window.one.visit.quests.save; for (let i = 1; i < 12; i++) if (!s.over.some((q) => q.id === `m${i}`)) s.over.push({ id: `m${i}`, how: 'done' }); for (const k of Object.keys(s.on)) if (/^m\d+$/.test(k)) delete s.on[k]; s.over = s.over.filter((q) => q.id !== 'm12'); }); await w.again('missions 1 to 11 are done');
    await w.put([-64.05, 7.25, -93.5], 0, 4000); const v = await w.until((q) => q.use === 'Knock', 40); if (!w.check('"Knock" is offered', v.use === 'Knock', w.text(v))) return; await w.key('KeyE'); w.check('she comes', await till(w, async () => ['helmets', 'yip'].includes(await beat(w)), 40), await beat(w)); await w.wait(1500);
  }],
  ...[1, 2, 3, 4, 5].map(goes),
];

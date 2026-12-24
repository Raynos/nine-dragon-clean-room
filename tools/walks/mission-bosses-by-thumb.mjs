// The strong ones of the main quest by finger on an upright phone, with the ordinary hand, who misses one sign in five and knows no trick (HANDS.fair), but reads what the page asks for in words (tools/zone/heeds.mjs): each from a save that begins at his fight, on the level of
// its mission. Beaten he stands before him again, a little kinder. Asked is that it goes on within four goes; and what of the screen lies on whoever he fights is looked at all the while.
import { byFinger, UPRIGHT } from '../zone/by-finger.mjs';
import { eyes } from '../zone/by-keys.mjs';
import { heeds } from '../zone/heeds.mjs';
import { mission } from '../zone/mission-kit.mjs';
import { whole } from './by-a-slow-hand.mjs';
import { hangs, tells, THUMB } from './bosses-by-thumb.mjs';
export const save = 'night-market', url = '?city=city&stories=all', touch = true, size = UPRIGHT, brings = ['tests/foes/ledger.ts', 'src/combat/balance.ts'], opens = ['kite-roofs', 'steel-door', 'first-station', 'first-station-wheels'];
const HALL = [73.9, 215.1, -117], PLANK = [169.75, 192.05, 59.7], HOUSE = [-92.9, 110.1, -21.1], DOOR = [-65, 65.1, 83], WHITE = [-18.7, 344.5, -146.5], PATH = [-175.6, 362.55, -154.2];
const GOES = 4, SECS = 420;
const one = (name, n, step, beat, at) => { const id = `m${n}`, M = mission({ id, hands: '' }); return [name, SECS + 120, async (w) => {
  if (!await w.open(`${url}&from=${id}.${step}.${beat}&stand=${at.join(',')}`)) return; await whole(w, n); await hangs(w, '');
  const e = eyes(w.p, (...x) => w.say('  ', ...x), { ...THUMB, heeds: heeds((x) => w.say(x)) }), is = () => w.p.evaluate(() => { const g = window.one.game, f = g.fight, l = f.foes.filter((x) => x.alive && x.awake && !x.yielded && !x.gone && !x.staged).map((x) => ({ d: Math.hypot(x.pos.x - g.hero.pos.x, x.pos.z - g.hero.pos.z), at: [x.pos.x, x.pos.z] })).sort((a, b) => a.d - b.d); return { down: f.fighter.down || !f.fighter.alive, near: l[0] ?? null, kinder: f.kinder ?? 1, talks: !!window.one.words?.talking, time: f.time }; });
  const all = { secs: 0, blows: 0, answers: 0, missed: 0, low: 9999, max: 0 }; let lost = 0, s = await M.story(w), on = false, t0 = (await is()).time; const by = [];
  for (const end = Date.now() + SECS * 1000; Date.now() < end && lost < GOES;) {
    s = await M.story(w); if (on && s.beat !== beat) break; const q = await is();
    if (q.down) { lost++; by.push(`beaten after ${(q.time - t0).toFixed(0)} s, a blow was worth ${q.kinder}`); for (let k = 0; k < 100 && (await is()).down; k++) await w.wait(200); t0 = (await is()).time; continue; }
    if (q.talks) { await w.key('KeyE', 60); await w.wait(600); continue; } if (!q.near) { await w.wait(300); continue; } on = true; if (q.near.d > 5) await e.walk(...q.near.at, 3.5, 5);
    const r = await e.fight(15); for (const x of ['secs', 'blows', 'answers', 'missed']) all[x] += r[x]; all.low = Math.min(all.low, r.low); all.max = r.max;
  }
  s = await M.story(w); const won = on && s.beat !== beat; if (won) by.push(`won after ${((await is()).time - t0).toFixed(0)} s`); w.say(`   ${name}, level ${n}: ${by.join('; ')}. Lowest ${all.low} of ${all.max}, ${all.blows} blows, ${all.answers} answers, ${all.missed} missed`);
  w.check(`${name} is behind him within ${GOES} goes`, won, JSON.stringify(s)); await tells(w, '');
}]; };
export default byFinger([
  one('Rail King', 2, 'king', 'king', [187, 285.05, -3.4]), one('Kang', 3, 'one-step', 'kang', [170.42, 192.8, 48.23]), one('Wu', 5, 'strip', 'wu', HALL), one('winchman', 7, 'forty', 'winchman', PLANK), one('Shek', 8, 'shek', 'shek', [-148.04, 110.05, 39.22]),
  one('Lady Sung', 9, 'himself', 'himself', HOUSE), one('Lo', 10, 'lo', 'lo', DOOR), one('Captain Yip', 12, 'past', 'yip', [-64.05, 7.25, -93.5]), one('Doctor Lin', 14, 'lin', 'lin', WHITE), one('Old Sze', 15, 'sze', 'sze', PATH), one('Siu', 16, 'lift', 'siu', [175.7, 404.3, -155.4]),
  one('the general', 17, 'mok', 'cut', [238.1, 421.7, -64.1]),
]);

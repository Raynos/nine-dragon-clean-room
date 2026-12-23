// The train of mission 2 in the city, before any story uses it (src/one/m2/line.ts): he fights on its roofs by real keys while it goes, with the hand that misses one sign in
// three; he drops through the hatch into car nine, fights in it and climbs out by its ladder; he runs off the edge and has to be on it again; he meets the Rail King there; it stops before the rock with him on it; and at the end the one at the platform stands there as before.
import { HANDS, eyes } from '../zone/by-keys.mjs';
import { whole } from './by-a-slow-hand.mjs';
export const save = 'after-mission-6', as = { level: 3, coins: 300 }, brings = ['src/one/m2/line.ts', 'src/combat/balance.ts'];
const its = (w) => w.p.evaluate(() => { const { six, men = [], one: { game: { hero, fight } } } = window; return { x: Math.round(six.train.x * 10) / 10, v: Math.round(six.train.v * 10) / 10, aboard: six.aboard, st: hero.st, at: [hero.pos.x, hero.pos.y, hero.pos.z].map((n) => Math.round(n * 10) / 10), hp: Math.round(fight.fighter.hp), men: men.filter((f) => f.alive).length, low: Math.min(99, ...men.filter((f) => f.alive).map((f) => Math.round((f.pos.y - six.point(4, 0, 0).y) * 10) / 10)) }; });
const text = (t) => JSON.stringify(t);
export default [
  ['opens', 90, async (w) => {
    if (!await w.arrives('station-road/travel')) return; await w.wait(1500);
    // (not waited for in the page: it is ready only after some pictures, and here those come only while the walk waits)
    await w.p.evaluate((at) => { void (async () => { const { SixTen } = await import(at), g = window.one.game, six = new SixTen(g); await six.readies(); six.on(true); g.extras.add({ draw(dt) { six.draw(dt); }, stop() {} }); six.put(4, 0, 0); window.six = six; })(); }, w.brings[brings[0]]);
    for (let i = 0; i < 40 && !(await w.p.evaluate(() => !!window.six)); i++) await w.wait(500); await w.wait(1500); const t = await its(w); w.check('he stands on the train at the platform', t.aboard && t.v === 0, text(t));
  }],
  ['fight', 200, async (w) => {
    const e = eyes(w.p, (...x) => w.say('  ', ...x), HANDS.slow); let won = 0;
    for (let i = 1; i <= 3; i++) {
      await w.p.evaluate(() => { const { six, one: { game: g } } = window; six.train.stands(113.7); six.put(4, 0, -5, Math.PI / 2); g.fight.fighter.hp = g.fight.fighter.maxHp; for (const f of window.men ?? []) if (f.alive) g.fight.remove(f); window.men = [1, 4, 7].map((z, k) => { const f = g.fight.spawn('cleaver_boy', 3, six.point(4, k % 2 ? 0.8 : -0.8, z), { nav: six.roofs, facing: -Math.PI / 2 }); f.wake(); return f; }); six.runs([{ x: 60, secs: 8 }]); });
      const r = await e.fight(60), t = await its(w); if (!t.men && !r.down) won++; w.say(`   fight ${i}: ${t.men} left in ${r.secs} s, ${r.blows} blows, ${r.answers} answers, ${r.missed} missed, lowest ${r.low} of ${r.max}`, text(t));
      w.check('whoever still stands is on the roofs', !t.men || t.low > -0.5, text(t)); w.check('the train has gone on with them', t.x < 105, text(t)); await w.wait(6000);
    }
    w.check('he wins one of three at least', won > 0, `${won} of 3`);
  }],
  // (the lens looks along the train, to the east: that is the way to the hatch, the ladder and the end door)
  ['car nine', 200, async (w) => {
    const e = eyes(w.p, (...x) => w.say('  ', ...x), HANDS.slow), at = () => w.p.evaluate(() => { const { six, one: { game: { hero } } } = window, n = six.nine.pose; return { along: Math.round((hero.pos.x - n.x) * 100) / 100, up: Math.round((hero.pos.y - n.y) * 100) / 100, st: hero.st, within: six.van.within, aboard: six.train.ride.aboard, v: Math.round(six.train.v * 10) / 10 }; });
    await w.p.evaluate(() => { const { six, one: { game: g } } = window; for (const f of window.men ?? []) if (f.alive) g.fight.remove(f); six.train.stands(113.7); six.nine.hatch(true); six.nine.door(false); six.puts('over'); g.cam.yaw = -Math.PI / 2; six.goes('west', 3); }); await w.wait(1200);
    await w.p.keyboard.down('KeyW'); let t = null; for (let i = 0; i < 12; i++) { await w.wait(200); t = await at(); if (t.up < 0.3) break; } await w.p.keyboard.up('KeyW'); await w.wait(600); t = await at(); w.check('he walks into the open hatch and stands in car nine', t.up < 0.2 && t.st === 'move' && t.aboard === 8 && t.within, text(t));
    let won = 0; for (let i = 1; i <= 2; i++) {
      await w.p.evaluate(() => { const { six, one: { game: g } } = window; six.train.stands(100); six.puts('start'); six.goes('west', 3); g.fight.fighter.hp = g.fight.fighter.maxHp; for (const f of window.men ?? []) if (f.alive) g.fight.remove(f); window.men = ['first', 'second', 'third'].map((n) => { const m = six.nine.mark(n), f = g.fight.spawn('cleaver_boy', 3, m.at, { nav: six.nine, facing: m.facing }); f.wake(); return f; }); });
      const r = await e.fight(60), men = await w.p.evaluate(() => { const n = window.six.nine; return window.men.filter((f) => f.alive).map((f) => n.on(f.pos)); }); if (!men.length && !r.down) won++; w.say(`   fight ${i}: ${men.length} left in ${r.secs} s, ${r.blows} blows, ${r.answers} answers, ${r.missed} missed, lowest ${r.low} of ${r.max}`, text(await at())); w.check('whoever still stands is in the car', men.every(Boolean), text(men)); await w.wait(6000);
    }
    w.check('he wins one of two at least', won > 0, `${won} of 2`);
    await w.p.evaluate(() => { const { six, one: { game: g } } = window; for (const f of window.men ?? []) if (f.alive) g.fight.remove(f); six.puts('foot'); g.cam.yaw = -Math.PI / 2; }); await w.wait(800);
    await w.p.keyboard.down('KeyW'); let up = false; for (let i = 0; i < 30; i++) { await w.wait(200); t = await at(); up ||= t.st === 'climb'; if (t.up > 2.8 && t.st === 'move') break; } await w.p.keyboard.up('KeyW'); await w.wait(500); t = await at(); w.check('he climbs out by the ladder while it rolls', up && t.up > 2.8 && !t.within, text(t)); await w.p.evaluate(() => window.six.nine.hatch(false));
  }],
  // (the Rail King, at level 2, as a new player has him in mission 2: whoever loses stands before him again, up to four times. The arms of the signals are seen by the prompt a story would show, as late and as often as any sign)
  ['the king', 420, async (w) => {
    const e = eyes(w.p, (...x) => w.say('  ', ...x), HANDS.slow), is = () => w.p.evaluate(() => { const { king, six, one: { game: { hero, fight } } } = window, r = (n) => Math.round(n * 10) / 10; return { yielded: king.yielded, share: r(king.share * 100), falls: king.falls, ducked: king.ducked, down: fight.fighter.down, way: king.way, x: r(hero.pos.x), up: r(hero.pos.y - king.mine.at.y), on: six.train.ride.aboard, v: r(six.train.v), heard: window.heard.join(' ') }; });
    await whole(w, 2); await w.p.evaluate(() => { const { six, one: { game: g } } = window; for (const f of window.men ?? []) if (f.alive) g.fight.remove(f); six.train.stands(113.7); six.put(8, 0, 0); window.heard = []; g.fight.fighter.hp = g.fight.fighter.maxHp; window.king = six.king(2, (x) => { if (x.type !== 'arm') window.heard.push(x.type); }); }); await w.wait(1500); await w.p.evaluate(() => window.king.begins());
    let going = true; const arms = (async () => { for (let seen = 0; going;) { const due = await w.p.evaluate(() => window.king.due).catch(() => null); if (due === null) seen = 0; else if (!seen) { seen = 1; if (Math.random() > HANDS.slow.miss) { await w.p.waitForTimeout(HANDS.slow.react); await w.p.keyboard.press('ShiftLeft', { delay: 60 }); } } await w.p.waitForTimeout(40); } })();
    let t = null, king = 0; for (let i = 1; i <= 4; i++) {
      king = i; const r = await e.fight(120, () => false); t = await is(); w.say(`   try ${i}: ${t.yielded ? 'he yields' : `he has ${t.share} of 100 left`} after ${r.secs} s, ${r.blows} blows, ${r.answers} answers, ${r.missed} missed, lowest ${r.low} of ${r.max}, by ${text(r.by)}`, text(t)); if (t.yielded) break;
      await w.wait(6000); await w.p.evaluate(() => { const { six, one: { game: g } } = window; if (g.fight.fighter.down) g.fight.revive(g.hero.pos); g.fight.fighter.hp = g.fight.fighter.maxHp; six.again(); }); await w.wait(500);
    }
    going = false; await arms; w.check('the Rail King yields within three tries', t.yielded && king <= 3, `at try ${king}, ${text(t)}`); w.check('he is still on the roof with him', t.on !== null && Math.abs(t.up) < 1, text(t)); await w.wait(1500); await w.p.evaluate(() => { window.six.kingless(); });
  }],
  ['falls', 60, async (w) => {
    await w.p.evaluate(() => { const { six, one: { game: g } } = window; for (const f of window.men ?? []) if (f.alive) g.fight.remove(f); six.train.stands(0); six.put(4, 0, 0, 0); six.goes('west', 4); }); await w.wait(1500);
    // (off the side, on his own feet; the lens looks the way he does)
    await w.p.keyboard.down('KeyW'); let off = false; for (let i = 0; i < 12 && !off; i++) { await w.wait(250); off = !(await its(w)).aboard; } await w.p.keyboard.up('KeyW'); w.check('he goes over the edge', off, text(await its(w)));
    let t = null; for (let i = 0; i < 24; i++) { await w.wait(500); t = await its(w); if (t.aboard && t.st === 'move') break; } w.check('and is on the train again', t.aboard && t.at[1] > 282, text(t));
  }],
  ['the rock', 60, async (w) => {
    await w.p.evaluate(() => { const { six } = window; six.train.stands(-120); six.put(4, 0, 0); six.goes('west', 9); }); await w.wait(16000); const t = await its(w); w.check('it stops before the rock, with him on it', t.aboard && t.v < 0.2 && t.at[0] > -198 && t.at[0] < -180, text(t));
    await w.p.evaluate(() => { window.six.stop(); }); /* (its district is not in while he is at the other end of the city) */ await w.arrives('station-road/travel'); await w.wait(1500); /* (a moment only: without a story that ground is closed, and he is fetched) */ await w.put([113.7, 282.4, -0.7], -Math.PI / 2, 600); const y = await w.p.evaluate(() => window.one.game.hero.pos.y); w.check('and the one at the platform can be stood on as before', y > 281.9 && y < 282.4, y.toFixed(2));
  }],
];

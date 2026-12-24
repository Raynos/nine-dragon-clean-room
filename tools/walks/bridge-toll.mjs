// The toll gang where the bridge from Dragon Gate Square lands in West Market, fought six times by somebody of level 15 who stands by the southern railing: he stays up there. (In mission 15 he
// went over the southern railing in this fight, twice out of twice, 51 m down.) When he falls, the last three seconds before it are told, tick by tick.
export const save = 'after-mission-6', as = { level: 15, coins: 600 };
const TOLL = 'west-market.toll', FLOOR = 250;

const watches = (w) => w.p.evaluate((floor) => {
  const { hero: h, fight } = window.one.game, f = fight.fighter, ring = [], from = performance.now(), me = window.fell = { ring, at: null, low: 999, leaps: 0 }; let jumps = h.jumps, stop = false; window.fellOff = () => { stop = true; };
  const tick = () => { if (stop) return; const p = h.pos; me.low = Math.min(me.low, p.y); if (h.jumps !== jumps) { me.leaps++; jumps = h.jumps; }
    if (!me.at) { ring.push([Math.round(performance.now() - from), h.st + (h.grounded ? '' : '*'), p.x.toFixed(1), p.y.toFixed(1), p.z.toFixed(1), h.jumps, f.act?.move?.id ?? f.act?.move?.name ?? (f.act ? 'act' : ''), f.shove ? 'shoved' : '', f.floored ? 'floored' : '', f.airTarget ? 'chases' : ''].join(' ').trimEnd()); if (ring.length > 200) ring.shift(); if (p.y < floor - 5) me.at = [p.x, p.y, p.z].map((v) => +v.toFixed(1)); }
    requestAnimationFrame(tick); };
  tick();
}, FLOOR);
const once = (from) => async (w) => {
  await w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; }); await w.put(from, w.WEST, 1200); const v = await w.until((q) => q.men > 0, 70, TOLL); if (!w.check('the gang stands there', v.men > 0, w.text(v))) return;
  await watches(w); const r = await w.e.fight(60); await w.wait(1500); const me = await w.p.evaluate(() => { window.fellOff(); return window.fell; }), men = (await w.is(TOLL)).men;
  w.say(`   he leapt ${me.leaps} times, ${men} of them left, ${JSON.stringify({ won: r.won, down: r.down, secs: r.secs, blows: r.blows, answers: r.answers, by: r.by })}`); if (me.at) for (const [i, l] of me.ring.entries()) if (i % 3 === 0 || i > me.ring.length - 12) w.say(`     ${l}`);
  w.check('he stays on the bridge', !me.at && me.low > FLOOR - 2, `lowest ${me.low.toFixed(1)}${me.at ? `, falls at ${me.at.join(' ')}` : ''}`);
};
// (where he stood when it began in the clean run, 0.4 m from the railing, and round about there)
export default [['arrive', 150, (w) => w.arrives('west-market/stop')], ...[[-206.3, 136.7], [-206.3, 136.7], [-204, 137.3], [-208.2, 136.3], [-206.3, 137.6], [-203, 139]].map(([x, z], i) => [`from-${i + 1}`, 160, once([x, 250.1, z])])];

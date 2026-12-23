// Mission 8, the street that will not take its hats off (src/one/m8/hats.ts), three times by the player who sees only the screen. It is still shut in the game; ?m=8 opens it.
// It holds if he wins and never has less than a quarter of his health. When nobody stands before him any more, he takes the stair to the marksman's roof, and comes down again.
export const url = '?m=8&at=hats';
const STAIR = { x: 3.9, z: -7 }, DOWN = { x: 6.6, z: -22.4 }, LEAST = 0.25;

const ask = (w) => w.p.evaluate(() => { const o = window.one, f = o.game?.fight, h = o.game?.hero.pos; return { beat: o.run.beat?.id, phase: o.run.phase, lost: o.events.filter((e) => e.type === 'lost').length, use: o.playing?.use?.()?.word ?? null, high: (h?.y ?? 0) > 4, men: f?.foes.filter((m) => m.alive && !m.yielded && !m.gone).map((m) => ({ is: m.kind.id, hp: Math.round(m.hp), high: m.pos.y > 4 })) ?? [] }; }).catch(() => null);
const once = async (w) => {
  await w.open('?m=8&at=hats'); await w.until((q) => q.phase === 'on' && q.beat === 'hats', 60); const from = Date.now(), all = { low: 1e9, max: 0, blows: 0, answers: 0, by: {} }; let how = 'not decided', pressed = 0;
  while (w.left() > 15) {
    const q = await ask(w); if (!q) { await w.wait(100); continue; } if (q.lost) { how = 'lost'; break; } if (q.beat !== 'hats') { how = 'won'; break; } if (q.phase !== 'on') { await w.wait(100); continue; }
    const here = q.men.some((m) => m.high === q.high), s = await w.e.see();
    if (here && (s?.men.length || s?.signs.length)) { const r = await w.e.fight(6, () => false); all.low = Math.min(all.low, r.low); all.max = Math.max(all.max, r.max ?? 0); all.blows += r.blows; all.answers += r.answers; for (const [k, h] of Object.entries(r.by)) all.by[k] = (all.by[k] ?? 0) + h; w.say(`   ${((Date.now() - from) / 1000).toFixed(0)} s: health ${r.end} of ${r.max}; left ${q.men.map((m) => `${m.is} ${m.hp}`).join(', ')}`); continue; }
    if (here) { await w.e.turn(0.4); await w.wait(120); continue; }
    // (whoever is left stands higher or lower than he: by the stair)
    const to = q.high ? DOWN : STAIR; if (!q.men.length) { await w.wait(200); continue; } if (q.use && (await w.is()).use && Date.now() - pressed > 900) { pressed = Date.now(); w.say(`   presses E: ${q.use}`); await w.e.free(); await w.key('KeyE', 90); await w.wait(500); continue; } await w.e.walk(to.x, to.z, 0.6, 2, { until: async () => { const v = await ask(w); return !v || v.beat !== 'hats' || !!v.use; } });
  }
  const part = all.low / all.max; w.say(`   ${how} after ${((Date.now() - from) / 1000).toFixed(0)} s, health at its lowest ${all.low} of ${all.max} (${(100 * part).toFixed(0)} %), struck ${all.blows}, answered ${all.answers} signs, hurt by ${JSON.stringify(all.by)}`);
  w.check('he wins the street', how === 'won', how); w.check('and keeps a quarter of his health', how === 'won' && part >= LEAST, `${(100 * part).toFixed(0)} %`);
};
export default [['first', 260, once], ['second', 260, once], ['third', 260, once]];

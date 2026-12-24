// The page opened straight in a fight of the main story, as after closing it there: does the man stand before him, on a floor, and does he stay? The men were put in before the ground or the
// ways on foot were there, counted as lost where they landed, and Brother Shek was nowhere: a fight without an end (24 December 2026). src/foes/foe.ts, `tooEarly`, is what holds them now.
// Nobody fights here: what is asked is only that somebody is there to fight, not lost and not still waiting for his ground 12 s after he came.
//
//   node tools/walk-there.mjs opened-in-its-fight main m8       one mission's fights; without a part all of them, which takes longer than one machine has
export const save = null;

/** quest, step, beat: those where somebody stands there as soon as the beat does. (The Rail King, Kang, Foreman Wu, the lifts, the queue, the first counters and a few more come only after a talk
 *  or a way he has to go first: they are played in the whole missions, by keys and by finger) */
const FIGHTS = {
  m4: ['rain.rain', 'in.squad'], m8: ['hats.hats', 'temple.roofs', 'shek.shek'], m9: ['himself.himself'], m10: ['lo.lo'], m11: ['pit.pit'], m12: ['past.yip'], m14: ['lin.lin'],
  m15: ['sze.sze', 'out.dining-room'], m16: ['lift.siu', 'door.clash'], m17: ['cells.footbridge', 'mok.cut', 'mok.hers'], m18: ['forty.loud'], m19: ['streets.blades', 'valves.steam'], m20: ['tower.seniors', 'duel.gap'],
};
const men = (w) => w.p.evaluate(() => {
  const { game, playing, veiled } = window.one, h = game?.hero.pos, far = (p) => Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z); if (!h) return null;
  return { y: +h.y.toFixed(1), plays: !!playing, veiled: !!veiled, lost: window.lostHere ?? 0, men: game.fight.foes.filter((f) => f.committed && f.alive && !f.den).map((f) => ({ name: f.name, m: +far(f.pos).toFixed(1), waits: f.waitsForGround, fast: !!f.kind.speed, floor: !!game.fight.phys.below(f.pos.x, f.pos.y + 0.5, f.pos.z, 12) })) };
});
export default Object.entries(FIGHTS).map(([id, all]) => [id, 100 * all.length, async (w) => {
  for (const one of all) {
    if (!(await w.open(`?city=city&stories=all&from=${id}.${one}`))) continue;
    await w.p.evaluate(() => { window.lostHere = 0; window.one.game.fight.on((e) => { if (e.type === 'kill' && e.cause === 'lost') window.lostHere++; }); });
    /* (looked at every fifth of a second: he was put on the walkway, and 0.4 s later both of them were in the water below it) */ let is = null, came = 0, y = 0; for (let t = 0; t < 300 && !came; t++) { await w.wait(200); is = await men(w); if (is?.men.some((f) => f.fast)) { came = 1; y = is.y; } }
    if (!w.check(`${id}.${one}: somebody comes`, came, JSON.stringify(is))) continue;
    await w.wait(1500); is = await men(w); w.check(`${id}.${one}: the floor he is put on is there`, is.y > y - 1, `from ${y} to ${is.y}`);
    await w.wait(10_500); is = await men(w); w.check(`${id}.${one}: he stands there, and nobody was lost`, is.lost === 0 && is.men.some((f) => f.fast && !f.waits && f.floor && f.m < 60), JSON.stringify(is));
  }
}]);

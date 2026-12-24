// The page opened straight in a fight of the main story, as after closing it there: does the man stand before him, on a floor, and does he stay? The men were put in before the ground or the
// ways on foot were there, counted as lost where they landed, and Brother Shek was nowhere: a fight without an end (24 December 2026). src/foes/foe.ts, `tooEarly`, is what holds them now.
// Nobody fights here: what is asked is only that somebody is there to fight, not lost and not still waiting for his ground 12 s after he came.
//
//   node tools/walk-there.mjs opened-in-its-fight main m8       one mission's fights; without a part all of them, which takes longer than one machine has
export const save = null;

/** quest, step, beat */
const FIGHTS = {
  m2: ['king.king'], m3: ['one-step.kang'], m4: ['rain.rain', 'in.squad'], m5: ['strip.wu'], m7: ['forty.guards', 'forty.winchman'], m8: ['hats.hats', 'temple.roofs', 'shek.shek'], m9: ['stair.stair', 'himself.himself'],
  m10: ['find.floor', 'lo.lo', 'wall.wall', 'pump.comes'], m11: ['pit.pit', 'ahead.forks', 'rings.door'], m12: ['past.yip'], m13: ['guards.ten'], m14: ['ring.counters', 'blood.hound', 'lin.lin'],
  m15: ['sze.sze', 'out.dining-room'], m16: ['lift.siu', 'door.clash'], m17: ['cells.footbridge', 'mok.cut', 'mok.hers'], m18: ['forty.loud', 'forty.softly'], m19: ['streets.blades', 'valves.steam'],
  m20: ['tower.seniors', 'duel.gap', 'zhen.clash'],
};
const men = (w) => w.p.evaluate(() => {
  const { game, playing, veiled } = window.one, h = game?.hero.pos, far = (p) => Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z); if (!h) return null;
  return { plays: !!playing, veiled: !!veiled, lost: window.lostHere ?? 0, men: game.fight.foes.filter((f) => f.committed && f.alive && !f.den).map((f) => ({ name: f.name, m: +far(f.pos).toFixed(1), waits: f.waitsForGround, fast: !!f.kind.speed, floor: !!game.fight.phys.below(f.pos.x, f.pos.y + 0.5, f.pos.z, 12) })) };
});
export default Object.entries(FIGHTS).map(([id, all]) => [id, 100 * all.length, async (w) => {
  for (const one of all) {
    if (!(await w.open(`?city=city&stories=all&from=${id}.${one}`))) continue;
    await w.p.evaluate(() => { window.lostHere = 0; window.one.game.fight.on((e) => { if (e.type === 'kill' && e.cause === 'lost') window.lostHere++; }); });
    let is = null, came = 0; for (let t = 0; t < 60 && !came; t++) { await w.wait(1000); is = await men(w); if (is?.men.some((f) => f.fast)) came = 1; }
    if (!w.check(`${id}.${one}: somebody comes`, came, JSON.stringify(is))) continue;
    await w.wait(12_000); is = await men(w); w.check(`${id}.${one}: he stands there, and nobody was lost`, is.lost === 0 && is.men.some((f) => f.fast && !f.waits && f.floor && f.m < 60), JSON.stringify(is));
  }
}]);

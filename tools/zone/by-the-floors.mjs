// For walks that ask about a way and not about the fights on it: he goes by the W key from corner to corner of the floors that the arrow goes by, and gets his life back all along; and he sprints and leaps at a railing.
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
/** by the W key along the floors to that place */
export const to = async (w, what, [x, y, z]) => {
  const way = await w.p.evaluate(([bx, by, bz]) => (window.one.game.fight.nav.far ?? window.one.game.fight.nav).path(window.one.game.hero.pos, { x: bx, y: by, z: bz }, 3_000_000)?.map((q) => [q.x, q.y, q.z]) ?? null, [x, y, z]); if (!way?.length) return w.check(`there is a way ${what}`, false, w.text(await w.is()));
  for (const [i, [cx, cy, cz]] of [...way, [x, y, z]].entries()) {
    await heals(w); await w.e.walk(cx, cz, .8, 14, { flat: true }); let v = await w.is();
    // (the way may step down over an open edge: then he is above that corner, just before the edge. On over it, and once he stands, to the corner)
    if (v.y - cy > 1.6 && v.y - cy < 5 && Math.hypot(v.x - cx, v.z - cz) < 1.6) { await w.e.walk(cx, cz, .2, 4, { flat: true }); await w.wait(900); await w.e.walk(cx, cz, .8, 6, { flat: true }); v = await w.is(); }
    if (Math.hypot(v.x - cx, v.z - cz) > 1.6 || Math.abs(v.y - cy) > 1.6 || v.hp <= 0) return w.check(`${what}: corner ${i + 1} of ${way.length + 1}`, false, `meant ${cx.toFixed(1)}, ${cy.toFixed(1)}, ${cz.toFixed(1)}; is ${w.text(v)}`);
  } return w.check(what, true, w.text(await w.is()));
};
export const along = async (w, places) => { for (const [what, at] of places) if ((await to(w, what, at)) === false) return; };
/** he sprints from `at` and leaps three times: how far he moved, his lowest, and where he is */
export async function run(w, at, facing) {
  await w.put(at, facing, 900); let far = 0, low = Infinity, v = {}; await w.p.keyboard.down('KeyW'); await w.p.keyboard.down('ShiftLeft'); await w.wait(150);
  for (let i = 0; i < 16; i++) { if (i % 4 === 0 && i < 12) await w.key('Space', 60); await w.wait(90); v = await w.is(); far = Math.max(far, Math.hypot(v.x - at[0], v.z - at[2])); low = Math.min(low, v.y); }
  await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('ShiftLeft'); await w.wait(2600); v = await w.is(); return { far, low: Math.min(low, v.y), v };
}
/** where a stop stands, `<district>/<stop>` */
export const spotOf = (w, stop) => w.p.evaluate((id) => { const m = window.one.game.marks[id].at; return [m.x, m.y, m.z]; }, stop);
export const says = async (w) => w.say('   the map says', await w.p.evaluate(() => window.one.mmo.area?.name ?? null));

// The gates no walk had gone through by keys (23 December 2026), by somebody who has just begun: from the square over West Market to the end of Porters' Row and back; from Red Door up its stair, over
// Station Road and its bridge and round the New Tower back to the square; and through the gate between the steel door's ledge and the Hanging Village's stair. He follows the floors the arrow goes by.
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
/** by the W key along the floors to that place; he is given his life back all along, for it is the way that is asked about and not the fights on it */
const to = async (w, what, [x, y, z]) => {
  const way = await w.p.evaluate(([bx, by, bz]) => (window.one.game.fight.nav.far ?? window.one.game.fight.nav).path(window.one.game.hero.pos, { x: bx, y: by, z: bz })?.map((q) => [q.x, q.y, q.z]) ?? null, [x, y, z]); if (!way?.length) return w.check(`there is a way ${what}`, false, w.text(await w.is()));
  for (const [i, [cx, cy, cz]] of [...way, [x, y, z]].entries()) {
    await heals(w); await w.e.walk(cx, cz, .8, 14, { flat: true }); const v = await w.is();
    if (Math.hypot(v.x - cx, v.z - cz) > 1.6 || Math.abs(v.y - cy) > 1.6 || v.hp <= 0) return w.check(`${what}: corner ${i + 1} of ${way.length + 1}`, false, `meant ${cx.toFixed(1)}, ${cy.toFixed(1)}, ${cz.toFixed(1)}; is ${w.text(v)}`);
  } return w.check(what, true, w.text(await w.is()));
};
const along = async (w, places) => { for (const [what, at] of places) if ((await to(w, what, at)) === false) return; };
const OUT = [['to the gate of West Market', [-29.6, 250.1, 146.4]], ['through it and along the road', [-83.5, 250, 142.5]], ['on along the road', [-150.5, 250, 141.5]], ['to the bridge', [-203.2, 250.1, 140.8]], ['to the south end', [-221.6, 250.2, 170.6]], ['through the gate into Porters\' Row', [-222.9, 250.2, 183.5]], ['to the end of the row', [-227, 250.2, 240.3]]];
const names = OUT.map(([, at]) => at), BACK = [['back up the row', names[5]], ['out through its gate', names[4]], ['back to the bridge', names[3]], ['back along the road', names[2]], ['and on', names[1]], ['through the gate to the square', names[0]], ['to the square\'s stop', [1.2, 250.1, 87.6]]];
const HOME = [['from Red Door\'s stop to its gate', [153, 192.1, -10.4]], ['up the first storeys', [129, 217.8, -37.5]], ['up to Station Road', [133, 250.1, -49.4]], ['through the gate to the road', [144, 250.2, -44]], ['to the station', [186, 250.3, 12.9]], ['to the south end', [195, 250.2, 57]], ['through the gate into the south part', [205, 250.2, 90]], ['through the next one on to the bridge', [188, 250.1, 137.5]], ['on to the tower\'s walk', [160.8, 250.1, 161.8]], ['round the tower', [124.5, 250.1, 186.1]], ['to the tower\'s gate', [72, 250.1, 141.5]], ['to the square\'s stop', [1.2, 250.1, 87.6]]];
export default [
  ['market', 420, async (w) => { if (await w.arrives('dragon-gate/stop')) await along(w, OUT); }],
  ['back', 420, async (w) => { await along(w, BACK); }],
  ['home', 600, async (w) => { if (await w.arrives('red-door/stop')) await along(w, HOME); }],
  ['round', 400, async (w) => { await w.put([188, 250.2, 137.5], -Math.PI / 2, 2500); await along(w, HOME.slice(8)); }],
  ['door', 120, async (w) => {
    await w.put([-172.2, 353.2, -166], Math.PI, 2500); const by = async (what, x, z) => { await w.e.walk(x, z, .5, 10, { flat: true }); const v = await w.is(); w.check(what, Math.hypot(v.x - x, v.z - z) < 1.2 && Math.abs(v.y - 353.1) < .8, w.text(v)); };
    await by('along the ledge to its gate', -176.4, -164.4); await by('through it to the stair\'s landing', -176.4, -161.2); await by('and back on to the ledge', -176.4, -164.6);
  }],
];

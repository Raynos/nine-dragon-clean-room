// The way up from Coffin Row by keys: from its upper road over the stepped bridge, up the public stair to the ledge at 180, to the rail over the medicine yard, down the back stair
// into its court, and all of it back; with leaps at the bridge, the ledge and the yard's landing.
export const save = 'after-mission-6', as = { level: 8, coins: 100 }, opens = ['arch-foot'];
/** the bridge, s metres along it (src/districts/temple-stair/plan.ts, `on`) */ const on = (s) => [-102.3 + 0.4013 * s, -49.6 + 0.9159 * s];
const ROW = [-101.4, 158.2, -53.4], FOOT = [on(12.4)[0], 162.55, on(12.4)[1]], TOP = [-101, 180.05, -32.5], YARD = [-117, 180.05, -42.4];
const his = (w) => w.p.evaluate(() => { const { pos: { x, y, z } } = window.one.game.hero, r = (n) => +n.toFixed(2); return { x: r(x), y: r(y), z: r(z) }; });
const path = (w, a, b) => w.p.evaluate(([[ax, ay, az], [bx, by, bz]]) => window.one.game.fight.nav.path({ x: ax, y: ay, z: az }, { x: bx, y: by, z: bz })?.map((q) => [q.x, q.y, q.z]) ?? null, [a, b]);
const at = async (w, what, [x, y, z], near = 1.3) => { const h = await his(w); return w.check(what, Math.abs(h.y - y) < 0.6 && Math.hypot(h.x - x, h.z - z) < near, JSON.stringify(h)); };
const goes = async (w, what, way, end) => { for (const [x, z] of way) await w.e.walk(x, z, 0.6, 9, { flat: true }); return at(w, what, end); };
/** where the enemies' own floor would lead somebody: a point at every bend */
const follows = async (w, a, b, what) => { const way = await path(w, a, b); if (!w.check(`there is a way ${what}`, !!way?.length)) return; w.say(`   ${way.length} points`); for (const [x, , z] of way) await w.e.walk(x, z, 0.7, 8, { flat: true }); await w.e.walk(b[0], b[2], 0.6, 7, { flat: true }); await at(w, `he walks ${what}`, b, 1.6); };

export default [
  ['arrive', 170, (w) => w.arrives('coffin-row/stop')],
  ['bridge', 90, async (w) => { await w.put(ROW, w.SOUTH, 1500); await goes(w, 'from the upper road over the stepped bridge', [on(0.3), on(4), on(8.6), [FOOT[0], FOOT[2]]], FOOT); }],
  ['up', 170, async (w) => { await w.put(FOOT, w.SOUTH, 1000); await follows(w, FOOT, TOP, 'up the public stair to the ledge'); }],
  ['yard', 90, async (w) => { await w.put(TOP, w.WEST, 1000); await goes(w, 'along the ledge to the rail over the yard', [[-103.8, -36.4], [-108.8, -39.8], [-113.4, -41.9], [-117, -39.6], [YARD[0], YARD[2]]], YARD); await goes(w, 'down the back stair into the court', [[-118.3, -43], [-124.6, -43], [-128, -44.6]], [-128, 176, -44.6]); }],
  ['back', 170, async (w) => {
    await goes(w, 'up the back stair again', [[-125.4, -43], [-118.3, -43], [YARD[0], YARD[2]]], YARD); await goes(w, 'along the ledge to the stair', [[-117, -39.6], [-113.4, -41.9], [-108.8, -39.8], [-103.8, -36.4], [TOP[0], TOP[2]]], TOP);
    await follows(w, TOP, FOOT, 'down the public stair'); await goes(w, 'over the bridge into Coffin Row', [on(8.6), on(4), on(0.3), [ROW[0], ROW[2]]], ROW); await w.wait(1500); const v = await w.is(); w.say('   it says:', w.text(v), await w.words(300));
  }],
  ['again', 100, async (w) => { await w.put(TOP, w.WEST, 1500); await w.again('on the ledge at 180'); }],
  ['leaps', 120, async (w) => {
    const [x, z] = on(4.6); for (const [what, p, dir, low] of [['the bridge to the east', [x, 160.5, z], w.EAST, 157.5], ['the bridge to the west', [x, 160.5, z], w.WEST, 157.5], ['the ledge to the north', [-121, 180.05, -40], w.NORTH, 179.5], /* (into the stair's own well: he comes down on one of its flights, and walks up again) */ ['the ledge over the well', [-111, 180.05, -40.2], w.SOUTH, 162],
      ['the ledge\'s end', [-101, 180.05, -38.6], w.NORTH, 179.5], ['the street at the foot, to the north', [-98.6, 162.55, -38.6], w.NORTH, 157.5], ['the court to the west', [-136.4, 176.05, -46], w.WEST, 175]]) await w.leaps(what, p, dir, low);
  }],
];

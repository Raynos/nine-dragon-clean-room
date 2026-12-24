// The Drains, the first dungeon, by keys and in one go, for somebody of level 12: along Black Streets past the open hatch, down its stair, both bands of the main drain, across its broken walkway,
// round the cistern and its crew, down the overflow between two waters, the Sluice Master in his hall, his gate, his chest, the short way back and up into the street. Nothing is loaded on the way.
export const save = 'after-mission-6', as = { level: 12, coins: 100 }, opens = ['the-drains'], size = { width: 1280, height: 720 };
// (the dungeon's own metres: src/dungeons/drains/where.ts; where they lie in the city: src/districts/the-drains/where.ts)
const ZERO = [-45.946, 10, 153.5929], TURN = 1.182635, S = Math.sin(TURN), C = Math.cos(TURN), city = (x, y, z) => [ZERO[0] + C * x + S * z, ZERO[1] + y, ZERO[2] - S * x + C * z];
const own = (q) => { const x = q.x - ZERO[0], z = q.z - ZERO[2]; return { x: +(C * x - S * z).toFixed(2), y: +(q.y - ZERO[1]).toFixed(2), z: +(S * x + C * z).toFixed(2) }; };
const here = async (w) => own(await w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x, y, z }; })), now = async (w) => { const q = await here(w); return city(q.x, q.y + 0.02, q.z); };
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
/** on foot from each to the next: [x, z, y] */
async function goes(w, what, way, quiet = false) {
  for (const [x, z, y] of way) { const [a, , b] = city(x, 0, z); await w.e.walk(a, b, .7, 12, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 1.6 || Math.abs(q.y - y) > .7) { if (!quiet) w.check(what, false, `on the way to ${x}, ${z}, ${y}: ${JSON.stringify(q)}`); else w.say('   not yet:', what, JSON.stringify(q)); return false; } }
  if (!quiet) w.check(what, true, JSON.stringify(await here(w))); return true;
}
/** (healed before each gang, as somebody is who eats first) */
const beats = async (w, den, men) => { await heals(w); return w.gang(den, await now(w), TURN, { men, pays: false }); };
const STAIR = [[0, -14.7, 8], [0, -13.9, 8], [0, -9.4, 4], [0, -4, 0]], FLOW = [[21.7, 57.6, -.6], [21.7, 51.6, -.6], [19.2, 51.5, 0]], FLOW_2 = [[21.7, 50.4, -.6], [21.7, 44.4, -.6], [19.2, 43.1, 0]], FLOW_3 = [[21.7, 42, -.6], [21.7, 37, 0], [21.7, 32.6, .2]];
export default [
  ['run', 560, async (w) => {
    if (!(await w.arrives('black-streets/stop'))) return; await w.put(city(0, 8.05, -14.7), w.NORTH, 2500);
    if (!(await goes(w, 'past the hatch along the street, and back to it', [[2.4, -14.7, 8], [-2.6, -14.7, 8], [0, -14.7, 8]]))) return;
    await w.p.evaluate(() => { window.same = window.one.game; }); if (!(await goes(w, 'down the stair', STAIR.slice(1)))) return; w.check('without a load', await w.p.evaluate(() => window.same === window.one.game));
    if (!(await goes(w, 'into the main drain', [[3.6, 0, 0], [3.6, 6, 0]])) || !(await beats(w, 'drains.front', 3))) return;
    await goes(w, 'on along the east walkway', [[0, 20, -.6], [3.6, 21.5, 0]]); if (!(await beats(w, 'drains.middle', 3))) return;
    if (!(await goes(w, 'to the sluice and through its door', [[0, 23, -.6], [-3.6, 24, 0], [-3.6, 38, 0], [0, 39, 0], [3.5, 40, 0], [3.5, 43, 0], [3.5, 46.6, 0]]))) return;
    if (!(await beats(w, 'drains.pool', 4))) return; await goes(w, 'round the cistern', [[14.4, 47, 0], [14.4, 58.5, 0], [17.4, 58.5, 0]]);
    // (from niche to niche between two waters: whoever comes too late is washed down, and tries again)
    for (const [what, way] of [['from the cistern to the first niche', FLOW], ['to the third niche', FLOW_2], ['over the sill, up to his hall', FLOW_3]]) {
      let there = false; for (let i = 0; i < 4 && !there; i++) { if (i) await w.wait(2500); there = await goes(w, what, way, true); } if (!w.check(`${what}, between two waters`, there, JSON.stringify(await here(w)))) return;
    }
    if (!(await beats(w, 'drains.chief', 1))) return; w.say('   it says:', await w.words());
    await w.wait(5000); if (!(await goes(w, 'through his gate', [[23, 16, -.6], [15.6, 14.4, -.6], [13, 12.1, .2], [10.4, 12.1, 0], [8.5, 12, 0]]))) return;
    await w.find(await now(w), TURN + Math.PI, "crew's chest"); if (!(await goes(w, 'by the short way to the foot of the stair', [[8.5, 11, 0], [8.5, 0, 0], [6.5, -1.4, 0], [3, -1.4, 0], [0, -3.5, 0]]))) return;
    await goes(w, 'and up into the street', [[0, -9.4, 4], [0, -13.9, 8], [0, -14.7, 8]]);
  }],
  ['find', 60, async (w) => { await w.arrives('black-streets/stop'); await w.find(city(7.2, -.25, 27.5), TURN + Math.PI / 2, 'thing in the side mouth'); }],
];

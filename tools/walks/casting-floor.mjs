// The casting floor by keys, for somebody of level 11: from the slag road between the pillars and round by the beds to the bench; over the running iron; the crew; the moulding boxes; the three hidden things; back out.
import { whole } from './by-a-slow-hand.mjs';
export const save = 'after-mission-6', as = { level: 11, coins: 600 };
/** it is shut still: its card, and the way in from the slag road */
export const sets = [
  ['src/districts/casting-floor/card.ts', 'STANDS = false', 'STANDS = true'],
  ['src/districts/slag-road/card.ts', "high: 3.6, over: 6, to: 'foundry-homes' }", "high: 3.6, over: 6, to: 'foundry-homes' }, { at: { x: -121.6, y: Y, z: 72 }, facing: Math.PI, wide: 4.6, high: 3.4, to: 'casting-floor' }"],
];
const Y = 64.1, CREW = 'casting-floor.crew', RAD = Math.PI / 180;
const here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2) }; }), heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
async function goes(w, what, way) { for (const [x, z, near = .8] of way) { await heals(w); await w.e.walk(x, z, near, 22, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 2 || Math.abs(q.y - 64) > .5) return w.check(what, false, `on the way to ${x}, ${z}: ${JSON.stringify(q)}`); } return w.check(what, true, JSON.stringify(await here(w))); }
export default [
  ['in', 120, async (w) => { if (!(await w.arrives('foundry-homes/stop'))) return; await w.put([-128, Y, 76.8], Math.PI / 2, 2500); await goes(w, 'from the slag road in between the pillars', [[-121.8, 76.4], [-121.8, 70], [-122.2, 67.3]]); }],
  ['round', 120, async (w) => { await goes(w, 'round by the beds to the bench', [[-128.6, 67.1], [-133.2, 67.3], [-133.2, 56]]); await goes(w, 'and back over the sand with the running iron', [[-133.2, 61.6], [-128.7, 61.6], [-122.4, 62], [-115.8, 61.7], [-111.6, 61.6], [-115.8, 65.4], [-121.8, 68.4]]); }],
  ['crew', 150, async (w) => { await whole(w, 11); await w.put([-122.2, Y, 70.2], Math.PI, 4000); await w.gang(CREW, [-122.2, Y, 65.4], Math.PI, { men: 3, most: 110 }); }],
  ['boxes', 170, async (w) => {
    await whole(w, 11); await w.put([-133.3, Y, 66.6], -Math.PI * .7, 1200);
    for (const [x, z] of [[-134.95, 64.7], [-135.15, 62.9], [-135.1, 60.9]]) for (let i = 0; i < 4; i++) { const q = await here(w), far = Math.hypot(x - q.x, z - q.z); if (far < .7) break; await w.p.evaluate((f) => { window.one.game.cam.yaw = f + Math.PI; }, Math.atan2(x - q.x, z - q.z)); await w.p.keyboard.down('KeyW'); await w.key('Space', 60); await w.wait(Math.min(420, 130 * far)); await w.p.keyboard.up('KeyW'); await w.wait(700); w.say('   ', JSON.stringify(await here(w))); }
    const v = await w.is(); w.check('he gets up on the boxes by jumping', v.y > 65.7, w.text(v));
    await w.find([-135.1, Y + 2.8, 60.9], Math.PI / 2, 'iron chest on the topmost box'); for (const [what, x, z, turn] of [['bundle behind the second furnace', -111, 51.4, -40], ['satchel behind the first', -130.9, 50.2, 40]]) await w.find([x, Y, z], turn * RAD, what);
  }],
  ['out', 90, async (w) => { await whole(w, 11); await w.put([-122, Y, 68.6], 0, 1500); await goes(w, 'and out again to the slag road', [[-121.8, 72], [-121.8, 76.4]]); }],
  ['again', 90, async (w) => { await w.put([-122.2, Y, 70], Math.PI, 1500); await w.again('on the casting floor'); }],
];

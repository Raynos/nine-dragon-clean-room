// The scrap yard by keys, for somebody of level 11: in through the tower's western foot, round the hill both ways and out to the east and back; the hill, block by block; the chest on top and down again without
// harm; the city's stair to the first gallery; the dogs and their keeper; the page opened again there.
import { whole } from './by-a-slow-hand.mjs';
export const save = 'after-mission-6', as = { level: 11, coins: 600 };
/** it is shut still: its card, and the way in from the slag road */
export const sets = [
  ['src/districts/scrap-yard/card.ts', 'STANDS = false', 'STANDS = true'],
  ['src/districts/slag-road/card.ts', "high: 3.6, over: 6, to: 'foundry-homes' }", "high: 3.6, over: 6, to: 'foundry-homes' }, { at: { x: -146.1, y: Y, z: 95.8 }, facing: 37 * Math.PI / 180, wide: 5, high: 3.6, to: 'scrap-yard' }"],
];
const Y = 64.28, DOGS = 'scrap-yard.dogs', RAD = Math.PI / 180, HILL = { x: -126, z: 121.5 };
/** the blocks (src/districts/scrap-yard/where.ts) */ const STEPS = (() => { let a = -62; return Array.from({ length: 11 }, (_, k) => { const r = 6.7 - 4 * k / 10, q = a * RAD; a += 2.3 / r / RAD; return { x: HILL.x + Math.sin(q) * r, z: HILL.z + Math.cos(q) * r, top: .9 * (k + 1) }; }); })();
const here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2) }; }), heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
async function goes(w, what, way, y = 64.1) { for (const [x, z, near = .8, up = y] of way) { await heals(w); await w.e.walk(x, z, near, 22, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 2 || Math.abs(q.y - up) > 1) return w.check(what, false, `on the way to ${x}, ${z}: ${JSON.stringify(q)}`); } return w.check(what, true, JSON.stringify(await here(w))); }
const EASTERN = [[-139.4, 105.6], [-130, 112], [-118, 112.2], [-117, 116], [-116.7, 124], [-119.6, 127.9], [-121.8, 133.2]], WESTERN = [[-124, 133.4], [-133, 131.2], [-136.4, 124], [-136.6, 114], [-139.4, 105.6]];
/** one leap to there, as often as it takes */ async function leaps(w, x, z, up) { for (let i = 0; i < 5; i++) { const q = await here(w), far = Math.hypot(x - q.x, z - q.z); if (far < .75 && q.y > up - .3) return true; await w.p.evaluate((f) => { window.one.game.cam.yaw = f + Math.PI; }, Math.atan2(x - q.x, z - q.z)); await w.p.keyboard.down('KeyW'); if (q.y < up - .3) await w.key('Space', 60); await w.wait(Math.min(430, 130 * far)); await w.p.keyboard.up('KeyW'); await w.wait(600); } const q = await here(w); return q.y > up - .3; }
export default [
  ['in', 150, async (w) => { if (!(await w.arrives('foundry-homes/stop'))) return; await w.put([-148.4, 64.1, 91], 40 * RAD, 2500); await goes(w, 'from the slag road in through the foot of the tower', [[-146, 96], [-143.6, 99.6], [-139.4, 105.6]]); }],
  ['round', 150, async (w) => { await goes(w, 'round the hill by the tram and the press', EASTERN); await goes(w, 'and back by the kennels', WESTERN); }],
  ['dogs', 150, async (w) => { await whole(w, 11); await w.put([-138, Y, 109.6], 0, 4000); await w.gang(DOGS, [-137, Y, 114.4], 0, { men: 3, most: 110 }); }],
  ['hill', 200, async (w) => {
    await whole(w, 11); await w.put([-133.4, Y, 127.4], 130 * RAD, 1200); let up = 0; for (const [i, q] of STEPS.entries()) { await heals(w); if (!(await leaps(w, q.x, q.z, Y + q.top))) { w.say(`    not up on block ${i + 1}: ${JSON.stringify(await here(w))}`); break; } up = i + 1; }
    w.check('he gets up the hill by jumping, block by block', up === STEPS.length, `${up} of ${STEPS.length}`); const top = await leaps(w, HILL.x, HILL.z, Y + 10); w.check('and stands on top', top, JSON.stringify(await here(w)));
    await w.find([HILL.x - .5, Y + 10, HILL.z - .4], 120 * RAD, 'iron chest on top of the hill'); await leaps(w, HILL.x, HILL.z, Y + 10);
    await w.wait(31_000); const q = await here(w); w.check('and nothing pushes him off while the claw comes and goes', q.y > Y + 9.5, JSON.stringify(q)); await w.find([-111.6, Y, 130.6], -Math.PI / 2, 'bundle behind the press');
  }],
  ['stair', 150, async (w) => { await whole(w, 11); await w.put([-114.8, Y, 133.4], 40 * RAD, 1500); await goes(w, 'up the stair to the first gallery', [[-112.6, 135.5, .7, 64.2], [-116.5, 138.4, .8, 66.6], [-121.1, 140.3, .8, 69.1], [-126, 140.9, .8, 71.7], [-130.9, 140.3, .8, 74.3], [-135.5, 138.4, .8, 76.9], [-139.4, 135.4, .8, 79.4], [-142.5, 131.5, .8, 82], [-146.8, 131.7, .8, 82], [-148.6, 122, .8, 82], [-147.6, 113.6, .8, 82]]); await w.find([-146.9, 82.05, 112.3], 65 * RAD, 'suitcase on the gallery'); }],
  ['east', 90, async (w) => { await whole(w, 11); await w.put([-114.8, Y, 133.4], 30 * RAD, 1500); await goes(w, 'out through the tower\'s eastern foot, and in again', [[-111.6, 139.8], [-107.4, 146.2], [-111.6, 139.8], [-114.8, 133.4]]); }],
  ['again', 90, async (w) => { await w.put([-141.6, Y, 102.4], 40 * RAD, 1500); await w.again('in the scrap yard'); }],
];

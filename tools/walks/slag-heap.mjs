// The slag heap by keys, for somebody of level 11: from the workers' square through the iron gate, past the heap and through the gap to the Stoker's fire; both gangs, the bales, the three hidden
// things, the Stoker himself with all else beaten or not, up to three goes; back out through the gate, and the page opened again there.
import { bout, whole } from './by-a-slow-hand.mjs';
export const save = 'after-mission-6', as = { level: 11, coins: 600 }, brings = ['tests/foes/ledger.ts', 'src/combat/balance.ts'];

const Y = 64.1, PICKERS = 'slag-heap.pickers', GUARDS = 'slag-heap.guards', RAD = Math.PI / 180;
const here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2) }; });
async function goes(w, what, way) { for (const [x, z, near = .9] of way) { await w.e.walk(x, z, near, 22, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 2.4 || Math.abs(q.y - 64) > .8) return w.check(what, false, `on the way to ${x}, ${z}: ${JSON.stringify(q)}`); } return w.check(what, true, JSON.stringify(await here(w))); }
export default [
  ['in', 120, async (w) => { if (!(await w.arrives('foundry-homes/stop'))) return; await w.put([-132, Y, 164.8], Math.PI / 2, 1500); await goes(w, 'the bars go up for him, and he comes in', [[-129, 165, .7], [-124, 165.6]]); }],
  ['pickers', 150, async (w) => { await whole(w, 11); /* (as he comes in: a moment to be given the contract) */ await w.put([-124.8, Y, 168.6], Math.PI / 2, 4000); await w.gang(PICKERS, [-121.4, Y, 162.6], 115 * RAD, { men: 3, most: 110 }); }],
  ['guards', 150, async (w) => { await whole(w, 11); await w.gang(GUARDS, [-112.6, Y, 172.6], 0, { men: 3, most: 110 }); }],
  ['through', 90, async (w) => { await w.put([-118, Y, 164.6], .5, 800); await goes(w, 'past the heap and through the gap to the back yard', [[-115.4, 168.4], [-112.6, 173], [-112.4, 181], [-113.6, 182.6]]); }],
  ['stoker', 620, async (w) => { await whole(w, 11); await bout('The Stoker', 'stoker', 'foundry-homes/stop', { place: 'slag-heap' })(w); }],
  ['bales', 170, async (w) => {
    // (they are back by now, and while they are after him nothing opens)
    await whole(w, 11); await w.gang(PICKERS, [-121.4, Y, 162.6], 115 * RAD, { most: 110 }); await w.put([-121, Y, 157.8], -Math.PI / 2, 1200);
    for (const [x, z] of [[-122.9, 158], [-124.6, 158.2], [-124.8, 160.4]]) for (let i = 0; i < 4; i++) { const q = await here(w), far = Math.hypot(x - q.x, z - q.z); if (far < .75) break; await w.p.evaluate((f) => { window.one.game.cam.yaw = f + Math.PI; }, Math.atan2(x - q.x, z - q.z)); await w.p.keyboard.down('KeyW'); await w.key('Space', 60); await w.wait(Math.min(420, 130 * far)); await w.p.keyboard.up('KeyW'); await w.wait(700); w.say('   ', JSON.stringify(await here(w))); }
    const v = await w.is(); w.check('he gets up on the bales by jumping', v.y > 65.5, w.text(v));
    await w.find([-124.8, Y + 2.8, 160.4], Math.PI / 2, 'iron chest on the topmost bale'); for (const [what, x, z, turn] of [['bundle behind the heap', -101.2, 166.8, -90], ['satchel by the furnace', -124.6, 197, 120]]) await w.find([x, Y, z], turn * RAD, what);
  }],
  ['out', 90, async (w) => { await w.put([-123, Y, 165.4], -Math.PI / 2, 1500); await goes(w, 'and out again through the gate', [[-129, 165, .7], [-132, 164.6]]); }],
  ['again', 90, async (w) => { await w.put([-125.2, Y, 169.4], Math.PI / 2, 1500); await w.again('at the slag heap'); }],
];

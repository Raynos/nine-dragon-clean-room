// From Rope Street down to the Foundry, by keys: the public stair to the roof over the arches (70 m), across it, the same stair on down to the valley (46 m), along the lane at its foot and through
// the gate into the yard under the freight deck; and all the way back. Then the two gangs, the counters, and the bowl of soup. The stair's corners come out of its own data.
import { readFileSync } from 'node:fs';
export const opens = ['the-arches', 'foundry-stair'];
const ROOF = 110.1, LOW = 64.1, heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
const go = async (w, what, way, tall = 1.2) => {
  for (const [i, [x, y, z, near = .8]] of way.entries()) { await heals(w); await w.e.walk(x, z, near, 16, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .8 || Math.abs(v.y - y) > tall) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${[x, y, z].map((n) => n.toFixed(1))}; is ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
};
/** each flight from its head to its foot, a step before and after it */
const down = (part) => JSON.parse(readFileSync(new URL(`../../src/districts/${part}/stair.json`, import.meta.url), 'utf8')).beams.filter((b) => Math.abs(b[7] - 2.55) < .02 && Math.abs(b[4] - b[1]) > 1.5)
  .map(([a, b, c, d, e, f]) => (b > e ? [a, b, c, d, e, f] : [d, e, f, a, b, c])).sort((p, q) => q[1] - p[1]).flatMap(([a, b, c, d, e, f]) => { const l = Math.hypot(d - a, f - c), x = (d - a) / l, z = (f - c) / l; return [[a - x, b + .2, c - z, .6], [d + x, e + .2, f + z, .6]]; });
const back = (way) => [...way].reverse();
const ALL = down('the-arches'), FIRST = [[-203, 180.1, 184.4], ...ALL.slice(0, -2), [-194.6, ROOF, 188]], ROOFS = [[-194.4, ROOF, 191], [-197.4, ROOF, 197], [-199.4, ROOF, 206], [-197, ROOF, 215]], LAST = [[-195.4, ROOF, 191], ...ALL.slice(-2), ...down('foundry-stair'), [-192.4, LOW, 188]];
const LANE = [[-187.2, LOW, 189], [-186.7, LOW, 200], [-186.2, LOW, 209], [-179, LOW, 214.6], [-172.4, LOW, 218], [-170, LOW, 221.4, .6], [-166, 64, 221.6, .6], [-160.6, 64, 226]];
const gang = async (w, id, at, facing) => { await w.put(at, facing, 2500); await w.until((q) => q.men, 60, id); await w.gang(id, at, facing, { pays: false }); };
const use = async (w, what) => { const v = await w.is(); w.check(what, !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(1800); } };
let open = false; const opened = async (w) => { open ||= await w.arrives('west-market/stop'); return open; };
export default [
  ['arches', 400, async (w) => { if (!(await opened(w))) return; await w.put([-201.6, 180.15, 184], -Math.PI / 2, 3500); if (await go(w, 'from Rope Street down to the roof over the arches', FIRST, 2) && await go(w, 'over the roof', ROOFS)) { await go(w, 'and back over it', back(ROOFS)); await go(w, 'and up again to Rope Street', back(FIRST), 2); } }],
  ['stair', 400, async (w) => { if (!(await opened(w))) return; await w.put([-194.4, ROOF + .05, 189], -Math.PI / 2, 3500); if (await go(w, 'from the roof down to the valley', LAST, 2) && await go(w, 'along the lane and through the gate into the yard', LANE)) { await go(w, 'back through the gate and up the lane', back(LANE)); await go(w, 'and up again to the roof', back(LAST), 2); } }],
  ['gangs', 300, async (w) => { if (!(await opened(w))) return; await gang(w, 'the-arches.copper', [-198, ROOF + .05, 206], 0); await gang(w, 'foundry-stair.toll', [-186.2, LOW + .05, 210], Math.PI / 2); }],
  ['work', 300, async (w) => {
    if (!(await opened(w))) return; await w.put([-201.4, ROOF + .05, 200.6], -Math.PI / 2, 3000); await w.e.walk(-202.4, 200.6, .4, 6, { flat: true }); await use(w, 'the noodle counter on the roof has something to sell');
    await w.put([-186.6, LOW + .05, 200], -Math.PI / 2, 3000); await w.e.walk(-187.8, 200, .4, 6, { flat: true }); await use(w, 'and the skewers at the foot of the stair');
  }],
];

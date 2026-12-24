// The pot line by keys, for somebody of level 11: from the slag road's steps over the workshops' edge down to the rails, along them to the slag heap and back; through the lane behind the houses; the toll
// crew with its contract; a ride on the last car both ways, and from its chest the leap onto the sand box; he stands on the rails before the train, and it waits; what is hidden; the page opened again.
import { goes } from './round-hall.mjs';
export const opens = ['pot-line'], save = 'after-mission-6', as = { level: 11, coins: 600 };

const Y = 64.05, RAD = Math.PI / 180, CREW = 'pot-line.crew', at = (deg, r, y = Y, near) => [-126 + r * Math.cos(deg * RAD), y, 122 + r * Math.sin(deg * RAD), ...(near ? [near] : [])];
const OVER = [[-99.6, 64.2, 74, .5], [-95.4, 65, 73.2], [-93.4, 65, 77], [-92.6, 65, 84], [-92.9, 65, 87.4, .5], [-96.4, Y, 88.6]], LINE = [at(-48, 43.4), ...[-42, -36, -30, -24, -18, -12, -6, 0, 6, 12, 18, 24, 30, 36, 42, 48, 54].map((d) => at(d, 39.1))], HEAP = [at(58, 39.1), [-107.4, Y, 158.4]];
const LANE = [[-147.4, 64, 80], [-139.4, Y, 80], [-124, Y, 80], [-107, Y, 79.9], [-101.4, Y, 80.2], [-98.2, Y, 82], [-97.7, Y, 86.4], [-96.4, Y, 88.6]], back = (way) => [...way].reverse();
/** the train: where its cars are, at which end it stands (null: on its way), how fast it goes, and whether he is on it */
const train = (w) => w.p.evaluate(() => { const r = window.one.game.rides.rides.find((q) => q.spec.id === 'pot-line'); return r && { at: r.at, v: +r.v.toFixed(2), aboard: r.aboard, cars: r.cars.map(({ pose: { x, y, z } }) => ({ x, y, z })) }; });
const till = async (w, ok, secs) => { const end = Date.now() + secs * 1000; let t = await train(w); while (!(t && ok(t)) && Date.now() < end) { await w.wait(100); t = await train(w); } return t; }, here = async (w) => { const { x, y, z } = await w.is(); return { x, y, z }; };
/** he waits beside the last car's place at that end, at `deg`, where its floor is free, and steps on when it has just come */
async function boards(w, end, deg) {
  await w.put(at(deg, 39.2), (90 - deg) * RAD, 1500); await till(w, (t) => t.at === null, 40); const t = await till(w, (q) => q.at === end, 90); if (!w.check(`the train comes to the ${end ? 'heap' : 'workshops'} by itself`, t?.at === end, JSON.stringify(t))) return false;
  const [x, , z] = at(deg, 40.9); await w.e.walk(x, z, .35, 5, { flat: true }); await w.wait(500); const n = await train(w), h = await here(w); return w.check('he steps onto its last car', n.aboard === 3 && h.y > Y + .3, `${JSON.stringify(h)}, aboard ${n.aboard}`);
}
/** who is after him, and from how far */
const after = (w) => w.p.evaluate(() => { const { hero, fight } = window.one.game; return fight.foes.filter((f) => f.alive && f.awake).map((f) => `${f.den} ${f.name} ${Math.hypot(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z).toFixed(1)} m`).join(', '); });
async function rides(w, to) {
  const a = await here(w), end = Date.now() + 70e3; let t = await train(w), v = await w.is(), hp = v.hp; while (t.at !== to && Date.now() < end) { await w.wait(400); t = await train(w); const n = await w.is(); if (n.hp < hp || (n.men && !v.men)) w.say('   ', `on the train: ${w.text(n)}, aboard ${t.aboard}; ${await after(w)}`); hp = n.hp; v = n; }
  const h = await here(w), c = t.cars[3]; return w.check(`it takes him to the ${to ? 'heap' : 'workshops'}`, t.at === to && t.aboard === 3 && Math.hypot(h.x - c.x, h.z - c.z) < 1.4 && Math.hypot(h.x - a.x, h.z - a.z) > 30, `${JSON.stringify(h)}, aboard ${t.aboard}`);
}
export default [
  ['in', 200, async (w) => { if (!(await w.arrives('foundry-homes/stop'))) return; await w.put([-101.6, 64.1, 76.2], Math.PI / 2, 3000); if (!(await goes(w, 'up the steps, over the workshops\' edge and down to the rails', OVER))) return; await goes(w, 'and back up to the slag road', [...back(OVER).slice(1), [-102, 64, 76.2]]); }],
  ['crew', 170, async (w) => { await w.whole?.(); await w.put(at(-20, 39.2), 0, 3000); await w.gang(CREW, at(-12, 39.2), 0, { men: 3, most: 110 }); }],
  ['line', 160, async (w) => { await w.put(at(-48, 43.4), 0, 1500); if (!(await goes(w, 'along the rails to the slag heap', [...LINE, ...HEAP]))) return; await goes(w, 'and back to the steps', back([...LINE, ...HEAP])); }],
  ['lane', 100, async (w) => { await w.put([-147.4, 64.1, 82], Math.PI, 1500); if (!(await goes(w, 'through the lane behind the houses to the rails', LANE))) return; await goes(w, 'and back to the slag road', back(LANE)); }],
  ['ride', 330, async (w) => { if (!(await boards(w, 0, -49.1))) return; if (!(await rides(w, 1))) return; await rides(w, 0); }],
  ['sand', 330, async (w) => {
    if (!(await boards(w, 1, 41.9))) return; const { cars } = await train(w), box = at(40.33, 43.25), up = async (x, z, what, high) => { for (let i = 0; i < 4; i++) { const q = await here(w), far = Math.hypot(x - q.x, z - q.z); if (far < .55 && q.y > high - .3) break; await w.p.evaluate((f) => { window.one.game.cam.yaw = f + Math.PI; }, Math.atan2(x - q.x, z - q.z)); await w.p.keyboard.down('KeyW'); await w.key('Space', 60); await w.wait(Math.min(420, 160 * far + 60)); await w.p.keyboard.up('KeyW'); await w.wait(600); } const v = await here(w); return w.check(what, Math.abs(v.y - high) < .3, JSON.stringify(v)); };
    const c = cars[3], n = at(40.33, 41); if (!(await up(n[0], n[2], 'he leaps onto the chest', Y + 1.32))) return; w.say('   ', JSON.stringify(c)); if (!(await up(box[0], box[2], 'and from there onto the sand box', Y + 2.28))) return; const was = await w.is(); await w.wait(600); await w.key('KeyE'); const v = await w.until((q) => q.coins > was.coins, 6); w.check('the iron chest on it gives something', v.coins > was.coins, `${was.coins} to ${v.coins}`);
  }],
  // (it may come from either end: he stands in the middle of its way until it has stopped before him, and then steps aside)
  ['waits', 200, async (w) => {
    await w.put(at(-24, 39), 0, 1500); await till(w, (t) => t.at === 0, 90); await w.e.walk(...[at(-24, 41)].map(([x, , z]) => [x, z])[0], .35, 5, { flat: true }); await w.wait(700); const a = await here(w); await till(w, (t) => t.at === null && t.v > 1, 30); const t = await till(w, (q) => q.at === null && q.v === 0, 40), b = await here(w), near = Math.min(...t.cars.map((c) => Math.hypot(c.x - b.x, c.z - b.z)));
    w.check('it stops before him and does not push him', t.v === 0 && t.at === null && Math.hypot(a.x - b.x, a.z - b.z) < .05 && near > 1.3 && near < 8, `${near.toFixed(1)} m from him; he was at ${JSON.stringify(a)}, is at ${JSON.stringify(b)}`); await goes(w, 'he steps aside', [at(-24, 38.8, Y, .4)]); const on = await till(w, (q) => q.v > 1.5, 10); w.check('and it goes on', on.v > 1.5, JSON.stringify(on.v));
  }],
  ['finds', 60, async (w) => { await w.find(at(-29.3, 35.8), 119 * RAD, 'satchel behind the cones'); await w.find([-132, Y, 84], Math.PI, 'bundle in the lane'); }],
  ['again', 90, async (w) => { await w.put(at(-36, 39), 0, 1500); await w.again('on the pot line'); }],
];

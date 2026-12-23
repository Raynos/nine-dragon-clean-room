// The first way on foot to Hum Street, by keys: from its travel stop through the small gate at the street's end, down the iron steps, up the public stair and
// along the road to Station Road's northern street, and all of it back; with leaps where one place ends and the next begins.
export const save = 'after-mission-6', as = { level: 6, coins: 100 }, opens = ['hum-stair'];
const STOP = 'hum-street/stop', TOP = [102.2, 250.1, -83.4], FOOT = [70.65, 211.4, -107.6];
const his = (w) => w.p.evaluate(() => { const { pos: { x, y, z } } = window.one.game.hero, r = (n) => +n.toFixed(2); return { x: r(x), y: r(y), z: r(z), in: window.one.visit?.ground?.id ?? null }; });
/** where the enemies' own floor would lead somebody: a point at every bend */
const path = (w, a, b) => w.p.evaluate(([[ax, ay, az], [bx, by, bz]]) => window.one.game.fight.nav.path({ x: ax, y: ay, z: az }, { x: bx, y: by, z: bz })?.map((q) => [q.x, q.y, q.z]) ?? null, [a, b]);
const follows = async (w, a, b, what) => {
  const way = await path(w, a, b); if (!w.check(`there is a way ${what}`, !!way?.length)) return; w.say(`   ${way.length} points`);
  for (const [x, , z] of way) await w.e.walk(x, z, 0.7, 7); await w.e.walk(b[0], b[2], 0.6, 7); const h = await his(w); w.check(`he walks ${what}`, Math.hypot(h.x - b[0], h.z - b[2]) < 1.6 && Math.abs(h.y - b[1]) < 1, JSON.stringify(h));
};
const at = async (w, what, y, x, z, near = 1.2) => { const h = await his(w); return w.check(what, Math.abs(h.y - y) < 0.45 && Math.hypot(h.x - x, h.z - z) < near, JSON.stringify(h)); };

export default [
  ['arrive', 170, async (w) => { if (await w.open('?city=city&clock=10')) await w.arrives(STOP); }],
  ['down', 90, async (w) => {
    await w.put([73.7, 215.2, -119.2], w.SOUTH, 1500); const { men } = await w.is(); w.say('   men who have seen him:', men); await w.e.walk(73.2, -115.75, 0.5, 6); await w.e.walk(70.7, -115.75, 0.35, 5); await at(w, 'through the gate in the rail on to the iron landing', 215, 70.7, -115.75);
    await w.e.walk(70.65, -109.2, 0.5, 7); await w.e.walk(FOOT[0], FOOT[2], 0.6, 5); await at(w, 'down the iron steps to the street below', 211.36, FOOT[0], FOOT[2]);
  }],
  ['up', 170, async (w) => { await w.put(FOOT, w.SOUTH, 1000); await follows(w, FOOT, TOP, 'up the public stair and along the road to Station Road'); }],
  ['back', 170, async (w) => { await w.put(TOP, w.NORTH, 1000); await follows(w, TOP, FOOT, 'back down to the foot of the iron steps'); }],
  ['in', 90, async (w) => {
    await w.put(FOOT, w.NORTH, 800); await w.e.walk(70.65, -109.6, 0.4, 5); await w.e.walk(70.65, -115.3, 0.4, 7); await w.e.walk(70.7, -115.75, 0.35, 4); await w.e.walk(73.6, -115.75, 0.5, 6); await at(w, 'up the iron steps and into Hum Street', 215, 73.6, -115.75);
    await w.wait(2500); const v = await w.is(); w.check('nobody falls on him where he comes out', !v.men, JSON.stringify(v.men)); w.say('   it says:', await w.words());
  }],
  ['leaps', 120, async (w) => { for (const [what, p, dir] of [['the gate, straight on', [74.6, 215.2, -115.75], w.WEST], ['the iron landing to the north', [70.7, 215.2, -115.4], w.NORTH], ['the steps to the west', [70.7, 213.4, -112.2], w.WEST], ['the steps, down along them', [70.65, 215.2, -115.3], w.SOUTH]]) await w.leaps(what, p, dir, 210.8); }],
];

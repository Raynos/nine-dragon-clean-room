// From Goodnight Bridge to the Hanging Village on foot, by somebody who has just begun: from the bridge's stop through the street of homes in the west, along the ropemakers' street, over the
// deck's end and down the stair to the ledge, through the yards and up to the village's stop; and all the way back. And whether the enemies' floors know that way.
export const opens = ['goodnight-bridge', 'goodnight-bridge-west', 'cliff-stair', 'hanging-village'];
const DECK = 337.75, HALF = 331.39, LEDGE = 325.03, back = (way) => [...way].reverse(), q = (x, a = 0, near = .9) => [x, DECK, -61 + a, near];
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
/** by the W key from corner to corner; he is given his life back at each, for it is the way that is asked about and not the fights on it */
const go = async (w, what, way) => {
  for (const [i, [x, y, z, near = .8]] of way.entries()) {
    await heals(w); await w.e.walk(x, z, near, 14, { flat: true }); const v = await w.is();
    if (Math.hypot(v.x - x, v.z - z) > near + .7 || Math.abs(v.y - y) > 1.6 || v.hp <= 0) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}; is ${w.text(v)}`);
  } return w.check(what, true, w.text(await w.is()));
};
const follows = async (w, a, b, what) => { const way = await w.p.evaluate(([[ax, ay, az], [bx, by, bz]]) => window.one.game.fight.nav.path({ x: ax, y: ay, z: az }, { x: bx, y: by, z: bz })?.map((q) => [q.x, q.y, q.z]) ?? null, [a, b]); if (!w.check(`there is a way ${what}`, !!way?.length)) return; await go(w, what, [...way, [...b, .8]]); };
const spotOf = (w, stop) => w.p.evaluate((id) => { const m = window.one.game.marks[id].at; return [m.x, m.y, m.z]; }, stop), says = async (w) => w.say('   the map says', await w.p.evaluate(() => window.one.mmo.area?.name ?? null));
const HOMES = [q(-58, -.5), q(-68), q(-84), q(-100), q(-109)], ROPE = [q(-118), q(-134, -.6), q(-150), q(-166)];
/** over the deck's end, down both flights, out on to the ledge */ const DOWN = [q(-174, -3), [-177.8, DECK, -68.7, .6], [-190.2, HALF, -68.7, .6], [-190.2, HALF, -62.9, .6], [-178.4, LEDGE, -62.9, .6]];
const BRIDGE = 'goodnight-bridge/stop', VILLAGE = 'hanging-village/stop', FOOT = [-178.2, LEDGE + .05, -65], YARDS = [-171.4, LEDGE + .06, -118];
export default [
  ['homes', 280, async (w) => { if (!(await w.arrives(BRIDGE))) return; await w.wait(1500); await go(w, 'under the gate and along the homes', HOMES); await says(w); }],
  ['rope', 280, async (w) => { await go(w, 'under the ropes to the deck\'s end', ROPE); await says(w); }],
  ['down', 280, async (w) => { await go(w, 'down the stair to the ledge', DOWN); await says(w); }],
  ['yards', 280, async (w) => { await go(w, 'to the lamp on the ledge', [FOOT]); await follows(w, FOOT, YARDS, 'through the yards'); await follows(w, YARDS, await spotOf(w, VILLAGE), 'up to the village\'s stop'); await says(w); }],
  ['back', 280, async (w) => { await follows(w, await spotOf(w, VILLAGE), YARDS, 'down to the yards'); await follows(w, YARDS, FOOT, 'back to the ledge'); await go(w, 'up the stair', back(DOWN)); await go(w, 'under the ropes', back(ROPE)); await go(w, 'and home', back(HOMES)); }],
  ['nav', 120, async (w) => { await w.put([-166, DECK + .1, -61], 0, 2500); for (const [what, a, b] of [['from the street to the ledge', [-160, DECK + .05, -61], FOOT], ['and up again', FOOT, [-160, DECK + .05, -61]], ['into the yard', [-150, DECK + .05, -61], [-144.6, DECK + .05, -53.6]]]) { const n = await w.p.evaluate(([[ax, ay, az], [bx, by, bz]]) => window.one.game.fight.nav.path({ x: ax, y: ay, z: az }, { x: bx, y: by, z: bz })?.length ?? 0, [a, b]); w.check(`the floors know the way ${what}`, n > 0, `${n} corners`); } }],
  ['again', 200, async (w) => { await w.put([-120, DECK + .1, -61], 0, 2000); await w.again('the ropemakers\' street'); await w.put([-190.2, HALF + .1, -66], 0, 2000); await w.again('the middle landing'); }],
];

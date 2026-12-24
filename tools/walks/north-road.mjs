// The north road (W16) by keys, for somebody of level 3: from Kitchen Line along the western cliff, over the dam past the valve house, along the eastern cliff to the public stair at Station Road,
// and the whole way back; the men who take a spoonful of every bowl, and their contract, and once he loses to them; the bowl for Auntie Bik; soup on the dam; and the railing, both low walls and the two openings to the stairs in the gorge.

export const save = 'after-mission-6', as = { level: 3, coins: 600 }, opens = ['north-road', 'north-dam', 'north-road-east'];
const Y = 250.12, GANG = 'north-dam.toll', back = (way) => [...way].reverse();
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
const WEST = [[-133, -63.6], [-124.3, -70.9], [-111.5, -83.3], [-101.7, -97.8], [-100.4, -113.6], [-106.3, -129.5], [-110.6, -149.6], [-106.7, -169.6], [-100.5, -189], [-100.6, -204]];
const DAM = [[-94, -214.6], [-80.8, -221.1], [-64.1, -227.8], [-46.7, -233], [-28.8, -236.4], [-14, -236.2], [-9, -234.6], [6, -234.4], [11, -236.6], [25.8, -234.9], [43.5, -230.6], [60.5, -224.7], [76.9, -217.3], [86, -210.4]];
const EAST = [[87.7, -203], [87.5, -189], [89.8, -176.8], [97.2, -160.9], [97.9, -144.7], [92.7, -128.5], [87.8, -115.5], [87.9, -106]];
const go = async (w, what, way) => {
  for (const [i, [x, z]] of way.entries()) { await heals(w); await w.e.walk(x, z, 1.2, 22, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > 2.2 || Math.abs(v.y - Y) > 1.1) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x}, ${z}; is ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
};
/** What stands there holds him who walks against it for three seconds: he is still at that height, and no more than `far` metres from where he set out (the edge is 4 to 5 m away, and a gate that let him through once passed by its height alone) */
const holds = async (w, what, x, z, yaw, far = 5) => { await w.put([x, Y + .05, z], yaw, 1000); await w.p.keyboard.down('KeyW'); await w.wait(3000); await w.p.keyboard.up('KeyW'); const v = await w.is(), went = Math.hypot(v.x - x, v.z - z); w.check(`${what} holds him who walks`, Math.abs(v.y - Y) < .5 && went < far, `${went.toFixed(1)} m on, ${w.text(v)}`); };
/** through an opening he gets, and finds ground at that height behind it */
const passes = async (w, what, x, z, yaw) => { await w.put([x, Y + .05, z], yaw, 1000); await w.p.keyboard.down('KeyW'); await w.wait(1400); await w.p.keyboard.up('KeyW'); await w.wait(700); const v = await w.is(), went = Math.hypot(v.x - x, v.z - z); w.check(`${what} lets him through onto firm ground`, Math.abs(v.y - Y) < .5 && went > 4, `${went.toFixed(1)} m on, ${w.text(v)}`); };
const paid = (w) => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0);
const use = async (w, what) => { const v = await w.until((q) => q.use, 6); w.check(what, !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(1800); w.say('   it says:', (await w.words(500)).slice(-200)); } };

export default [
  ['there', 420, async (w) => { if (!(await w.arrives('north-dam/stop'))) return; await w.put([-137, Y + .05, -59.4], w.NORTH, 1500); await go(w, 'from Kitchen Line along the western cliff', WEST); await go(w, 'over the dam, through the gang and past the valve house', DAM); await go(w, 'along the eastern cliff to the public stair', EAST); }],
  ['back', 420, async (w) => { await w.arrives('north-dam/stop'); await w.put([87.9, Y + .05, -104], w.NORTH, 1500); await go(w, 'from the public stair to the dam', back(EAST)); await go(w, 'back over the dam', back(DAM)); await go(w, 'and back to Kitchen Line', [...back(WEST), [-137.4, -59.2]]); }],
  ['gang', 220, async (w) => {
    await w.arrives('north-dam/stop'); await w.put([-34, Y + .05, -235.6], w.WEST, 1500); const had = await paid(w);
    for (let i = 0; i < 3 && (await paid(w)) === had; i++) { await w.until((q) => q.men, 70, GANG); if (!(await w.gang(GANG, [-42, Y + .05, -234], w.WEST, { pays: false }))) return; await w.wait(3000); }
    w.check('the contract is paid', (await paid(w)) > had, w.text(await w.is()));
  }],
  // he stands still among them until they have beaten him: then he gets up on the dam, outside their ground, and when he comes back others stand there in their place, whole (src/zone/grounds.ts, `felled`)
  ['lost', 260, async (w) => {
    const men = () => w.p.evaluate((id) => window.one.game.fight.dens.of(id).filter((f) => f.alive && !f.yielded).map((f) => Math.round(100 * f.hp / f.maxHp)), GANG);
    await w.arrives('north-dam/stop'); await w.put([-34, Y + .05, -235.6], w.WEST, 1500); await w.until((q) => q.men, 70, GANG); const stood = await men(); if (!w.check('they stand there', stood.length > 0, JSON.stringify(stood))) return;
    await w.put([-54, Y + .05, -231], w.WEST, 500); const t = Date.now(), down = await w.until((q) => q.hp <= 0, 120); if (!w.check('they beat him who only stands there', down.hp <= 0, `after ${((Date.now() - t) / 1000).toFixed(0)} s, ${w.text(down)}`)) return; w.say('   it says:', (await w.words(500)).slice(-260));
    const up = await w.until((q) => q.hp > 0 && q.st === 'move', 60); await w.wait(4000); const q = await w.is(); w.check('he gets up on the north road, outside their ground', up.hp > 0 && q.hp > 0 && Math.abs(q.y - Y) < 1 && Math.hypot(q.x + 56, q.z + 230.4) > 14, w.text(q));
    await w.wait(6000); const calm = await w.is(); w.check('and nobody has come after him', calm.hp >= q.hp, w.text(calm)); await go(w, 'on his own feet he goes back to them', [[-28.8, -236.4], [-38, -234.9]]); await w.until((v) => v.men, 40, GANG); const again = await men(); w.check('others stand there in their place, and whole', again.length > 1 && again.every((n) => n > 95), JSON.stringify(again));
  }],
  ['errand', 200, async (w) => {
    const had = await paid(w); await w.put([-107.6, Y + .05, -133], w.WEST, 1500); await w.e.walk(-109.6, -132.5, .6, 12, { flat: true }); await use(w, 'the bowl is to be had'); await go(w, 'with it back along the road', back(WEST.slice(2, 6))); await w.e.walk(-125.4, -72, .6, 12, { flat: true }); await use(w, 'and Auntie Bik takes it'); w.check('that one is paid', (await paid(w)) > had);
  }],
  ['soup', 90, async (w) => { await w.counter([24.7, Y + .05, -237.5], w.NORTH, 'warm soup on the dam'); await w.counter([-111.7, Y + .05, -85.4], -2.3, 'hot soup on the road'); }],
  ['edges', 160, async (w) => { await w.arrives('north-dam/stop'); await holds(w, 'the railing over the gorge', -101.4, -110, w.EAST); await holds(w, 'the low wall over the sea', 20, -236.2, w.NORTH); await holds(w, 'the low wall over the city', -60, -229.2, w.SOUTH, 6.5); await passes(w, 'the opening to the stairs in the gorge', -99.4, -182.5, w.EAST); await passes(w, 'the opening to the gold street', -102.4, -182.5, w.WEST); }],
];

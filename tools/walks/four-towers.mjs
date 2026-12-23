// The Four Towers, for somebody of level 18: he comes by the travel stop, runs and leaps at every stretch of the railing over the gorge, at the gates and at the ballroom's
// glass, and walks from the head of Station Road's stair over the terrace to the stop and back down, and over the high bridge to the White Wards and back. In the lane he eats, and beats the three at dice; on the road the guards.
export const save = 'after-mission-6', as = { level: 18, coins: 600 }, opens = ['east-bridge'], brings = ['src/districts/four-towers/shapes.ts', 'src/districts/east-bridge/plan.ts'];
const Y = 330.1, ROCK = 330.03;
/** a place on the terrace: along it from the stair to the road, and across it to the north (plan.ts, onTerrace) */
const on = (a, b) => { const t = 8.28 * Math.PI / 180; return [121.63 + Math.cos(t) * a - Math.sin(t) * b, -103.31 - Math.sin(t) * a - Math.cos(t) * b]; };
const well = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
/** He sprints from `at` and leaps three times. How far he moved, how far beyond the line through `r` he got, and how deep he fell */
async function run(w, at, facing, r = null) {
  await w.put(at, facing, 700); let low = Infinity, far = 0, over = -9, v = {}; await w.p.keyboard.down('KeyW'); await w.p.keyboard.down('ShiftLeft'); await w.wait(170);
  for (let i = 0; i < 19; i++) { if (i % 4 === 0 && i < 12) await w.key('Space', 60); await w.wait(90); v = await w.is(); low = Math.min(low, v.y); far = Math.max(far, Math.hypot(v.x - at[0], v.z - at[2])); /* (beside its end he is on the road again, where the railing turns round the hedge) */ if (r && Math.abs((v.x - r.mx) * r.oz - (v.z - r.mz) * r.ox) < r.half) over = Math.max(over, (v.x - r.x) * r.ox + (v.z - r.z) * r.oz); }
  await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('ShiftLeft'); await w.wait(300); return { low, far, over, v: await w.is() };
}
const go = async (w, what, way) => { for (const [i, [x, z, near = .7]] of way.entries()) { await w.e.walk(x, z, near, 12, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .7 || v.hp <= 0) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x.toFixed(1)}, ${z.toFixed(1)}; is ${w.text(v)}`); } return w.check(what, true, w.text(await w.is())); };
/** a place every `step` m along whatever holds him, each with the way out over it */
const places = (all, step) => all.flatMap((e) => { const yaw = 2 * Math.atan2(e.rot.y, e.rot.w), n = Math.max(1, Math.round(e.hx * 2 / step)); return Array.from({ length: n }, (_, k) => { const q = ((k + .5) / n * 2 - 1) * e.hx; return { mx: e.x, mz: e.z, half: e.hx, x: e.x + Math.cos(yaw) * q, z: e.z - Math.sin(yaw) * q, foot: e.y - e.hy - 1.05, ox: Math.sin(yaw) * e.edge, oz: Math.cos(yaw) * e.edge }; }); });
async function leaps(w, list) {
  w.check('there are stretches to leap at', list.length > 20, `${list.length}`); let held = 0;
  for (const r of list) { const { low, far, over } = await run(w, [r.x - r.ox * 1.9, r.foot, r.z - r.oz * 1.9], Math.atan2(r.ox, r.oz), r), ok = far > .5 && over < .6 && low > r.foot - 1.5; if (ok) held++; else w.check(`the railing at ${r.x.toFixed(1)}, ${r.z.toFixed(1)} holds him`, false, `he moved ${far.toFixed(1)} m, came ${over.toFixed(2)} m beyond it, and as low as ${low.toFixed(1)}`); }
  w.check('all of them hold him', held === list.length, `${held} of ${list.length}`);
}
const area = (w) => w.p.evaluate(() => window.one.mmo?.area?.name ?? null);

export default [
  ['arrive', 150, (w) => w.arrives('four-towers/stop')],
  // every 8 m of every railing over the drop; a leap in which he never moved proves nothing
  ['rails', 200, async (w) => {
    await leaps(w, places(await w.p.evaluate(async (at) => (await import(at)).edges().map((e) => ({ ...e })), w.brings[brings[0]]), 8));
  }],
  // some of the places where he got over before there were edges, and the ends of what is dressed
  ['ends', 110, async (w) => {
    for (const [what, x, y, z, tx, tz] of [['south gate', 135.6, Y, -99, 136.6, -80], ['lifts gate', 152.5, Y, -105, 172, -105], ['court corner', 153.6, Y, -97.6, 168, -84], ['north end', 133.4, Y, -228.5, 133.4, -245], ['the gorge, north', 130.6, Y, -205, 116, -205], ['the gorge, basin', 131, Y, -119, 116, -119], ['the gorge, benches', 131, Y, -133.5, 116, -133.5], ['the gorge, far north', 131, Y, -212, 116, -212], ['the ballroom\'s glass', 158, 412.03, -112, 175, -96]]) {
      const { low, far, v } = await run(w, [x, y, z], Math.atan2(tx - x, tz - z)); w.check(`leaps at ${what} end inside`, far > .5 && low > y - 2.5 && Math.abs(v.y - y) < 3.5, `moved ${far.toFixed(1)} m, lowest ${low.toFixed(1)}, ${w.text(v)}`); }
  }],
  ['seam', 90, async (w) => {
    const [x, z] = on(-4.6, 1.4); await w.put([x, 330.05, z], w.EAST, 2500);
    await go(w, 'from the stair\'s head over the terrace to the stop', [on(-.9, 1.34), on(2.2, 1), on(5, 0), on(9.7, 0), [133.4, -141.4, .8]]); w.check('the map says The Four Towers', await area(w) === 'The Four Towers', String(await area(w)));
    await go(w, 'back, and down to the first landing', [on(9.7, 0), on(5, 0), on(2.2, 1), on(-4.6, 1.4), [115, -109.85], [119.8, -110.56, .8]]); const v = await w.is(); w.check('he stands on the landing', v.y < 327.6 && v.y > 325.5, w.text(v)); w.check('the map says Station Road', /^Station Road/.test(await area(w)), String(await area(w)));
  }],
  // through the gap in the hedge, up the steps and along the middle to the clinic's door, and home again
  ['bridge', 170, async (w) => {
    const way = await w.p.evaluate(async (at) => { const { on: along } = await import(at); return [101.6, 99, 96.5, 80, 61.7, 40, 20, 3.5, -1.5, /* (the White Wards begin 1.6 m behind their door) */ -5].map((q) => { const [x, , z] = along(q, 0); return [x, z]; }); }, w.brings[brings[1]]), road = [[133.4, -141.4, .8], [131.6, -150], [131.4, -157.3]]; await w.put([133.4, Y, -141.4], w.NORTH, 2500);
    await go(w, 'from the stop through the gap in the hedge and over the high bridge to the clinic\'s door', [...road, ...way]); w.check('the map says White Wards', /White Wards/.test(await area(w)), String(await area(w)));
    await go(w, 'and back to the stop', [...road, ...way].reverse()); w.check('the map says The Four Towers again', await area(w) === 'The Four Towers', String(await area(w)));
  }],
  ['bridge-rails', 190, async (w) => { await leaps(w, places(await w.p.evaluate(async (at) => (await import(at)).solids().filter((e) => e.edge).map((e) => ({ ...e })), w.brings[brings[1]]), 12)); }],
  ['food', 30, (w) => w.counter([143.4, ROCK, -140.03], w.NORTH, 'kitchen\'s hatch')],
  // she sells what the towers throw away: he buys the first thing on the counter
  ['shop', 45, async (w) => {
    const was = await w.is(); await w.put([147, ROCK, -139.22], w.SOUTH, 1000); const v = await w.until((q) => q.use, 5); if (!w.check('somebody in the lane sells him something', !!v.use, w.text(v))) return;
    await w.key('KeyE'); await w.wait(1500); w.say('   it says:', await w.words()); for (let i = 0; i < 2 && (await w.is()).coins === was.coins; i++) { await w.key('Enter'); await w.wait(1200); }
    const is = await w.is(); w.check('he has bought a thing, and paid for it', is.coins < was.coins, `${was.coins} to ${is.coins}`); await w.key('Escape'); await w.wait(600);
  }],
  ['blades', 110, async (w) => { await well(w); await w.gang('four-towers.blades', [150, ROCK, -138.6], w.EAST, { men: 3 }); }],
  ['guards', 110, async (w) => { await well(w); await w.gang('four-towers.names', [133.4, Y, -159], w.NORTH, { men: 3 }); }],
  // he walks his round while nobody is near; then he and his shield man are beaten
  ['doorman', 130, async (w) => {
    const where = () => w.p.evaluate(() => { const m = (window.one.game.fight.dens?.of?.('four-towers.round') ?? []).find((q) => q.alive); return m?.pos ? [m.pos.x, m.pos.z] : null; });
    await well(w); await w.put([133, Y, -224], w.NORTH, 3000); const from = await where(); let far = 0; for (let i = 0; i < 20; i++) { await w.wait(1000); const to = await where(); if (from && to) far = Math.max(far, Math.hypot(to[0] - from[0], to[1] - from[1])); }
    w.check('the doorman walks his round', far > 6, `${far.toFixed(1)} m in 20 s, first at ${from}`); await w.gang('four-towers.round', [132.6, Y, -178], w.NORTH, { men: 2 });
  }],
  ['finds', 60, async (w) => { const [x, z] = on(4.6, -2.3); await w.find([x, ROCK, z], w.WEST, 'bundle behind the house at the stair'); await w.find([158.9, 412.03, -111.1], w.EAST, 'satchel at the last glass'); }],
  ['again', 90, async (w) => { await w.put([133.4, Y, -141.4], w.WEST, 2200); await w.again('at the stop'); }],
];

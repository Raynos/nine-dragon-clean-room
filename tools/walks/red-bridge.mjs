// From Station Road to the Kite Roofs on foot, by keys, for a player before mission 17: up the open stair to Tower Road, through the small door and behind the carts to the goods lift, out of the
// ballroom, over the red bridge, through the round gate, down the gardeners' stair and along the street to the stop. And all of it back. Then leaps at the bridge's rails and at the gate.
export const save = 'after-mission-6', as = { level: 18, coins: 100 }, reads = [['src/districts/cloud-gardens/states.json', '"m17"', '"m3"']];
const Y = 330.1, ROCK = 330.03, HALL = 412;
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; }), says = (w) => w.p.evaluate(() => window.one.mmo.area?.name ?? null);
const mark = (w, name) => w.p.evaluate((id) => { const { x, y, z } = window.one.game.marks[id].at; return [x, y, z]; }, name);
const go = async (w, what, way, y) => { for (const [i, [x, z, near = .6]] of way.entries()) { await heals(w); await w.e.walk(x, z, near, 14, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .6 || v.hp <= 0) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x.toFixed(1)}, ${z.toFixed(1)}; ${w.text(v)}`); } const v = await w.is(); return w.check(what, Math.abs(v.y - y) < .8, w.text(v)); };
/** he holds the lift's handle until it is upstairs, or down */
const rides = async (w, word, y) => { let asks = null; for (let i = 0; i < 20 && asks !== word; i++) { asks = await w.p.evaluate(() => window.one.playing?.prompt?.text ?? null); await w.wait(250); } if (!w.check(`"${word}" is offered`, asks === word, `${asks}; ${w.text(await w.is())}`)) return false; await w.p.keyboard.down('KeyE'); await w.wait(800); await w.p.keyboard.up('KeyE'); const is = await w.until((q) => Math.abs(q.y - y) < .6, 14); await w.wait(1200); return w.check('and it takes him there', Math.abs(is.y - y) < .6, w.text(is)); };
/** a place on the terrace at the head of Station Road's stair (four-towers/plan.ts, onTerrace) */
const on = (a, b, near) => { const t = 8.28 * Math.PI / 180; return [121.63 + Math.cos(t) * a - Math.sin(t) * b, -103.31 - Math.sin(t) * a - Math.cos(t) * b, near]; };
/** once round the open stair is 6.67 m up */
const ROUND = [[115.2, -107.3, .45], [120.5, -108.1, .45], [120.4, -110.1, .45], [115.2, -109.6, .45], [114, -108.4, .45]], STAIR = [[113.6, -106.8], ...Array.from({ length: 12 }, () => ROUND).flat(), [114.5, -104.3]];
const ROAD = [on(-1.6, 1.4), on(2.2, 1), on(5, 0), on(9.7, 0), [133.4, -128], [133.4, -139.2]], LANE = [[136.9, -139.14, .3], [140, -139.2], [150.4, -139.2], [151.2, -137.9, .3], [159.6, -137.9, .3], [162.2, -139.15, .4]];
const BALL = [[152.6, -128.6], [155, -125.2], [160, -123.8], [166.5, -123.8]], BRIDGE = [[180, -123.8], [203, -123.8], [206.7, -123.8, .4], [208.4, -123.8, .4]];
const GARDEN = [[208.3, -129.8, .5], [203.55, -129.9, .5], [203.55, -140.4, .5], [204.95, -140.3, .5], [204.95, -129.8, .5], [203.55, -130, .5], [203.55, -141.2, .5]], STREET = [[199, -141.2], [187.4, -141.4], [185.4, -140, .45], [178, -140], [174.2, -142]];
const back = (way) => [...way].reverse();
export default [
  ['up', 260, async (w) => {
    await w.open(); await w.put([111, 250.4, -96], w.NORTH, 1500); if (!(await go(w, 'up the open stair from Station Road', STAIR, 330))) return; w.say('   the map says', await says(w));
    if (!(await go(w, 'over the terrace and along Tower Road to the small door', ROAD, Y))) return; if (!(await go(w, 'along the lane and behind the carts into the lift', LANE, ROCK))) return; await rides(w, 'Take the goods lift up', HALL);
  }],
  ['over', 200, async (w) => {
    if (Math.abs((await w.is()).y - HALL) > 2) await w.put([152.6, 412.05, -128.6], w.EAST, 2500); if (!(await go(w, 'round the dancers and out of the glass', BALL, HALL))) return; if (!(await go(w, 'over the red bridge and through the round gate', BRIDGE, HALL))) return; w.say('   the map says', await says(w));
    if (!(await go(w, 'down the gardeners\' stair', GARDEN, 395))) return; const [x, , z] = await mark(w, 'kite-roofs/stop'); await go(w, 'and along the street to the Kite Roofs\' stop', [...STREET, [x, z, 1]], 395); w.say('   the map says', await says(w));
  }],
  ['back', 260, async (w) => {
    if (Math.abs((await w.is()).y - 395) > 2) await w.put([174.2, 395.1, -142], w.NORTH, 2500); if (!(await go(w, 'back to the gardeners\' stair and up it', [...back(STREET), ...back(GARDEN)], HALL))) return; if (!(await go(w, 'out of the round gate and over the bridge into the ballroom', [...back(BRIDGE), ...back(BALL), [149.2, -127.9, .5]], HALL))) return;
    if (!(await rides(w, 'Take the goods lift down', ROCK))) return; if (!(await go(w, 'back along the lane to the road', back(LANE), ROCK))) return; if (!(await go(w, 'and over the terrace', back(ROAD), 330))) return; await go(w, 'down to Station Road', back(STAIR), 250.2); w.say('   the map says', await says(w));
  }],
  ['rails', 60, async (w) => {
    for (const [what, at, facing] of [['the bridge\'s south rail', [185, 412.1, -123.8], w.SOUTH], ['the bridge\'s north rail', [185, 412.1, -123.8], w.NORTH], ['the wall beside the gate, south', [204.6, 412.1, -123.8], w.SOUTH], ['the wall beside the gate, north', [204.6, 412.1, -123.8], w.NORTH], ['the bridge\'s end at the ballroom, south', [168.2, 412.1, -123.8], w.SOUTH], ['the bridge\'s end at the ballroom, north', [168.2, 412.1, -123.8], w.NORTH]]) await w.leaps(what, at, facing, 391.5);
    // (south of the ballroom's end lies a roof three metres under the street: he must get up from it again)
    await w.put([170, 392.5, -105], w.EAST, 1200); let v = await w.is(); w.say('   on the low roof:', w.text(v)); for (let i = 0; i < 6 && v.y < 394.8; i++) { await w.p.keyboard.down('KeyW'); await w.wait(250); await w.key('Space', 60); await w.wait(380); await w.key('Space', 60); await w.wait(1100); await w.p.keyboard.up('KeyW'); v = await w.is(); } w.check('from the low roof he gets up to the street', v.y > 394.8, w.text(v));
  }],
  ['again', 60, async (w) => { await w.put([200, 412.1, -123.8], w.EAST, 2200); await w.again('on the bridge before the gate'); }],
];

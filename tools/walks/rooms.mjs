// The first room one can go into (src/districts/porters-row/indoors.ts), and everything that could go wrong with any of them: in and out by keys, to all there is to do, the lens all the
// way round, a gang behind him at the door, a journey, a defeat and a closed page while he is inside. Each part leaves the city as it was: its walls solid, its lens and his pace his own.
export const save = 'after-mission-6', as = { level: 6, coins: 100 }, opens = ['west-market'], sets = [['src/districts/porters-row/indoors.ts', "shut: true, id: 'suits'", "id: 'suits'"]];
/** before its door, on the street; and the tower's wall over it, as a ray from the road finds it */
const DOOR = { x: -231.7, y: 250.1, z: 204.8 }, FLOOR = 253.6, GANG = 'west-market.cans';
const KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
/** how it is with the room and the city round it */
const now = (w) => w.p.evaluate(() => {
  const { game } = window.one, { hero, cam, camera: c, fight } = game, p = hero.pos, wall = fight.phys.cast(-229, 255, 208.5, -1, 0, 0, 20, 1), { indoors } = window.__city.dress;
  return { y: p.y, x: p.x, z: p.z, riding: cam.riding, wade: hero.wade, room: !!indoors.room, wall: wall ? +wall.t.toFixed(2) : null, eye: +Math.hypot(c.position.x - p.x, c.position.y - p.y - 1.4, c.position.z - p.z).toFixed(2), high: +(c.position.y - p.y).toFixed(2), dead: hero.dead, fighting: fight.fighting };
});
const text = (v) => JSON.stringify(v);
const inside = (v) => v.room && v.riding && v.wade < 1 && Math.abs(v.y - FLOOR) < 0.3;
/** the city is whole again */
const whole = (w, what, v, wall) => w.check(`${what}: the city is as it was`, !v.room && !v.riding && v.wade === 1 && v.wall === wall, `${text(v)}, its wall was at ${wall}`);
let WALL = null;
const goesIn = async (w) => {
  await w.put(DOOR, w.WEST, 900); const before = await w.until((q) => /Go in/.test(q.use ?? ''), 6); if (!w.check('the door can be opened', /Go in/.test(before.use ?? ''), w.text(before))) return false;
  await w.key('KeyE'); await w.until(async () => inside(await now(w)), 8); await w.wait(900); const v = await now(w); return w.check('he stands in the room', inside(v), text(v));
};
/** out by its own door, whichever way he stands */
const goesOut = async (w) => {
  for (let i = 0; i < 10; i++) { const q = await w.is(); if (/Go out/.test(q.use ?? '')) break; await steps(w, 'door'); }
  const v = await w.is(); if (!w.check('he can go out again', /Go out/.test(v.use ?? ''), w.text(v))) return false; await w.key('KeyE'); await w.until(async () => !(await now(w)).room, 8); await w.wait(900); return true;
};
/** by keys to a place in the room, given as [x, z] in its own metres (card.ts); 'door': the way out */
const ROOM = { out: 0, x: 0, z: 0 };
async function steps(w, to, secs = 3) {
  const [lx, lz] = to === 'door' ? [0, 1.35] : to, x = ROOM.x + Math.cos(ROOM.out) * lx + Math.sin(ROOM.out) * lz, z = ROOM.z - Math.sin(ROOM.out) * lx + Math.cos(ROOM.out) * lz, held = new Set();
  for (let t = 0; t < secs; t += 0.05) {
    const v = await w.is(); if (Math.hypot(x - v.x, z - v.z) < 0.3) break; const yaw = await w.p.evaluate(() => { const e = window.one.game.camera.matrixWorld.elements; return Math.atan2(-e[8], -e[10]); });
    const a = Math.atan2(x - v.x, z - v.z) - yaw, f = Math.cos(a), r = -Math.sin(a), want = new Set([f > 0.38 && 'KeyW', f < -0.38 && 'KeyS', r > 0.38 && 'KeyD', r < -0.38 && 'KeyA'].filter(Boolean));
    for (const k of KEYS) if (want.has(k) !== held.has(k)) { if (want.has(k)) { held.add(k); await w.p.keyboard.down(k); } else { held.delete(k); await w.p.keyboard.up(k); } } await w.wait(50);
  }
  for (const k of held) await w.p.keyboard.up(k); await w.wait(250); return w.is();
}
/** the middle of its floor: 0.7 m from the door's wall he came in, looking at the back */
const learns = async (w) => { const v = await w.p.evaluate(() => { const { hero } = window.one.game; return { x: hero.pos.x, z: hero.pos.z, f: hero.facing }; }); ROOM.out = v.f - Math.PI; ROOM.x = v.x - Math.sin(ROOM.out) * 1; ROOM.z = v.z - Math.cos(ROOM.out) * 1; };

export default [
  ['arrive', 150, async (w) => { await w.arrives('west-market/stop'); await w.put(DOOR, w.WEST, 2500); WALL = (await now(w)).wall; w.check('the tower is solid over the door', WALL !== null, String(WALL)); }],
  ['in', 40, async (w) => { if (await goesIn(w)) await learns(w); }],
  ['does', 60, async (w) => {
    for (const [what, at] of [['Read a ticket', [-1.1, -0.35]], ['Feel in a pocket', [-0.7, -0.8]], ['Talk', [0.75, 0.55]], ['Try one on', [1.1, 1.05]]]) {
      const v = await steps(w, at), was = v.coins; if (!w.check(`he can do it: ${what}`, (v.use ?? '') === what, w.text(v))) continue; await w.key('KeyE'); await w.wait(900); const e = await w.is(); w.say('   it says:', (await w.words(900)).slice(-420)); if (what.startsWith('Feel')) w.check('twelve coins were in it', e.coins === was + 12, `${was} to ${e.coins}`);
    }
  }],
  ['coat', 40, async (w) => {
    const has = () => w.p.evaluate(() => { const { mmo } = window.one; return { side: getComputedStyle(document.querySelector('.mmo-side')).visibility, words: mmo ? 'yes' : 'no' }; }), a = await has(); w.check('no street on the screen in here: map and contract are gone', a.side === 'hidden', text(a));
    await w.wait(2500); const said = (await w.words(900)).slice(-420); w.say('   after he tried it on:', said); w.check('the coat is his', /Post coat|coat/i.test(said), said.slice(-120)); await steps(w, [1.1, 1.05]); await w.key('KeyE'); await w.wait(900); w.say('   the second time:', (await w.words(900)).slice(-200));
  }],
  ['line', 40, async (w) => {
    const was = await now(w); for (let i = 0; i < 6; i++) { await w.p.evaluate(() => { const { cam } = window.one.game; cam.yaw += Math.PI / 3; }); await w.wait(200); await w.key('KeyQ'); await w.wait(500); }
    const v = await now(w); w.check('no iron of the street takes his line in here', inside(v) && Math.hypot(v.x - was.x, v.z - was.z) < 0.5, text(v));
  }],
  ['walls', 60, async (w) => {
    let low = Infinity, far = 0; for (const k of KEYS) { await w.p.keyboard.down(k); for (let i = 0; i < 20; i++) { await w.wait(100); const v = await now(w); low = Math.min(low, v.y); far = Math.max(far, Math.hypot(v.x - ROOM.x, v.z - ROOM.z)); } await w.p.keyboard.up(k); await w.key('Space'); await w.wait(700); }
    const v = await now(w); w.check('its walls and floor hold him, running and leaping', low > FLOOR - 0.2 && far < 2.7 && inside(v), `lowest ${low.toFixed(2)}, farthest from its middle ${far.toFixed(2)}; ${text(v)}`);
  }],
  ['lens', 60, async (w) => {
    const all = []; let within = 0; await steps(w, [0, 0.2]); for (let i = 0; i < 12; i++) { await w.p.evaluate(() => { window.one.game.cam.yaw += Math.PI / 6; }); await w.wait(350); const v = await now(w); all.push(v.eye); const e = await w.p.evaluate(() => { const { x, y, z } = window.one.game.camera.position; return { x, y, z }; }), dx = e.x - ROOM.x, dz = e.z - ROOM.z, lx = dx * Math.cos(ROOM.out) - dz * Math.sin(ROOM.out), lz = dx * Math.sin(ROOM.out) + dz * Math.cos(ROOM.out); if (Math.abs(lx) < 2 && Math.abs(lz) < 1.7 && e.y > FLOOR && e.y < FLOOR + 2.7) within++; if (v.high < 0.1 || v.high > 4) w.check('the lens stays between floor and roof', false, text(v)); }
    w.check('all the way round the lens keeps off him', Math.min(...all) > 1 && Math.max(...all) < 4, all.join(' ')); w.check('from the middle it stays in the room nearly all the way', within >= 9, `${within} of 12`);
  }],
  ['out', 40, async (w) => { if (await goesOut(w)) { const v = await now(w); w.check('he stands before its door', Math.hypot(v.x - DOOR.x, v.z - DOOR.z) < 2.5 && Math.abs(v.y - 250.1) < 0.6, text(v)); whole(w, 'out by the door', v, WALL); } }],
  ['taken', 40, async (w) => { if (!(await goesIn(w))) return; const v = await steps(w, [-0.7, -0.8]), was = v.coins; await w.key('KeyE'); await w.wait(900); const e = await w.is(); w.check('the pocket is empty the second time', e.coins === was, `${was} to ${e.coins}`); }],
  ['closed', 120, async (w) => {
    if (!inside(await now(w)) && !(await goesIn(w))) return; await w.wait(2500); await w.again('the page closed in the room', DOOR); await w.p.evaluate(() => new Promise((r) => { setTimeout(r, 0); })); const v = await now(w); whole(w, 'the page opened again', v, WALL);
  }],
  ['journey', 90, async (w) => { if (!(await goesIn(w))) return; await w.arrives('west-market/stop'); await w.wait(1200); const v = await now(w); w.check('he came out by the journey', !v.room && !v.riding && v.wade === 1, text(v)); await w.put(DOOR, w.WEST, 2500); whole(w, 'after a journey', await now(w), WALL); }],
  ['beaten', 90, async (w) => { if (!(await goesIn(w))) return; await w.p.evaluate(() => { const { hero } = window.one.game; hero.die(30); }); await w.wait(1500); await w.until((q) => q.hp > 0 && q.st === 'move', 25); await w.wait(1500); const v = await now(w); w.check('he gets up again, and not between walls', !v.dead, text(v)); if (v.room) w.check('and then he is in the room still', inside(v), text(v)); await w.put(DOOR, w.WEST, 2500); whole(w, 'after a defeat', await now(w), WALL); }],
  ['chased', 90, async (w) => {
    const gang = GANG;
    await w.put({ x: DOOR.x + 1.5, y: 250.2, z: DOOR.z + 6 }, w.SOUTH, 2500); let v = await now(w); for (let i = 0; i < 12 && !v.fighting; i++) { await w.p.keyboard.down('KeyW'); await w.wait(350); await w.p.keyboard.up('KeyW'); await w.wait(350); v = await now(w); } if (!w.check('somebody is after him', v.fighting, `${text(v)}, ${(await w.is(gang)).men} men`)) return;
    await w.put(DOOR, w.WEST, 500); const q = await w.is(); w.check('the door says why it stays shut', /behind you/.test(q.use ?? ''), w.text(q)); await w.key('KeyE'); await w.wait(1500); w.check('and stays shut', !(await now(w)).room, text(await now(w)));
  }],
  ['mission', 150, async (w) => {
    // (they were behind him: he waits far off until they have let him go. The map doesn't travel in a fight)
    await w.put({ x: -212.8, y: 250.2, z: 103.8 }, w.WEST, 1500); await w.until(async () => !(await now(w)).fighting, 40); if (!(await goesIn(w))) return; await w.p.evaluate(() => { window.one.goes({ mission: 'm2' }); }); const v = await w.until((q) => q.ready && !q.city && !!q.beat, 90); await w.wait(1500);
    const e = await w.p.evaluate(() => { const { hero, cam } = window.one.game; return { wade: hero.wade, riding: cam.riding, y: hero.pos.y }; }); w.check('a mission begins from inside, with his own pace and lens', !!v.beat && e.wade === 1 && !e.riding, `${v.beat} ${text(e)}`);
  }],
];

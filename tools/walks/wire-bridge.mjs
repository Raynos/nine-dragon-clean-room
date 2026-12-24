// From Hum Street to Red Door on foot, by somebody who has just begun: from the street's stop through the small gate at its end and down the iron steps, over the wire bridge to the stair on the gorge's other
// side, and down that to Red Door's stop; and all the way back. And that the bridge's railings hold a sprint and leaps.
export const opens = ['wire-bridge'];
const back = (way) => [...way].reverse(), STREET = 215, LOW = 211.35, L = [70.2, -85.2], D = [.7501, .6613];
/** a place on the bridge: s metres along it from its corner, a across (+ towards the gorge) */ const on = (s, a = 0) => [L[0] + D[0] * s - D[1] * a, LOW, L[1] + D[1] * s + D[0] * a];
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
/** by the W key from corner to corner; he is given his life back at each, for it is the way that is asked about and not the fights on it */
const go = async (w, what, way) => {
  for (const [i, [x, y, z, near = .8]] of way.entries()) {
    await heals(w); await w.e.walk(x, z, near, 14, { flat: true }); const v = await w.is();
    if (Math.hypot(v.x - x, v.z - z) > near + .7 || Math.abs(v.y - y) > 1.6 || v.hp <= 0) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}; is ${w.text(v)}`);
  } return w.check(what, true, w.text(await w.is()));
};
const follows = async (w, a, b, what) => { const way = await w.p.evaluate(([[ax, ay, az], [bx, by, bz]]) => window.one.game.fight.nav.path({ x: ax, y: ay, z: az }, { x: bx, y: by, z: bz })?.map((q) => [q.x, q.y, q.z]) ?? null, [a, b]); if (!w.check(`there is a way ${what}`, !!way?.length)) return; await go(w, what, [...way, [...b, .8]]); };
/** out of the street's gate, down the iron steps, and to the bridge's mouth */ const IN = [[73.4, STREET, -118.4], [73.2, STREET, -115.75, .5], [70.7, STREET, -115.75, .4], [70.65, LOW, -108.6, .5], [70.2, LOW, -100]];
/** over the bridge, by the balcony, to the street of the stair above Red Door */ const OVER = [[70.2, LOW, -92], [70.2, LOW, -85.4], on(18), on(34.8, 1), on(37, 2.2), on(42, .4), on(56), on(66), [124.2, LOW, -38.4]];
const HEAD = [73.4, STREET + .1, -118.4], FAR = [124.2, LOW + .1, -38.4], STOP = 'hum-street/stop', RED = 'red-door/stop';
/** he sprints from `at` and leaps three times: how far he moved, his lowest, and where he is */
async function run(w, at, facing) {
  await w.put(at, facing, 900); let far = 0, low = Infinity, v = {}; await w.p.keyboard.down('KeyW'); await w.p.keyboard.down('ShiftLeft'); await w.wait(150);
  for (let i = 0; i < 16; i++) { if (i % 4 === 0 && i < 12) await w.key('Space', 60); await w.wait(90); v = await w.is(); far = Math.max(far, Math.hypot(v.x - at[0], v.z - at[2])); low = Math.min(low, v.y); }
  await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('ShiftLeft'); await w.wait(900); return { far, low, v: await w.is() };
}
const spotOf = (w, stop) => w.p.evaluate((id) => { const m = window.one.game.marks[id].at; return [m.x, m.y, m.z]; }, stop), says = async (w) => w.say('   the map says', await w.p.evaluate(() => window.one.mmo.area?.name ?? null));
export default [
  ['out', 280, async (w) => { if (!(await w.arrives(STOP))) return; await w.wait(1500); await follows(w, await spotOf(w, STOP), HEAD, 'along Hum Street to its end'); await go(w, 'through the small gate and down the iron steps', IN); await says(w); }],
  ['over', 280, async (w) => { await go(w, 'over the wire bridge', OVER.slice(0, -1)); await says(w); await go(w, 'on to the stair above Red Door', OVER.slice(-1)); await says(w); }],
  ['red', 280, async (w) => { await follows(w, FAR, await spotOf(w, RED), 'down the stair to Red Door\'s stop'); await says(w); }],
  ['back', 280, async (w) => { await follows(w, await spotOf(w, RED), FAR, 'from Red Door\'s stop up the stair'); await go(w, 'back over the wire bridge', back(OVER)); await go(w, 'up the iron steps into Hum Street', back(IN)); await says(w); }],
  ['again', 120, async (w) => { await w.put(on(37.4, 2.4).map((n, i) => (i === 1 ? n + .1 : n)), 0, 2000); await w.again('the balcony'); }],
  ['holds', 280, async (w) => {
    for (const [what, from, to] of [['the short piece, to the gorge', [70.2, LOW, -91], [60, LOW, -90]], ['the short piece, to the cliff', [70.2, LOW, -91], [80, LOW, -90]], ['the corner', on(.4), [66, LOW, -76]], ['the straight piece, to the gorge', on(12), on(12.5, 12)], ['the straight piece, to the cliff', on(26), on(26.5, -12)], ['the balcony, to the gorge', on(38.6, 2), on(38.8, 14)], ['the balcony\'s western side', on(37.4, 2.4), on(26, 2.7)], ['the balcony\'s eastern side', on(38, 1.95), on(50, 1.95)], ['its far end, to the gorge', on(64), on(64.5, 12)], ['its far end, to the cliff', on(64), on(64.5, -12)], ['its near mouth, to the west', [69.4, LOW, -97.6], [64, LOW, -91]]]) {
      const { far, low, v } = await run(w, [from[0], from[1] + .1, from[2]], Math.atan2(to[0] - from[0], to[2] - from[2])); w.check(`${what} holds him`, low > LOW - .6 && v.hp > 0, `moved ${far.toFixed(1)} m, lowest ${low.toFixed(1)}, ${w.text(v)}`); }
  }],
  ['fuse', 200, async (w) => {
    const paid = () => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0); if (!(await w.arrives(STOP))) return; const had = await paid(); await w.put(on(37.2, 1.6).map((n, i) => (i === 1 ? n + .1 : n)), 0, 3000); const [ax, , az] = on(38.2, 2.7), [mx, , mz] = on(35, .2), [bx, , bz] = on(10.6, .5);
    await w.e.walk(ax, az, .4, 10, { flat: true }); const a = await w.until((q) => /Take the fuse/.test(q.use ?? ''), 8); if (!w.check('the fuse is to be had', /Take the fuse/.test(a.use ?? ''), w.text(a))) return; await w.key('KeyE'); await w.wait(1200);
    await w.e.walk(mx, mz, .7, 10, { flat: true }); await w.e.walk(bx, bz, .5, 16, { flat: true }); const b = await w.until((q) => /Hand over the fuse/.test(q.use ?? ''), 8); if (!w.check('he can hand it over at the corner', /Hand over the fuse/.test(b.use ?? ''), w.text(b))) return; await w.key('KeyE'); await w.wait(9000); w.check('that is paid', (await paid()) > had, w.text(await w.is()));
  }],
];

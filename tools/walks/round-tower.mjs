// The round tower's upper galleries by keys, for somebody of level 11: from the scrap yard's gallery up the stair to all four of them; the lamplighter's job from taking it to its pay; what is hidden; before each
// barred gate; a leap over the rail, down past the swinging line, and he lives; all the way down the stair again; and the page opened again up there.
export const save = 'after-mission-6', as = { level: 11, coins: 600 }, opens = ['round-tower'], reads = [['src/districts/round-tower/where.ts', 'STANDS: boolean = false', 'STANDS: boolean = true']];
const RAD = Math.PI / 180, at = (deg, r) => [-126 + Math.sin(deg * RAD) * r, 122 + Math.cos(deg * RAD) * r];
/** the stair's flights (src/districts/tower-rail.ts): from which height and corner to which */ const FLIGHTS = [[82, 255, 100, 150], [100, 105, 120, -15], [120, 300, 142, 180], [142, 135, 164, 15]];
const here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2) }; }), heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
async function goes(w, what, way) { for (const [x, z, near, up] of way) { await heals(w); await w.e.walk(x, z, near, 22, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 2 || Math.abs(q.y - up) > 1.2) return w.check(what, false, `on the way to ${x.toFixed(1)}, ${z.toFixed(1)}, ${up.toFixed(1)}: ${JSON.stringify(q)}`); } return w.check(what, true, JSON.stringify(await here(w))); }
/** along a gallery, the short way round */ const ring = (from, to, y, r = 22.6) => { const n = Math.max(1, Math.ceil(Math.abs(to - from) / 12)); return Array.from({ length: n + 1 }, (_, i) => [...at(from + (to - from) * i / n, r), .8, y]); };
const flight = ([y0, a, y1, b]) => { const n = Math.round((a - b) / 12); return [[...at(a, 22), .7, y0], [...at(a, 19), .6, y0], ...Array.from({ length: n - 1 }, (_, i) => [...at(a + (b - a) * (i + 1) / n, 18.9), .7, y0 + (y1 - y0) * (i + 1) / n]), [...at(b, 19), .6, y1], [...at(b, 22.4), .7, y1]]; };
export default [
  ['oil', 60, async (w) => { if (!(await w.arrives('foundry-homes/stop'))) return; await w.put([...at(262, 22.8).slice(0, 1), 82.1, at(262, 22.8)[1]], 0, 2500); await goes(w, 'up the stair from the scrap yard\'s gallery to the first of ours', flight(FLIGHTS[0])); }],
  ['up', 260, async (w) => {
    await goes(w, 'along it to the next stair', ring(150, 105, 100)); await goes(w, 'and up to the second', flight(FLIGHTS[1])); await goes(w, 'along that', ring(-15, -60, 120)); await goes(w, 'up to the third', flight(FLIGHTS[2]));
    await goes(w, 'along that', ring(180, 135, 142)); await goes(w, 'and up to the last, 164 m', flight(FLIGHTS[3]));
  }],
  // the lamplighter's oil by keys, from the counter on the first gallery to his hand on the last, and paid
  ['job', 260, async (w) => {
    const done = () => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0), had = await done(); await w.put([at(134, 22.6)[0], 100.1, at(134, 22.6)[1]], 0, 1500); await goes(w, 'to the oil seller', ring(134, 120, 100)); let v = await w.until((q) => q.use, 6);
    if (!w.check('she has the oil for him', v.use === 'Take the oil', w.text(v))) return; const was = v; await w.key('KeyE'); await w.wait(1500);
    const up = [...ring(120, 105, 100), ...flight(FLIGHTS[1]), ...ring(-15, -60, 120), ...flight(FLIGHTS[2]), ...ring(180, 135, 142), ...flight(FLIGHTS[3]), ...ring(15, -13, 164)]; if (!(await goes(w, 'with it up all the stairs to him', up))) return;
    v = await w.until((q) => q.use, 6); if (!w.check('he takes it', v.use === 'Give him the oil', w.text(v))) return; await w.key('KeyE'); v = await w.until((q) => q.coins > was.coins, 6); w.check('and pays', v.coins > was.coins && (await done()) === had + 1, `${was.coins} to ${v.coins} coins, xp ${was.xp} to ${v.xp}, jobs done ${had} to ${await done()}`);
  }],
  ['finds', 90, async (w) => { for (const [deg, y, what] of [[240, 100, 'satchel on the first'], [30, 142, 'bundle on the third'], [200, 164, 'iron chest on the last']]) { const [x, z] = at(deg, 24); await w.find([x, y + .05, z], (deg + 180) * RAD, what); } }],
  ['gates', 90, async (w) => {
    for (const [y, deg] of [[100, 262.5], [120, 82.5], [142, 247.5]]) { const [x, z] = at(deg, 23); await w.put([x, y + .1, z], deg * RAD, 1500); const [a, c] = at(deg, 33); await w.e.walk(a, c, .8, 6, { flat: true }); const q = await here(w), r = Math.hypot(q.x + 126, q.z - 122); w.check(`the gate at ${y} m holds whoever walks against it`, r > 24 && r < 31 && Math.abs(q.y - y) < .6, `${r.toFixed(1)} m out, ${JSON.stringify(q)}`); }
  }],
  ['leaps', 120, async (w) => {
    const [x, z] = at(40, 21.6); await w.put([x, 164.1, z], 220 * RAD, 1500); await heals(w); await w.p.keyboard.down('KeyW'); await w.wait(150); for (let i = 0; i < 3; i++) { await w.key('Space', 60); await w.wait(360); } await w.p.keyboard.up('KeyW');
    let still = 0, opened = null, low = 1e9, last = await w.is(), jump = 0; const end = Date.now() + 90_000; while (still < 10 && Date.now() < end) { await w.wait(100); const v = await w.is(); low = Math.min(low, v.hp); if (v.st === 'glide') opened ??= v.y; jump = Math.max(jump, Math.hypot(v.x - last.x, v.y - last.y, v.z - last.z)); still = Math.hypot(v.x - last.x, v.y - last.y, v.z - last.z) < .02 ? still + 1 : 0; last = v; }
    w.check('over the last rail: down through the tower, alive, not set back', still >= 10 && low > 0 && last.y < 160 && opened !== null, `the umbrella opened at ${opened?.toFixed(1)} m, ${w.text(last)}, longest step ${jump.toFixed(1)} m, lowest health ${low}`);
  }],
  ['down', 240, async (w) => { await w.put([at(15, 22.4)[0], 164.1, at(15, 22.4)[1]], 0, 1500); for (const [i, f] of [...FLIGHTS].reverse().entries()) { await goes(w, `down flight ${i + 1}`, [...flight(f)].reverse()); if (i < 3) { const n = FLIGHTS[2 - i]; await goes(w, 'and along', ring(f[1] > 270 ? f[1] - 360 : f[1], n[3], f[0])); } } }],
  ['again', 90, async (w) => { const [x, z] = at(127, 23.4); await w.put([x, 100.1, z], 0, 1500); await w.again('on the first gallery'); }],
];

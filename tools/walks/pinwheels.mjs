// The street south of Station Road, by keys: the supper box, the run along the pinwheels on the railing, what lies behind the houses and the view over the sea; and in the Black Streets somebody who
// knocks back through the pipes. Both ask for a contract that nobody has to fight for.
export const save = 'after-mission-6', as = { level: 12, coins: 300 };
const Y = 250.17;
/** metres along the street and across it, + to the houses, as in station-road-south/plan.ts */
const WAY = [[213.68, 126.17], [212.53, 120.61], [210.53, 111.7], [208.24, 102.36], [205.76, 92.77], [203.13, 83.1], [200.2, 73.19], [196.98, 63.08], [195.33, 58.04]];
const on = (along, across) => { let run = 0; for (let i = 0; i + 1 < WAY.length; i++) { const [ax, az] = WAY[i], [bx, bz] = WAY[i + 1], dx = bx - ax, dz = bz - az, long = Math.hypot(dx, dz); if (along > run + long && i + 2 < WAY.length) { run += long; continue; } const t = (along - run) / long; return [ax + dx * t - dz / long * across, az + dz * t + dx / long * across]; } return WAY.at(-1); };
const paid = (w) => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0), at = (a, c) => { const [x, z] = on(a, c); return [x, Y, z]; };
const takes = async (w, what) => { const v = await w.until((q) => q.use, 6); w.check(what, !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(1200); } };
export default [
  ['stands', 60, (w) => w.arrives('dragon-gate/stop')],
  ['box', 120, async (w) => { await w.arrives('station-road/travel'); await w.put(at(40, 5), w.WEST, 9000); const had = await paid(w); await w.put(at(39.4, 4.9), w.EAST, 1500); await takes(w, 'the supper box is to be had'); await w.e.walk(...on(50, 1.5), .8, 9, { flat: true }); await w.e.walk(...on(60.4, 4.3), .6, 9, { flat: true }); await takes(w, 'and he hands it over'); w.check('that is paid', (await paid(w)) > had, w.text(await w.is())); }],
  ['wind', 90, async (w) => { const had = await paid(w); await w.put(at(56, -2.6), w.SOUTH, 2500); await takes(w, 'the run is to be had'); for (const a of [44, 32, 20, 8]) await w.e.walk(...on(a, -2.4), .9, 8, { flat: true }); await w.wait(1200); w.check('he is at the end in time, and that is paid', (await paid(w)) > had, w.text(await w.is())); }],
  ['finds', 60, async (w) => { await w.find(at(8, 12.6), w.EAST, 'satchel behind the first house'); await w.find(at(37.5, 13.4), w.EAST, 'parcels between the houses'); await w.put([202, Y, 88], w.WEST, 1500); const v = await w.until((q) => q.use, 4); w.check('the view over the pinwheels is to be had', !!v.use, w.text(v)); }],
  ['knock', 150, async (w) => {
    await w.arrives('black-streets/stop'); await w.wait(4000); const had = await paid(w), board = await w.p.evaluate(() => { const m = window.one.game.marks['black-streets/contract']; return { at: [m.at.x, m.at.y, m.at.z], facing: m.facing }; });
    if (!/knock/i.test(await w.words())) { await w.put(board.at, board.facing, 1500); await takes(w, 'there is work at the board'); w.say('   it says:', await w.words()); const there = await w.press('Somebody still there'); w.check('the knocking is on offer', there); await w.wait(1200); await w.key('Escape'); await w.wait(800); }
    /* before the piers of the ninth, tenth and twelfth arch */ const pipes = [[-51.87, 18.05, 119.07], [-52.19, 18.05, 128.43], [-58.02, 18.05, 145.63]];
    for (const p of pipes) { if ((await paid(w)) > had) break; await w.put(p, w.WEST, 1500); if (!(await w.until((q) => q.use, 3)).use) continue; await takes(w, 'he may knock'); await w.wait(5500); }
    w.check('somebody knocks back, and that is paid', (await paid(w)) > had, w.text(await w.is()));
  }],
];

// The gardens behind the dam, by keys: from the north road through the opening in its wall, along the beds to the terrace over the water and round the pine, and all the way back; a leap over the
// railing at the drop; the lane before the houses; and the three small jobs.
export const url = '?city=city&dev=1'; // This walk exercises G flight.
export const opens = ['dam-gardens', 'north-road-east'];
import { run } from '../zone/by-the-floors.mjs';
const Y = 250.12;
const go = async (w, what, way) => {
  for (const [i, [x, z, near = .8]] of way.entries()) { await w.e.walk(x, z, near, 16, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .8 || Math.abs(v.y - Y) > .8) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x}, ${z}; is ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
};
const use = async (w, what) => { const v = await w.until((q) => q.use, 5); const ok = w.check(what, !!v.use, w.text(v)); if (ok) { await w.key('KeyE'); await w.wait(1800); } return ok; };
const IN = [[87.8, -196], [88, -187.4], [94, -187.3], [98.8, -187.3], [98.8, -204], [98.8, -216], [98.8, -230], [98.8, -241]], TERRACE = [[100.4, -241.1], [100.2, -247], [98.6, -241], [90.4, -241.2]], PINE = [[91, -237], [91, -230.6], [98.8, -230]], LANE = [[98.8, -202.8], [107, -202.8], [107.1, -190], [107.1, -180.2], [98.8, -180.2]], FIELD = [[98.8, -233.3], [106.2, -233.3], [118, -233.3], [111.9, -240.4]];
/** the page, opened by the first part that is asked for */ let open = false; const opened = async (w) => { open ||= await w.arrives('north-dam/stop'); return open; };
export default [
  ['in', 300, async (w) => { if (!(await opened(w))) return; await w.put([87.8, Y, -199], w.NORTH, 3000);
    if (!(await go(w, 'from the north road through the opening to the terrace', IN))) return; await go(w, 'along the terrace', TERRACE); await go(w, 'round the pine', PINE); await go(w, 'over the field to the hens', FIELD); await go(w, 'back to the way', [...FIELD.slice(0, 3).reverse(), [98.8, -230]]);
    await go(w, 'along the lane before the houses', LANE); await go(w, 'and out to the road again', [[98.8, -187.3], [94, -187.3], [88, -187.4], [87.8, -196]]); }],
  // (since 23 December nothing unseen holds whoever roams the city: he may leap over any railing on purpose, and his umbrella opens by itself)
  // (whoever fell into the lake and doesn't know the key for flying: he lets go, swims to the nearer stair by himself, and walks up it to the road)
  ['lake', 200, async (w) => { if (!(await opened(w))) return; for (const [end, out, low, top, road] of [['west', [-91.5, -231.6], [-89.3, -223.9], [-95.2, -221.1], [-93.4, -217]], ['east', [79.5, -231.6], [77.3, -223.9], [83.2, -221.1], [81.4, -217]]]) {
      await w.put([out[0], 246, out[1]], 0, 1500); const wet = await w.is(); w.check(`he swims in the ${end}`, / swim/.test(w.text(wet)), w.text(wet)); let v = wet; for (let i = 0; i < 40 && !(v.y > 246.2 && v.y < 246.6); i++) { await w.wait(500); v = await w.is(); } w.check(`and lets himself drift to the landing in the ${end}`, v.y > 246.2 && v.y < 246.6, w.text(v)); await w.wait(800);
      for (const [x, z] of [low, top, road]) await w.e.walk(x, z, .5, 12, { flat: true }); v = await w.is(); w.check(`from there he walks up to the road in the ${end}`, Math.abs(v.y - Y) < .4 && Math.hypot(v.x - road[0], v.z - road[1]) < 1.4, w.text(v)); } }],
  ['rail', 400, async (w) => { if (!(await opened(w))) return; for (const [what, at, facing] of [['to the water', [100.2, Y, -242], Math.PI], ['beside the bench', [92, Y, -230.4], -Math.PI / 2], ['behind the pavilion', [90.8, Y, -240.6], -1.75]]) {
    const { low } = await run(w, at, facing); let v = await w.is(), still = 0; for (let i = 0; i < 160 && still < 4; i++) { await w.wait(500); const n = await w.is(); still = Math.abs(n.y - v.y) < .05 ? still + 1 : 0; v = n; } w.check(`whoever leaps over the railing comes down unhurt: ${what}`, v.hp >= 100 && still >= 4, `lowest ${low.toFixed(1)}, ${w.text(v)}`);
    /* and he gets away from wherever that is */ await w.key('KeyG'); await w.p.keyboard.down('Space'); await w.wait(2500); await w.p.keyboard.up('Space'); const up = await w.is(); w.check('from there he can fly off again', up.y > v.y + 8, w.text(up)); await w.key('KeyG'); await w.wait(1500); }
    // whoever only walks or runs at it, without a leap, stays inside
    for (const [what, at, facing] of [['to the water', [100.2, Y, -242], Math.PI], ['beside the bench', [92, Y, -230.4], -Math.PI / 2], ['where two rails meet', [89.4, Y, -228], -Math.PI / 2], ['in the corner by the water', [92.6, Y, -245.6], -2.3], ['beside the dam', [89.4, Y, -221.4], -1.2], ['in the east', [119, Y, -239.4], Math.PI]]) {
      await w.put(at, facing, 1500); let low = Infinity; await w.p.keyboard.down('KeyW'); for (const run of [false, true]) { if (run) await w.p.keyboard.down('ShiftLeft'); for (let i = 0; i < 12; i++) { await w.wait(200); low = Math.min(low, (await w.is()).y); } } await w.p.keyboard.up('ShiftLeft'); await w.p.keyboard.up('KeyW'); const v = await w.is(); w.check(`whoever only walks or runs at it stays inside: ${what}`, low > Y - .4, `lowest ${low.toFixed(1)}, ${w.text(v)}`); } }],
  ['sits', 90, async (w) => { if (!(await opened(w))) return; for (const [what, at, facing] of [['on the bench under the pine', [88, Y, -234.4], -Math.PI / 2], ['at the second table', [107, Y, -243.4], Math.PI]]) {
    await w.put(at, facing, 2500); if (!(await use(w, `he can sit down ${what}`))) continue; const mode = () => w.p.evaluate(() => window.one.playing?.body?.()?.mode ?? window.one.game.playing?.body?.()?.mode ?? null), sat = await w.is(); w.say('   he sits:', await mode(), w.text(sat)); w.check('and is asked to get up', /get up/i.test(await w.words(500)));
    await w.key('KeyE'); await w.wait(1200); await w.p.keyboard.down('KeyS'); await w.wait(900); await w.p.keyboard.up('KeyS'); const v = await w.is(); w.check('he gets up and walks away', Math.hypot(v.x - at[0], v.z - at[2]) > .8, w.text(v)); } }],
  ['work', 300, async (w) => { if (!(await opened(w))) return;
    await w.put([98.4, Y, -181.2], -Math.PI / 2, 2500); await w.e.walk(97.8, -181.2, .5, 8, { flat: true }); if (await use(w, 'Uncle Bing has a can for him')) { await go(w, 'with it to the melons', [[98.8, -184], [99, -193.5, .5]]); await use(w, 'Mrs Lo takes it'); }
    await w.put([111.4, Y, -239.4], Math.PI / 2, 2500); await w.e.walk(113, -239.4, .5, 8, { flat: true }); if (await use(w, 'Auntie Fei has eggs for him')) { await go(w, 'with them to the roof over the tables', [[111, -240.6], [106, -240.8], [99, -240.8], [98.9, -243.8, .5]]); await use(w, 'Old Tam takes them'); }
    await w.put([100.2, Y, -186.3], Math.PI / 2, 2500); for (const [i, way] of [[[102.2, -186.25, .5]], [[99, -186.3], [98.8, -206.7], [101.2, -206.75, .5]], [[99, -206.7], [98.8, -233.3], [107.6, -233.3, .5]]].entries()) { if (!(await go(w, `to asked no. ${i + 1}`, way))) return; const v = await w.until((q) => q.use, 4); w.say('   there:', w.text(v)); if (!v.use) break; await w.key('KeyE'); await w.wait(1500); }
    const paid = Object.keys(await w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.paid ?? {})); for (const id of ['water', 'eggs', 'shears']) w.check(`dam-gardens.${id} is paid`, paid.includes(`dam-gardens.${id}`)); }],
];

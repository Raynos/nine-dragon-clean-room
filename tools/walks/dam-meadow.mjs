// The meadow behind the dam, by keys: from the north road through the opening in the wall over the corner, along the stones to the bench, the boat and the houses, and back; the railing; both seats;
// the paint for the boat's name and the second oar.
import { run } from '../zone/by-the-floors.mjs';
export const url = '?city=city&dev=1'; // This walk exercises G flight.
export const opens = ['dam-meadow'];
const Y = 250.12;
const go = async (w, what, way) => {
  for (const [i, [x, z, near = .8]] of way.entries()) { await w.e.walk(x, z, near, 16, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .8 || Math.abs(v.y - Y) > .8) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x}, ${z}; is ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
};
const use = async (w, what) => { const v = await w.until((q) => q.use, 5); const ok = w.check(what, !!v.use, w.text(v)); if (ok) { await w.key('KeyE'); await w.wait(1800); } return ok; };
const IN = [[-101.4, -201], [-102.6, -206.4], [-107, -208.6], [-109.8, -213.6], [-109.6, -220], [-107.6, -227], [-104.6, -232.2]], BOAT = [[-107.6, -227], [-109.4, -233], [-109.6, -237.8]], HOUSES = [[-109.4, -233], [-109.6, -220], [-114.4, -222.4], [-118.4, -222.7]];
/** the page, opened by the first part that is asked for */ let open = false; const opened = async (w) => { open ||= await w.arrives('north-dam/stop'); return open; };
export default [
  ['in', 300, async (w) => { if (!(await opened(w))) return; await w.put([-101.2, Y, -197.5], w.NORTH, 3000);
    if (!(await go(w, 'from the north road through the opening and over the stones to the bench', IN))) return; await go(w, 'to the boat', BOAT); await go(w, 'to the houses', HOUSES); await go(w, 'and back to the road', [[-109.6, -220], [-109.8, -213.6], [-107, -208.6], [-102.6, -206.4], [-101.4, -201]]); }],
  // (he may leap over it on purpose; whoever only walks or runs at it stays)
  ['rail', 300, async (w) => { if (!(await opened(w))) return; for (const [what, at, facing] of [['beside the bench', [-103.4, Y, -230.6], Math.PI / 2], ['in the corner', [-105.6, Y, -245.6], 2.4], ['to the water', [-122, Y, -244], Math.PI], ['in the bamboo', [-134, Y, -240.4], Math.PI]]) {
      await w.put(at, facing, 1500); let low = Infinity; await w.p.keyboard.down('KeyW'); for (const quick of [false, true]) { if (quick) await w.p.keyboard.down('ShiftLeft'); for (let i = 0; i < 12; i++) { await w.wait(200); low = Math.min(low, (await w.is()).y); } } await w.p.keyboard.up('ShiftLeft'); await w.p.keyboard.up('KeyW'); const v = await w.is(); w.check(`whoever only walks or runs at it stays inside: ${what}`, low > Y - .4, `lowest ${low.toFixed(1)}, ${w.text(v)}`); }
    await run(w, [-103.4, Y, -230.6], Math.PI / 2); let v = await w.is(), still = 0; for (let i = 0; i < 160 && still < 4; i++) { await w.wait(500); const n = await w.is(); still = Math.abs(n.y - v.y) < .05 ? still + 1 : 0; v = n; } w.check('whoever leaps over it comes down unhurt', v.hp >= 100 && still >= 4, w.text(v));
    await w.key('KeyG'); await w.p.keyboard.down('Space'); await w.wait(2500); await w.p.keyboard.up('Space'); const up = await w.is(); w.check('from there he can fly off again', up.y > v.y + 8, w.text(up)); await w.key('KeyG'); await w.wait(1500); }],
  ['sits', 90, async (w) => { if (!(await opened(w))) return; for (const [what, at, facing] of [['on the bench', [-103.7, Y, -233.4], Math.PI / 2], ['in the boat', [-107.1, Y, -239.8], Math.PI]]) {
    await w.put(at, facing, 2500); if (!(await use(w, `he can sit down ${what}`))) continue; w.check('and is asked to get up', /get up/i.test(await w.words(500))); await w.key('KeyE'); await w.wait(1200); await w.p.keyboard.down('KeyS'); await w.wait(900); await w.p.keyboard.up('KeyS'); const v = await w.is(); w.check('he gets up and walks away', Math.hypot(v.x - at[0], v.z - at[2]) > .8, w.text(v)); } }],
  ['work', 300, async (w) => { if (!(await opened(w))) return;
    await w.put([-116.6, Y, -222.6], -Math.PI / 2, 2500); await w.e.walk(-118.4, -222.8, .5, 8, { flat: true }); if (await use(w, 'Mrs Kwan has the paint for him')) { await go(w, 'with it to the boat', [[-114.4, -222.4], [-109.6, -220], [-107.6, -227], [-109.4, -233], [-111.6, -238.2, .5]]); await use(w, 'Old Kwan takes it'); }
    await w.put([-114.6, Y, -218.2], -Math.PI / 2, 2500); for (const [i, way] of [[[-116.4, -218.2, .5]], [[-109.6, -220], [-107.6, -227], [-102.4, -226.4, .5]], [[-107.6, -227], [-109.4, -233], [-111.6, -243.4], [-116.6, -246.2, .5]]].entries()) { if (!(await go(w, `to asked no. ${i + 1}`, way))) return; const v = await w.until((q) => q.use, 4); w.say('   there:', w.text(v)); if (!v.use) break; await w.key('KeyE'); await w.wait(1500); }
    const paid = Object.keys(await w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.paid ?? {})); for (const id of ['paint', 'oar']) w.check(`dam-meadow.${id} is paid`, paid.includes(`dam-meadow.${id}`)); }],
];

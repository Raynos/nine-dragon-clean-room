// The street behind the square's southern gate, by keys: from the travel stop through the passage down to the sea and back, the first gang a newcomer meets, both contracts, the climb to the
// roof over the shut stalls, and leaps at the railing. As a newcomer is: on the first level.
import { one } from './climbs.mjs';

export const save = 'square', as = { level: 1, coins: 0 }, opens = ['shutter-street'];
const Y = 250.12, here = (w) => w.p.evaluate(() => { const { hero, fight } = window.one.game; return { st: hero.st, x: hero.pos.x, y: hero.pos.y, z: hero.pos.z, hp: Math.round(fight.fighter.hp) }; });
const GANG = 'shutter-street.locks', JOB = 'Whose lock is it?', use = async (w, what) => { const v = await w.is(); w.check(what, !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(1800); w.say('   it says:', (await w.words(500)).slice(-220)); } };
export default [
  ['gang', 300, async (w) => {
    if (!(await w.arrives('dragon-gate/stop'))) return;
    /* (round the well and the temple in the west, as the square's own people go: at the well's north-east corner a stair goes down) */ for (const [x, z] of [[-4, 90], [-4, 97.4], [-11.55, 100.4], [-11.55, 126.8], [-11.5, 143], [1, 149.5], [1, 164], [1, 180], [1, 194]]) { await w.e.walk(x, z, 1, 16, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 3) { w.check('on the way to the gate', false, `${x}, ${z}: ${JSON.stringify(q)}`); break; } } const v = { ...(await here(w)), coins: (await w.is()).coins }; w.check('through the passage and down the street by keys', v.z > 190 && Math.abs(v.y - Y) < .4, JSON.stringify(v));
    // (a beginner meets two of them at a time, and the contract wants three: the next two come to him. Paid it is when his save counts one more: its name stays on his screen for a while, and the men alone give coins too)
    const has = async () => (await w.words(4000)).includes(JOB); w.check('the contract is his', await has(), JOB);
    const paid = () => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0), had = await paid();
    for (let i = 0; i < 3 && (await paid()) === had; i++) { await w.until((q) => q.men, 60, GANG); if (!(await w.gang(GANG, [1, Y, 200], w.SOUTH, { pays: false }))) return; await w.wait(3000); }
    const v2 = await w.is(); w.check('the contract is paid', (await paid()) > had && v2.coins > v.coins, w.text(v2));
  }],
  // (contracts come one after the other: this one is his once the gang's is paid)
  ['key', 150, async (w) => {
    await w.arrives('dragon-gate/stop'); await w.put([1, Y, 186], w.SOUTH, 2500); await w.e.walk(-4, 192.2, .8, 12, { flat: true }); await use(w, 'the old key is to be had');
    await w.e.walk(1, 178, 1, 12, { flat: true }); await w.e.walk(6, 162.4, .8, 14, { flat: true }); await use(w, 'and she takes it');
  }],
  // he runs from them to the passage: they turn round, and nobody comes out on the square
  ['flees', 170, async (w) => {
    await w.arrives('dragon-gate/stop'); await w.put([1, Y, 196], w.SOUTH, 1000); const there = await w.until((q) => q.men, 60, GANG); w.check('they are there', there.men > 0, w.text(there)); /* (their ground begins at z 204) */ await w.e.walk(1, 206.5, .6, 10, { flat: true, until: async () => (await w.is()).after > 0 }); let v = await w.until((q) => q.after, 10); w.check('they are after him', !!v.after, w.text(v));
    for (const [x, z] of [[1, 180], [1, 164], [1, 150]]) await w.e.walk(x, z, 1.2, 14, { flat: true }); await w.wait(4000); v = await w.is(); const men = (await w.e.see())?.men ?? []; w.check('on the square nobody is after him', !v.after && !men.length, `${men.length} men; ${w.text(v)}`);
  }],
  ['sea', 120, async (w) => {
    await w.arrives('dragon-gate/stop'); await w.put([1, Y, 229], w.SOUTH, 2500); for (const [x, z] of [[-.8, 238], [-.8, 244.7], [1, 244.7]]) await w.e.walk(x, z, .5, 12, { flat: true }); const v = await w.is(); w.check('by the benches to the railing, and something is to be seen there', !!v.use, w.text(v));
    if (v.use) { await w.key('KeyE'); await w.wait(7000); w.check('and he stands there again after it', (await w.is()).st === 'move', w.text(await w.is())); }
  }],
  one({ id: 'climb', stop: 'dragon-gate/stop', what: 'the roof over the shut stalls', from: [.2, Y, 185], iron: [-5.65, 185], floor: 260, view: [-6.3, 196.4], chest: [-7.1, 181.8], down: [[-6.2, 190], [-2.6, 190], Y] }),
  ['leaps', 120, async (w) => { await w.arrives('dragon-gate/stop'); for (const [what, x] of [['the railing at the edge', 1], ['the same by the western stalls', -5], ['the same by the eastern stalls', 7]]) if (w.left() > 9) await w.leaps(what, [x, Y, 245], w.SOUTH, Y - 1); }],
];

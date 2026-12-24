// The coffin makers' street over Coffin Row by keys, for somebody of level 9: from the row's travel stop up the stair in the rock, along the whole street to the bridge, into the hall and back to
// the stair and down again; the plot sellers and their contract; both errands; tea; the lookout with its chest; and leaps at the railing.
import { one } from './climbs.mjs';

export const save = 'after-mission-6', as = { level: 9, coins: 600 }, opens = ['coffin-row', 'coffin-wall'];
const Y = 206.53, GANG = 'coffin-wall.plots', ROW = 158.54, back = (way) => [...way].reverse();
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
/** the landings of the stair in the rock, at its outer end and at its inner one, from the row's upper road up to the street */
const OUTER = [158.54, 164.55, 170.55, 175.18, 179.82, 184.45, 188.72, 193, 199.28, 205.56], INNER = [161.54, 167.55, 172.87, 177.5, 182.13, 186.59, 190.86, 196.14, 202.42];
/** up by the outer flight, back by the inner one: x, height, z */
const STAIR = [[-93.5, ROW, -122.8], ...INNER.flatMap((y, i) => [[-99.5, OUTER[i], -122.95, .35], [-99.5, y, -116.8, .35], [-100.9, y, -116.8, .35], [-100.9, OUTER[i + 1], -122.95, .35]]), [-95.6, 205.56, -122.81, .5], [-91, 206.2, -122.81, .7], [-88.6, Y, -122.8]];
const SOUTH = [[-88.3, Y, -118], [-88.2, Y, -112]], NORTH = [[-88.1, Y, -130], [-88, Y, -142], [-87.4, Y, -152], [-87.4, Y, -158.6], [-88.6, Y, -164.4], [-88.6, Y, -169.6], [-86, Y, -172], [-80, Y, -172.5]];
/** on the stair he turns first and goes on then, as one does on a landing 1.2 m deep */
const faces = async (w, x, z) => { for (let i = 0; i < 60; i++) { const s = await w.e.see(); if (!s) continue; const q = Math.atan2(-(x - s.x), -(z - s.z)) - s.yaw, a = Math.atan2(Math.sin(q), Math.cos(q)); if (Math.abs(a) < .12) return; await w.e.turn(a); await w.wait(16); } };
const go = async (w, what, way) => {
  for (const [i, [x, y, z, near = 1]] of way.entries()) {
    await heals(w); if (near < .5) await faces(w, x, z); await w.e.walk(x, z, near, 16, { flat: true }); const v = await w.is();
    if (Math.hypot(v.x - x, v.z - z) > near + .8 || Math.abs(v.y - y) > 1.1) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x}, ${y}, ${z}; is ${w.text(v)}`);
  } return w.check(what, true, w.text(await w.is()));
};
/** The railing holds him who walks. Over it goes only who leaps, as anywhere in the free city: then the umbrella opens by itself, and he comes down alive */
const rail = async (w, x, z) => {
  await w.put([x, Y, z], w.EAST, 1000); await w.p.keyboard.down('KeyW'); await w.wait(3000); let v = await w.is(); w.check(`the railing at ${z} holds him who walks`, Math.abs(v.y - Y) < .5 && Math.abs(v.x - x) < 4, w.text(v));
  await w.key('Space', 90); await w.wait(1500); await w.p.keyboard.up('KeyW'); v = await w.until((q) => q.st === 'move' && q.y < Y - 5, 40); await w.wait(1500); const e = await w.is(); w.check(`and a leap over it at ${z} does not kill him`, e.hp > 0, `${w.text(e)}`);
};
const paid = (w) => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0);
const use = async (w, what) => { const v = await w.until((q) => q.use, 6); w.check(what, !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(1800); w.say('   it says:', (await w.words(500)).slice(-200)); } };

export default [
  ['up', 260, async (w) => { if (!(await w.arrives('coffin-row/stop'))) return; await go(w, 'along the upper road to the stair in the rock', [[-85, ROW, -113], [-85, ROW, -121.6], [-88.4, ROW, -122.8]]); await go(w, 'up the stair to the coffin makers', STAIR); }],
  ['street', 200, async (w) => {
    await go(w, 'along the street to the bridge', NORTH); await go(w, 'into the hall and out again', [[-86, Y, -172], [-88.6, Y, -169.6], [-88.6, Y, -164.4], [-87.6, Y, -160.4], [-91, Y, -160], [-94.6, Y, -159.6], [-91, Y, -160]]);
    w.say('   the map says', await w.p.evaluate(() => window.one.mmo.area?.name ?? null));
  }],
  ['down', 260, async (w) => { await go(w, 'back to the stair', [[-87.6, Y, -160.4], [-87.4, Y, -152], [-88, Y, -142], [-88.1, Y, -130]]); await go(w, 'down to the row again', back(STAIR)); }],
  ['gang', 220, async (w) => {
    await w.arrives('coffin-wall/stop'); await go(w, 'to the plot sellers\' end', [[-88, Y, -150], [-88, Y, -130], ...SOUTH]); const had = await paid(w);
    for (let i = 0; i < 3 && (await paid(w)) === had; i++) { await w.until((q) => q.men, 70, GANG); if (!(await w.gang(GANG, [-88.6, Y, -106], w.SOUTH, { pays: false }))) return; await w.wait(3000); }
    w.check('the contract is paid', (await paid(w)) > had, w.text(await w.is()));
  }],
  ['errands', 260, async (w) => {
    let had = await paid(w); await w.put([-88.8, Y, -130], w.NORTH, 1500); await w.e.walk(-89.6, -127.2, .7, 14, { flat: true }); await use(w, 'the handles are to be had');
    await go(w, 'with them to the hall', [[-88, Y, -132], [-88, Y, -146], [-87.4, Y, -152], [-87.6, Y, -160.4], [-91, Y, -159.4]]); await w.e.walk(-93.1, -158.2, .5, 12, { flat: true }); await use(w, 'and the master takes them'); w.check('that one is paid', (await paid(w)) > had);
    had = await paid(w); await w.put([-88.4, Y, -112.6], w.WEST, 1500); await w.e.walk(-89.2, -113.4, .5, 12, { flat: true }); await use(w, 'the lanterns are to be had');
    await go(w, 'with them to the altar', [[-88.3, Y, -118], ...NORTH.slice(0, -2), [-85, Y, -171.8]]); await w.e.walk(-82.6, -172.7, .5, 12, { flat: true }); await use(w, 'and old Mrs. Ng takes them'); w.check('that one is paid as well', (await paid(w)) > had);
  }],
  ['tea', 40, (w) => w.counter([-88.4, Y, -173.6], w.NORTH, 'tea counter')],
  one({ id: 'climb', stop: 'coffin-wall/stop', what: 'the timber lookout', from: [-89.6, Y, -161.6], iron: [-87.4, -161.4], floor: 210.8, view: [-86.15, -161.1], chest: [-85.45, -162], down: [[-86.4, -161], [-88.8, -161], Y] }),
  ['rail', 140, async (w) => { for (const [x, z] of [[-86.8, -140], [-86.8, -112]]) await rail(w, x, z); }],
];

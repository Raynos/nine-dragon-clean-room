// The stone cutters' street under Coffin Row by keys, for somebody of level 9: from the row's travel stop down the stair in the rock, along the whole street, round the pier by the gallery, over the
// bridge's head to the northern end, and back up to the row; the stone thieves and their contract; both errands; noodles and the smith; the ledge on the pier with its chest; and leaps at the railing.
import { one } from './climbs.mjs';

export const save = 'after-mission-6', as = { level: 9, coins: 600 }, opens = ['coffin-row', 'coffin-river'];
const Y = 113.55, GANG = 'coffin-river.stones', LOW = 150, back = (way) => [...way].reverse();
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
/** the landings of the stair in the rock, at its outer end and at its inner one, from the street up to the row's lower road */
const OUTER = [113.46, 118.51, 123.55, 127.78, 132, 136, 140, 145, 150], INNER = [115.98, 121.03, 125.66, 129.89, 134, 138, 142.5, 147.5];
/** up by the outer flight, back by the inner one: x, height, z */
const STAIR = [[-82, Y, -122.8], [-86, Y, -122.8, .6], ...INNER.flatMap((y, i) => [[-99.5, OUTER[i], -122.95, .35], [-99.5, y, -116.8, .35], [-100.9, y, -116.8, .35], [-100.9, OUTER[i + 1], -122.95, .35]]), [-93.5, LOW, -122.8, .7], [-88.4, LOW, -122.6]];
const ROUND = [[-81.5, Y, -125.6], [-77.8, Y, -127.6], [-70.7, Y, -127.8, .8], [-70.7, Y, -132.8, .8], [-74.4, Y, -133.4, .8], [-81.4, Y, -134.6]], NORTH = [[-81.3, Y, -138], [-81.3, Y, -148.6], [-75, Y, -149.6], [-81, Y, -150.4], [-81.3, Y, -163]];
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
  ['down', 260, async (w) => { if (!(await w.arrives('coffin-row/stop'))) return; /* (past the gang of the lower road, which would come after him: his walk along it is coffin-row's) */ await w.put([-88.4, LOW + .05, -122.6], w.WEST, 1500); await go(w, 'down the stair from the row to the stone cutters', back(STAIR).slice(1)); }],
  ['round', 200, async (w) => { await go(w, 'round the pier by the gallery', ROUND); await go(w, 'over the head of the bridge to the northern end', NORTH); w.say('   the map says', await w.p.evaluate(() => window.one.mmo.area?.name ?? null)); }],
  ['up', 300, async (w) => { await go(w, 'back round the pier', [...back(NORTH), ...back(ROUND)]); await go(w, 'up to the row again', STAIR); }],
  ['gang', 220, async (w) => {
    await w.arrives('coffin-river/stop'); await w.put([-81.5, Y, -116], w.SOUTH, 1500); await go(w, 'to the stone thieves\' end', [[-81.7, Y, -107]]); const had = await paid(w);
    for (let i = 0; i < 3 && (await paid(w)) === had; i++) { await w.until((q) => q.men, 70, GANG); if (!(await w.gang(GANG, [-82.2, Y, -99], w.SOUTH, { pays: false }))) return; await w.wait(3000); }
    w.check('the contract is paid', (await paid(w)) > had, w.text(await w.is()));
  }],
  ['errands', 300, async (w) => {
    let had = await paid(w); await w.arrives('coffin-river/stop'); await go(w, 'to the sharpener', [[-81.3, Y, -152.6]]); await w.e.walk(-81, -154.4, .5, 12, { flat: true }); await use(w, 'the chisels are to be had');
    await go(w, 'with them round the pier to the cutter', [[-81.3, Y, -148.6], [-81.3, Y, -138], ...back(ROUND), [-81.5, Y, -114], [-81.7, Y, -104]]); await w.e.walk(-82, -103, .5, 12, { flat: true }); await use(w, 'and he takes them'); w.check('that one is paid', (await paid(w)) > had);
    had = await paid(w); await w.put([-79.2, Y, -145], w.NORTH, 1500); await w.e.walk(-78.7, -147.3, .5, 12, { flat: true }); await use(w, 'the paper is to be had');
    await go(w, 'with it to the square behind the pier', [[-81.3, Y, -143], [-81.3, Y, -138], ...back(ROUND).slice(0, 4)]); await w.e.walk(-77.4, -127.4, .5, 12, { flat: true }); await use(w, 'and the writer takes it'); w.check('that one is paid as well', (await paid(w)) > had);
  }],
  ['noodles', 40, (w) => w.counter([-81.9, Y, -127], w.NORTH, 'noodle counter')],
  ['smith', 40, (w) => w.counter([-82.45, Y, -146.4], w.WEST, 'smith\'s counter')],
  one({ id: 'climb', stop: 'coffin-river/stop', what: 'the ledge on the pier', from: [-79.6, Y, -135.4], iron: [-77.6, -134.3], floor: 118.27, view: [-77.6, -133.3], chest: [-76.1, -132.6], down: [[-79, -133.6], [-79.6, -135.4], Y] }),
  ['rail', 140, async (w) => { for (const [x, z] of [[-79.9, -139], [-70.6, -130.6]]) await rail(w, x, z); }],
];

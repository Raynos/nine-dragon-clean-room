// The wheel makers' street by keys: from the planks of the village's great wheel in beside their shed, up the street to the last stair and all the way back; down to the lower walk and up again; through both
// houses to their roofs; the count house and its men; a dry sail from the roof down to the wheel; over the drying floors by jumping; the hidden things; leaps at its edges; and the page opened again there.
import { whole } from './by-a-slow-hand.mjs';
export const save = 'after-mission-6', as = { level: 18, coins: 300 };
const Y = 400.13, F1 = 405.1, R = 409.5, LOW = 395.97;
export const IN = [[-184.6, -89.2, Y], [-181.4, -90.2, Y], [-177.6, -91, Y, .5], [-181.4, -90.2, Y], [-184.6, -91.6, Y, .4], [-184.7, -95, Y, .4], [-186.4, -98.4, Y]], UP = [[-186.6, -106, Y], [-186.4, -112, Y], [-184.6, -119, Y], [-184, -127, Y], [-182, -131.4, Y, .5], [-181.6, -138, Y, .5], [-181.6, -154, Y, .5]];
/** (a leg of the tower stands before the stair's head: one goes round it) */
export const DOWN = [[-184.4, -119, Y], [-184, -121.4, Y, .4], [-182.1, -121.8, Y, .4], [-182, -123.8, Y, .4], [-180, -123.9, Y, .4], [-179, -124.4, Y, .4], [-179, -129.4, 398, .4], [-177.5, -129.4, 398, .4], [-177.6, -123.6, LOW, .4], [-177.4, -116, LOW], [-177.6, -106, LOW], [-177.4, -97, LOW]];
const goes = async (w, what, way) => {
  for (const [i, [x, z, y, near = .7]] of way.entries()) { await w.e.walk(x, z, near, 20, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .7 || Math.abs(v.y - y) > .8) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x}, ${y}, ${z}; is ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
};
export default [
  ['through', 240, async (w) => {
    if (!(await w.arrives('hanging-village/stop'))) return; await w.put([-189.6, 400.11, -88.8], Math.PI / 2, 2500); if (!(await goes(w, 'over the planks to the basket, and from there into the street', IN))) return; if (!(await goes(w, 'up the street and along the tower to the last stair', UP))) return;
    await goes(w, 'and all the way back to the planks', [...IN, ...UP].reverse());
  }],
  ['lower', 200, async (w) => { await w.put([-184.4, Y, -117], Math.PI, 1500); if (await goes(w, 'down the stair to the lower walk and to its end', DOWN)) await goes(w, 'and up again', [...DOWN].reverse()); }],
  ['houses', 240, async (w) => {
    await w.put([-187.6, Y, -111], -Math.PI / 2, 1500); await goes(w, 'into the sail loft, up its two flights and out on the roof', [[-190.8, -111, Y, .4], [-194, -112.4, Y, .5], [-197.7, -112.4, Y, .4], [-197.5, -106.1, Y, .3], [-198.9, -106.2, Y + .3, .4], [-198.9, -113.4, F1, .4], [-197, -113.7, F1, .3], [-197, -106.4, R, .5], [-194, -106.4, R]]);
    await w.put([-187.6, Y, -100.6], -Math.PI / 2, 1500); await goes(w, 'into the tea house, up its two flights and out on the roof', [[-191.6, -100.6, Y, .4], [-192, -102.1, Y, .3], [-200.2, -102.1, F1, .4], [-200.4, -100.4, F1, .3], [-193, -100.4, R, .5], [-193, -97, R]]);
  }],
  ['work', 200, async (w) => {
    await whole(w, 19); await w.put([-198.4, Y, -119.6], -Math.PI / 2, 5000); await w.gang('wheel-makers.counters', [-206.6, Y, -101.6], -Math.PI / 2, { men: 3, most: 120 }); await goes(w, 'through the count house into the strong room, and out by the door again', [[-206, -101.6, Y, .4], [-211, -101.6, Y, .5], [-213.8, -103.7, Y, .4], [-216.4, -103.7, Y, .4], [-213.8, -103.7, Y, .4], [-211, -101.6, Y, .5], [-206, -101.6, Y, .4]]); await w.find([-217.3, Y, -98.6], -Math.PI / 4, 'cash box in the strong room behind them');
    const says = () => w.p.evaluate(() => document.querySelector('.mmo-track')?.innerText.replace(/\s+/g, ' ') ?? ''); let told = ''; for (let i = 0; i < 40 && !/dry sail/i.test(told = await says()); i++) await w.wait(500); w.check('then he is asked for a dry sail', /dry sail/i.test(told), told.slice(0, 200));
    await w.put([-195.4, R, -108], Math.PI * .75, 1500); let v = await w.until((q) => /sail/i.test(q.use ?? ''), 5); if (!w.check('the sail is there to take', /sail/i.test(v.use ?? ''), w.text(v))) return; await w.key('KeyE'); await w.wait(900);
    await w.put([-192.4, Y, -119.6], -Math.PI * .8, 1500); await goes(w, 'to the wheel on trial', [[-194.2, -122.4, Y, .4]]); v = await w.until((q) => /sail/i.test(q.use ?? ''), 5); w.check('he takes the sail', /sail/i.test(v.use ?? ''), w.text(v)); const had = v.coins; await w.key('KeyE'); await w.wait(1800); v = await w.is(); w.check('and it is paid', v.coins > had, w.text(v));
  }],
  ['floors', 150, async (w) => {
    await whole(w, 19); await w.put([-195.2, R, -113.8], Math.PI / 2, 1500);
    for (const [x, z, top] of [[-192.6, -113.8, .55], [-192.6, -111.6, 1.1], [-192.6, -109.4, 1.6]]) {
      for (let i = 0; i < 5; i++) { const q = await w.is(); if (Math.hypot(x - q.x, z - q.z) < .8 && Math.abs(q.y - R - top) < .3) break; await w.p.evaluate((f) => { window.one.game.cam.yaw = f + Math.PI; }, Math.atan2(x - q.x, z - q.z)); await w.p.keyboard.down('KeyW'); await w.key('Space', 60); /* (held as a player holds it: at the edge his hands take hold, and he has to pull himself up) */ await w.wait(i ? 1300 : 420); await w.p.keyboard.up('KeyW'); await w.wait(900); }
      const v = await w.is(); w.check(`by jumping on to the drying floor ${top} m over the roof`, Math.abs(v.y - R - top) < .15, w.text(v));
    }
    await w.shot?.('the topmost drying floor'); await w.find([-192.6, R + 1.62, -108.8], 0, 'iron chest on the topmost floor'); await w.find([-178.6, LOW, -97], 0, 'satchel on the lower walk');
  }],
  ['edges', 200, async (w) => {
    for (const [what, x, z, turn, y] of [['the street over the lower walk', -183, -128, 90, Y], ['the rail beside the great wheel', -185.4, -96.4, 90, Y], ['the yard\'s north', -196, -126, 180, Y], ['the lower walk', -177, -110, 90, LOW]]) {
      await w.put([x, y, z], turn * Math.PI / 180, 700); await w.p.keyboard.down('KeyW'); await w.p.keyboard.down('ShiftLeft'); await w.wait(500); await w.p.keyboard.press('Space'); await w.wait(1900); await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('ShiftLeft'); await w.wait(900);
      const v = await w.until((q) => !/glide|fall/.test(w.text(q)), 40); await w.wait(700); const is = await w.is(); w.check(`he leaps at ${what}, over it or not, and is alive and on something afterwards`, is.hp > 0 && !/glide|fall/.test(w.text(is)) && Math.abs(is.y - v.y) < 3, w.text(is));
    }
  }],
  ['again', 90, async (w) => { await w.put([-186.4, Y, -112], Math.PI, 1500); await w.again('in the street'); }],
];

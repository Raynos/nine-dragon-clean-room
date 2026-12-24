// The west bank of the Black Streets, by keys: from the district's stop over the bridge, up to the first deck and its gang, down by the stairwell to the hall and the last wall, and back over
// the river; the trader; the crate that came by boat; up the pipes to the street above. (No leaps at the rails: in the free city he may go over them.)
export const save = 'after-mission-6', as = { level: 11, coins: 600 }, opens = ['black-streets', 'black-streets-west'];
const Y = 18.05, RATS = 'black-streets-west.rats';
/** the pipes' ledges and the street above: x, z, height */ const STEPS = [[-75.3, 90.22, 19.58], [-76.85, 90.33, 21.13], [-75.3, 90.22, 22.68], [-76.85, 90.33, 24.23], [-78.46, 90.88, 26]];
const here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x: +x.toFixed(1), y: +y.toFixed(2), z: +z.toFixed(1) }; });
async function goes(w, what, way) {
  for (const [x, z] of way) { await w.e.walk(x, z, .8, 16, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 2 || Math.abs(q.y - Y) > .6) { w.check(what, false, `on the way to ${x}, ${z}: ${JSON.stringify(q)}`); return false; } }
  w.check(what, true, JSON.stringify(await here(w))); return true;
}
const use = async (w, what) => { const v = await w.until((q) => q.use, 6); w.check(what, !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(1800); } };
export default [
  ['there and back', 300, async (w) => {
    if (!(await w.arrives('black-streets/stop'))) return; await w.put([-53.4, Y, 121.5], w.WEST, 2500);
    await goes(w, 'over the bridge', [[-55.6, 119.5], [-61, 119.5], [-67, 119.5]]);
    await goes(w, 'up to the market', [[-68.8, 113.2], [-70.2, 106.3], [-71.9, 101.1]]);
    await goes(w, 'and back, by the stairwell to the hall and the last wall', [[-70.2, 106.3], [-68.8, 113.2], [-68.8, 120.3], [-70.6, 127.4], [-72.2, 129.3], [-73, 131.2], [-74.2, 135], [-76.6, 138.5], [-77.6, 143], [-79.5, 146.4], [-81.7, 150.9], [-81.9, 153.9]]);
    await w.again('at the last wall');
    await goes(w, 'and home over the river', [[-79.5, 146.4], [-77.6, 143], [-76.6, 138.5], [-74.2, 135], [-73, 131.2], [-72.2, 129.3], [-70.6, 127.4], [-68.8, 120.3], [-61, 119.5], [-55.6, 119.5]]);
  }],
  ['gang', 240, async (w) => { if (!(await w.gang(RATS, [-71.9, Y, 101.1], w.NORTH, { pays: false }))) return; w.check('the wharf rats are beaten', true, w.text(await w.is())); }],
  // (work hangs out at the board: he takes the crate's there, by its name)
  ['crate', 120, async (w) => {
    await w.put([-69.3, Y, 125.4], w.WEST, 1500); const v = await w.until((q) => q.use, 6); w.check('the board has work', v.use === 'Look for work', w.text(v)); await w.key('KeyE'); await w.wait(900); w.say('   it says:', await w.words(400)); w.check('he takes the crate\'s', await w.press('It came by boat'), ''); await w.wait(900); await w.key('Escape'); await w.wait(600);
    await goes(w, 'to the boatman', [[-68.8, 120.3], [-68.8, 114]]); await w.e.walk(-67.4, 112.4, .5, 8, { flat: true }); await use(w, 'the crate is to be had');
    await goes(w, 'with it to the hall', [[-68.8, 114], [-68.8, 120.3], [-70.6, 127.4], [-72.2, 129.3], [-73, 131.2], [-74.2, 135], [-76.6, 138.5], [-77.6, 143], [-79.4, 147.2]]); await use(w, 'and he takes it');
  }],
  // from ledge to ledge: toward it, a leap, and a second one in the air
  ['pipes', 90, async (w) => {
    await w.put([-74.6, Y, 91.6], w.NORTH, 1500); let q = await here(w);
    for (const [x, z, y] of STEPS) {
      for (let go = 0; go < 4 && q.y < y - .25; go++) {
        await w.p.evaluate(([dx, dz]) => { window.one.game.cam.yaw = Math.atan2(-dx, -dz); }, [x - q.x, z - q.z]); await w.wait(150); await w.p.keyboard.down('KeyW'); await w.wait(60); await w.key('Space', 50); await w.wait(330); await w.key('Space', 50);
        for (let i = 0; i < 25; i++) { await w.wait(60); q = await here(w); if (Math.hypot(q.x - x, q.z - z) < .3) break; } await w.p.keyboard.up('KeyW'); await w.wait(900); q = await here(w); w.say(`   to ${y}: ${JSON.stringify(q)}`);
      }
      if (!w.check(`he stands on the ledge at ${y}`, q.y > y - .25, JSON.stringify(q))) return;
    }
  }],
];

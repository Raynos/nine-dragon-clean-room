// The roofs of the Four Towers, by keys: up from the servants' lane in the water carriers' hoist, over the market, the planks, the street of huts and the hanging bridge to the cinema, and back; down
// the iron stair to the lofts and up again; the gang there; the reel for the cinema; and down in the hoist. As one is who comes there: on level 17.
export const save = 'after-mission-6', as = { level: 17, coins: 600 }, opens = ['mill-roofs'];
const MARKET = 453.68, HUTS = 457.68, LOFTS = 440.7, LANE = 330, ROPES = 'mill-roofs.ropes', LEDGE = [151.32, -148.5], NEST = [151.92, -150];
const here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x, y, z }; });
async function goes(w, what, way) {
  for (const [x, z, y] of way) { await w.e.walk(x, z, .7, 25, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 1.6 || Math.abs(q.y - y) > .7) { w.check(what, false, `on the way to ${x}, ${z}, ${y}: ${JSON.stringify(q)}`); return false; } }
  w.check(what, true, JSON.stringify(await here(w))); return true;
}
const pulls = async (w, what, y) => { const v = await w.is(); w.check(`${what}: the handle is there`, !!v.use, w.text(v)); await w.p.keyboard.down('KeyE'); await w.wait(900); await w.p.keyboard.up('KeyE'); await w.wait(9000); const q = await here(w); w.check(what, Math.abs(q.y - y) < .8, JSON.stringify(q)); };
const takes = async (w, what) => { const v = await w.is(); w.check(what, !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(1800); } };
const OVER = [[146, -148.2, MARKET], [147.3, -161, MARKET], [157, -161.2, MARKET], [157, -171.8, HUTS], [157, -178, HUTS], [157.1, -184.3, HUTS + 1.08], [157.2, -191, HUTS], [157, -196.9, HUTS]], FILM = [[154.6, -212.9, MARKET], [153.2, -214.6, MARKET], [150.9, -219.6, MARKET + 1.08]];
const DOWN = [[157, -171.8, HUTS], [150.4, -171.8, HUTS], [150.3, -185.6, 449.19], [148.45, -186.3, 449.19], [148.45, -172, LOFTS], [144.5, -172, LOFTS], [141.6, -178, LOFTS]];
export default [
  ['round', 420, async (w) => {
    if (!(await w.arrives('four-towers/stop'))) return;
    await w.put([140.7, LANE + .1, -139.6], w.NORTH, 3000); await pulls(w, 'up from the lane in the hoist', MARKET);
    if (await goes(w, 'over the market, the planks, the huts and the hanging bridge to the cinema', [...OVER, ...FILM])) await goes(w, 'and back', [...OVER, ...FILM].reverse());
    await w.put([157, HUTS + .1, -171.8], w.NORTH, 1500); if (await goes(w, 'down the iron stair to the lofts', DOWN)) await goes(w, 'and up again', DOWN.slice(0, -1).reverse());
    await w.put([146, MARKET + .1, -148.5], w.SOUTH, 1500); await goes(w, 'into the cage', [[145, -145.7, MARKET]]); await pulls(w, 'down to the lane', LANE);
  }],
  ['climb', 90, async (w) => {
    await w.arrives('mill-roofs/stop'); await w.put([151.2, MARKET + .1, -148], w.NORTH, 1500);
    for (const [what, at, floor] of [['on to the ledge', LEDGE, 460], ['on to the lookout', NEST, 466.2]]) {
      let v = {}; for (let i = 0; i < 3; i++) { await w.p.evaluate(([a, b, up]) => { const { hero, cam } = window.one.game; cam.yaw = Math.atan2(a - hero.pos.x, b - hero.pos.z) + Math.PI; cam.pitch = Math.atan2(up - hero.pos.y, 6); }, [...at, floor]); await w.wait(700); await w.key('KeyQ'); await w.wait(2800); v = await w.is(); if (Math.abs(v.y - floor) < .6) break; w.say('   not yet:', w.text(v)); }
      if (!w.check(`his line takes him ${what}`, Math.abs(v.y - floor) < .6, w.text(v))) return;
    }
  }],
  ['gang', 240, async (w) => {
    await w.arrives('mill-roofs/stop'); await w.put([143.6, LOFTS + .1, -173.5], w.NORTH, 1500); const paid = () => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0), had = await paid();
    for (let i = 0; i < 3 && (await paid()) === had; i++) { await w.until((q) => q.men, 60, ROPES); if (!(await w.gang(ROPES, [142.5, LOFTS, -178], w.NORTH, { pays: false }))) return; await w.wait(3000); }
    w.check('the contract is paid', (await paid()) > had, w.text(await w.is()));
  }],
  ['reel', 240, async (w) => {
    await w.arrives('mill-roofs/stop'); await w.put([152.6, MARKET + .1, -145.2], w.NORTH, 1500); await w.e.walk(153.6, -145.4, .5, 10, { flat: true }); await takes(w, 'the reel is to be had');
    await w.put([157, HUTS + .1, -196], w.NORTH, 1500); await goes(w, 'with the reel over the bridge', [[157, -196.9, HUTS], [154.6, -212.9, MARKET], [153.4, -214.4, MARKET]]); await takes(w, 'and he gives it to the projectionist');
  }],
];

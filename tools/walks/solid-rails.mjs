// Railings that were only drawn until 24 December 2026, or that he came over without a leap, tried by keys: down the whole stair from Dragon Gate Square into the Night Market and at the railings of its landings; and at Riverside along the
// quay's chain, over the bridge between its parapets and up the covered bridge's stair. He walks, sprints and dashes at each and does not leap: over a railing he may leap.
import { along, to } from '../zone/by-the-floors.mjs';

/** from a place he runs and dashes that way (degrees, 0 to +z, 90 to +x) for two seconds and stands */
async function at(w, what, [x, y, z], deg, least) {
  await w.put([x, y + .1, z], deg * Math.PI / 180, 900); let low = Infinity, v = {};
  // (on a flight the view swings round by itself, and W took him up when he was to go down: a hand on the mouse holds it)
  const aim = () => w.p.evaluate((yaw) => { window.one.game.cam.yaw = yaw; }, deg * Math.PI / 180 + Math.PI); await aim(); await w.p.keyboard.down('KeyW'); await w.wait(250); await w.p.keyboard.down('ShiftLeft');
  for (let i = 0; i < 28; i++) { await aim(); await w.wait(70); v = await w.is(); low = Math.min(low, v.y); } await w.p.keyboard.up('ShiftLeft'); await w.p.keyboard.up('KeyW'); await w.wait(1500); v = await w.is(); low = Math.min(low, v.y);
  w.check(`${what}, at ${deg} degrees: holds him`, low > least, `from ${x.toFixed(1)}, ${z.toFixed(1)}, y ${y.toFixed(1)}; lowest ${low.toFixed(1)}, ${w.text(v)}`);
}
/** At each railing: the side he can walk to, by the floors the arrow goes by, then there by the W key, and at the railing straight and aslant. Its middle, the floor's height, and its turn as its body has it */
async function rails(w, from, list) {
  await w.wait(1200);
  for (const [name, x, y, z, turn] of list) {
    const side = await w.p.evaluate(([x, y, z, a]) => { const { game } = window.one, nav = game.fight.nav.far ?? game.fight.nav; for (const k of [1, -1]) { const to = { x: x + Math.sin(a) * k * 1.3, y, z: z + Math.cos(a) * k * 1.3 }, way = nav.path(game.hero.pos, to, 3_000_000), end = way?.at(-1); if (end && Math.hypot(end.x - to.x, end.z - to.z) < .7 && Math.abs(end.y - y) < .9) return { k, at: [to.x, y, to.z] }; } return null; }, [x, y, z, turn * Math.PI / 180]);
    if (!w.check(`${name}: he can walk to it from ${from}`, !!side)) continue; if ((await to(w, name, side.at)) === false) continue;
    const out = turn + (side.k > 0 ? 180 : 0); for (const by of [0, 45, -45]) await at(w, name, side.at, out + by, y - 1.2);
  }
}
/** the middle of the Drowned Market's hall, and its ring's floor (src/districts/drowned-market/where.ts) */
const MARKET = { x: 120, y: 103, z: 140 };
const TURNS = [[12.3, 90.6], [18.8, 90.6], [18.8, 87.4], [12, 87.4]];
export default [
  ['market stair', 330, async (w) => {
    if (!(await w.arrives('dragon-gate/stop'))) return; await w.wait(1200);
    await along(w, Array.from({ length: 17 }, (_, f) => { const [x, z] = TURNS[f % 4], y = 250 - 3 * Math.ceil(f / 2); return [`the stair, ${y} m`, [x, y, z]]; }));
    for (const deg of [90, 60, 120]) await at(w, 'the top landing', [18.2, 247, 91], deg, 246); await at(w, 'the top landing, to the gorge', [18.6, 247, 87.4], 180, 246); await at(w, 'the landing under it, to the gorge', [12, 244, 87.6], 180, 243);
  }],
  ['quay', 300, async (w) => {
    if (!(await w.arrives('riverside/stop'))) return; await w.wait(1200);
    // along the chain, and over the bridge from end to end
    await w.put([-68.8, 64.1, -53], 0, 900); await along(w, [['along the chain', [-65.8, 64, -62]], ['to its northern end', [-63.4, 64, -69]]]); // (from there on to the bridge's stair the bank stood open once)
    for (const deg of [100, 130, 60]) await at(w, 'the chain by the bridge stair', [-62.8, 64, -71.4], deg, 63);
    for (const [x, z, deg] of [[-65.6, -60, 72], [-65.6, -60, 40], [-63.4, -67, 100]]) await at(w, 'the chain', [x, 64, z], deg, 63);
    await w.put([-43, 67.9, -82], 0, 900); await along(w, [['over the bridge', [-57, 67.8, -82]]]); for (const [x, deg] of [[-50, 0], [-50, 180], [-46, 215], [-54, 30]]) await at(w, 'the bridge\'s parapet', [x, 67.8, -82], deg, 67);
    for (const deg of [0, 180, 215]) await at(w, 'the covered bridge\'s stair', [-56.6, 67.8, -112], deg, 63.5);
  }],
  // the railings most people pass, one part a district: he comes by the travel stop, goes to each by the W key, and runs and dashes at it, straight and aslant
  ['kite', 420, async (w) => { if (await w.arrives('kite-roofs/stop')) await rails(w, 'kite-roofs/stop', [['by the stop, the long one', 168.2, 395, -141.75, 96.56], ['north of the stop', 167.35, 395, -150.2, -86.78], ['at the street\'s bend', 170.31, 395, -124.29, -82.97]]); }],
  ['well', 420, async (w) => { if (await w.arrives('the-well/stop')) await rails(w, 'the-well/stop', [['the upper street', -20.34, 216.4, 28.73, 59.05], ['the upper street\'s end', -16.84, 216.4, 27.15, 150.46], ['the hall\'s street', 16.1, 211, 83.03, 0]]); }],
  ['village', 300, async (w) => { if (await w.arrives('hanging-village/stop')) await rails(w, 'hanging-village/stop', [['the first row, by the stop', -173.46, 333.4, -131.9, -90]]); }],
  ['red door', 300, async (w) => { if (await w.arrives('red-door/stop')) await rails(w, 'red-door/stop', [['under the square', 164.44, 223, 22.95, 30.81]]); }],
  ['gardeners', 420, async (w) => {
    if (!(await w.arrives('cloud-gardens/stop'))) return; await w.wait(1200);
    // (down all three flights by keys, and up again; then at the upper flight's railing, which he came over in a dash down)
    await along(w, [['to the wicket', [205.6, 412, -129.8]], ['down the upper flight', [203.6, 406.33, -140.3]], ['down the middle one', [204.9, 400.67, -129.9]], ['down to the lane', [203.55, 395, -140.6]], ['up to the middle flight', [204.9, 400.67, -129.9]], ['and to the upper one', [203.6, 406.33, -140.3]]]);
    for (const [z, deg] of [[-134, -90], [-134, -120], [-134, -150], [-137, -150], [-138, -60]]) await at(w, 'the upper flight', [203.55, 406.33 + (z + 139.7) / 9.2 * 5.67, z], deg, 404.5); await at(w, 'the landing under it', [203.6, 406.33, -140.3], 180, 404.5);
  }],
  ['market', 480, async (w) => {
    if (!(await w.arrives('drowned-market/stop'))) return; await w.wait(1200); const hall = (deg, r, y) => { const a = deg * Math.PI / 180; return [MARKET.x + Math.cos(a) * r, y, MARKET.z - Math.sin(a) * r]; };
    // (down each stair as far as the water, along its middle; then at both its railings, at its top and 4.6 m down, outwards, inwards and aslant. He slides on down the steps along a railing, so 10 m lower is no fall yet: the water is 39 m under the ring)
    for (const [name, h] of [['the eastern stair', -12.2], ['the western stair', 167.8]]) {
      await along(w, [[`${name}, its head`, hall(h, 25.6, MARKET.y)], ...[1, 2, 3].map((k) => [`${name}, ${(4.6 * k).toFixed(1)} m down`, hall(h + 1 + k * 22.5, 22.6, MARKET.y - 4.6 * k)])]);
      for (const k of [0, 1]) for (const turn of [0, 45, 180, 135]) { const a = h + 1 + k * 22.5; await at(w, `${name}, ${k ? '4.6 m down' : 'the top'}`, hall(a, 22.6, MARKET.y + .3 - 4.6 * k), a + 90 + turn, MARKET.y - 4.6 * k - 10); }
    }
  }],
];

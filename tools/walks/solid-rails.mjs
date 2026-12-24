// Railings that were only drawn until 24 December 2026, tried by keys: down the whole stair from Dragon Gate Square into the Night Market and at the railings of its landings; and at Riverside along the
// quay's chain, over the bridge between its parapets and up the covered bridge's stair. He walks, sprints and dashes at each and does not leap: over a railing he may leap.
import { along } from '../zone/by-the-floors.mjs';

/** from a place he runs and dashes that way (degrees, 0 to +z, 90 to +x) for two seconds and stands */
async function at(w, what, [x, y, z], deg, least) {
  await w.put([x, y + .1, z], deg * Math.PI / 180, 900); let low = Infinity, v = {}; await w.p.keyboard.down('KeyW'); await w.wait(250); await w.p.keyboard.down('ShiftLeft');
  for (let i = 0; i < 14; i++) { await w.wait(140); v = await w.is(); low = Math.min(low, v.y); } await w.p.keyboard.up('ShiftLeft'); await w.p.keyboard.up('KeyW'); await w.wait(1500); v = await w.is(); low = Math.min(low, v.y);
  w.check(`${what}, at ${deg} degrees: holds him`, low > least, `lowest ${low.toFixed(1)}, ${w.text(v)}`);
}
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
];

// Chow in her hall behind Coffin Row's upper road (src/zone/open/chow.ts, src/districts/coffin-row/hall.ts): in from the road by keys, down an aisle, into the washroom and out again;
// then up to three goes at her with the slow hand of by-a-slow-hand.mjs, at her own level. She is still shut, and there for this walk alone.
import { bout } from './by-a-slow-hand.mjs';
export const save = 'after-mission-6', as = { level: 8, coins: 300 }, brings = ['tests/foes/ledger.ts', 'src/combat/balance.ts'];
export const sets = [['src/zone/open/chow.ts', 'closed: true, ', '']];
export default [
  ['hall', 150, async (w) => {
    if (!await w.arrives('coffin-row/stop')) return; const Y = 158.54, way = [['before the doorway', -84.6, -102.1], ['through the passage', -92, -102.12], ['past her desk into the next aisle', -93.6, -105.3], ['down that aisle', -103.9, -105.3], ['round its end', -105.1, -102.12], ['into the washroom', -109, -102.12]];
    const goes = async (all) => { for (const [what, x, z] of all) { const r = await w.e.walk(x, z, 0.6, 14); if (!w.check(what, r.d < 0.8 && Math.abs(r.y - Y) < 0.5, `${r.x.toFixed(1)}, ${r.z.toFixed(1)}, y ${r.y.toFixed(2)}, ${r.took.toFixed(1)} s, stuck ${r.side} times`)) return false; } return true; };
    if (await goes(way)) await goes([...way].reverse().map(([what, x, z]) => [`back: ${what}`, x, z]));
  }],
  ['chow', 620, async (w) => { await bout('Chow', 'chow', 'coffin-row/stop')(w); }],
];

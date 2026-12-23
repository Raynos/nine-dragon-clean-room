// Heads who stay shut until somebody has fought them on the page: Szeto on her gantry (src/zone/open/szeto.ts), and Chow in her hall behind Coffin Row's upper road (chow.ts).
// For this walk alone they are there. By real keys, with the slow hand of by-a-slow-hand.mjs, up to three goes at each. Chow's hall is walked first: in from the road, down an aisle, out again.
import { bout, whole } from './by-a-slow-hand.mjs';
export const save = 'after-mission-6', as = { level: 15, coins: 300 }, brings = ['tests/foes/ledger.ts', 'src/combat/balance.ts'];
export const sets = [['src/zone/open/szeto.ts', 'closed: true, ', ''], ['src/zone/open/chow.ts', 'closed: true, ', '']];
export default [
  ['opens', 90, async (w) => { await w.arrives('sparrow-town/stop'); }],
  ['hall', 150, async (w) => {
    if (!await w.arrives('coffin-row/stop')) return; const Y = 158.54, way = [['before the doorway', -84.6, -102.1], ['through the passage', -92, -102.12], ['past her desk into the next aisle', -93.6, -105.3], ['down that aisle', -103.9, -105.3], ['round its end', -105.1, -102.12], ['into the washroom', -109, -102.12]];
    const goes = async (all) => { for (const [what, x, z] of all) { const r = await w.e.walk(x, z, 0.6, 14); if (!w.check(what, r.d < 0.8 && Math.abs(r.y - Y) < 0.5, `${r.x.toFixed(1)}, ${r.z.toFixed(1)}, y ${r.y.toFixed(2)}, ${r.took.toFixed(1)} s, stuck ${r.side} times`)) return false; } return true; };
    if (await goes(way)) await goes([...way].reverse().map(([what, x, z]) => [`back: ${what}`, x, z]));
  }],
  ['chow', 620, async (w) => { await whole(w, 8); await bout('Chow', 'chow', 'coffin-row/stop')(w); }],
  ['szeto', 620, async (w) => { await whole(w, 15); await bout('Szeto', 'szeto', 'sparrow-town/stop')(w); }],
];

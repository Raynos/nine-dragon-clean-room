// Szeto on her gantry (src/zone/open/szeto.ts), who stays shut until somebody has fought her on the page: for this walk alone she is there. By real keys, with the slow hand of
// by-a-slow-hand.mjs, up to three goes, at her own level. First he goes to her on foot from the travel stop: down the steel stair (src/districts/sparrow-town/way-down.ts), in by the
// flap, round the three gaps in her deck, and out again and up.
import { bout, whole } from './by-a-slow-hand.mjs';
export const save = 'after-mission-6', as = { level: 15, coins: 300 }, brings = ['tests/foes/ledger.ts', 'src/combat/balance.ts'];
export const sets = [['src/zone/open/szeto.ts', 'closed: true, ', '']];
/** the street's own metres (src/districts/sparrow-town/where.ts): along it to the south, out to the drop */
const LEAN = 1.93 * Math.PI / 180, spot = (s, q) => [190.95 + Math.sin(LEAN) * s - Math.cos(LEAN) * q, 189 + Math.cos(LEAN) * s + Math.sin(LEAN) * q];
export default [
  ['opens', 90, async (w) => { await w.arrives('sparrow-town/stop'); }],
  ['on foot', 150, async (w) => {
    if (!await w.arrives('sparrow-town/stop')) return; const way = [['before the open rail', 2.05, 1.4, 103], ['the upper landing', 2.05, 3.4, 103], ['down the steps', 10.8, 3.6, 97], ['the lower landing', 10.6, 5.5, 97], ['before the flap', 9.5, 5.8, 97], ['on her deck', 9.5, 8.6, 97], ['round the first gap', 13.3, 10.9, 97], ['round the second', 18.9, 7.7, 97], ['round the third', 24, 10.8, 97], ['to her', 27.6, 9.4, 97]];
    const goes = async (all) => { for (const [what, s, q, y] of all) { const [x, z] = spot(s, q), r = await w.e.walk(x, z, 0.5, 14, { flat: true }); if (!w.check(what, r.d < 0.7 && Math.abs(r.y - y) < 0.5, `y ${r.y.toFixed(2)}, ${r.took.toFixed(1)} s, stuck ${r.side} times, still ${r.d.toFixed(1)} m`)) return false; } return true; };
    if (await goes(way)) await goes([...way].reverse().map(([what, ...at]) => [`back: ${what}`, ...at]));
  }],
  ['szeto', 620, async (w) => { await whole(w, 15); await bout('Szeto', 'szeto', 'sparrow-town/stop')(w); }],
];

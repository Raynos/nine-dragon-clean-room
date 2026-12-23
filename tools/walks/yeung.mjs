// The long gallery in the garden tower (src/districts/four-towers/gallery.ts), and Yeung in it. By real keys: from the travel stop over the steps into the lift, up, down the whole
// length of the room and back, and down again to the road. Then up once more, and up to three goes at him with the slow hand of by-a-slow-hand.mjs.
// (He is shut until somebody has fought him so: for this walk alone he is there.)
import { bout, whole } from './by-a-slow-hand.mjs';
export const save = 'after-mission-6', as = { level: 16, coins: 300 }, brings = ['tests/foes/ledger.ts', 'src/combat/balance.ts'];
export const sets = [['src/zone/open/yeung.ts', 'closed: true, ', '']];
export default [
  ['gallery', 160, async (w) => {
    if (!await w.arrives('four-towers/stop')) return;
    const goes = async (all) => { for (const [what, x, z, y] of all) { const r = await w.e.walk(x, z, 0.5, 16, { flat: true }); if (!w.check(what, r.d < 0.75 && Math.abs(r.y - y) < 0.6, `y ${r.y.toFixed(2)}, ${r.took.toFixed(1)} s, stuck ${r.side} times, still ${r.d.toFixed(1)} m`)) return false; } return true; };
    // (the handle is held, as a player holds it)
    const rides = async (what, y) => { await w.e.free(); await w.e.hold('KeyE', true); await w.p.waitForTimeout(900); await w.e.hold('KeyE', false); await w.p.waitForTimeout(3200); const s = await w.e.see(); return w.check(what, !!s && Math.abs(s.y - y) < 0.6, `x ${s?.x.toFixed(1)}, z ${s?.z.toFixed(1)}, y ${s?.y.toFixed(2)}`); };
    if (!await goes([['before the steps', 133, -146.4, 330], ['in the lift', 139.35, -146.4, 330.6]]) || !await rides('up to the gallery', 340.3)) return;
    if (!await goes([['by the table', 142.6, -151.9, 340.3], ['past the glass', 138.2, -154.6, 340.3], ['at the far end', 140.4, -162.5, 340.3], ['back at the doors', 140.4, -144.4, 340.3]]) || !await rides('down to the lobby', 330.6)) return;
    await goes([['out on the road', 133, -146.4, 330]]);
  }],
  ['yeung', 620, async (w) => { await whole(w, 16); await bout('Yeung', 'yeung', 'four-towers/stop')(w); }],
];

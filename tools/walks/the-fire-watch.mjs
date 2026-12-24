// Captain Pui and the three of the fire watch in the Night Market (src/zone/open/pui.ts), all their camps still standing: by real keys and the slow hand of by-a-slow-hand.mjs, for somebody
// of the level that comes here after the second mission, up to three goes. He knows nothing of the hose and the canvas and only does what the signs say; so it has to go without them too.
import { bout, whole } from './by-a-slow-hand.mjs';
export const save = 'after-mission-6', as = { level: Number(process.env.LEVEL ?? 4), coins: 300 }, brings = ['tests/foes/ledger.ts', 'src/combat/balance.ts'];
export default [
  ['opens', 60, async (w) => { await w.open(); }],
  ['pui', 620, async (w) => { if (!(await w.arrives('night-market/stop'))) return; const n = await w.p.evaluate(() => window.one.visit.won.camps.length); w.check('none of the camps is beaten', n === 0, `${n}`); await whole(w, as.level); await bout('Pui', 'pui', 'night-market/stop')(w); }],
  // (he has only to be told once: whoever comes again finds them satisfied)
  ['after', 60, async (w) => { const how = await w.p.evaluate(() => [window.one.visit.won.heads.includes('pui'), window.one.visit.file.mine.parts.length > 0]); w.check('the book has him', how[0]); }],
];

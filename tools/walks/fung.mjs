// Fung on her deck behind the sixth wind engine (src/zone/open/fung.ts), once the story has ended: a leap at its rail, through the gate on foot, then the fight itself by real keys
// with the slow hand of by-a-slow-hand.mjs, up to three goes. He knows nothing of the wind and the felt steps, and only does what the signs say; so it has to go without them too.
import { loses } from './bosses-again.mjs';
import { bout, whole } from './by-a-slow-hand.mjs';
export const save = 'all-over', as = { level: 20, coins: 900 }, brings = ['tests/foes/ledger.ts', 'src/combat/balance.ts'];
const Y = 450.1, here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2) }; });
export default [
  ['the rail', 120, async (w) => {
    /* (first of all: at the gate the company's men wake, and they push him about) */ if (!(await w.arrives('engine-row/stop'))) return; await whole(w, 20);
    await w.put([-245.6, Y, -103], -Math.PI / 2, 1200); await w.p.keyboard.down('KeyW'); await w.wait(330); await w.key('Space', 400); await w.wait(1500); await w.p.keyboard.up('KeyW'); await w.wait(600); const q = await here(w); w.check('a leap at the long rail leaves him on the deck', q.x < -248.4 && q.x > -249.4 && Math.abs(q.y - 450) < .5, JSON.stringify(q));
  }],
  ['the gate', 120, async (w) => {
    if (!(await w.arrives('engine-row/stop'))) return; await whole(w, 20); await w.put([-240.2, Y, -106.4], -Math.PI / 2, 3000); await w.e.walk(-244.4, -106.4, .8, 12, { flat: true }); const q = await here(w); w.check('he walks in where the gate was bolted', q.x < -243 && Math.abs(q.y - 450) < .5, JSON.stringify(q));
  }],
  ['twice beaten', 480, async (w) => { await w.put([-224.6, Y, -141], 0, 1500); await loses('Fung', 'fung', 'engine-row/stop', 20, undefined, null)[2](w); await w.open(); }],
  ['fung', 620, async (w) => { await whole(w, 20); await w.put([-224.6, Y, -141], 0, 1500); await bout('Fung', 'fung', 'engine-row/stop')(w); }],
  ['after', 60, async (w) => { w.check('the book has her', await w.p.evaluate(() => window.one.visit.won.heads.includes('fung'))); }],
];

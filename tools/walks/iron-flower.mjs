// The yard under the iron stair by keys: at the end of the Foundry's street he takes the old pans, brings them round the gallery to the founder in the yard, is paid, and the iron opens over him five times in
// a row; then up the whole stair to the freight yard, and back to the pot.
// By script are only the quest whose arrow he follows (all-districts.mjs), and where he begins.
//   node tools/walk-there.mjs iron-flower main
import { goes } from './all-districts.mjs';

export const save = 'square', as = { level: 10, coins: 0 };
const place = (name, { x, y, z }) => ({ id: name, name, at: { x, y, z }, street: true }), of = (w, get) => w.p.evaluate((g) => { const l = window.__city.dress.all.get('yard-stair')?.looks; if (!l?.zone) return null; const { take, give } = l.zone.jobs[0].work, { rise, head } = l.zone.spots; return { take: take.at, give: give.at, rise: rise.at, head: head.at }[g]; }, get);
const paid = (w) => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0), burns = (w) => w.p.evaluate(() => { let on = false; window.one.game.scene.traverse((o) => { if (o.name === 'the iron flower') on = o.children[0].visible; }); return on; });
export default [
  ['the page', 240, async (w) => { if (await w.open()) await w.wait(2500); }],
  ['pans', 500, async (w) => {
    await w.put([-109, 65.05, 222], w.SOUTH, 6000); const rise = await of(w, 'rise'); if (!w.check('the yard stands', !!rise, JSON.stringify(rise))) return; await w.put([rise.x, rise.y, rise.z], w.SOUTH, 3000); const had = await paid(w);
    const take = await of(w, 'take'); await goes(w, place('the old pans', take), { whole: true }); await w.e.walk(take.x, take.z, .7, 6, { flat: true }); const a = await w.until((q) => /Lend a hand|pans/.test(q.use ?? ''), 8); if (!w.check('he can take the pans', /pans|Lend/.test(a.use ?? ''), w.text(a))) return; await w.key('KeyE'); await w.wait(600);
    const again = await w.is(); if (/Take the old pans/.test(again.use ?? '')) { await w.key('KeyE'); await w.wait(400); }
    const give = await of(w, 'give'); await goes(w, place('the pot in the yard', give), { whole: true }); await w.e.walk(give.x, give.z, .7, 6, { flat: true }); const b = await w.until((q) => /pot/.test(q.use ?? ''), 8); if (!w.check('he can throw them in the pot', /pot/.test(b.use ?? ''), w.text(b))) return; await w.key('KeyE');
    let n = 0, was = false; for (let i = 0; i < 60; i++) { await w.wait(200); const on = await burns(w); if (on) n++; was ||= on; } w.check('the iron opens over the yard', was && n > 30, `it burned in ${n} of 60 looks over 12 s`); w.check('he is paid', (await paid(w)) > had, `${had} before, now ${await paid(w)}`);
  }],
  ['up and down', 700, async (w) => { const head = await of(w, 'head'), give = await of(w, 'give'); if (!head) return; await goes(w, place('the freight yard', head), { whole: true }); await goes(w, place('the pot again', give), { whole: true }); }],
];

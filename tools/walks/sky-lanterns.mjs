// The first lantern by keys: on the bridge at the round tower's top he takes a paper lantern, lights it at the hoist's rail and is paid, the gorge answers, and he rides up among them to the Lantern Terrace.
// By script are only the quest whose arrow he follows (all-districts.mjs), and where he begins.
//   node tools/walk-there.mjs sky-lanterns main
import { goes } from './all-districts.mjs';

export const save = 'square', as = { level: 10, coins: 0 };
const place = (name, { x, y, z }) => ({ id: name, name, at: { x, y, z }, street: true }), of = (w, get) => w.p.evaluate((g) => { const l = window.__city.dress.all.get('lantern-hoist')?.looks; if (!l?.zone) return null; const { take, give } = l.zone.jobs[0].work, { rise, lift, sill } = l.zone.spots; return { take: take.at, give: give.at, rise: rise.at, lift: lift.at, sill: sill.at }[g]; }, get);
const paid = (w) => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0), sky = (w) => w.p.evaluate(() => { let on = false; window.one.game.scene.traverse((o) => { if (o.name === 'the sky lanterns') on = o.visible; }); return on; });
export default [
  ['the page', 240, async (w) => { if (await w.open()) await w.wait(2500); }],
  ['first', 500, async (w) => {
    await w.put([-52.2, 164.05, 151.2], w.SOUTH, 6000); const take = await of(w, 'take'); if (!w.check('the hoist stands', !!take, JSON.stringify(take))) return; const had = await paid(w); w.check('no lantern is in the air yet', !(await sky(w)));
    await goes(w, place('the paper lanterns', take), { whole: true }); await w.e.walk(take.x, take.z, .9, 6, { flat: true }); const a = await w.until((q) => /Lend a hand|lantern/.test(q.use ?? ''), 8); if (!w.check('he can take one', /lantern|Lend/.test(a.use ?? ''), w.text(a))) return; await w.key('KeyE'); await w.wait(600); const again = await w.is(); if (/Take a paper/.test(again.use ?? '')) { await w.key('KeyE'); await w.wait(400); }
    const give = await of(w, 'give'); await goes(w, place('the rail by the hoist', give), { whole: true }); await w.e.walk(give.x, give.z, .7, 6, { flat: true }); const b = await w.until((q) => /Light it/.test(q.use ?? ''), 8); if (!w.check('he can light it', /Light it/.test(b.use ?? ''), w.text(b))) return; await w.key('KeyE'); await w.wait(3000);
    w.check('he is paid', (await paid(w)) > had, `${had} before, now ${await paid(w)}`); w.check('lanterns rise', await sky(w)); await w.shot('sky-lanterns-lit');
  }],
  ['up', 400, async (w) => { const sill = await of(w, 'sill'); if (!sill) return; await goes(w, place('the Lantern Terrace', sill), { whole: true }); w.check('they still rise when he is up', await sky(w)); await w.shot('sky-lanterns-up'); }],
];

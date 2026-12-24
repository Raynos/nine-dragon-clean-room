// The western stair's lower half by keys: on the lowest street he takes the fish heads, climbs six storeys to the cats' big bowl with ever more cats behind him, is paid, and they eat; and down again.
// By script are only the quest whose arrow he follows (all-districts.mjs), and where he begins.
//   node tools/walk-there.mjs cats-stair main
import { goes } from './all-districts.mjs';

export const save = 'square', as = { level: 8, coins: 0 };
const place = (name, { x, y, z }) => ({ id: name, name, at: { x, y, z }, street: true }), of = (w, get) => w.p.evaluate((g) => { const l = window.__city.dress.all.get('temple-stair-low')?.looks; if (!l?.zone) return null; const { take, give } = l.zone.jobs[0].work, { rise } = l.zone.spots; return { take: take.at, give: give.at, rise: rise.at }[g]; }, get);
const paid = (w) => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0);
/** how many cats are within `far` metres of him, and whether they are drawn */
const cats = (w, far) => w.p.evaluate((f) => { let n = 0, seen = false; const h = window.one.game.hero.pos; window.one.game.scene.traverse((o) => { if (o.name !== 'the cats of the stair') return; seen = o.visible; const a = o.geometry.getAttribute('place'); for (let i = 0; i < a.count; i++) if (Math.hypot(a.getX(i) - h.x, a.getY(i) - h.y, a.getZ(i) - h.z) < f) n++; }); return { n, seen }; }, far);
export default [
  ['the page', 240, async (w) => { if (await w.open()) await w.wait(2500); }],
  ['fish', 600, async (w) => {
    await w.put([-101.2, 110.05, -31.5], w.SOUTH, 6000); const take = await of(w, 'take'); if (!w.check('the stair stands', !!take, JSON.stringify(take))) return; const had = await paid(w), first = await cats(w, 60); w.check('the cats are there', first.seen && first.n > 8, JSON.stringify(first));
    await goes(w, place('the fish', take), { whole: true }); await w.e.walk(take.x, take.z, .7, 6, { flat: true }); const a = await w.until((q) => /Lend a hand|fish/.test(q.use ?? ''), 8); if (!w.check('he can take the fish', /fish|Lend/.test(a.use ?? ''), w.text(a))) return; await w.key('KeyE'); await w.wait(600); const again = await w.is(); if (/Take the fish/.test(again.use ?? '')) { await w.key('KeyE'); await w.wait(400); }
    const give = await of(w, 'give'); await goes(w, place('the big bowl', give), { whole: true }); await w.e.walk(give.x, give.z, .7, 6, { flat: true }); await w.wait(2500); const come = await cats(w, 7); w.check('they have all come after him', come.n > 8, JSON.stringify(come)); await w.shot?.('cats-behind-him');
    const b = await w.until((q) => /bowl/.test(q.use ?? ''), 8); if (!w.check('he can fill the bowl', /bowl/.test(b.use ?? ''), w.text(b))) return; await w.key('KeyE'); await w.wait(6000); w.check('he is paid', (await paid(w)) > had, `${had} before, now ${await paid(w)}`); await w.shot?.('cats-eat');
  }],
  ['down', 500, async (w) => { const rise = await of(w, 'rise'); if (rise) await goes(w, place('the lowest street', rise), { whole: true }); }],
];

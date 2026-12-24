// The glass eels by keys: from the ring of the Drowned Market down into the flooded hall, he takes the shells, throws them in, is paid, and the eels go with him; and back up to the ring.
// By script are only the contract, which hangs at the board, the quest whose arrow he follows (all-districts.mjs), and where he begins.
//   node tools/walk-there.mjs glass-eels main
import { goes } from './all-districts.mjs';

export const save = 'square', as = { level: 6, coins: 0 };
const place = (name, { x, y, z }) => ({ id: name, name, at: { x, y, z }, street: true }), of = (w, get) => w.p.evaluate((g) => { const l = window.__city.dress.all.get('drowned-market')?.looks; if (!l?.zone) return null; const { take, give } = l.zone.jobs.find((j) => j.id === 'drowned-market.eels').work, { stop, contract } = l.zone.spots; return { take: take.at, give: give.at, stop: stop.at, board: contract.at }[g]; }, get);
const paid = (w) => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0);
export default [
  ['the page', 240, async (w) => { if (await w.open()) await w.wait(2500); }],
  ['eels', 700, async (w) => {
    await w.put([147, 103.05, 145.2], w.NORTH, 6000); const board = await of(w, 'board'); if (!w.check('the market stands', !!board, JSON.stringify(board))) return; const had = await paid(w);
    // (as if he had just taken it at the board on the ring)
    await w.p.evaluate(() => { const jobs = window.one.visit.file.hero.live.get('jobs'); jobs.on['drowned-market'] = { id: 'drowned-market.eels', have: 0 }; jobs.paid = {}; });
    const take = await of(w, 'take'); await goes(w, place('the shell seller', take), { whole: true }); await w.e.walk(take.x, take.z, .7, 6, { flat: true }); const a = await w.until((q) => /Lend a hand|shells/.test(q.use ?? ''), 8); if (!w.check('he can take the shells', /shells|Lend/.test(a.use ?? ''), w.text(a))) return; await w.key('KeyE'); await w.wait(600); const again = await w.is(); if (/Take the broken/.test(again.use ?? '')) { await w.key('KeyE'); await w.wait(400); }
    const give = await of(w, 'give'); await goes(w, place('the black water', give), { whole: true }); await w.e.walk(give.x, give.z, .7, 6, { flat: true }); const b = await w.until((q) => /Throw them/.test(q.use ?? ''), 8); if (!w.check('he can throw them in', /Throw them/.test(b.use ?? ''), w.text(b))) return; await w.key('KeyE'); await w.wait(9000);
    w.check('he is paid', (await paid(w)) > had, `${had} before, now ${await paid(w)}`); await w.shot('glass-eels');
  }],
  ['up again', 600, async (w) => { const stop = await of(w, 'stop'); if (stop) await goes(w, place('the ring', stop), { whole: true }); }],
];

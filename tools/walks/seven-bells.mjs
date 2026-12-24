// The stairs under Red Door by keys: at the top he takes the run, rings the seven bells from gallery to gallery down to the porters' tea, 128 m lower, and is paid; and back up the whole stair on foot.
// By script are only the quest whose arrow he follows from bell to bell (all-districts.mjs), and where he begins.
//   node tools/walk-there.mjs seven-bells main
import { goes } from './all-districts.mjs';

export const save = 'square', as = { level: 3, coins: 0 };
const START = [135.67, 175.05, 25.06];
/** before each bell, from the top down (src/districts/stair-below-red-door/zone.ts, before) */
const before = (w) => w.p.evaluate(async () => { const z = [...window.__city.dress.all.values()].map((q) => q?.looks?.zone).find((q) => q?.id === 'stair-below-red-door'); return z?.jobs.find((j) => j.id === 'stair-below-red-door.bells').work.through.map(({ x, y, z: b }) => [x, y, b]) ?? null; });
const paid = (w) => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0), glow = (w) => w.p.evaluate(() => { let a = null; window.one.game.scene.traverse((o) => { if (o.name === 'the seven bells') a = [...o.children[1].geometry.getAttribute('glow').array].map((v) => +v.toFixed(2)); }); return a; });
const place = (name, [x, y, z]) => ({ id: name, name, at: { x, y, z }, street: true });
export default [
  ['the page', 240, async (w) => { if (await w.open()) await w.wait(2500); }],
  ['down', 700, async (w) => {
    await w.put(START, w.SOUTH, 6000); const all = await before(w); if (!w.check('the bells are there', all?.length === 8, JSON.stringify(all))) return; const had = await paid(w); w.say('   the lanterns before', JSON.stringify(await glow(w)));
    const asks = await w.until((q) => /Lend a hand|supper/.test(q.use ?? ''), 8); if (/Lend/.test(asks.use ?? '')) { await w.key('KeyE'); await w.wait(500); }
    const v = await w.until((q) => /supper/.test(q.use ?? ''), 8); if (!w.check('somebody wants them rung', /supper/.test(v.use ?? ''), w.text(v))) return; await w.key('KeyE'); const from = (await w.is()).t ?? 0, began = Date.now(); await w.wait(300);
    for (const [i, at] of all.slice(1).entries()) { await goes(w, place(`bell ${i + 1}`, at), { whole: true }); await w.e.walk(at[0], at[2], .5, 6, { flat: true }); await w.wait(300); const q = await glow(w); w.check(`bell ${i + 1} is rung, and its lantern burns`, q?.[i] > .2, JSON.stringify(q)); w.say(`      ${((Date.now() - began) / 1000).toFixed(0)} s by the wall; ${await w.p.evaluate(() => (window.one.mmo.tasks ?? []).map((k) => k.lines.map((l) => l.text).join(', ')).join(' | '))}`); }
    await w.wait(2500); w.check('the run is paid', (await paid(w)) > had, `${had} before, now ${await paid(w)}, ${from}`);
  }],
  ['up', 500, async (w) => { const all = await before(w); if (!all) return; await goes(w, place('the topmost gallery', all[0]), { whole: true }); }],
];

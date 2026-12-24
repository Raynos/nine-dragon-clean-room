// The stairs over Coffin Row by keys: at the hoist he takes the race, runs down 70 m before the supper basket and is paid; and back up on foot.
// By script are only the quest whose arrow he follows (all-districts.mjs), and where he begins.
//   node tools/walk-there.mjs supper-basket main
import { goes } from './all-districts.mjs';

export const save = 'square', as = { level: 8, coins: 0 };
const START = [-127.3, 250.05, -35.2], place = (name, [x, y, z]) => ({ id: name, name, at: { x, y, z }, street: true });
const ends = (w) => w.p.evaluate(() => { const z = [...window.__city.dress.all.values()].map((q) => q?.looks?.zone).find((q) => q?.id === 'coffin-stair'); return z?.jobs[0].work.through.map(({ x, y, z: b }) => [x, y, b]) ?? null; });
const paid = (w) => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0), hangs = (w) => w.p.evaluate(() => { let y = null; window.one.game.scene.traverse((o) => { if (o.name === 'the supper basket') y = +o.children[0].position.y.toFixed(1); }); return y; });
export default [
  ['the page', 240, async (w) => { if (await w.open()) await w.wait(2500); }],
  ['down', 500, async (w) => {
    await w.put(START, w.SOUTH, 6000); const all = await ends(w); if (!w.check('the hoist is there', all?.length === 2, JSON.stringify(all))) return; const had = await paid(w); await w.e.walk(all[0][0], all[0][2], .6, 6, { flat: true });
    const asks = await w.until((q) => /Lend a hand|Race/.test(q.use ?? ''), 8); if (/Lend/.test(asks.use ?? '')) { await w.key('KeyE'); await w.wait(500); }
    const v = await w.until((q) => /Race/.test(q.use ?? ''), 8); if (!w.check('he can race the basket', /Race/.test(v.use ?? ''), w.text(v))) return; w.say('   the basket hangs at', await hangs(w)); await w.key('KeyE'); await w.wait(200);
    await goes(w, place('the foot of the stairs', all[1]), { whole: true }); await w.e.walk(all[1][0], all[1][2], .6, 6, { flat: true }); await w.wait(600);
    w.say('   he is down, and the basket hangs at', await hangs(w), 'of 182.1;', await w.p.evaluate(() => (window.one.mmo.tasks ?? []).map((k) => k.lines.map((l) => l.text).join(', ')).join(' | '))); w.check('the race is paid', (await paid(w)) > had, `${had} before, now ${await paid(w)}`);
  }],
  ['up', 400, async (w) => { const all = await ends(w); if (all) await goes(w, place('the hoist', all[0]), { whole: true }); }],
];

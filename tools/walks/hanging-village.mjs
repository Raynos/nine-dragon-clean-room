// The Hanging Village, for somebody of level 14: he comes by the travel stop, buys scrap from the mender at the head of the third row, beats the patrol on
// the second street's fourth floor and is paid, opens all six hidden things, leaps at the stair's open side and off the topmost planks, and comes back.
export const save = 'after-mission-6', as = { level: 14, coins: 400 }, brings = ['src/zone/parts/jobs.ts'];
const D = 'hanging-village', row = (n) => 333.5 + 6.25 * n;
/** by its contract: the jobs come by themselves, and which one he has just now is chance */
const takes = (w, id) => w.p.evaluate(async ([at, d, job]) => { const { default: jobs } = await import(at); window.one.visit.file.hero.get(jobs).on = { [d]: { id: job, have: 0 } }; }, [w.brings[brings[0]], D, id]);
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });

export default [
  ['arrive', 170, (w) => w.arrives(`${D}/stop`)],
  ['mender', 60, async (w) => {
    await w.put([-174.54, row(2), -121.2], w.WEST, 1200); const v = await w.until((q) => q.use, 6); if (!w.check('there is a mender to talk to', !!v.use, w.text(v))) return; await w.key('KeyE'); await w.wait(1500); w.say('   it says:', await w.words(700));
    const was = await w.is(); for (let i = 0; i < 4 && (await w.is()).coins === was.coins; i++) { await w.press('Scrap'); await w.wait(300); await w.press('Buy '); await w.wait(700); } const now = await w.is(); w.check('he sells something for coins', now.coins < was.coins, `${was.coins} to ${now.coins}`); w.say('   it says:', await w.words(500)); await w.key('Escape'); await w.wait(700);
  }],
  ['patrol', 150, async (w) => { await takes(w, `${D}.patrol`); await w.gang(`${D}.patrol`, [-174.5, 350.1, -140.5], w.NORTH, { men: 2 }); await heals(w); }],
  ['finds', 130, async (w) => {
    for (const [what, at, to] of [['kitbag under the north end', [-173.95, 330.6, -115.4], w.NORTH], ['chest under the south end', [-175.42, 330.6, -97], w.SOUTH], ['satchel behind the mender', [-175.3, row(2), -119.2], w.WEST], ['bag at the head of the stair', [-175.7, row(4), -118.4], w.WEST], ['sack on the fourth terrace', [-174.6, 350.1, -135.9], w.WEST], ['parcels where the second stair ends', [-175.9, 353.2, -162.1], w.WEST]]) await w.find(at, to, what);
  }],
  ['leaps', 50, async (w) => { for (const [what, at, facing, low] of [["the first flight's open side", [-174, row(0) + 0.3, -125.7], w.EAST, 332], ["the mender's rail", [-174.6, row(2), -119.6], w.EAST, 344.5], ['the top terrace', [-175.2, 362.6, -137.4], w.EAST, 361]]) await w.leaps(what, at, facing, low); }],
  ['again', 100, async (w) => { await w.put([-174.6, row(2), -122.7], w.SOUTH, 1500); await w.again('beside the mender'); }],
];

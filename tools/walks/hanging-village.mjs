// The Hanging Village, for somebody of level 14: he comes by the travel stop, buys scrap from the mender at the head of the third row, beats the patrol on
// the second street's fourth floor and is paid, opens all six hidden things, runs the race "A new line" up the rows by two irons and the stair, leaps at the stair's open side and off the topmost planks, and comes back.
export const save = 'after-mission-6', as = { level: 14, coins: 400 }, brings = ['src/zone/parts/jobs.ts'], reads = [['src/districts/hanging-village/line.ts', 'TRIED: boolean = false', 'TRIED: boolean = true']];
const D = 'hanging-village', row = (n) => 333.5 + 6.25 * n;
/** by its contract: the jobs come by themselves, and which one he has just now is chance */
const takes = (w, id) => w.p.evaluate(async ([at, d, job]) => { const { default: jobs } = await import(at); window.one.visit.file.hero.get(jobs).on = { [d]: { id: job, have: 0 } }; }, [w.brings[brings[0]], D, id]);
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });

const clock = (w) => w.p.evaluate(() => { const d = document.querySelector('.dash:not([hidden])'); return { on: !!d, text: (d?.innerText ?? '').replace(/\s+/g, ' '), best: window.one.visit.file.hero.get({ id: 'races' })?.best['hanging-village-line'] ?? null }; });
const goes = async (w, x, z, near = 0.6, secs = 7) => { const r = await w.e.walk(x, z, near, secs, { flat: true }); if (r.d > near + 0.5) w.say(`   still ${r.d.toFixed(1)} m off ${x}, ${z}: ${w.text(await w.is())}`); return r; };
/** his line to an iron over him: he looks at it and presses once, and once more if nothing took it */
const line = async (w, [x, z], floor) => { let v = {}; for (let i = 0; i < 3; i++) { await w.p.evaluate(([a, b]) => { const { hero, cam } = window.one.game; cam.yaw = Math.atan2(a - hero.pos.x, b - hero.pos.z) + Math.PI; }, [x, z]); await w.wait(150); await w.key('KeyQ'); v = await w.until((q) => Math.abs(q.y - floor) < 0.4 && q.st === 'move', 3); if (Math.abs(v.y - floor) < 0.4) return true; w.say('   the line did not take him up:', w.text(v)); } return false; };
/** up from the third row to the planks at the stair's head: flight after flight, the even ones north */
const HEAD = [[-174.7, -121.2], [-175, -123.9], [-174.36, -124.9], [-174.36, -129.6], [-175.99, -129.6], [-175.99, -124], [-174.74, -124], [-174.74, -129.6], [-176.36, -129.6], [-176.36, -124], [-176.1, -123.3], [-176, -122], [-175.7, -118.8]];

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
  ['line', 120, async (w) => {
    await w.put([-175.6, row(0), -95], w.NORTH, 1500); const v = await w.until((q) => q.use === 'A new line', 6); if (!w.check('"A new line" is offered', v.use === 'A new line', w.text(v))) return; await w.key('KeyE'); await w.wait(700); w.check('the clock stands there', (await clock(w)).on, (await clock(w)).text);
    await goes(w, -174.9, -104.2); await goes(w, -174.45, -112); await goes(w, -174.4, -117.4); await goes(w, -174.3, -119.4, 0.4); w.check('the first lantern takes him up to the second row', await line(w, [-172.45, -121.2], row(1)), w.text(await w.is())); w.say('  ', (await clock(w)).text); w.check('and the other one to the third', (await goes(w, -174.9, -119.7, 0.4), await line(w, [-172.35, -123.2], row(2))), w.text(await w.is())); w.say('  ', (await clock(w)).text); for (const [x, z] of HEAD) await goes(w, x, z, 0.4, 6); await w.wait(2600);
    const c = await clock(w); w.say('   it says:', (await w.words(1600)).match(/\d+\.\d+ seconds.{0,200}/)?.[0] ?? 'NOTHING'); w.check('he is at the head of the stair, and his time is kept', c.best > 5, JSON.stringify(c)); await w.press('Leave'); await w.wait(600);
  }],
  ['leaps', 50, async (w) => { for (const [what, at, facing, low] of [["the first flight's open side", [-174, row(0) + 0.3, -125.7], w.EAST, 332], ["the mender's rail", [-174.6, row(2), -119.6], w.EAST, 344.5], ['the top terrace', [-175.2, 362.6, -137.4], w.EAST, 361]]) await w.leaps(what, at, facing, low); }],
  ['again', 100, async (w) => { await w.put([-174.6, row(2), -122.7], w.SOUTH, 1500); await w.again('beside the mender'); }],
];

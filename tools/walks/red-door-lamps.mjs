// The lamps of Red Door, by the keys: while the theatre stands he takes the round by E, lights all seven by going there (one by the hook, on the canopy), and
// the result, medal and best time stay when the page is opened again. Then the same after mission 6, with the lamps on the heap and on the small house's roof.
import { freeGround } from '../zone/free-ground.mjs';
export const save = 'red-door';
// (the round is in the district's list for this walk, also before its builder has put it there)
export const reads = [['src/districts/red-door/zone.ts', "import { people } from './people';", "import { people } from './people';\nimport { lampsNow as lampsOf } from './lamps';"], ['src/districts/red-door/zone.ts', "  finds: findsNow('heap-top' in spots),", "  finds: findsNow('heap-top' in spots), lamps: lampsOf('heap-top' in spots),"]];

const Y = 192.05, W = (s, q, y = Y) => [160.05 + 0.6795 * s - 0.7337 * q, y, 35.56 + 0.7337 * s + 0.6795 * q];
const OUT = Math.atan2(-0.7337, 0.6795), IN = OUT + Math.PI, NORTH = Math.atan2(-0.6795, -0.7337);
const clock = (w) => w.p.evaluate(() => { const d = document.querySelector('.dash:not([hidden])'); return { on: !!d, time: Number(d?.querySelector('b')?.textContent ?? NaN), line: d?.querySelector('p')?.textContent ?? '', best: { ...window.one.visit.file.hero.get({ id: 'races' })?.best }, pins: window.one.mmo.marks.filter((m) => m.name === 'Lamp').length }; });
const goes = async (w, s, q, near = 0.9, secs = 14) => { const [x, , z] = W(s, q), r = await w.e.walk(x, z, near, secs, { flat: true }); if (r.d > near + 0.5) w.say(`   to ${s}, ${q}: still ${r.d.toFixed(1)} m off, y ${r.y?.toFixed(1)}`); return r; };
/** by those places to a lamp (right up to it), and one more must burn */ let many = 0;
const lights = async (w, what, way, burn) => { for (const [i, [s, q]] of way.entries()) await goes(w, s, q, i === way.length - 1 ? 0.35 : 0.8); const c = await clock(w), left = many - burn; return w.check(`${what} burns, ${burn} of ${many}`, c.pins === left, `${c.pins} left, ${c.time} s, ${w.text(await w.is())}`); };
const hooks = async (w, s, q, facing, high, tries = false) => { await goes(w, s, q, 0.4); await w.p.evaluate((f) => { window.one.game.cam.yaw = f + Math.PI; }, facing); await w.wait(250); await w.key('KeyQ'); await w.wait(1700); const v = await w.is(); if (tries) { w.say(`   by Q from ${s}, ${q}:`, w.text(v)); return v.y > high; } return w.check('the hook takes him up', v.y > high, w.text(v)); };
const begins = async (w, s, q, facing) => { await w.put(W(s, q), facing, 1500); const v = await w.until((x) => x.use === 'Light the lamps', 6); if (!w.check('"Light the lamps" is offered', v.use === 'Light the lamps', w.text(v))) return false; await w.key('KeyE'); await w.wait(800); const c = await clock(w); many = c.pins; return w.check('the clock stands at nought, and the lamps are on the map', c.on && c.time < 1 && many > 5, JSON.stringify(c)); };
const ends = async (w, id) => { await w.wait(2600); w.say('   the result:', (await w.words(1600)).match(/[\d.]+ seconds\..{0,220}/)?.[0] ?? 'NOTHING'); const { best } = await clock(w); w.check('his time is kept', best[id] > 5, String(best[id])); await w.press('Leave'); await w.wait(800); return best[id]; };

export default [
  ['map', 60, async (w) => { await w.open(); await freeGround(w, (s, q) => W(s, q), [-12, 41], [-14, 12], 1); }],
  ['show', 200, async (w) => {
    await w.open(); if (!(await begins(w, 16.3, 5.6, IN))) return;
    await hooks(w, 18.2, 5.2, IN, 196); await lights(w, 'the canopy', [[18.6, 1.4]], 1); await lights(w, 'the rail', [[20.5, 5.5], [29.6, 9.9]], 2); await lights(w, 'the south steps', [[32.5, 6.9], [38, 7.3]], 3);
    await lights(w, 'the middle', [[32.5, 6.9], [22, 6], [11, 4.6], [1.2, 5]], 4); await lights(w, 'the north end', [[-3, 3.6], [-9, 3]], 5); await lights(w, 'the passage', [[-5.6, 1], [-5, -5], [-4.4, -11.4]], 6);
  }],
  ['kept', 120, async (w) => { const best = await ends(w, 'red-door-show'); await w.again('after the round'); const c = await clock(w); w.check('the best time is still there', c.best['red-door-show'] === best, String(c.best['red-door-show'])); }],
  ['fight', 60, async (w) => { if (!(await begins(w, 16.3, 5.6, IN))) return; await goes(w, 12, 5.6); await w.wait(32_000); const c = await clock(w); w.check('half a minute without a lamp ends it', !c.on, JSON.stringify(c)); }],
  ['heap', 220, async (w) => {
    await w.p.evaluate(() => { const { save } = window.one.visit.quests; for (const id of ['m3', 'm4', 'm5', 'm6']) if (!save.over.some((o) => o.id === id)) save.over.push({ id, how: 'done' }); delete save.on.m6; }); await w.again('after mission 6'); if (!(await begins(w, -6.6, 0.6, NORTH + Math.PI))) return;
    await lights(w, 'the passage', [[-5, -5], [-4.4, -11.4]], 1); await goes(w, -5, -5); await goes(w, -6.4, 1); await lights(w, 'the north end', [[-9, 3]], 2); let up = false; for (const s of [-10, -11.5, -13, -8.5]) if ((up = await hooks(w, s, 2.6, NORTH, 197, true))) break; w.check('an iron takes him up to the small house', up); await lights(w, 'the small house', [[-16.4, 3.6]], 3);
    await goes(w, -12, 3); await lights(w, 'the boards', [[-6, 3.8], [3, 5.6], [11, 7.1], [19, 9.3], [24.6, 9.2], [24.4, 1.6], [20.8, 2.2]], 4); await lights(w, 'the heap', [[24.4, 0.5], [24.5, -4], [14.8, -9.2]], 5);
    await goes(w, 24.5, -4); await goes(w, 24.5, 9.2); await lights(w, 'the rail', [[29.8, 9.9]], 6); await lights(w, 'the south steps', [[31.6, 7.2], [38, 7.3]], 7);
  }],
  ['map-after', 60, async (w) => { await freeGround(w, (s, q) => W(s, q), [-22, 41], [-14, 12], 1); }],
  ['paid', 60, async (w) => { await ends(w, 'red-door-heap'); }],
];

// The lamps of Red Door, by the keys: while the theatre stands he takes the round by E, lights all seven by going there (one by the hook, on the canopy), and
// the result, medal and best time stay when the page is opened again. Then the same after mission 6, with the lamps on the heap and on the small house's roof.
import { freeGround } from '../zone/free-ground.mjs';
export const save = 'red-door';
// (the round is in the district's list for this walk, also before its builder has put it there)
export const sets = [['src/districts/red-door/zone.ts', "import { people } from './people';", "import { people } from './people';\nimport { lampsNow as lampsOf } from './lamps';"], ['src/districts/red-door/zone.ts', "  finds: findsNow('heap-top' in spots),", "  finds: findsNow('heap-top' in spots), lamps: lampsOf('heap-top' in spots),"]];

const Y = 192.05, W = (s, q, y = Y) => [160.05 + 0.6795 * s - 0.7337 * q, y, 35.56 + 0.7337 * s + 0.6795 * q];
const OUT = Math.atan2(-0.7337, 0.6795), IN = OUT + Math.PI, NORTH = Math.atan2(-0.6795, -0.7337);
const clock = (w) => w.p.evaluate(() => { const d = document.querySelector('.dash:not([hidden])'); return { on: !!d, time: Number(d?.querySelector('b')?.textContent ?? NaN), line: d?.querySelector('p')?.textContent ?? '', best: { ...window.one.visit.file.hero.get({ id: 'races' })?.best }, pins: window.one.mmo.marks.filter((m) => m.name === 'Lamp').length }; });
const goes = async (w, s, q, near = 0.9, secs = 14) => { const [x, , z] = W(s, q), r = await w.e.walk(x, z, near, secs, { flat: true }); if (r.d > near + 0.5) w.say(`   to ${s}, ${q}: still ${r.d.toFixed(1)} m off, y ${r.y?.toFixed(1)}`); return r; };
/** by those places to a lamp, and one more must burn */
const lights = async (w, what, way, burn) => { for (const [s, q] of way) await goes(w, s, q); const c = await clock(w), left = 7 - burn; return w.check(`${what} burns, ${burn} of 7`, burn === 7 ? !(await clock(w)).pins : c.pins === left, `${c.pins} left, ${c.time} s, ${w.text(await w.is())}`); };
const hooks = async (w, s, q, facing, high) => { await goes(w, s, q, 0.4); await w.p.evaluate((f) => { window.one.game.cam.yaw = f + Math.PI; }, facing); await w.wait(250); await w.key('KeyQ'); await w.wait(1700); const v = await w.is(); return w.check('the hook takes him up', v.y > high, w.text(v)); };
const begins = async (w, s, q, facing) => { await w.put(W(s, q), facing, 1500); const v = await w.until((x) => x.use === 'Light the lamps', 6); if (!w.check('"Light the lamps" is offered', v.use === 'Light the lamps', w.text(v))) return false; await w.key('KeyE'); await w.wait(800); const c = await clock(w); return w.check('the clock stands at nought, seven lamps on the map', c.on && c.time < 1 && c.pins === 7, JSON.stringify(c)); };
const ends = async (w, id) => { await w.wait(2600); w.say('   the result:', (await w.words(1600)).match(/[\d.]+ seconds\..{0,220}/)?.[0] ?? 'NOTHING'); const { best } = await clock(w); w.check('his time is kept', best[id] > 5, String(best[id])); await w.press('Leave'); await w.wait(800); return best[id]; };

export default [
  ['map', 60, async (w) => { await w.open(); await freeGround(w, (s, q) => W(s, q), [-12, 41], [-14, 12], 1); }],
  ['show', 200, async (w) => {
    await w.open(); if (!(await begins(w, 16.3, 5.6, IN))) return;
    await hooks(w, 18.2, 5.2, IN, 196); await lights(w, 'the canopy', [[18.6, 1.6]], 1); await goes(w, 20.5, 5); await lights(w, 'the gap', [[25.2, 4], [25.6, -4.8]], 2); await lights(w, 'the rail', [[25.8, 4], [29.4, 9.8]], 3);
    await lights(w, 'the south steps', [[37.6, 6.8]], 4); await lights(w, 'the middle', [[30, 6.6], [16, 6], [5, 8.2]], 5); await lights(w, 'the north end', [[-3, 7.5], [-8.6, 8.2]], 6); await lights(w, 'the passage', [[-6.4, 1], [-6, -4], [-4.6, -10.8]], 7);
  }],
  ['kept', 120, async (w) => { const best = await ends(w, 'red-door-show'); await w.again('after the round'); const c = await clock(w); w.check('the best time is still there', c.best['red-door-show'] === best, String(c.best['red-door-show'])); }],
  ['fight', 60, async (w) => { if (!(await begins(w, 16.3, 5.6, IN))) return; await goes(w, 12, 5.6); await w.wait(32_000); const c = await clock(w); w.check('half a minute without a lamp ends it', !c.on, JSON.stringify(c)); }],
  ['heap', 220, async (w) => {
    await w.p.evaluate(() => { const { save } = window.one.visit.quests; for (const id of ['m3', 'm4', 'm5', 'm6']) if (!save.over.some((o) => o.id === id)) save.over.push({ id, how: 'done' }); delete save.on.m6; }); await w.again('after mission 6'); if (!(await begins(w, 26.4, 6.6, NORTH))) return;
    await lights(w, 'the south steps', [[32, 6.4], [37.6, 6.8]], 1); await lights(w, 'the foot', [[30, 7.4], [25, 9.4], [23.4, 9.6]], 2); await lights(w, 'the boards', [[24.5, 6], [24.3, 1], [21, 2.6]], 3); await lights(w, 'the heap', [[24.4, 0.5], [24.5, -4], [15, -9]], 4);
    await goes(w, 24.5, -4); await goes(w, 24.5, 9.2); await lights(w, 'the north end', [[19, 9.3], [11, 7.1], [3, 5.4], [-5.8, 7.9]], 5); await lights(w, 'the passage', [[-6.4, 1], [-6.4, -3], [-4.4, -11.2]], 6);
    await goes(w, -6.4, -3); await goes(w, -8, 2.6); await hooks(w, -11.5, 2.6, NORTH, 197); await lights(w, 'the small house', [[-16.2, 3.6]], 7);
  }],
  ['map-after', 60, async (w) => { await freeGround(w, (s, q) => W(s, q), [-22, 41], [-14, 12], 1); }],
  ['paid', 60, async (w) => { await ends(w, 'red-door-heap'); }],
];

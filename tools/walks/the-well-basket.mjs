// The race with the basket in The Well, by the keys: he takes it at the noodle shop, goes up to the terrace by the iron beside the hoist, down again to the
// repair shop and out to the deck, and is first everywhere; the time and the medal stay when the page is opened again. Then he stands still and loses.
import { freeGround } from '../zone/free-ground.mjs';
export const save = 'after-mission-6', as = { level: 5, coins: 300 };
// (the race is in the district's list for this walk, also before it is there for everybody)
export const reads = [['src/districts/the-well/zone.ts', "import { card } from './card';", "import { chase } from './basket';\nimport { card } from './card';"], ['src/districts/the-well/zone.ts', "keepers: ['noodles'], rares: [],", "keepers: ['noodles'], rares: [], chases: [chase],"]];

const RAD = Math.PI / 180, on = (deg, r, y = 0.05) => [2 + Math.sin(deg * RAD) * r, 211 + y, 4 + Math.cos(deg * RAD) * r], WEST = (deg) => (deg - 90) * RAD, ID = 'the-well-basket';
const clock = (w) => w.p.evaluate((id) => { const d = document.querySelector('.dash:not([hidden])'); return { on: !!d, time: Number(d?.querySelector('b')?.textContent ?? NaN), line: d?.querySelector('p')?.textContent ?? '', best: window.one.visit.file.hero.get({ id: 'races' })?.best[id] ?? null }; }, ID);
const goes = async (w, [x, , z], near = 0.8, secs = 12) => { const r = await w.e.walk(x, z, near, secs, { flat: true }); if (r.d > near + 0.5) w.say(`   still ${r.d.toFixed(1)} m off ${x.toFixed(1)}, ${z.toFixed(1)}, y ${r.y?.toFixed(1)}`); return r; };
const begins = async (w) => { await w.put(on(-8.4, 35.9), WEST(-8.4), 1500); const v = await w.until((q) => q.use === 'Race the basket', 6); if (!w.check('"Race the basket" is offered', v.use === 'Race the basket', w.text(v))) return false; await w.key('KeyE'); await w.wait(700); const c = await clock(w); return w.check('the clock stands at nought', c.on && c.time < 1, JSON.stringify(c)); };
const look = (w, facing) => w.p.evaluate((f) => { window.one.game.cam.yaw = f + Math.PI; }, facing), says = async (w) => (await w.words(1600)).match(/(You were first|was first).{0,200}/)?.[0] ?? 'NOTHING';
/** up by the iron at the houses' side of the hoist, past the noodle shop's counter */
const up = async (w) => { await goes(w, on(-10.5, 37.5), 0.5, 4); for (const deg of [-13, -15]) { await goes(w, on(deg, 37), 0.5, 4); const v0 = await w.is(), [x, , z] = on(-21.1, 38); await look(w, Math.atan2(x - v0.x, z - v0.z)); await w.wait(120); await w.key('KeyQ'); await w.wait(1300); const v = await w.is(); if (v.y > 216) return true; w.say(`   by Q from ${deg}:`, w.text(v)); } return false; };

export default [
  ['map', 60, async (w) => { await w.open(); await freeGround(w, (deg, r) => on(deg, r), [-56, 8], [32, 38], 1); await freeGround(w, (deg, r) => on(deg, r, 5.41), [-43, -19], [29, 38], 1); await freeGround(w, (z, x) => [x, 211.05, z], [38, 74], [1, 12], 1); }],
  ['race', 90, async (w) => {
    if (!(await begins(w))) return; w.check('the iron takes him up to the terrace', await up(w), w.text(await w.is())); await goes(w, on(-24, 36.6), 0.6, 4); await goes(w, on(-31, 34.6), 0.6, 4); let c = await clock(w); w.check('he is first at the terrace', /^Repair/.test(c.line), JSON.stringify(c));
    await goes(w, on(-40, 36.6), 0.6, 5); await w.key('Space'); await goes(w, on(-45.5, 37.6), 0.8, 5); await w.until((q) => q.y < 211.5, 3); let v = await w.is(); w.check('he is down in the street again', Math.abs(v.y - 211) < 0.5, w.text(v)); await goes(w, on(-48.7, 38.4), 0.7, 4); await goes(w, on(-52.3, 36.8), 0.6, 4); c = await clock(w); w.check('he is first at the repair shop', /^Porters/.test(c.line), JSON.stringify(c));
    for (const [deg, r] of [[-48.7, 38.4], [-46.1, 38.2], [-40, 37.5], [-30, 37.3], [-20, 37.3], [-7, 37.3], [2.3, 37.8]]) await goes(w, on(deg, r), 0.7, 5); await goes(w, [6.4, 0, 48]); await goes(w, [5.4, 0, 60]); await goes(w, [5.4, 0, 66]); await goes(w, [6.2, 0, 72.6], 0.6); await w.wait(2600); w.say('   the result:', await says(w)); c = await clock(w); w.check('he has won, and his time is kept', c.best > 5, JSON.stringify(c)); await w.press('Leave'); await w.wait(600);
  }],
  ['again', 90, async (w) => { const { best } = await clock(w); await w.again('on the deck'); const c = await clock(w); w.check('the time is still there', c.best === best && best > 5, String(c.best)); }],
  ['lost', 90, async (w) => { if (!(await begins(w))) return; await goes(w, on(-11, 36)); for (let i = 0; i < 40; i++) { await w.wait(500); if (!(await clock(w)).on) break; } const t = await says(w); w.check('whoever stands about loses, and is told where', /was first: Terrace/.test(t), t); await w.press('Leave'); }],
];

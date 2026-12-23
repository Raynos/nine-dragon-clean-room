// Station Road's race against the luggage boy, by the keys: through the hall to the tea counter, down to the lorry and back to left luggage, first; the time
// stays when the page is opened again. Then the same round outside the hall, as the boy goes, to see what the short cut is worth. Then he stands still and loses.
export const save = 'after-mission-6', as = { level: 5, coins: 300 };
// (the race is in the district's list for this walk, also before it is there for everybody)
export const reads = [['src/districts/station-road/zone.ts', "import { finds } from './finds';", "import { finds } from './finds';\nimport { boy } from './luggage-boy';"], ['src/districts/station-road/zone.ts', "levels: [1, 3], finds,", "levels: [1, 3], finds, chases: [boy],"]];

const ID = 'station-road-boy', START = [178.3, 250.3, 8.3], FACING = 0.55;
const clock = (w) => w.p.evaluate((id) => { const d = document.querySelector('.dash:not([hidden])'); return { on: !!d, time: Number(d?.querySelector('b')?.textContent ?? NaN), line: d?.querySelector('p')?.textContent ?? '', best: window.one.visit.file.hero.get({ id: 'races' })?.best[id] ?? null }; }, ID);
const goes = async (w, [x, z], near = 0.8, secs = 7) => { const r = await w.e.walk(x, z, near, secs, { flat: true }); if (r.d > near + 0.5) w.say(`   still ${r.d.toFixed(1)} m off ${x}, ${z}, y ${r.y?.toFixed(1)}`); return r; };
const says = async (w) => (await w.words(1600)).match(/(You were first|was first).{0,220}/)?.[0] ?? 'NOTHING';
const begins = async (w) => { await w.put(START, FACING, 1500); const v = await w.until((q) => q.use === 'Race the boy', 6); if (!w.check('"Race the boy" is offered', v.use === 'Race the boy', w.text(v))) return false; await w.key('KeyE'); await w.wait(700); const c = await clock(w); return w.check('the clock stands at nought', c.on && c.time < 1, JSON.stringify(c)); };
const THROUGH = [[183.5, 12], [189, 12.05], [199.3, 11.9], [202.4, 12.6], [202.45, 16.6]], ROUND = [[182, 11.8], [185.2, 12.1], [186.6, 14.5], [187, 16.9], [188.6, 18.7], [189.6, 19.9], [191, 20.6], [202.4, 21.3], [202.45, 18.4]], DOWN = [[202.4, 21.2], [191, 20.6], [189.6, 19.9], [188.6, 18.7], [187, 16.9], [186.6, 14.5], [185.2, 12.1], [182, 14], [182, 19], [184.6, 25], [187, 31], [191, 43.8]], BACK = [[187.4, 33], [186.4, 28], [182.4, 19], [180.6, 12], [178.6, 8.8]];
const race = async (w, first) => { if (!(await begins(w))) return; for (const p of first) await goes(w, p, 0.7); let c = await clock(w); w.check('he has been at the tea counter', /^Lorry/.test(c.line), JSON.stringify(c)); for (const p of DOWN) await goes(w, p, 0.8); c = await clock(w); w.check('and at the lorry', /^Left luggage/.test(c.line), JSON.stringify(c)); for (const p of BACK) await goes(w, p, 0.8); await w.wait(2600); const t = await says(w); w.say('   the result:', t); return t; };

export default [
  ['through', 90, async (w) => { await w.open(); const t = await race(w, THROUGH); w.check('through the hall he is first', /You were first/.test(t ?? ''), t); const c = await clock(w); w.check('his time is kept', c.best > 5, JSON.stringify(c)); await w.press('Leave'); await w.wait(600); }],
  ['again', 90, async (w) => { const { best } = await clock(w); await w.again('before left luggage'); const c = await clock(w); w.check('the time is still there', c.best === best && best > 5, String(c.best)); }],
  ['round', 90, async (w) => { await race(w, ROUND); await w.press('Leave'); await w.wait(600); }],
  ['lost', 90, async (w) => { if (!(await begins(w))) return; await goes(w, [180, 11]); for (let i = 0; i < 70; i++) { await w.wait(500); if (!(await clock(w)).on) break; } const t = await says(w); w.check('whoever stands about loses, and is told where', /was first: Left luggage/.test(t), t); await w.press('Leave'); }],
];

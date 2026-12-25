// The Wall and The Windows Still Dark from a new game to their very end, in one go. Both rest until missions of the main quest are done: up to there it is tools/walks/free-roofs.mjs and
// free-low.mjs, with nothing of the main quest behind him. By script: the missions between the parts, with the level they would have brought, and where he is set down.
import { free } from '../zone/free-kit.mjs';
import doors, { answers, bulb, chair, meter, now, pic, short, talks } from './four-front-doors.mjs';
import rail from './rail-by-keys.mjs';
import yard from './the-wall.mjs';
import flat from './the-wall-up.mjs';
export const save = 'new-player', url = '?city=city';

const part = (list, name) => list.find(([is]) => is === name), state = (w, id) => w.p.evaluate((id) => { const { quests: q, earner } = window.one.visit; return { step: q.save.on[id] ?? null, past: q.save.past[id] ?? [], done: q.done(id), level: earner.person.level }; }, id);
/** the story rests at `step` by itself; then the missions up to `n` are done, and the page is opened again */
const missions = (id, step, n, level, off = null) => [`${id}: missions 1 to ${n} are done`, 90, async (w) => {
  if (!(await w.open())) return; const was = await state(w, id); if (!w.check(`it has come to "${step}" by itself`, was.step === step && !was.done, JSON.stringify(was))) return;
  await w.p.evaluate(([n, level]) => { const { visit } = window.one, s = visit.quests.save, { person } = visit.earner; s.over = s.over.filter((q) => !/^m\d+$/.test(q.id)); for (let i = 1; i <= n; i++) s.over.push({ id: `m${i}`, how: 'done' }); Object.assign(person, { level, told: level, xp: 0 }); for (const g of Object.values(visit.gear.worn)) if (g) g.level = level; visit.keep(); }, [n, level]);
  /* (set down farther away: what is called to him at the place itself would be over before the next part listens) */ if (off) await w.put(off, 0, 2500); if (!(await w.open())) return; await w.wait(1500); const is = await state(w, id); w.check('it is where it was', is.step === step && is.level === level && is.past.length === was.past.length, JSON.stringify(is));
}];
const ends = (id) => [`${id}: to its end`, 60, async (w) => { await w.wait(1500); const is = await state(w, id); w.check('it is played to its end', is.done && !is.step, JSON.stringify(is)); }];

/** up the last stair on to the kite maker's terrace (src/districts/tower-stair/plan.ts), five men, and Chiu counts the pages */
const book = ['book', 200, async (w) => {
  const id = 'the-windows-still-dark'; await w.put([65, 232.1, 93], 0, 4000); await w.e.walk(66, 105.6, 0.6, 12, { flat: true }); let v = await w.is(); if (!w.check('up the stair to their landing', Math.abs(v.y - 238.05) < 0.6, w.text(v))) return;
  await pic(w, 'five men on the terrace'); await w.e.walk(71.1, 105.4, 2.2, 8, { flat: true });
  let lost = 0; for (let i = 0; i < 16 && (await state(w, id)).step === 'book'; i++) { const r = await w.e.fight(10, () => false); if (r.down) lost++; w.say(`   ${(i + 1) * 10} s: ${r.blows} blows, ${r.low} of ${r.max} left${r.down ? ', LOST' : ''}`); await w.wait(500); if (r.down) await w.wait(6000); if (r.down || !r.blows) await w.e.walk(71.1, 105.4, 2.2, 10, { flat: true }); }
  if (!w.check('they are beaten', (await state(w, id)).step !== 'book', `lost ${lost} times`)) return; /* (from farther away he doesn't speak by himself: his mark stands there, and one goes to him) */ if (!(await now(w)).talking) await w.e.walk(71.1, 106.8, 0.6, 8, { flat: true, until: async () => (await now(w)).talking }); await talks(w, 'he counts the pages', (q) => q.step === 'round' && !q.talking); await pic(w, 'he has counted them'); w.say('  ', short(await now(w)));
}];
const round = part(doors, 'round');

export default [
  ...free({ id: 'the-windows-still-dark', level: 2, parts: rail, only: ['rail'], ends: 'book' }),
  missions('the-windows-still-dark', 'book', 9, 9), book,
  missions('the-windows-still-dark', 'round', 20, 20), round, ['meter', 150, meter], ['bulb', 170, bulb], ['chair', 150, chair], ['on', 150, answers('on', 1)], ends('the-windows-still-dark'),
  ...free({ id: 'the-wall', level: 7, parts: yard, only: ['yard', 'roof', 'ledge'], ends: 'ming' }),
  missions('the-wall', 'ming', 8, 9, [-37, 64.05, -74]), part(flat, 'stall'), part(flat, 'crew'), part(flat, 'told'), ends('the-wall'),
];

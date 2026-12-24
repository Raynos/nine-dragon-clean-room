import { mission } from '../zone/mission-kit.mjs';
// Mission 5, Nine O'Clock, in the city by real keys: the envelopes on the roof; the switch hall, out of it by its door once and in again; the gate, Foreman Wu, lost to her once; out of
// the cliff and down to the red door; up to the roof homes on his own feet, and nine o'clock. The page is opened again in the hall. By script: the way from the roof to Hum Street.
const HANDS = 'tests/one/m5-keys.ts', TABLE = [156.5, 223.1, 13.1], HALL = [73.9, 215.1, -117], STEPS = [169.1, 192.3, 49];
const M = mission({ id: 'm5', hands: HANDS, begins: {
  'the envelopes': ['meter', null, TABLE], 'in and out': ['gate', 'gallery', HALL], 'gallery to wu': ['gate', 'gallery', HALL], again: ['strip', 'wu', HALL], 'beaten by Wu': ['strip', 'wu', HALL], 'wu to strip': ['strip', 'wu', HALL],
  'strip to step': ['tunnel', 'strip', HALL], 'step to house': ['roof', 'step', STEPS], 'up to the roof': ['roof', 'house', STEPS], 'house to end': ['roof', 'house', [153.2, 223.1, 4.1]],
} }), { story, plays, along } = M;
const till = async (w, yes, secs) => { let s = await story(w); for (const end = Date.now() + secs * 1000; Date.now() < end && !yes(s);) { await w.wait(250); s = await story(w); } return s; };
const use = async (w, word, secs) => { const v = await w.until((q) => word.test(q.use ?? ''), secs); if (!w.check(`${word.source} is offered`, word.test(v.use ?? ''), w.text(v))) return false; await w.key('KeyE'); return true; };
const [, secs, table] = plays('unopened', 'gallery', 150);
export const save = 'night-market', url = M.page, brings = [HANDS];
/* (she strikes whoever comes up to her: standing by the door nobody loses) */ const [lost, lostIn, loses] = M.beaten('beaten by Wu', 150);
export default M.parts([
  ['the envelopes', secs + 40, async (w) => { if (await use(w, /Sit in on it/, 40)) await table(w); }],
  ['in and out', 170, async (w) => {
    /* (from a save of its own he is in there already) */ let v = await w.is(); if (Math.hypot(v.x - 45, v.z + 123.3) > 12) { const goal = await w.words(3000); w.check('he is told where the switch hall is', /south end of Hum Street/.test(goal), goal.slice(0, 260)); await w.put(HALL, 0, 9000); if (!(await use(w, /Into the switch hall|Go on: Nine/, 40))) return; }
    v = await w.until((q) => Math.hypot(q.x - 45, q.z + 123.3) < 3, 40); if (!w.check('he stands on the gallery behind the door', Math.hypot(v.x - 45, v.z + 123.3) < 3, w.text(v))) return;
    await w.wait(1500); await M.goes(w, 45, -126.6); if (!(await use(w, /Back out to Hum Street/, 10))) return; v = await w.until((q) => Math.hypot(q.x - HALL[0], q.z - HALL[2]) < 4, 30); const s = await story(w); w.check('and is out in the street again, at the same step', Math.hypot(v.x - HALL[0], v.z - HALL[2]) < 4 && s.step === 'gate', `${JSON.stringify(s)} ${w.text(v)}`);
    await w.wait(2000); await use(w, /Into the switch hall|Go on: Nine/, 20); v = await w.until((q) => Math.hypot(q.x - 45, q.z + 123.3) < 3, 40); w.check('and goes in again', Math.hypot(v.x - 45, v.z + 123.3) < 3, w.text(v));
  }],
  plays('gallery', 'wu', 240),
  M.again('again', 150),
  [lost, lostIn, async (w) => { await w.p.keyboard.down('KeyW'); try { await loses(w); } finally { await w.p.keyboard.up('KeyW'); } }],
  plays('wu', 'strip', 260),
  plays('strip', 'step', 240),
  plays('step', 'house', 120),
  ['up to the roof', 200, async (w) => {
    const s = await till(w, (q) => q.beat === 'house' && !q.plays, 20); if (!w.check('after Kang his way is his own', s.beat === 'house' && s.step === 'roof', JSON.stringify(s))) return;
    if (!(await along(w, 'he goes round the theatre to the door of the roof homes', [[166.8, 192, 51.6], [164.5, 192, 44], [158, 192, 34], [160.5, 192, 26.6]]))) return;
    if (!(await use(w, /Roof homes/, 20))) return; const v = await w.until((q) => q.y > 222.5, 30); w.check('and is up among them', v.y > 222.5, w.text(v)); const q = await till(w, (a) => a.beat === 'house' || a.beat === 'goodnight', 20); w.check('where Mrs Peng speaks to him', q.beat === 'house' || q.beat === 'goodnight', JSON.stringify(q));
  }],
  plays('house', 'end', 160),
  M.ends(),
]);

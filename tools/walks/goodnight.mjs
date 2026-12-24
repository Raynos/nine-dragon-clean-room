import { mission } from '../zone/mission-kit.mjs';
// Mission 9, Goodnight, in the city by real keys: the coffin sledge, the last street and her collectors, the cup, both bets, the lights that go out, the winding gate and the rail.
const HANDS = 'tests/one/m9-hands.ts', DOOR = [-131.8, 110.1, 8.7], STREET = [-99.2, 110.1, -20.9], HOUSE = [-92.9, 110.1, -21.1];
const M = mission({ id: 'm9', hands: HANDS, begins: {
  'at the burial door': ['ride', null, DOOR], 'ride to stair': ['ride', 'ride', DOOR], 'stair to cup': ['stair', 'stair', STREET], 'cup to handle': ['cup', 'cup', HOUSE], 'handle to himself': ['handle', 'handle', HOUSE], 'himself to out': ['himself', 'himself', HOUSE], 'out to leave': ['out', 'out', HOUSE], 'leave to end': ['leave', 'leave', HOUSE],
  'opened again in the street fight': ['stair', 'stair', STREET], 'opened again at the second bet': ['himself', 'himself', HOUSE], 'beaten in the street': ['stair', 'stair', STREET], 'beaten by Lady Sung': ['himself', 'himself', HOUSE],
} }), { plays } = M;
const near = async (w) => (await M.body(w)).near, fight = (w) => w.p.evaluate(() => { const f = window.one.playing?.fight; if (!f) return null; window.bouts ??= []; if (!window.bouts.includes(f)) window.bouts.push(f); return { n: window.bouts.indexOf(f), state: f.state }; });
/** by the hands into a fight, and there they let go */
const into = async (w) => {
  await w.p.evaluate(async (at) => { window.him = (await import(at)).plays(); }, w.brings[HANDS]); for (const end = Date.now() + 90_000; Date.now() < end && !(await near(w));) await w.wait(300); await w.wait(1500);
  await w.p.evaluate(() => window.him.stop()); return w.check('he is in the fight', (await near(w)) > 0, JSON.stringify(await M.story(w)));
};
/** the page is shut in the middle of that fight and opened again; then he plays on from there to `to` */
const reopened = (name, beat, to, secs) => [name, secs + 260, async (w) => {
  if (!(await into(w))) return; await M.again()[2](w); let s = await M.story(w); for (const end = Date.now() + 40_000; Date.now() < end && s.beat !== beat;) { await w.wait(500); s = await M.story(w); }
  if (w.check('and in the same scene', s.beat === beat, `${JSON.stringify(s)} ${w.text(await w.is())}`)) await plays(beat, to, secs)[2](w);
}];
/** he stands there and lets her: she wins, and it begins anew with him on his feet. (That she has won shows for a moment only: the next bout counts) */
const loses = (name, beat) => [name, 160, async (w) => {
  let f = await fight(w), first = f?.n ?? null; for (const end = Date.now() + 120_000; Date.now() < end && !(f && first !== null && f.n > first && f.state === 'on');) { await w.wait(200); f = await fight(w); first ??= f?.n ?? null; }
  if (!w.check('she wins, and it begins anew', f && f.n > first, JSON.stringify(f))) return; await w.wait(800); const s = await M.story(w), b = await M.body(w);
  w.check('he is on his feet, in the same scene', s.beat === beat && !b.down && b.hp > 0, `${JSON.stringify(s)} ${JSON.stringify(b)}`);
}];
export const save = 'night-market', url = M.page, brings = [HANDS];
export default M.parts([
  M.opens(),
  ['at the burial door', 60, async (w) => { await w.wait(2500); await w.key('KeyE'); let s = await M.story(w); for (let i = 0; i < 60 && s.beat !== 'ride'; i++) { await w.wait(500); s = await M.story(w); } w.check('at the burial door he takes the sledge', s.beat === 'ride', `${JSON.stringify(s)} ${w.text(await w.is())}`); }],
  plays('ride', 'stair', 150),
  plays('stair', 'cup', 300),
  plays('cup', 'handle', 120),
  plays('handle', 'himself', 420),
  plays('himself', 'out', 420),
  plays('out', 'leave', 200),
  plays('leave', 'end', 120),
  M.ends(),
  // (the losing one first: a story goes on from a save, never back)
  ['beaten in the street', 260, async (w) => { if (await into(w)) await M.beaten()[2](w); }],
  reopened('opened again in the street fight', 'stair', 'cup', 300),
  loses('beaten by Lady Sung', 'himself'),
  reopened('opened again at the second bet', 'himself', 'dark', 300),
]);

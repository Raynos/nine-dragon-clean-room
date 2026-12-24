import { mission } from '../zone/mission-kit.mjs';
// Mission 7, Six Hundred and Eleven, in the city by real keys: up the heap to Mrs Fong and Yun, the two slabs, down to the red door and out with Fei's drone; the street in its line; over
// the plank on to the lift and up on its roof, past the hooks, the drone, the guards and the winchman; the changing room; down over three roofs; and the door without a house. Each of the
// four fights is lost once. The page is opened again under the heap and on the lift.
const HANDS = 'tests/one/m7-keys.ts', START = [173.13, 192.05, 62.02], FOOT = [169.44, 192.05, 60.26], CALLED = [170.53, 192.05, 60.62], PLANK = [169.75, 192.05, 59.7];
const M = mission({ id: 'm7', hands: HANDS, begins: {
  'book to way-down': ['lift', 'book', START], 'under the heap again': ['knocking', 'way-down', FOOT], 'way-down to roll-call': ['knocking', 'way-down', FOOT], 'roll-call to faces': ['missing', 'roll-call', FOOT],
  'faces to drone': ['faces', 'faces', PLANK], 'beaten by the hooks': ['faces', 'faces', PLANK], 'beaten by the drone': ['forty', 'drone', PLANK], 'drone to guards': ['forty', 'drone', PLANK], 'beaten by the guards': ['forty', 'guards', PLANK], 'on the lift again': ['forty', 'guards', PLANK], 'guards to winchman': ['forty', 'guards', PLANK],
  'beaten by the winchman': ['forty', 'winchman', PLANK], 'winchman to forty': ['forty', 'winchman', PLANK], 'forty to glide': ['forty', 'forty', PLANK], 'glide to frame': ['glide', 'glide', PLANK], 'frame to end': ['knock', 'frame', CALLED],
} });
/** the two with the hooks beat him: he got on to the lift by his own keys, and after it he stands before the plank again, at the same step */
const hooks = ['beaten by the hooks', 220, async (w) => {
  await w.p.evaluate(async (at) => { window.him = (await import(at)).plays(); }, w.brings[HANDS]); let v = await M.body(w); for (const end = Date.now() + 120_000; Date.now() < end && !v.near;) { await w.wait(300); v = await M.body(w); } await w.p.evaluate(() => window.him.stop());
  if (!w.check('they come up to him on the lift', v.near > 0, `${JSON.stringify(v)} ${w.text(await w.is())}`)) return; for (const end = Date.now() + 40_000; Date.now() < end && !v.down;) { await w.p.evaluate(() => { const f = window.one.game.fight.fighter; if (f.alive) f.hp = Math.min(f.hp, 1); }); await w.wait(60); v = await M.body(w); } if (!w.check('he is struck down', v.down, JSON.stringify(v))) return;
  let s = await M.story(w), is = await w.is(); for (const end = Date.now() + 40_000; Date.now() < end && (v.down || s.black || s.plays || Math.abs(is.y - PLANK[1]) > 2);) { await w.wait(300); v = await M.body(w); s = await M.story(w); is = await w.is(); } w.check('he is up again before the plank, at the same step', !v.down && s.step === 'faces' && Math.hypot(is.x - PLANK[0], is.z - PLANK[2]) < 3, `${JSON.stringify(s)} ${w.text(is)}`);
}];
export const save = 'night-market', url = M.page, brings = [HANDS];
// (no `opens` before the first: a part begins from its own save only if the one before it did not hold, and the opened page is still in the free city)
export default M.parts([
  M.plays('book', 'way-down', 200),
  M.again('under the heap again', 150),
  M.plays('way-down', 'roll-call', 260),
  M.plays('roll-call', 'faces', 200),
  hooks,
  M.plays('faces', 'drone', 240),
  M.beaten('beaten by the drone', 150),
  M.plays('drone', 'guards', 260),
  M.beaten('beaten by the guards', 150),
  M.again('on the lift again', 150),
  M.plays('guards', 'winchman', 260),
  M.beaten('beaten by the winchman', 150),
  M.plays('winchman', 'forty', 300),
  M.plays('forty', 'glide', 160),
  M.plays('glide', 'frame', 240),
  M.plays('frame', 'end', 200),
  M.ends(),
]);

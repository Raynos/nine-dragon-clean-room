import { mission } from '../zone/mission-kit.mjs';
// Mission 8, The Burying, in the city by real keys: Kang is carried along the ledge, under the beam, past the guards and round the corner; the keys, the flowers; noon, the knock and
// the question; back in Temple Street the men with the hats, the roofs, the yard, Brother Shek and his lamp. He loses once in the street and once to Shek; the page is opened again at the wall.
const HANDS = 'tests/one/m8-keys.ts', HEAD = [-103.64, 110.05, -20.62], BESIDE = [-125.07, 110.05, 13.05], NOON = [174.53, 192.05, 64], BACK = [-148.04, 110.05, 39.22];
const M = mission({ id: 'm8', hands: HANDS, begins: {
  'carry to flowers': ['carry', 'carry', HEAD], 'at the wall again': ['flowers', 'flowers', HEAD], 'flowers to sit': ['flowers', 'flowers', HEAD], 'sit to hats': ['sit', 'sit', NOON], 'beaten in the street': ['hats', 'hats', BESIDE], 'hats to roofs': ['hats', 'hats', BESIDE],
  'roofs to temple': ['temple', 'roofs', BACK], 'temple to shek': ['temple', 'temple', BACK], 'beaten by Shek': ['shek', 'shek', BACK], 'shek to lamp': ['shek', 'shek', BACK], 'lamp to end': ['lamp', 'lamp', BACK],
} });
/** from one stretch to the next he goes on his own feet: here he is set down there, and presses what it says (the ways between are walked by their districts' walks) */
const goesOn = (name, at, beat) => [name, 90, async (w) => {
  let s = await M.story(w); for (const end = Date.now() + 30_000; Date.now() < end && (s.black || s.plays);) { await w.wait(300); s = await M.story(w); } w.check('his hands are his own again', !s.plays && !s.black, JSON.stringify(s));
  await w.p.evaluate(([x, y, z]) => { window.one.game.put({ at: { x, y: y + 0.1, z }, facing: 0 }); }, at); await w.wait(6000); await w.key('KeyE'); for (const end = Date.now() + 40_000; Date.now() < end;) { s = await M.story(w); const on = await w.p.evaluate(() => window.one.visit.file.mine.live.get('beat')?.at['m8 amid'] === 'yes'); if (on && !s.black) break; await w.wait(400); }
  w.check(`he goes on with ${beat}`, s.beat === beat, `${JSON.stringify(s)} ${w.text(await w.is())}`);
}];
export const save = 'night-market', url = M.page, brings = [HANDS];
export default M.parts([
  M.plays('carry', 'flowers', 220),
  M.again('at the wall again', 150),
  M.plays('flowers', 'sit', 200),
  goesOn('to noon', NOON, 'sit'),
  M.plays('sit', 'hats', 200),
  goesOn('back to the street', BESIDE, 'hats'),
  M.beaten('beaten in the street', 150),
  M.plays('hats', 'roofs', 300),
  M.plays('roofs', 'temple', 240),
  M.plays('temple', 'shek', 120),
  M.beaten('beaten by Shek', 180),
  M.plays('shek', 'lamp', 400),
  M.plays('lamp', 'end', 160),
  M.ends(),
]);

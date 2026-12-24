import { mission } from '../zone/mission-kit.mjs';
// Mission 15, Supper, in the city by real keys: the card on Dragon Gate Square; the path of planks and Old Sze, lost to her once; the boards under the houses and the parted rope; the
// table by the window, the dining room, lost once; the kitchens, the ledge and off its end. The page is opened again on the path and at the table. Shut in the game until this holds.
const HANDS = 'tests/one/m15-hands.ts', SQUARE = [1, 250.05, 87], PATH = [-175.6, 362.55, -154.2], UNDER = [-174.95, 333.5, -125.4], DOOR = [-179.4, 325.08, -66];
const M = mission({ id: 'm15', hands: HANDS, begins: {
  'square to path': ['ropes', 'square', SQUARE], 'path to sze': ['ropes', 'path', PATH], 'beaten by Old Sze': ['sze', 'sze', PATH], 'sze to rope': ['sze', 'sze', PATH], 'on the path again': ['sze', 'sze', PATH], 'rope to under': ['saw', 'rope', PATH],
  'under to anchor': ['saw', 'under', UNDER], 'anchor to supper': ['saw', 'anchor', UNDER], 'supper to table': ['supper', 'supper', DOOR], 'table to chopsticks': ['chopsticks', 'table', DOOR], 'at the table again': ['chopsticks', 'chopsticks', DOOR], 'chopsticks to dining-room': ['chopsticks', 'chopsticks', DOOR],
  'beaten in the dining room': ['out', 'dining-room', DOOR], 'dining-room to kitchen': ['out', 'dining-room', DOOR], 'kitchen to ledge': ['out', 'kitchen', DOOR], 'ledge to count': ['out', 'ledge', DOOR], 'count to end': ['out', 'count', DOOR],
} }), { plays } = M;
/** (between its three stretches he goes over the city as he likes, 970 m and 400 m: the ways are walks of their own, and here he is put to the next one's beginning) */
const there = (at, [name, secs, does]) => [name, secs + 20, async (w) => { const v = await w.is(); if (Math.hypot(v.x - at[0], v.y - at[1], v.z - at[2]) > 12) { w.say('   he is put where the next stretch begins'); await w.put(at, 0, 9000); for (let i = 0; i < 12 && !(await amid(w)); i++) { await w.p.keyboard.press('KeyE'); await w.wait(2000); } w.check('it goes on at his key', await amid(w)); } await does(w); }];
const amid = (w) => w.p.evaluate(() => !!window.one.playing && !!window.one.visit.file.mine.live.get('beat')?.at['m15 amid']);
export const save = 'night-market', url = M.page, brings = [HANDS];
export default M.parts([
  M.opens(), plays('square', 'path', 120), there(PATH, plays('path', 'sze', 120)), M.beaten('beaten by Old Sze', 150), M.again('on the path again', 150), plays('sze', 'rope', 260), plays('rope', 'under', 120), plays('under', 'anchor', 120), plays('anchor', 'supper', 160),
  there(DOOR, plays('supper', 'table', 120)), plays('table', 'chopsticks', 120), M.again('at the table again', 150), plays('chopsticks', 'dining-room', 120), M.beaten('beaten in the dining room', 150), plays('dining-room', 'kitchen', 300), plays('kitchen', 'ledge', 120), plays('ledge', 'count', 120), plays('count', 'end', 100), M.ends(),
]);

import { mission } from '../zone/mission-kit.mjs';
// Mission 9, Goodnight, in the city by real keys: the coffin sledge, the last street and her collectors, the cup, both bets, the lights that go out, the winding gate and the rail.
const HANDS = 'tests/one/m9-hands.ts', DOOR = [-131.8, 110.1, 8.7], STREET = [-99.2, 110.1, -20.9], HOUSE = [-92.9, 110.1, -21.1];
const M = mission({ id: 'm9', hands: HANDS, begins: {
  'at the burial door': ['ride', null, DOOR], 'ride to stair': ['ride', 'ride', DOOR], 'stair to cup': ['stair', 'stair', STREET], 'cup to handle': ['cup', 'cup', HOUSE], 'handle to himself': ['handle', 'handle', HOUSE], 'himself to out': ['himself', 'himself', HOUSE], 'out to leave': ['out', 'out', HOUSE], 'leave to end': ['leave', 'leave', HOUSE],
} }), { plays } = M;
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
]);

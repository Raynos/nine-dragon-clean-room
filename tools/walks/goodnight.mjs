import { mission } from '../zone/mission-kit.mjs';
// Mission 9, Goodnight, in the city by real keys: the coffin sledge, the last street and her collectors, the cup, both bets, the lights that go out, the winding gate and the rail.
const HANDS = 'tests/one/m9-hands.ts', DOOR = [-131.8, 110.1, 8.7], STREET = [-99.2, 110.1, -20.9], HOUSE = [-92.9, 110.1, -21.1];
const M = mission({ id: 'm9', hands: HANDS, begins: {
  'ride to stair': ['ride', null, DOOR], 'stair to cup': ['stair', 'stair', STREET], 'cup to handle': ['cup', 'cup', HOUSE], 'handle to himself': ['handle', 'handle', HOUSE], 'himself to out': ['himself', 'himself', HOUSE], 'out to leave': ['out', 'out', HOUSE], 'leave to end': ['leave', 'leave', HOUSE],
} }), { plays } = M;
export const save = 'night-market', url = M.page, brings = [HANDS];
export default M.parts([
  M.opens(),
  plays('ride', 'stair', 150),
  plays('stair', 'cup', 300),
  plays('cup', 'handle', 120),
  plays('handle', 'himself', 420),
  plays('himself', 'out', 420),
  plays('out', 'leave', 200),
  plays('leave', 'end', 120),
  M.ends(),
]);

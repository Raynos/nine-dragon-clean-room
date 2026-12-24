import { mission } from '../zone/mission-kit.mjs';
// Mission 18, Quiet, in the city by real keys: over the bridge to the New Tower's gate, up inside its ring, the loud men on floor thirty-one, Zhen outside the sixth door on floor forty, a year
// ago on that tower's top, the next doors, and out under a black tower. Each part goes on from the one before it or, if that did not hold, from a save of its own. tests/one/m18-keys.ts plays.
const HANDS = 'tests/one/m18-keys.ts', GATE = [55.4, 250.1, 143.4], ID = 'm18', F = 'forty';
const M = mission({ id: ID, hands: HANDS, begins: {
  'door to climb': [F, 'door', GATE], 'climb to lift': [F, 'climb', GATE], 'lift to loud': [F, 'lift', GATE], 'loud to door-talk': [F, 'loud', GATE], 'door-talk to softly': [F, 'door-talk', GATE], 'softly to bottles': [F, 'softly', GATE],
  'bottles to edge': [F, 'bottles', GATE], 'edge to knock': [F, 'edge', GATE], 'knock to that-night': [F, 'knock', GATE], 'that-night to street': [F, 'knock', GATE], 'street to end': ['home', 'street', GATE],
} }), { plays } = M;
export const save = 'after-mission-6', url = M.page, brings = [HANDS], opens = ['new-tower'];
export default M.parts([
  plays('door', 'climb', 200), plays('climb', 'lift', 90), plays('lift', 'loud', 180), plays('loud', 'door-talk', 400), plays('door-talk', 'softly', 90), plays('softly', 'bottles', 300), plays('bottles', 'edge', 300), plays('edge', 'knock', 300),
  plays('knock', 'that-night', 150), plays('that-night', 'street', 200), plays('street', 'end', 120), M.ends(),
]);

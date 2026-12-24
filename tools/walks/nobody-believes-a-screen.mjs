import { mission } from '../zone/mission-kit.mjs';
// Mission 13, Nobody Believes a Screen, in the city by real keys: out of the First Station's front door through the falling water, up the rock by hook, nine guards in the pit; the relay
// behind the giant screen, two minutes in the beam, eleven seconds of the truth; tea with Uncle Shing, the telephone, the window; four goes across the gorge to Kang's door frame; Mrs
// Fong among her valves, and out on the clinic tower's street. He loses once in the pit and once in the beam; the page is opened again on the rock and in the studio.
const HANDS = 'tests/one/m13-hands.ts', STEPS = [-75, 12.95, 10.7], PIT = [-31, 64.15, -94.2], SHOW = [25.5, 328.05, -75.9], DECK = [1, 357.35, -52.2], FRAME = [172.9, 192.05, 64], RING = [-1, 337.85, -121.8];
const M = mission({ id: 'm13', hands: HANDS, begins: {
  'fall to climb': ['front', 'fall', STEPS], 'on the rock again': ['front', 'climb', STEPS], 'climb to shaft': ['front', 'climb', STEPS], 'beaten in the pit': ['front', 'shaft', PIT], 'shaft to relay': ['front', 'shaft', PIT],
  'relay to beam': ['front', 'relay', SHOW], 'beaten in the beam': ['guards', 'beam', SHOW], 'beam to lift': ['guards', 'beam', SHOW], 'lift to desk': ['tea', 'lift', SHOW], 'in the studio again': ['ask', 'desk', DECK], 'desk to glide': ['ask', 'desk', DECK],
  'glide to ten-past': ['window', 'glide', DECK], 'ten-past to slowly': ['fong', 'ten-past', FRAME], 'slowly to end': ['fong', 'slowly', RING],
} });
export const save = 'night-market', url = M.page, brings = [HANDS];
export default M.parts([
  M.plays('fall', 'climb', 120),
  M.again('on the rock again', 150),
  M.plays('climb', 'shaft', 200),
  M.beaten('beaten in the pit', 150),
  M.plays('shaft', 'relay', 300),
  M.plays('relay', 'beam', 160),
  M.beaten('beaten in the beam', 150),
  M.plays('beam', 'lift', 420),
  M.plays('lift', 'desk', 160),
  M.again('in the studio again', 150),
  M.plays('desk', 'glide', 200),
  M.plays('glide', 'ten-past', 260),
  M.plays('ten-past', 'slowly', 160),
  M.plays('slowly', 'end', 220),
  M.ends(),
]);

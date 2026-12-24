// The beats The Door has, in their order, for the tests of its sounds and its steps. It is played in the city (src/one/stories/city/the-door.ts).
import blueDoorTalk from '../../story/talks/m3/blue-door.json';
import goodEveningTalk from '../../story/talks/m3/good-evening.json';
import oneStairTalk from '../../story/talks/m3/one-stair.json';
import oneStepTalk from '../../story/talks/m3/one-step.json';
import uniformTalk from '../../story/talks/m3/uniform.json';
import type { Beat as Listed } from '../../src/one/run';

export const M3 = [
  { id: 'one-stair', place: 'stair', after: oneStairTalk.skip },
  { id: 'wardrobe', place: 'stair', goal: true },
  { id: 'climb', place: 'stair', step: 'climb' },
  { id: 'good-evening', place: 'stair', goal: false, after: goodEveningTalk.skip },
  { id: 'kang', place: 'stair', step: 'one-step', goal: true },
  { id: 'one-step', place: 'stair', goal: false, loads: 'gate', after: oneStepTalk.skip },
  { id: 'down', place: 'stair', goal: true },
  { id: 'old-stair', place: 'gate', step: 'stair' },
  { id: 'family', place: 'gate', goal: false },
  { id: 'blue-door', place: 'gate', after: blueDoorTalk.skip },
  { id: 'slip', place: 'gate' },
  { id: 'slit', place: 'gate', step: 'slit', goal: true },
  { id: 'roar', place: 'gate', goal: true },
  { id: 'to-kang', place: 'stair' },
  { id: 'mat', place: 'stair', step: 'back' },
  { id: 'queue', place: 'stair', goal: false },
  { id: 'uniform', place: 'stair', after: uniformTalk.skip },
  { id: 'hang', place: 'stair', step: 'door', goal: true },
  { id: 'knock', place: 'stair', step: 'knock', goal: true },
] as const satisfies readonly Listed[];

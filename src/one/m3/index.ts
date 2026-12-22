// Mission 3, The Door (missions/m01-m05.md, M3), as the mission page takes it: `?m=3`. The places are stair.ts and gate.ts, the people folk.ts, the beats
// beats.ts; Kang on his step and the fourteen in the gap have files of their own.
import blueDoorTalk from '../../../story/talks/m3/blue-door.json';
import goodEveningTalk from '../../../story/talks/m3/good-evening.json';
import oneStairTalk from '../../../story/talks/m3/one-stair.json';
import oneStepTalk from '../../../story/talks/m3/one-step.json';
import uniformTalk from '../../../story/talks/m3/uniform.json';
import { film } from '../../../pages/one/film';
import type { Mission } from '../../../pages/one/types';
import type { Beat as Listed } from '../run';
import * as B from './beats';
import { gate } from './gate';
import { fallen, free } from './ground';
import { kang } from './kang';
import { mat } from './mat';
import { raceLamps } from '../../life/race-posts';
import { RACE } from './roof-race';
import { roofs, roofsFallen } from './roofs';
import { stair } from './stair';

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

export const mission: Mission = {
  id: 'm3', beats: M3, places: { stair: { build: stair }, gate: { build: gate }, roofs: { build: async (drift) => { const p = await roofs(drift); return { ...p, lamps: [...p.lamps, ...raceLamps([RACE])] }; } }, 'roofs-fallen': { build: roofsFallen } },
  starts: { 'one-stair': B.oneStair, wardrobe: B.wardrobeFight, climb: B.climb, 'good-evening': B.goodEvening, kang: B.alone(kang), 'one-step': B.oneStep, down: B.down, 'old-stair': B.oldStair, family: B.familyGoes, 'blue-door': B.blueDoor, slip: film('slip', B.slip), slit: B.slit, roar: B.roar, 'to-kang': B.toKang, mat: B.mats(mat), queue: film('queue', B.queue), uniform: B.uniform, hang: B.hang, knock: B.knock },
  scenes: { wardrobe: 'wardrobe', 'good-evening': null, family: 'gate', 'blue-door': null, slip: 'slip', slit: 'lamps', roar: 'no-door', queue: 'queue', uniform: null },
  retry: { kang: 'again' }, streets: { climb: 'street-before' }, after: 'street-after', ends: 'outside', free, later: { after: 'm6', free: fallen },
};

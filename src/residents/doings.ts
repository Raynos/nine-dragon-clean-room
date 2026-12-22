// What people of the city do all day, and how it looks: which pose, what is in their hands, on the way and when they are there.
import type { Pose } from '../crowd/poses';
import type { Thing } from '../crowd/things';
import type { Job } from '../town/jobs';

export interface Doing { pose?: Pose; job?: Job; holds?: readonly Thing[]; sits?: boolean; /** on the way there, and going round */ way?: { pose?: Pose; job?: Job; holds?: readonly Thing[] } }
export const DOINGS = {
  sleeps: {},
  'is at home': {},
  // (nobody has a broom yet: that is a thing to be made, crowd/things.ts)
  sweeps: { pose: 'strap', way: { pose: 'strap' } },
  cooks: { job: 'cook', way: { pose: 'bag', holds: ['bag'] } },
  sells: { job: 'sell', way: { job: 'parcel' } },
  buys: { pose: 'bag', holds: ['bag'], way: { pose: 'bag', holds: ['bag'] } },
  carries: { job: 'parcel', way: { job: 'parcel' } },
  eats: { job: 'sit', sits: true, pose: 'eat', holds: ['bowl', 'sticks'], way: { pose: 'pockets' } },
  'plays mahjong': { job: 'sit', sits: true, pose: 'talk', way: { pose: 'fold' } },
  talks: { pose: 'talk' },
  listens: { pose: 'listen' },
  'keeps watch': { pose: 'fold', way: { pose: 'pockets' } },
  works: {},
  'is at school': {},
} as const satisfies Record<string, Doing>;
export type Do = keyof typeof DOINGS;
export const doing = (d: Do): Doing => DOINGS[d];

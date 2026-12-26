// What somebody's round through a street is: his stops, his ways, and what he carries.
import type { SfxId } from '../audio/types';
import type { Vec } from '../core/hook';
import type { HeroActionName } from '../hero/state';
import type { Job } from './jobs';
import type { StreetVoiceId } from './lines';
import type { Kind } from './looks';
import type { Flock, Kite, Lane } from './spots';
import type { Piece } from './props';

export interface Sound { id: SfxId; every: number; volume: number; pitch?: number; reach: number; /** struck so many times in a row, s apart */ beat?: readonly number[] }
export interface Spot { x: number; y: number; z: number; /** waves to the hero as soon as he is in sight */ greets?: boolean; /** in a small room: they keep their place when he comes by, for there is no other */ snug?: true; /** forward is (sin, cos), as the hero's */ face: number; kind: 'vendor' | 'customer' | 'sit' | 'stand'; /** what they sit on, over the floor (m; 0.46 if it does not say) */ seat?: number; dry: boolean; /** something to look at from here, always */ see?: Vec; /** what is done here, if anything */ act?: { name: HeroActionName; every: number }; /** and what the hands are at */ job?: Job }
export interface Stall { x: number; y: number; z: number; /** out from the back */ face: number; seed: number }
/** a way somebody walks: x, y, z and the metres walked so far, for every point */
export interface Walk { pts: Float32Array; length: number }
/** `doer`: one of those who do the District's own thing */
export type Role = 'vendor' | 'doer' | 'sitter' | 'stroller' | 'porter' | 'runner' | 'watcher';
export interface Resident {
  id: string; role: Role; /** null: says nothing, as the children do */ voice: StreetVoiceId | null; seed: number;
  kind?: Kind;
  /** in their hands on the way */
  carries?: Job;
  /** m: thinks and steps aside only so near him; farther off the clock alone moves them, as it does everybody beyond the crowd's own reach */
  wakes?: number;
  /** 0 to 1: how much lamplight falls where they stand or walk; left out: enough. Whoever is far off in the dark is not drawn (crowd.ts, LIT) */
  lit?: number;
  /** s into their day when it begins; else it is anywhere */
  from?: number;
  /** m/s on an ordinary day */
  pace: number;
  /** Where they stop, in turn, and for how long (s): three places or more. The first is their own: a stall, a bench, a place before the temple. */
  stops: { spot: Spot; secs: number }[];
  /** from each stop to the next, and from the last to the first. None, if no way round was found: they stay where they are */
  walks: Walk[];
}
export interface TownPlan { /** what is in the air over it */ kites?: readonly Kite[]; birds?: readonly Flock[]; lanes?: readonly Lane[]; /** where a lion dances, and how wide */ lion: (Vec & { wide: number }) | null; /** what is heard from where */ sounds: { at: Vec; sound: Sound }[]; district: string; stalls: Stall[]; residents: Resident[]; /** where the District's own thing goes on */ heart: Vec | null; /** where its other things go on, as in Life.also */ also: (Vec | null)[]; /** what else stands about */ things: Piece[] }

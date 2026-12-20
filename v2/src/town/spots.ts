// What a hand-built place tells the street about its life: spots, where somebody is and what they are at, and ways, which
// people go along. A layout writes these lists next to its floors (places/<name>/plan.ts); the street does the rest: who it
// is, what they wear, when they come and go, what they say, who gets a real body. Data only: this file imports nothing.

/** metres in the world, y on the floor somebody's feet are on */
export type At = readonly [x: number, y: number, z: number];

/**
 * - stand: waits, looks about. talk: to the others of their group, who should stand or sit about 1 m apart, facing in
 * - sit: say on what. lean: on a rail or a counter, so stand 0.35 m back from it
 * - cook, sell: behind a counter of 0.95 m, facing the customers, 0.3 m back from it. buy: before one, facing it
 * - watch: claps at what the group is about. bow: to a shrine or a temple. drum: the drum stands 0.6 m in front of them
 * - lion: the middle of a lion dance, one for a group. Keep 4 m round it free; its watchers stand at 5 to 6 m
 */
export type SpotDoing = 'stand' | 'talk' | 'sit' | 'lean' | 'cook' | 'sell' | 'buy' | 'watch' | 'bow' | 'drum' | 'lion';
/** who it has to be. Leave it out where anybody will do: then the street mixes them */
export type SpotWho = 'girl' | 'man' | 'porter' | 'auntie' | 'granny' | 'old man' | 'child';

export interface LifeSpot {
  /** `<place>/<name>`, and the same for ever: somebody lives here */
  id: string;
  at: At;
  /** radians, as the hero's: forward is (sin, cos), so 0 looks along +z and a quarter turn (1.571) along +x */
  facing: number;
  doing: SpotDoing;
  /** the same word for all who are at one thing: a table, a stall and its customers, a lion and its ring */
  group?: string;
  /** What they sit on. 'stool': the street brings one. The others are yours, their seat `seat` m over the floor (0.46 if you do not say) */
  on?: 'stool' | 'bench' | 'step' | 'wall';
  seat?: number;
  who?: SpotWho;
  /** does the rain stay off it? */
  dry?: boolean;
  /** They wait here for whoever comes: they wave when the hero does, and call out (on a platform, in view of the doors) */
  greets?: boolean;
  /** Always somebody here. Else they come and go, and the spot is empty now and then */
  always?: boolean;
  /** Two visits planned by the resident. Times are in seconds. */
  routine?: {
    offset:number;
    errands: readonly { at:At; facing:number; secs:number; doing:'buy'|'watch'|'stand'|'sell' }[];
  };
}

/**
 * Where people go. Points on the floor, 1 to 8 m apart, with a straight clear line 1.2 m wide from each to the next;
 * stairs are fine, drops and ladders are not. Strollers and porters may share a way. Bicycles need a loop of wide bends, no stairs, and nobody's spot within 0.9 m.
 */
export interface LifeWay {
  id: string;
  points: readonly At[];
  /** from the last point back to the first. Else they turn round at the end, so end it out of sight: a door, a corner */
  loop: boolean;
  who: 'strollers' | 'porters' | 'children' | 'thief and guard' | 'bicycles';
  /** how many at once */
  people: number;
}

/** A kite on its cord: from the hand that holds it (the street puts somebody there, so there must be floor 1.3 m under it), to where it stands in the wind. It wanders 3 m about that */
export interface Kite { id: string; kind: 'swallow' | 'blue swallow' | 'dragon' | 'goldfish' | 'diamond'; hand: At; up: At; who?: SpotWho }
/** Pigeons on open, level floor, so far about its middle (m). They go up when somebody runs at them. Keep it off everybody's spot and 9 m clear above */
export interface Flock { id: string; at: At; wide: number; many: number; /** Extra residents of a loft opening towards −Z, in addition to the ground flock. */ perches?: readonly At[] }
/** A lane in the air for small freight (drones.ts): a round loop through points 5 to 20 m apart, 1.3 m clear of everything all the way. `stops`: at which of the points they wait, a balcony's rail 2 m off. One drone for every 15 m at most */
export interface Lane { id: string; points: readonly At[]; stops?: readonly number[]; many: number }

export interface PlaceLife { place: string; spots: readonly LifeSpot[]; ways: readonly LifeWay[]; kites?: readonly Kite[]; birds?: readonly Flock[]; lanes?: readonly Lane[]; /** what stands in somebody's way there, a post, a bench, a planter, and how far round it they go (m): the way-finder takes a step of half a metre for a stair. tests/town/furniture.test.ts says which are wanted */ round?: readonly { at: At; r: number }[] }

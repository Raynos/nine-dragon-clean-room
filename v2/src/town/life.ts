// What goes on in each District, as data: how many people of which kind, and the one thing its people do together, which you
// see, hear and smell from its edge (docs/v2/CITY-DESIGN.md, rule 8). To bring a District to life, add it here. Where in
// the District it happens is the place's to say (ground.ts, marks). No code here, and nothing from three.js.
import type { SfxId } from '../audio/types';
import type { HeroActionName } from '../hero/state';
import type { Job } from './jobs';
import type { Kind } from './looks';
import type { StreetVoiceId } from './lines';

export interface Sound { id: SfxId; every: number; volume: number; pitch?: number; reach: number; /** struck so many times in a row, s apart */ beat?: readonly number[] }
/** `land_heavy` struck low stands in for the drum */
export const SOUNDS = {
  drum: { id: 'land_heavy', every: 2, volume: 0.6, pitch: 0.7, reach: 60, beat: [0, 0.5, 1, 1.25, 1.5] },
  bell: { id: 'bell', every: 16, volume: 0.5, pitch: 0.4, reach: 70 },
} as const satisfies Record<string, Sound>;

/** The one thing its people do. They are the first to get bodies, so it is never a crowd of stand-ins up close. */
export interface Activity {
  /** what you would say is going on, from the edge */
  what: string;
  /** where: before the landmark, round the first stall, or on the widest open paving */
  at: 'landmark' | 'stall' | 'open';
  people: {
    /** who stays at it, by voice, one place each */
    who: readonly StreetVoiceId[];
    /** who works in the middle of it, if anybody: the same voice, at that job, behind a drum if it is drumming */
    lead?: { voice: StreetVoiceId; job: Job };
    /** rows, all facing it; or a ring, all facing in, so wide (m) or as wide as it must be */
    form: 'rows' | 'ring'; wide?: number;
    pose: 'stand' | 'sit';
    /** what they do over and over, each in their own time, about every so many seconds */
    act?: HeroActionName; every: number;
    /** and what their hands are at all the time */
    job?: Job;
    /** and places for passers-by who stop and join in for a while */
    joins: number;
  };
  /** heard from its place, about every so many seconds. `reach` (m): how far off somebody still hears it */
  sound: Sound;
  /** a lion dances in the middle, and its ring is kept free */
  lion?: boolean;
  /** what is in the air there: how you see a smell. For whoever draws the place */
  air: 'incense' | 'steam' | 'charcoal' | 'none';
}
/** Some who run one after the other round and round the place: `apart` s from one to the next */
export interface Chase { what: string; who: readonly { kind: Kind; carries?: Job }[]; pace: number; apart: number; /** places it goes by, and how far it is from one to the next (m) */ stops: number; far: number }
export interface Life {
  activity: Activity;
  /** smaller things that go on as well */
  also: readonly Activity[];
  chases: readonly Chase[];
  /** balconies with people on them */
  balconies: number;
  /** stalls open at most, and what their sellers sell */
  stalls: number; sellers: readonly { voice: StreetVoiceId; job: Job }[];
  /** benches with people on them, and who sits together */
  benches: number; circles: readonly (readonly StreetVoiceId[])[];
  /** people on a round of a few stops, and people carrying things from one end to the other */
  strollers: number; walkers: readonly StreetVoiceId[];
  porters: number;
}

/** who sits with whom: between them they can have every conversation there is (lines.ts, TALK) */
const CIRCLES: Life['circles'] = [['granny', 'tiles', 'shop'], ['porter', 'shop', 'granny'], ['tiles', 'granny'], ['shop', 'porter']];

export const LIFE: Readonly<Record<string, Life>> = {
  'dragon-gate-square': {
    activity: {
      what: 'A lion dances to a drum, and whoever comes by stops and claps',
      at: 'open',
      people: { who: ['shop', 'tiles', 'granny', 'porter', 'shop', 'skewer', 'granny', 'porter'], lead: { voice: 'porter', job: 'drum' }, form: 'ring', wide: 5.4, pose: 'stand', job: 'watch', every: 9, joins: 5 },
      sound: SOUNDS.drum,
      lion: true, air: 'none',
    },
    also: [{
      what: 'Nobody leaves the square without a bow to the temple, and one in three rings its bell',
      at: 'landmark',
      people: { who: ['granny', 'shop', 'tiles'], form: 'rows', pose: 'stand', act: 'nod', every: 7, joins: 4 },
      sound: SOUNDS.bell,
      air: 'incense',
    }],
    chases: [
      { what: 'Children race round the square', who: [{ kind: 'child' }, { kind: 'child' }, { kind: 'child' }, { kind: 'child' }], pace: 3.1, apart: 0.75, stops: 4, far: 13 },
      { what: 'A guard after a parcel thief', who: [{ kind: 'thief', carries: 'parcel' }, { kind: 'guard' }], pace: 4.5, apart: 1.5, stops: 4, far: 18 },
    ],
    balconies: 8,
    stalls: 14, sellers: [{ voice: 'bun', job: 'cook' }, { voice: 'skewer', job: 'cook' }, { voice: 'shop', job: 'sell' }],
    benches: 6, circles: CIRCLES,
    strollers: 18, walkers: ['shop', 'granny', 'tiles', 'porter', 'shop', 'skewer'],
    porters: 6,
  },
};

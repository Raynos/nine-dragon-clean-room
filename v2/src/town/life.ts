// What goes on in each District, as data: how many people of which kind, and the one thing its people do together, which you
// see, hear and smell from its edge (docs/v2/CITY-DESIGN.md, rule 8). To bring a District to life, add it here. Where in
// the District it happens is the place's to say (ground.ts, marks). No code here, and nothing from three.js.
import type { SfxId } from '../audio/types';
import type { HeroActionName } from '../hero/state';
import type { StreetVoiceId } from './lines';

/** The one thing its people do. They are the first to get bodies, so it is never a crowd of stand-ins up close. */
export interface Activity {
  /** what you would say is going on, from the edge */
  what: string;
  /** where: before the landmark, or round the first stall */
  at: 'landmark' | 'stall';
  people: {
    /** who stays at it, by voice, one place each */
    who: readonly StreetVoiceId[];
    /** rows, all facing it; or a ring, all facing in */
    form: 'rows' | 'ring';
    pose: 'stand' | 'sit';
    /** what they do over and over, each in their own time, about every so many seconds */
    act: HeroActionName; every: number;
    /** and places for passers-by who stop and join in for a while */
    joins: number;
  };
  /** heard from its place, about every so many seconds. `reach` (m): how far off somebody still hears it */
  sound: { id: SfxId; every: number; volume: number; pitch?: number; reach: number };
  /** what is in the air there: how you see a smell. For whoever draws the place */
  air: 'incense' | 'steam' | 'charcoal' | 'none';
}
export interface Life {
  activity: Activity;
  /** stalls open at most, and what their sellers sell */
  stalls: number; sellers: readonly StreetVoiceId[];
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
      what: 'Nobody leaves the square without a bow to the temple, and one in three rings its bell',
      at: 'landmark',
      people: { who: ['granny', 'porter', 'shop', 'granny', 'tiles'], form: 'rows', pose: 'stand', act: 'nod', every: 7, joins: 5 },
      sound: { id: 'bell', every: 16, volume: 0.5, pitch: 0.75, reach: 70 },
      air: 'incense',
    },
    stalls: 14, sellers: ['bun', 'skewer', 'shop'],
    benches: 6, circles: CIRCLES,
    strollers: 16, walkers: ['shop', 'granny', 'tiles', 'porter', 'shop'],
    porters: 6,
  },
};

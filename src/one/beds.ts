// What a place of missions 2 to 6 sounds like while nobody does anything: which layers of sound.ts, and how loud. By the place, and by the beat where
// a beat sounds different from the place it is in. Mission 1 has a table of its own (sound.ts, BEATS).
//
// By measure: a spoken line comes out at -21 LUFS, a layer of files at 1 at some 28; so 0.5 is 13 under a voice, and 0.25 is hardly there.
import type { Mix } from './sound';

export type Bed = readonly [Mix, secs: number];
const at = (mix: Mix, secs = 2.5): Bed => [mix, secs];
/** the stair street and the theatre's steps in heavy rain; `house`: how much of the audience comes out through the door */
const RAIN: Mix = { rain: 0.9, wind: 0.12, below: 0.1 }, door = (house: number, rain = 0.7, secs = 4): Bed => at({ ...RAIN, rain, house }, secs);
/** high outside, over the city */ const HIGH: Mix = { wind: 0.6, town: 0.3, hum: 0.1, below: 0.1 };
/** the theatre's stairwell and the flats on it, with their neighbours behind the walls */ const HOUSE: Mix = { inside: 0.35, town: 0.2, hum: 0.12, below: 0.12 };
/** nothing: a film, or something that makes its own sound (the train: m2/train.ts) */ const NONE: Mix = { below: 0.06 };

/** a mission's places and beats; a beat goes before its place */
export const BEDS: Readonly<Record<string, Readonly<Record<string, Bed>>>> = {
  m2: { wall: at({ ...HIGH, wet: 0.3 }), station: at({ town: 0.6, market: 0.22, wind: 0.25, below: 0.12 }), nine: at(NONE), roof: at(NONE), market: at({ hum: 0.4, market: 0.7, hush: 0.4, below: 0.14 }) },
  // (when the new door hangs, the rain has eased, and the audience goes in past him)
  m3: { stair: at(RAIN), gate: at({ drips: 0.6, below: 0.35, wind: 0.15, rain: 0.12 }), queue: door(0.15, 0.5), uniform: door(0.2, 0.4), hang: door(0.25, 0.35), knock: door(0.1, 0.35) },
  m4: {
    roofs: at({ ...HIGH, wet: 0.5 }), queue: at({ rain: 0.5, market: 0.3, drips: 0.2, below: 0.12 }),
    // (she is found by ear: the drip, his breath and hers, and nothing else that could be a step)
    hall: at({ drips: 0.6, below: 0.2 }), rain: at({ drips: 0.7, below: 0.16 }, 1),
    // (they come in, the hall fills; then eighty-eight people hold their breath, and it is quiet in there until they clap)
    door: door(0), regulars: door(0.25, 0.7, 8), stream: door(0.5, 0.65, 12), late: door(0.45, 0.65), squad: door(0.3), passage: door(0.35),
    store: at({ behind: 0.8, roof: 0.6, below: 0.12 }), coat: door(0, 0.4, 3), knock: door(0, 0.3, 2), 'count-out': door(0.5, 0.4, 2), seat: door(0, 0.4, 6), 'eighty-eight': door(0, 0.4), last: door(0, 0.4),
  },
  m5: { home: at(HOUSE), switch: at({ switches: 0.8, below: 0.3 }), steps: at({ wind: 0.6, town: 0.35, below: 0.15 }), roof: at({ ...HIGH, wind: 0.4, town: 0.45 }), house: at({ ...HOUSE, house: 0.15 }) },
  // (inside a house that comes down: its own sounds are fall.ts's; under them its groaning air, and afterwards dust)
  m6: { block: at({ ...HIGH, wind: 0.45 }), c7: at(NONE, 0.3), fall: at({ dust: 0.5, below: 0.3, wind: 0.2 }), theatre: at({ dust: 0.4, below: 0.3 }), c8: at(NONE, 1), street: at({ dust: 0.7, wind: 0.2, below: 0.1 }, 4) },
};

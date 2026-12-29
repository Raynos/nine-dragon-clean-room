// What a place of missions 2 to 20 sounds like while nobody does anything: which layers of sound.ts, and how loud. By the place, and by the beat where
// a beat sounds different from the place it is in. Mission 1 has a table of its own (sound.ts, BEATS).
//
// By measure: a spoken line comes out at -22 LUFS, the quietest of them at -23. All layers of a bed together stay at -33 or under, 10 below those.
// The numbers here are reckoned from the files; what the engine adds to them comes off again in LIFT.
import type { Mix } from './sound';

/** What the page adds to a bed over a voice, by measure: the engine's two compressors lift everything that goes through them by 6.7 dB, and the voices do not go
 *  through them; but a voice is one channel in its file and comes out of two loudspeakers, which is 3 dB for the voice */
export const LIFT = 10 ** (4 / 20);
export type Bed = readonly [Mix, secs: number];
const at = (mix: Mix, secs = 2.5): Bed => [mix, secs];
/** the same for several beats: in the city some missions name the beat only */ const each = (beats: readonly string[], bed: Bed): Record<string, Bed> => Object.fromEntries(beats.map((b) => [b, bed]));
/** the stair street and the theatre's steps in heavy rain; `house`: how much of the audience comes out through the door */
const RAIN: Mix = { rain: 0.55, wind: 0.1, below: 0.1 }, door = (house: number, rain = 0.45, secs = 4): Bed => at({ ...RAIN, rain, house }, secs);
/** the stair street before the red door, wet and dripping, with the market under it */ const STAIR: Mix = { town: 0.7, market: 0.2, drips: 0.3, below: 0.1 };
/** high outside, over the city */ const HIGH: Mix = { wind: 0.28, town: 0.6, hum: 0.1, below: 0.1 };
/** a dry terrace over the gorge towards evening, with a stall on it */ const EVENING: Mix = { town: 0.75, market: 0.22, wind: 0.14, hum: 0.12, below: 0.1 };
/** the theatre's stairwell and the flats on it, with their neighbours behind the walls */ const HOUSE: Mix = { inside: 0.35, town: 0.2, hum: 0.12, below: 0.12 };
/** nothing: a film, or something that makes its own sound (the train in m2/line.ts) */ const NONE: Mix = { below: 0.06 };

/** a mission's places and beats; a beat goes before its place */
export const BEDS: Readonly<Record<string, Readonly<Record<string, Bed>>>> = {
  m2: { wall: at({ ...HIGH, wet: 0.3 }), station: at({ town: 0.9, market: 0.3, wind: 0.2, below: 0.12 }), nine: at(NONE), /* (the car's rolling is the train's own: m2/aboard.ts) */ roof: at({ wind: 0.4, town: 0.45, below: 0.08 }), market: at({ hum: 0.18, market: 0.7, hush: 0.4, below: 0.12 }) },
  // (no rain is seen there in the city, so none is heard: wet stairs, the market below, and more and more of the audience behind the door)
  m3: { stair: at(STAIR), gate: at({ drips: 0.55, below: 0.22, wind: 0.12 }), queue: at({ ...STAIR, house: 0.15 }, 4), uniform: at({ ...STAIR, house: 0.2 }, 4), hang: at({ ...STAIR, house: 0.25 }, 4), knock: at({ ...STAIR, house: 0.1 }, 4) },
  m4: {
    roof: at({ ...HIGH, wet: 0.5 }), queue: at({ rain: 0.5, market: 0.3, drips: 0.2, below: 0.12 }),
    // (she is found by ear: the drip, his breath and hers, and nothing else that could be a step)
    hall: at({ drips: 0.6, below: 0.2 }), rain: at({ drips: 0.7, below: 0.16 }, 1),
    // (they come in, the hall fills; then eighty-eight people hold their breath, and it is quiet in there until they clap)
    door: door(0), regulars: door(0.2, 0.42, 8), stream: door(0.4, 0.38, 12), late: door(0.36, 0.38), squad: door(0.3), passage: door(0.35),
    store: at({ behind: 0.45, roof: 0.35, below: 0.1 }), coat: door(0, 0.4, 3), knock: door(0, 0.3, 2), 'count-out': door(0.42, 0.35, 2), seat: door(0, 0.4, 6), 'eighty-eight': door(0, 0.4), last: door(0, 0.4),
  },
  m5: { home: at(HOUSE), switch: at({ switches: 0.5, below: 0.18 }), steps: at({ wind: 0.32, town: 0.5, below: 0.12 }), roof: at({ ...HIGH, wind: 0.25, town: 0.8 }), house: at({ ...HOUSE, house: 0.15 }) },
  // (inside a house that comes down: its own sounds are fall.ts's; under them its groaning air, and afterwards dust)
  // (the terrace on a dry afternoon: the town over the gorge, the noodle stall; and the house behind the open door while the play is on)
  m6: { terrace: at(EVENING), 'his-play': at({ ...EVENING, house: 0.22 }), block: at(HIGH), c7: at(NONE, 0.3), fall: at({ dust: 0.45, below: 0.2, wind: 0.15 }), theatre: at({ dust: 0.4, below: 0.3 }), c8: at(NONE, 1), street: at({ dust: 0.6, wind: 0.15, below: 0.1 }, 4) },
  // (the morning after: dust over the terrace, and nobody sells anything yet; under the heap it drips and groans; on the lift's roof the wind, and its motor; a room full of people who wait)
  m7: { gap: at({ town: 0.5, wind: 0.14, dust: 0.2, below: 0.1 }), heap: at({ dust: 0.35, drips: 0.35, below: 0.24 }, 1), lift: at({ wind: 0.36, town: 0.42, hum: 0.16, below: 0.08 }), room: at({ inside: 0.35, hum: 0.12, below: 0.1 }, 1), roofs: at({ ...HIGH, wind: 0.36, town: 0.5 }), evening: at(EVENING) },
  // (the rock with its drips; her street over the river; two hundred people in a low room, who fall quiet with the lamps; and the riverside in the dark)
  m9: { ride: at({ drips: 0.4, wind: 0.26, below: 0.24 }), stair: at({ town: 0.42, market: 0.16, wind: 0.1, below: 0.12 }), ...each(['cup', 'handle', 'himself'], at({ inside: 0.36, hum: 0.12, below: 0.06 })), ...each(['dark', 'take'], at({ inside: 0.12, below: 0.08 }, 1)), out: at({ hush: 0.35, wind: 0.16, below: 0.14 }), leave: at({ wind: 0.2, hush: 0.2, below: 0.1 }) },
  // (the Foundry's street and its hall are the city's own; her room over the works; and the hall before the flood wall, its pumps far below and the air through the open gate)
  m10: { hall: at({ behind: 0.3, below: 0.24, hum: 0.14 }), foundry: at({ behind: 0.34, below: 0.18, hum: 0.12 }), gate: at({ pumps: 0.45, below: 0.28, wind: 0.14 }), lip: at({ below: 0.24, wind: 0.12 }, 1) },
  // (wind on the ledge and at the wall; noon in the shut theatre street; the roofs with their bell; and the temple's yard, where the street stays outside the wall)
  m8: { /* (one violin goes with him: it is Madam Rain's song, until she has a voice) */ ledge: at({ wind: 0.26, town: 0.24, violin: 0.16, below: 0.08 }), wall: at({ wind: 0.22, town: 0.3, hush: 0.2, below: 0.08 }), noon: at({ town: 0.45, market: 0.08, violin: 0.14, wind: 0.1, below: 0.1 }), street: at({ town: 0.6, hush: 0.25, drips: 0.12, below: 0.1 }), tops: at({ ...HIGH, wind: 0.34, town: 0.5 }), yard: at({ hush: 0.3, wind: 0.14, drips: 0.12, below: 0.1 }, 4) },
  // (the band is its own instrument: waltz.ts. In the cloud nothing but wind; in the hall two hundred people who speak low; the gardens before the first shears; and the dark under them)
  m17: { ledge: at({ wind: 0.5, below: 0.14, wet: 0.2 }), ballroom: at({ inside: 0.3, below: 0.08 }), garden: at({ wind: 0.2, town: 0.32, below: 0.06 }), cells: at({ drips: 0.42, below: 0.22 }) },
  // (Engine 3 stands still: the lower city is quieter than on any other day. Only her six streets hum. The hall is all pipes; and when the market's lamps go, its noise goes with them)
  m19: { door: at({ town: 0.42, wind: 0.2, drips: 0.15, below: 0.1 }), train: at({ wind: 0.4, town: 0.3, below: 0.08 }), gate: at({ market: 0.45, hum: 0.3, drips: 0.2, below: 0.14 }), market: at({ hum: 0.18, market: 0.7, hush: 0.4, below: 0.12 }), hall: at({ pumps: 0.42, drips: 0.25, below: 0.26 }, 1), 'lights-out': at({ hush: 0.35, market: 0.2, below: 0.12 }, 12), main: at({ pumps: 0.6, drips: 0.35, below: 0.24 }, 1), stage: at({ inside: 0.2, hum: 0.12, market: 0.16 }, 1), studio: at({ rain: 0.42, wind: 0.22, inside: 0.14 }, 1), out: at({ wind: 0.3, hum: 0.2 }, 1) },
  // (the wheels in the nave turn the whole time. In the hall thousands eat, and hold their breath while the line is open; when the forty lamps are meant to go on, all of them listen)
  m12: { ...each(['knock', 'helmets', 'yip', 'rim', 'gate', 'c9'], at({ pumps: 0.42, below: 0.26, drips: 0.2, wind: 0.08 })), ...each(['one-man', 'light', 'running', 'bunks', 'took-ages', 'wen', 'cable'], at({ inside: 0.36, below: 0.2, pumps: 0.1 })), ...each(['doors', 'telephone', 'lamps', 'five-seconds'], at({ inside: 0.1, below: 0.22 }, 0.8)) },
  // (before the great fall and up beside it water, and less of it the higher he climbs; the pumps in the pit; behind the screen four thousand people and rain on steel; a warm room with rain
  // on its glass; wind across the gorge; the terrace by night; the valves and their drain)
  m13: {
    fall: at({ wet: 0.8, below: 0.24, wind: 0.1 }, 1), climb: at({ wet: 0.5, wind: 0.24, drips: 0.2, below: 0.14 }), shaft: at({ pumps: 0.4, drips: 0.2, wind: 0.14, below: 0.16 }), boards: at({ rain: 0.3, town: 0.3, market: 0.3, hum: 0.2, wind: 0.16 }),
    lift: at({ hum: 0.24, below: 0.12 }, 1), studio: at({ rain: 0.14, inside: 0.06, below: 0.08 }, 1.5), gorge: at({ ...HIGH, wind: 0.42, rain: 0.2, town: 0.34 }, 1), frame: at({ town: 0.5, drips: 0.2, wind: 0.14, below: 0.1 }), valves: at({ pumps: 0.4, drips: 0.4, below: 0.22 }, 1), ring: at({ inside: 0.28, pumps: 0.2, hum: 0.1, below: 0.08 }),
  },
  // (the ring is tiles, pipes and people who wait; the long ward and the pumps under it; and a white room in which nothing is heard but its tube)
  m14: { ...each(['counters', 'round', 'bench', 'yes'], at({ inside: 0.28, pumps: 0.2, hum: 0.1, below: 0.08 })), ...each(['trail', 'bags'], at({ inside: 0.14, pumps: 0.24, hum: 0.12 })), hound: at({ pumps: 0.42, below: 0.2 }, 1), ...each(['room', 'lin', 'light', 'stool'], at({ hum: 0.2, below: 0.08 }, 1.5)) },
  // (the square is full and speaks low; on the cliff and under the houses the wind; in the palace sixty people eat, and then fewer and fewer; the kitchens roar; and out on the ledge nothing but wind)
  m15: { square: at({ town: 0.5, hush: 0.3, below: 0.1 }), path: at({ wind: 0.44, town: 0.28, below: 0.1 }), under: at({ wind: 0.26, town: 0.4, behind: 0.16, below: 0.1 }), anchor: at({ wind: 0.4, town: 0.24, below: 0.08 }), palace: at({ inside: 0.4, below: 0.08 }), chopsticks: at({ inside: 0.14, below: 0.1 }, 9), 'dining-room': at({ inside: 0.1, below: 0.16 }, 1), kitchen: at({ pumps: 0.34, behind: 0.3, below: 0.14 }, 1), ledge: at({ wind: 0.5, below: 0.1 }, 1), rail: at({ wind: 0.3, town: 0.26, below: 0.06 }, 4) },
  // (up on the ridge it blows, all day; the door's ledge lies in the lee; the beach is a painted room without a sound from outside, until its sun goes; and the ridge again, by night, with less of the town)
  m16: { ...each(['ridge', 'siu', 'lamps', 'cable'], at({ wind: 0.42, town: 0.34, below: 0.06 })), ...each(['door', 'clash'], at({ wind: 0.24, town: 0.3, behind: 0.14, below: 0.1 })), ...each(['beach', 'wheel', 'supper'], at({ below: 0.16, hum: 0.08 })), ...each(['count', 'nine', 'goes'], at({ wind: 0.34, town: 0.2, below: 0.06 }, 4)) },
  // (from the street into a stairwell, up past the loud floor to one where everybody goes on soft soles)
  m18: { gate: at({ town: 0.55, wind: 0.14, drips: 0.2, below: 0.1 }), well: at({ inside: 0.34, wind: 0.1, below: 0.12 }), 'thirty-one': at({ inside: 0.42, behind: 0.2, hum: 0.12 }), forty: at({ inside: 0.14, town: 0.12, hum: 0.06, below: 0.08 }, 4), roof: at({ ...HIGH, wind: 0.3, town: 0.5 }), 'gate-night': at({ town: 0.36, wind: 0.18, drips: 0.2, below: 0.1 }, 4) },
  // (a city that switches itself off: each time he is a flight further up less of it is heard, and after the last lamp there is only the wind on the wet roof)
  m20: {
    street: at({ town: 0.55, hum: 0.16, wind: 0.12, below: 0.1 }), click: at({ town: 0.35, hum: 0.08, wind: 0.14, below: 0.1 }, 6), stairs: at({ drips: 0.35, wind: 0.2, town: 0.35, below: 0.1 }), 'stairs-two': at({ drips: 0.35, wind: 0.24, town: 0.18, below: 0.1 }, 8), students: at({ drips: 0.35, wind: 0.26, town: 0.08, below: 0.1 }, 8),
    top: at({ wind: 0.26, drips: 0.25, below: 0.12 }, 6), 'roof-talk': at({ wind: 0.26, town: 0.1, drips: 0.25, below: 0.1 }), 'last-lamp': at({ wind: 0.26, drips: 0.25, hum: 0.06, below: 0.1 }, 6),
    /* (weeks later: the street by the red door is full again; and from the ridge one hears the whole town, and the wind) */ evening: at({ town: 0.42, behind: 0.16, wind: 0.12, below: 0.1 }), last: at({ wind: 0.34, town: 0.24, below: 0.06 }, 4),
  },
  // (places that belong to no mission, by their own name. The dungeon under the hatch: dripping, far pumps, and now and then a train of the city over it. Nobody talks there for long,
  // so it may lie at -27; while somebody does, or is after him, it steps back as the city's does: sound.ts)
  drains: { drains: at({ drips: 0.95, pumps: 0.5, below: 0.26, train: 1 }) },
};

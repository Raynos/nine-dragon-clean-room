// What things weigh, how far they reach and what they may carry. Game limits, not engineering: the figures are the "Stop"
// column of docs/research/vertical-cities/what-stands-what-falls.md, or the plan's own where it gives one. Everything here
// is used by the build's check AND by the running game, before a blast and after it: there is no second set of loads.

/** a cornice (m). Even what may reach nothing may stick out this far, once: every step is added to the total from the ground, however small */
export const LIP = .15;
/** how many times its everyday load everything is built for. Below 2, one lost corner takes a 16-storey house down */
export const SPARE = 2;
/** a typhoon on a building's outline, t/m²: 3.7 kPa, times 1.3 for a blunt shape. Neighbours never shelter it: they may fall */
export const WIND = 0.48;
/** how much more than the typhoon a foot must hold before the build passes it */
export const TIP = 1.5;
/** a street on a roof: paving and drains, and a crowd (t/m²) */
export const STREET = { dead: 1.2, live: 0.5 };

export interface Mat {
  /** a storey of it, t/m² of floor: itself with walls and goods, and the people */ dead: number; live: number;
  /** clear metres between two supports */ span: number;
  /** metres past the foot, added up all the way from the ground. The plan's: 2.5 concrete, 5 steel, none in brick */ over: number;
  /** what a storey's columns may carry before they crush, t/m² of floor */ max: number;
  /** what one storey can carry across a gap, tonne-metres for each metre of width */ bend: number;
  /** the widest bay its floor crosses by itself */ bay: number;
  /** height to width of a building made of it */ slim: number;
  /** a solid post of it, t/m² of the post */ post: number;
  /** a deck of it may span this many times its depth */ thin: number;
}
export const MATS: Record<string, Mat> = {
  concrete: { dead: .85, live: .25, span: 15, over: 2.5, max: 88, bend: 500, bay: 10, slim: 8, post: 2000, thin: 20 },
  steel: { dead: .5, live: .2, span: 30, over: 5, max: 120, bend: 900, bay: 18, slim: 8, post: 2500, thin: 30 },
  brick: { dead: 1.05, live: .25, span: 5, over: 0, max: 10.4, bend: 20, bay: 6, slim: 4, post: 300, thin: 12 },
  timber: { dead: .25, live: .15, span: 5, over: 1.5, max: 1.6, bend: 10, bay: 5, slim: 3, post: 400, thin: 15 },
  /** thick concrete walls from top to bottom, for the tallest towers */
  walled: { dead: 1.3, live: .25, span: 8, over: 2.5, max: 240, bend: 800, bay: 10, slim: 8, post: 2000, thin: 20 },
  /** a lattice of steel: for decks, never for houses */
  truss: { dead: .45, live: .5, span: 60, over: 5, max: 120, bend: 900, bay: 0, slim: 0, post: 2500, thin: 10 },
};
/** a tower may be this slim only when its foot is sunk a fifteenth of its height into rock (Highcliff in Hong Kong is 1 to 20) */
export const NEEDLE = { slim: 20, sunk: 1 / 15 };
/** rock beside a sunk foot, t/m² */
export const SOCKET = 300;
/** length to width: posts and piers lose strength past `stout`, and are refused past `stop` */
export const POST = { stout: 15, stop: 40 };
/** a post standing on the middle of a slab goes through it: slab depth (m) and shear (t/m², 0.83 MPa) */
export const PUNCH = { deep: .3, shear: 84 };

export type Earth = 'rock' | 'dense' | 'soil' | 'fill';
/** `bed`: what it carries, t/m². `lean`: the steepest it stands (degrees). Only rock can be pulled on or cut upright */
export const EARTH: Record<Earth, { bed: number; lean: number }> = {
  rock: { bed: 500, lean: 90 }, dense: { bed: 50, lean: 45 }, soil: { bed: 30, lean: 40 }, fill: { bed: 10, lean: 30 },
};
/** loose ground at the edge of a slope carries less: what is under the foot can go sideways (Hansen: 1 less half the slope, five times
 *  over). The slope is felt this many times the width of the foot away, for a foot up to `wide` metres */
export const BANK = { feel: 3, wide: 20, carries: (slope: number): number => Math.max(0, 1 - .5 * slope) ** 5 };
/** light things are bolted down to what they stand on, by one common ground screw or anchor for each m² of foot: t that the wind has to pull
 *  up there. In poorer ground they hold less, as its strength does. Enough for a stall 2 m square and one storey high, not for two */
export const BOLTED: Record<string, number> = { timber: 1.2 };
/** t/m³ */
export const ROCK = 2.6, CONCRETE = 2.5;
/** an arch: how long for its depth. Then how flat, how long for its width, and how hard its foot or a hall's roof presses on rock (t/m²) */
export const ARCH: Record<string, { thin: number }> = { brick: { thin: 19 }, concrete: { thin: 50 }, steel: { thin: 60 }, truss: { thin: 60 } };
export const ARCHES = { flat: 1 / 8, across: 20, press: EARTH.rock.bed };
/** legs that lean: how far (run to rise), how evenly their pushes must cancel, and what soil grips */
export const RAKE = { lean: 1, even: .15, grip: .5 };
/** rock by itself, a pillar or a blade: it is trusted up to this many times as tall as it is thin */
export const PILLAR = 8;
/** a cliff's edge: rock slides out along a plane this steep, and friction holds half of that. The rest is grip, t/m²: sound granite has
 *  about 100 (SKELETON.md), and by itself it is trusted with that over 1.5, that file's own margin. Bolted through, with all of it */
export const BROW = { steep: Math.PI / 3, sound: 65, bolted: 100, feel: 2, far: 120 };
/** a shelf on struts or ropes may stick out this far, in all: a shelf on a house on a shelf counts both */
export const SHELF = 12;
/** let into rock: t a metre of beam for each length of a shelf, t for the foot of one leg, and for one cable. A wall's bolts: t on each m² of it,
 *  when this many metres of them (`long`) are in the rock behind; shorter ones hold as much less. One place in the rock is `place` metres
 *  wide, and all that pulls there pulls on the same rock */
export const BOLT = { beam: 200, leg: 200, cable: 800, wall: 12.5, long: 10, place: 8 };
/** what one bay's floor takes sideways, t/m² of it, all that pulls and pushes there added up. An arch spreads its push over three bays */
export const TIE = 20;
/** a room or a haunch hung tight under a floor: what its straps take, t/m² of where they touch */
export const HANG: Record<string, number> = { timber: 2, brick: 0, concrete: 20, walled: 20, steel: 20, truss: 20 };
/** a steel rope: what it weighs (t/m³) and may carry (t/m², a third of what breaks it) */
export const ROPE = { weigh: 4.7, pull: 30000 };
/** what pushes on a wall: t/m³, and how much of that goes sideways. A wall slides at half its weight */
export const HELD = { dense: { weigh: 1.9, side: .27 }, soil: { weigh: 1.8, side: .36 }, fill: { weigh: 1.7, side: .5 }, water: { weigh: 1, side: 1 }, slides: .5, spare: 1.5 };
/** a deck carries across a gap by its depth: tonne-metres for each metre of width, from a metre of depth */
export const DECKS: Record<string, (deep: number) => number> = { concrete: (d) => 240 * d * d, steel: (d) => 300 * d, truss: (d) => 150 * d, brick: (d) => 10 * d * d, timber: (d) => 60 * d * d, walled: (d) => 240 * d * d };

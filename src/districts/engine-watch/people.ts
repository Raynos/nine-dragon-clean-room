// The vent tender, the oiler who relieves him and the messenger on the outside stair.
// Clock changes use the town's ordinary handover. Their articles and coats stay theirs.
import type { Goes, People, Stands } from '../../zone/people';
import { at, LOWER, STAIR } from './site';

const luk: Partial<Stands> = { is: 'watch-luk', name: 'Luk, roof stoker', voice: 'porter',
  dye: { coat: [.275, .106, .048], trim: [.58, .325, .057], legs: [.063, .041, .026] } };
const tin: Partial<Stands> = { is: 'watch-tin', name: 'Tin, night oiler', voice: 'tiles',
  dye: { coat: [.044, .185, .181], trim: [.54, .44, .245], legs: [.029, .045, .047] } };
const kwai: Partial<Stands> = { is: 'watch-kwai', name: 'Kwai, gauge runner', voice: 'shop',
  dye: { coat: [.44, .306, .131], trim: [.393, .059, .027], legs: [.068, .065, .055] } };

const cross: Goes['along'] = [at(-197.06, -128.97), at(-196.95, -127.46), at(-192.45, -127.42),
  at(-188.42, -127.69), at(-188.3, -130.52)];
const duty: Goes['along'] = [at(-214.29, -130.48), at(-214.68, -127.51), at(-213.9, -126.54), at(-208.9, -126.71),
  at(-205.87, -126.76), at(-203.35, -126.83), at(-200.33, -126.89), at(-195.44, -127.29), at(-195.49, -128.99)];
const flight: Goes['along'] = [at(-184.86, -126.26, LOWER), at(-185.26, -129.64, LOWER),
  at(STAIR.foot, -129.66, LOWER), at(STAIR.top, -129.66), at(-212.88, -129.6), at(-212.49, -126.19),
  at(-208.83, -126.21), at(-204.56, -125.951)];

export const people: People = {
  work: true,
  stands: [
    { ...luk, id: 'luk-cools', hours: [12, 16], at: at(-203.1, -125.94), does: 'cup', facing: 0, dry: true },
    { ...tin, id: 'tin-wakes', hours: [16, 18], at: at(-202.63, -125.95), does: 'cup', facing: 0, dry: true },
    { ...kwai, id: 'kwai-marks', hours: [12, 16], at: at(-184.94, -126.12, LOWER), does: 'over', facing: 0, dry: true },
  ],
  rounds: [
    { ...luk, id: 'luk-lights', hours: [5, 12], along: duty, pace: .9, carries: 'carry', dry: true,
      stops: [{ at: 0, secs: 8, does: 'grips', facing: Math.PI }, { at: 5, secs: 5, does: 'wave', facing: 0 },
        { at: duty.length - 1, secs: 11, does: 'over', facing: Math.PI }] },
    { ...luk, id: 'luk-dries', hours: [16, 21], along: cross, pace: .78, dry: true,
      stops: [{ at: 0, secs: 14, does: 'over', facing: -Math.PI / 2 },
        { at: cross.length - 1, secs: 9, does: 'grips', facing: Math.PI }] },
    { ...tin, id: 'tin-on', hours: [18, 5], along: duty, pace: .89, dry: true, lamp: true,
      stops: [{ at: 0, secs: 12, does: 'grips', facing: Math.PI }, { at: 4, secs: 5, does: 'up', facing: Math.PI },
        { at: duty.length - 1, secs: 8, does: 'pastes', facing: Math.PI }] },
    { ...kwai, id: 'kwai-first', hours: [5, 12], along: flight, pace: 1.06, carries: 'parcel', dry: true,
      stops: [{ at: 0, secs: 7, does: 'over', facing: 0 }, { at: flight.length - 1, secs: 8, does: 'sell', facing: 0 }] },
    { ...kwai, id: 'kwai-last', hours: [16, 23], along: flight, pace: .98, carries: 'sack', dry: true,
      stops: [{ at: 0, secs: 11, does: 'over', facing: 0 }, { at: 4, secs: 4, does: 'hears', facing: -Math.PI / 2 },
        { at: flight.length - 1, secs: 10, does: 'cup', facing: 0 }] },
  ],
};

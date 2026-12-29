// One set of clothes and one name per person throughout the day. At night the cook and the
// carrier sleep, so the porter comes all the way to the kitchen. The hook has a written order.
import type { Goes, People, Stands } from '../../zone/people';
import { at, bend, LOW } from './site';

const cook: Partial<Stands> = { name: 'Cook Wing', is: 'meal-wing', voice: 'granny',
  dye: { coat: [.6, .52, .4], trim: [.37, .075, .036], legs: [.091, .072, .046] } };
const carrier: Partial<Stands> = { name: 'Siu, bowl carrier', is: 'meal-siu', voice: 'tiles',
  dye: { coat: [.049, .24, .27], trim: [.57, .33, .095], legs: [.065, .074, .085] } };
const porter: Partial<Stands> = { name: 'Long, night porter', is: 'meal-long', voice: 'porter',
  dye: { coat: [.23, .096, .058], trim: [.86, .64, .245], legs: [.04, .053, .048] } };

const runs = (id: string, worker: Partial<Stands>, hours: [number, number], along: Goes['along'],
  carries: Goes['carries'], start: Goes['carries'], finish: Goes['carries'], facing = Math.PI): Goes => ({
  id, is: worker.is, name: worker.name, dye: worker.dye, voice: worker.voice, hours, along,
  pace: .92, carries, dry: true, stops: [
    { at: 0, secs: 7, does: start, facing: Math.PI },
    { at: along.length - 1, secs: 12, does: finish, facing },
  ],
});
const serving = [at(62.4, -1.81), at(65.9, -.68), at(75.4, -.72), at(80.8, .7)];
const delivery = [at(80.8, 1), at(83.8, -.42), at(89.8, -.7), at(94.5, -.92), bend(3, .22), bend(8.85, .17)];
export const people: People = {
  stands: [
    { ...cook, id: 'wing-boils', hours: [5, 8], at: at(59.3, -2.2), facing: Math.PI, does: 'cook' },
    { ...cook, id: 'wing-cools', hours: [13, 16], at: at(64.7, -1.95), facing: Math.PI, does: 'lean' },
    { ...carrier, id: 'siu-has-tea', hours: [12, 16], at: at(66.6, 1.69), facing: .2, does: 'lean' },
    { ...porter, id: 'long-counts', hours: [1, 5], at: at(61.12, -2), facing: Math.PI, does: 'sell', lamp: true },
  ],
  rounds: [
    runs('wing-feeds', cook, [8, 13], [at(58.54, -2.15), at(62.8, -2.06)], 'parcel', 'cook', 'sell'),
    runs('wing-closes', cook, [16, 21], serving, 'carry', 'cook', 'wave', 0),
    runs('siu-scrubs', carrier, [5, 8], [at(84.65, 4.53, LOW), at(89.4, 4.59, LOW)], 'carry', 'duck', 'point'),
    runs('siu-cooks', carrier, [8, 12], serving, 'parcel', 'point', 'sell', 0),
    runs('siu-serves', carrier, [16, 21], delivery, 'parcel', 'sell', 'point'),
    runs('siu-returns', carrier, [21, 1], [bend(7.1, .03), bend(3, .05), at(92.45, -1.87)], 'parcel', 'lean', 'wave'),
    runs('long-wakes', porter, [12, 16], delivery, 'crate', 'lean', 'point'),
    runs('long-shift', porter, [21, 1], serving, 'carry', 'cook', 'watch', 0),
    runs('long-mends', porter, [5, 8], [at(74.8, 1.86), at(81, 1.05)], 'crate', 'duck', 'watch', 0),
  ],
};

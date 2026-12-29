import type { Goes, Stands } from '../../people';
import { on, RAD, toCity } from '../../../districts/the-well/where';

type Worker = Required<Pick<Stands, 'is' | 'name' | 'voice' | 'dye' | 'dry'>>;
export const PORTER: Worker = { is: 'lok-yin', name: 'Lok-yin, school porter', voice: 'porter', dry: true,
  dye: { coat: [.105, .155, .256], trim: [.832, .513, .152], legs: [.06, .053, .093] } };
export const CHANDLER: Worker = { is: 'ming-kei', name: 'Ming-kei, chandler', voice: 'shop', dry: true,
  dye: { coat: [.386, .258, .173], trim: [.889, .811, .581], legs: [.061, .106, .109] } };

export const point = (a: number, r: number, level = 196) => toCity(...on(a, r, level - 211 + .037));
export const candleStops: Stands[] = [
  { ...CHANDLER, id: 'unmould', hours: [6, 11], at: point(-22.5, 34.6), facing: 157.5 * RAD, does: 'fold' },
  { ...CHANDLER, id: 'peel-wax', hours: [18, 22], at: point(-16.6, 36.3, 211), facing: -16.6 * RAD, does: 'wash' },
  { ...CHANDLER, id: 'chandler-supper', hours: [22, 23], at: point(-6.44, 37.39, 211), facing: 0, does: 'bowl' },
  { ...PORTER, id: 'basket-pairs', hours: [11, 16], at: point(88.7, 34.48, 211), facing: 4.48, does: 'strap' },
];
export const candleRounds: Goes[] = [
  { ...CHANDLER, id: 'wax-round', hours: [11, 18], pace: .85, carries: 'parcel',
    along: [-21, -18, -14, -10.5, -7].map(a => point(a, 35.7)),
    stops: [{ at: 0, secs: 12, does: 'sell', facing: 2.8 }, { at: 3, secs: 5, does: 'up' },
      { at: 4, secs: 16, does: 'tells', facing: 2.94 }] },
  { ...PORTER, id: 'returns-empty', hours: [16, 20], pace: 1.06, carries: 'crate',
    along: [66, 70, 74, 78, 82, 86].map(a => point(a, 36.1)),
    stops: [{ at: 0, secs: 9, does: 'hears', facing: 4.22 }, { at: 5, secs: 13, does: 'strap', facing: 4.51 }] },
];

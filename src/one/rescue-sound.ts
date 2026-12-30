import type { Call, CallId } from '../sound/calls';

type Touch = readonly [level: number, what: Call | CallId, after?: number];

/** Small noises heard over the moving car. The hand takes the strap
 * first. The buckles knock after the leather stretches. On the deck
 * the bail rattles at each screw, then the blades settle at her heel. */
export const CATCH: Readonly<Record<string, readonly Touch[]>> = {
  'c2-slip': [
    [.15, { noise: [2630, 1, .29], swell: .024 }],
    [.078, { noise: [549, 1, .46], tones: [[327, .37, .16]], swell: .046, to: .58 }, .021],
  ],
  'c2-air': [[.092, { noise: [365, 1, .84], swell: .21 }]],
  'c2-reach': [
    [.093, { noise: [1190, 1, .22], swell: .06 }],
    [.092, { noise: [3150, 1, .15], swell: .015 }, .089],
  ],
  'c2-robe': [
    [.19, { noise: [657, 1, .62], swell: .21 }],
    [.115, { noise: [1820, 1, .39], swell: .095 }, .23],
  ],
  'c2-deck': [
    [.18, { noise: [470, .86, .18], tones: [[85, .83, .64], [194, .32, .44], [316, .18, .27]], to: .82 }],
    [.11, { noise: [3620, 1, .15] }, .019],
  ],
  'c2-grab': [
    [.175, { noise: [1170, 1, .18], tones: [[212, .32, .13]], to: .65 }],
    [.107, { noise: [3230, 1, .108], tones: [[1603, .24, .09], [3075, .21, .073]] }, .043],
  ],
  'c2-pull': [
    [.116, { noise: [504, 1, .41], tones: [[165, .39, .28], [339, .13, .23]], swell: .056, to: 1.39 }],
    [.092, { noise: [1960, 1, .22], times: [3, 3], gap: .074 }, .043],
  ],
  'c2-catch-breath': [
    [.111, { noise: [912, 1, .42], swell: .071 }],
    [.064, { noise: [2680, 1, .24], swell: .104 }, .023],
  ],
  'c2-let-go': [
    [.086, { noise: [695, 1, .61], swell: .084 }],
    [.077, { noise: [1420, 1, .44], swell: .093 }, .04],
  ],
  'c2-roll': [
    [.088, 'pail-wire'],
    [.18, { noise: [323, 1, .63], swell: .142, times: [3, 3], gap: .3 }],
    [.074, { noise: [2050, 1, .53], swell: .091, times: [4, 4], gap: .264 }, .064],
  ],
  'c2-lug': [
    [.129, { noise: [986, 1, .126], tones: [[177, .31, .164], [536, .09, .159], [1178, .052, .18]] }],
    [.074, { noise: [2893, .91, .053], tones: [[1742, .13, .087], [3204, .085, .071]] }, .037],
  ],
  'c2-bail': [
    [.097, { noise: [1875, 1, .07], tones: [[231, .32, .074], [1264, .14, .053], [2218, .19, .114]] }],
    [.103, { noise: [498, 1, .19], tones: [[119, .25, .235]] }, .012],
    [.047, { noise: [3880, 1, .053], times: [2, 2], gap: .027 }, .04],
  ],
  'c2-stop': [
    [.113, { noise: [614, 1, .14], tones: [[129, .73, .208], [264, .4, .12]], to: .75 }],
    [.043, 'pail-blades', .034],
    [.091, { noise: [1725, 1, .124], tones: [[339, .33, .115], [871, .19, .14]] }, .067],
    [.048, 'pail-wire', .13],
  ],
  'c2-heels': [
    [.109, { noise: [1470, 1, .155], tones: [[121, .58, .19], [270, .25, .17]], times: [2, 2], gap: .146 }],
  ],
  'c2-brim': [
    [.086, { noise: [1963, .72, .08], tones: [[449, .31, .115], [842, .42, .099], [1980, .14, .067]] }],
    [.07, { noise: [2350, 1, .17], swell: .051 }, .094],
  ],
};

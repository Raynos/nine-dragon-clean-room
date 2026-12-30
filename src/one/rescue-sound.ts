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
    [.105, { noise: [323, 1, .54], swell: .126, times: [3, 3], gap: .32 }],
  ],
  'c2-lug': [
    [.078, { noise: [1160, 1, .048], tones: [[226, .53, .19], [553, .44, .23], [1165, .22, .135]] }],
    [.044, { noise: [2710, .83, .029], tones: [[1803, .53, .121], [3240, .3, .084]] }, .028],
  ],
  'c2-stop': [
    [.113, { noise: [614, 1, .14], tones: [[129, .73, .208], [264, .4, .12]], to: .75 }],
    [.094, 'pail-blades', .034],
    [.041, 'pail-wire', .13],
  ],
  'c2-heels': [
    [.109, { noise: [1470, 1, .155], tones: [[121, .58, .19], [270, .25, .17]], times: [2, 2], gap: .146 }],
  ],
  'c2-brim': [
    [.086, { noise: [1963, .72, .08], tones: [[449, .31, .115], [842, .42, .099], [1980, .14, .067]] }],
    [.07, { noise: [2350, 1, .17], swell: .051 }, .094],
  ],
};

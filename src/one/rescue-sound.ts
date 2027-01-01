import type { Call, CallId } from '../sound/calls';

type Touch = readonly [level: number, what: Call | CallId, after?: number];

/** Small noises heard over the moving car. The hand takes the strap
 * first. The buckles knock after the leather stretches. On the deck
 * the bail rattles at each screw, then the blades settle at her heel. */
export const CATCH: Readonly<Record<string, readonly Touch[]>> = {
  // Steel loaded against steel. Two irregular scrapes as the right
  // hand takes the load, a higher one as she disengages.
  'c3-bind': [
    [.087, { noise: [2600, .83, .29], tones: [[1734, .18, .34], [3324, .126, .46]], to: .92, swell: .046 }],
    [.067, { noise: [4180, 1, .18], tones: [[2418, .12, .4], [805, .18, .25]], to: .87, swell: .017 }, .28],
  ],
  'c3-turn': [
    [.10, { noise: [2900, .94, .16], tones: [[1099, .32, .37], [2698, .21, .64], [5190, .12, .54]], to: 1.18, swell: .033 }],
    [.14, { noise: [1160, 1, .36], swell: .163 }, .037],
  ],
  // Three strands part in succession. Their timing stretches on
  // screen with the cut, while the pitch of the blade stays high.
  'c3-cane': [
    [.21, { noise: [4330, 1, .083], tones: [[2170, .21, .139], [4645, .142, .187]], to: .87 }],
    [.16, { noise: [2260, .88, .109], tones: [[759, .26, .12], [1322, .21, .097]], to: .61 }, .031],
    [.116, { noise: [3590, 1, .109], tones: [[1272, .245, .062]], to: .74 }, .082],
    [.087, { noise: [1330, 1, .33], swell: .074 }, .107],
  ],
  'c3-breath': [
    [.11, { noise: [821, .92, .46], swell: .12 }],
    [.057, { noise: [2480, 1, .24], swell: .078 }, .061],
  ],
  'c3-boot': [
    [.21, { noise: [565, .86, .24], tones: [[97, .81, .45], [163, .33, .37]], to: .53 }],
    [.117, { noise: [2135, 1, .18], tones: [[342, .25, .15], [816, .12, .21]] }, .012],
    [.088, { noise: [458, 1, .55], swell: .067 }, .084],
  ],
  'c3-cable': [
    [.174, { noise: [1294, .96, .14], tones: [[361, .41, .26], [1834, .17, .33]] }],
    [.124, { noise: [724, .71, .48], tones: [[118, .53, .68], [321, .31, .53], [656, .134, .41]], to: 1.57, swell: .079 }, .022],
  ],
  'c3-settle': [
    [.081, { noise: [3820, 1, .096], tones: [[2056, .158, .064]] }],
    [.052, { noise: [1784, .83, .048], tones: [[647, .19, .107]] }, .038],
  ],
  'c3-lift': [
    [.096, { noise: [1550, 1, .125], tones: [[533, .14, .076]], to: .78 }],
    [.037, { noise: [4060, 1, .073] }, .048],
    [.105, { noise: [823, 1, .42], swell: .137 }, .129],
  ],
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

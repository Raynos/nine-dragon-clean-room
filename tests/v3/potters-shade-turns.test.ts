import { expect, test } from 'vitest';
import { nearTheEye } from './potters-shade-optics';

// A camera travelling sideways past the stall can get closer to the upper
// folds than one turning in place. Replay the distinct close approaches from
// the live controls as well as the corners grazed by the first inset trial.
test('the 22 cm lens clears the return past the side blind and through the two collars', () => {
  const check = nearTheEye(false);
  for (const [x, y, z] of [
    [-1.1544, 66.1217, -138.3009], // desktop-lane #27
    [-1.002, 66.1186, -140.4935], // desktop-lane #68
    [-0.5966, 66.0969, -140.6039], // desktop-lane #69
    [0.15, 66.0594, -140.808], // desktop-lane #71
    [-0.6218, 66.2166, -141.214], // portrait-pinch #36
    [-1.3022, 66.2322, -137.964], // portrait-under #106
    [-1.0058, 66.2933, -140.5268], // portrait-under #137
    [-0.6011, 66.2758, -140.6487], // portrait-under #138
    [-0.1519, 66.12, -141.2968], // landscape-bank #179
    [-0.4457, 66.1151, -141.3028], // landscape-bank #180
    [-0.8414, 66.1054, -140.6535], // landscape-bank #280
    [0.4419, 66.0522, -140.9455], // landscape-bank #282
    [-0.3752, 65.9521, -141.5164], // landscape-bank #322
    [-0.9972, 66.3271, -137.9765], // portrait-night #17
    [-0.6932, 66.2708, -140.7437], // portrait-night #135
    [-4.0712, 66.2538, -141.955], // desktop-lane #142
    [-4.0828, 66.266, -144.2138], // portrait-under #73
    [-4.6687, 66.096, -142.1967], // portrait-under #74
    [-1.5631, 66.0859, -141.446], // portrait-under #186
    [-1.5643, 66.1008, -141.4756], // portrait-night #183
    [-1.8762, 66.088, -141.3124], // portrait-night #184
    [-.2118, 66.0776, -140.7059], // desktop-lane #70
    [-.2003, 66.2592, -140.7323], // portrait-under #139
    [-.3196, 66.0841, -140.7101], // landscape-bank #281
    [-.2884, 66.2544, -140.8484], // portrait-night #136
    // Fresh walk through to the child and back under the rear collar.
    [-.0038, 66.1104, -141.3125], [-.1313, 66.1079, -141.2674],
    [-4.3598, 65.8933, -144.0049], [-4.5742, 65.8767, -143.9002],
    [.0375, 66.0144, -141.042], [-.159, 66.2851, -140.7971],
  ] as const) expect(check({ x, y, z }), [x, y, z].join(', ')).toBeUndefined();
});

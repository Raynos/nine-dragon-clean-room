// What each kind wears and carries, how it stands, and how each of its blows looks. The names of stances and blows are the
// minds' own (kinds/). What tells them apart at 20 m is the outline: how wide, how tall, what sticks out and where, and how
// he holds himself. The colours only help: the company is slate with one pale band, the gang is brick and rust.
import type { Dress, Piece, Swing } from './body';
import { BUTT, COMMON, DOWN, FELL, HEAVE, ROUND } from './moves';

const H = Math.PI / 2;
const SKIN = 0xb98a68, STEEL = 0x9aa3ab, DARK = 0x1d2126, WOOD = 0x6d4a30, HAIR = 0x17130f, LINE = 0xd8b25a;
const SLATE = 0x3b4857, SLATE2 = 0x2a333e, BAND = 0xb9c4c9, BRICK = 0x7c3f2e, RUST = 0x93583a, CANVAS = 0x9a8a6c, INK = 0x24262c;

const rod = (on: Piece['on'], len: number, thick: number, hue: number, from = 0, side = 0, up = 0, when?: Piece['when']): Piece => ({ on, s: 'rod', at: [side, up, from + len / 2], size: [thick, thick, len], hue, when });
/** a round helmet, pulled down over the ears */
const helmet = (hue: number, visor?: number): Piece[] => [
  { on: 'head', s: 'ball', at: [0, 0.205, 0], size: [0.25, 0.22, 0.28], hue }, { on: 'head', s: 'rod', at: [0, 0.165, 0], size: [0.285, 0.32, 0.03], hue, turn: [-H, 0, 0] },
  ...(visor === undefined ? [] : [{ on: 'head', s: 'box', at: [0, 0.15, 0.115], size: [0.18, 0.07, 0.05], hue: visor } as Piece]),
];
const hair = (hue = HAIR): Piece => ({ on: 'head', s: 'ball', at: [0, 0.205, -0.008], size: [0.185, 0.19, 0.215], hue });
const vest = (hue: number, wide: number, deep: number): Piece => ({ on: 'chest', s: 'box', at: [0, -0.16, 0.005], size: [wide, 0.36, deep], hue });
/** a hem: so wide at the bottom, so long, from so high above the hips */
const skirt = (hue: number, bottom: number, len: number, y: number): Piece => ({ on: 'hips', s: 'cone', at: [0, y - len / 2, 0], size: [bottom, len, bottom * 0.82], hue });

const LOB: Swing = [
  { hip: [0, -0.1, -0.16], trunk: [-18, -46, -8], R: [-0.46, 0.32, -0.44], L: [0.24, 0.16, 0.5], tool: [180, 60], fR: [-0.22, -0.34], fL: [0.2, 0.3] },
  { hip: [0, -0.12, 0.18], trunk: [30, 34, 0], R: [-0.02, 0.24, 0.6], L: [0.36, -0.24, -0.2], tool: [0, 30], fR: [-0.2, -0.36], fL: [0.2, 0.44] },
  { trunk: [24, 26, 0], R: [0.16, -0.3, 0.4], L: [0.36, -0.2, -0.2] },
];

/** a straight sword: grip, guard, blade */
const sword = (on: 'tool' | 'off', len = 0.92): Piece[] => [rod(on, 0.2, 0.035, DARK, -0.12), { on, s: 'box', at: [0, 0, 0.09], size: [0.03, 0.13, 0.03], hue: LINE }, { on, s: 'box', at: [0, 0, 0.1 + len / 2], size: [0.016, 0.045, len], hue: 0xd3dade }];

export const DRESS: Record<string, Dress> = {
  baton: {
    tall: 1.78, wide: 0.44, deep: 0.25, limb: 1, skin: SKIN, top: SLATE, legs: SLATE2, boots: DARK,
    gear: [...helmet(BAND), vest(SLATE2, 0.42, 0.3), { on: 'hips', s: 'rod', at: [0, 0.06, 0], size: [0.42, 0.32, 0.06], hue: DARK, turn: [H, 0, 0] },
      // the line he is clipped to, coiled at his hip
      { on: 'hips', s: 'rod', at: [0.25, -0.02, 0], size: [0.24, 0.24, 0.05], hue: LINE, turn: [0, H, 0] }, rod('tool', 0.66, 0.045, DARK, -0.06), rod('tool', 0.05, 0.14, DARK, 0.06)],
    stances: { ...COMMON, ready: {}, guard: { hip: [0, -0.07, 0], trunk: [5, -16, 0], R: [-0.32, 0.1, 0.1], L: [0.18, -0.14, 0.36], tool: [20, 72], fR: [-0.24, -0.16], fL: [0.22, 0.2] }, wait: { trunk: [0, 0, 0], R: [-0.3, -0.44, 0.12], L: [0.27, -0.45, 0.1], tool: [-8, -52], fR: [-0.2, 0], fL: [0.2, 0.02] } },
    swings: { swing: ROUND, high: FELL },
  },
  cleaver: {
    tall: 1.74, wide: 0.5, deep: 0.3, limb: 1.24, skin: 0xb07f5c, top: 0xc9c2b2, legs: INK, boots: DARK, bare: true,
    gear: [hair(), { on: 'chest', s: 'box', at: [0, -0.2, 0.15], size: [0.36, 0.44, 0.05], hue: 0x8a2e22 }, skirt(0x8a2e22, 0.52, 0.52, 0.06),
      rod('tool', 0.16, 0.045, WOOD, -0.08), { on: 'tool', s: 'box', at: [0, -0.05, 0.25], size: [0.02, 0.19, 0.34], hue: STEEL }],
    stances: { ...COMMON, ready: {}, low: { hip: [0, -0.16, 0.02], trunk: [24, -8, 0], nod: [-8, 0], R: [-0.36, -0.52, 0.12], L: [0.36, -0.36, 0.24], tool: [-14, -30], fR: [-0.28, -0.2], fL: [0.26, 0.2] } },
    swings: { chop: DOWN, again: ROUND, bury: FELL },
  },
  tollgun: {
    tall: 1.82, wide: 0.42, deep: 0.26, limb: 0.96, skin: SKIN, top: 0x5b3a2b, legs: INK, boots: DARK, grip: 0.3,
    gear: [hair(), { on: 'head', s: 'rod', at: [0, 0.27, 0.03], size: [0.23, 0.27, 0.055], hue: 0x2c211b, turn: [-H + 0.14, 0, 0] }, { on: 'head', s: 'box', at: [0, 0.225, 0.13], size: [0.17, 0.014, 0.09], hue: 0x2c211b, turn: [0.2, 0, 0] },
      // the coat, down to his shins and wide there
      skirt(0x5b3a2b, 0.74, 0.74, 0.12), { on: 'hips', s: 'rod', at: [0, 0.08, 0], size: [0.46, 0.36, 0.3], hue: 0x5b3a2b, turn: [H, 0, 0] }, { on: 'chest', s: 'box', at: [0, 0.06, -0.02], size: [0.4, 0.1, 0.3], hue: 0x3c261c },
      rod('tool', 0.3, 0.06, WOOD, -0.3), rod('tool', 0.6, 0.1, STEEL, 0), rod('tool', 0.1, 0.17, 0x54595e, 0.56)],
    stances: { ...COMMON, ready: {}, gun: { hip: [0, -0.06, 0], trunk: [6, -26, 0], R: [-0.27, -0.34, 0.06], tool: [6, 4], fR: [-0.2, -0.2], fL: [0.16, 0.2] }, load: { hip: [0, -0.14, 0], trunk: [44, 0, 0], nod: [26, 0], R: [-0.14, -0.4, 0.26], tool: [20, -56], fR: [-0.2, -0.1], fL: [0.18, 0.12] } },
    swings: { toll: [{ R: [-0.24, -0.22, 0.08], tool: [0, 1], trunk: [10, -24, 0] }, { R: [-0.24, -0.2, 0.06], tool: [0, 3], trunk: [4, -24, 0] }, { R: [-0.26, -0.1, -0.1], tool: [0, 34], trunk: [-10, -26, 0] }], club: BUTT },
  },
  runner: {
    tall: 1.64, wide: 0.33, deep: 0.2, limb: 0.74, skin: SKIN, top: 0xd07a35, legs: INK, boots: 0xd9d3c4,
    gear: [hair(), { on: 'chest', s: 'box', at: [0.05, -0.32, -0.2], size: [0.32, 0.28, 0.17], hue: 0x3a4a3a }, { on: 'chest', s: 'box', at: [0, -0.14, 0.11], size: [0.05, 0.42, 0.02], hue: 0x3a4a3a, turn: [0, 0, 0.7] }],
    stances: { ...COMMON, ready: { trunk: [16, 0, 0], hip: [0, -0.12, 0], fR: [-0.12, -0.24], fL: [0.12, 0.22] }, run: { trunk: [28, 0, 0], hip: [0, -0.06, 0], R: [-0.22, -0.2, 0.3], L: [0.22, -0.2, 0.3] }, point: { trunk: [-4, 0, 0], R: [-0.16, 0.02, 0.2], L: [0.3, 0.4, 0.42] } },
    swings: { whistle: [{ trunk: [-6, 0, 0], R: [-0.05, 0.16, 0.2], L: [0.44, 0.4, 0.2] }, { trunk: [-10, 0, 0], R: [-0.05, 0.16, 0.2], L: [0.42, 0.52, 0.1] }, { R: [-0.05, 0.16, 0.2], L: [0.4, 0.5, 0.14] }] },
  },
  docker: {
    tall: 1.86, wide: 0.68, deep: 0.4, limb: 1.52, skin: 0xa87450, top: 0x6f6a58, legs: 0x3a3b36, boots: DARK, bare: true,
    gear: [{ on: 'head', s: 'ball', at: [0, 0.2, 0], size: [0.19, 0.18, 0.22], hue: 0x2a2420 }, { on: 'head', s: 'rod', at: [0, 0.03, 0], size: [0.26, 0.24, 0.1], hue: 0xa87450, turn: [-H, 0, 0] },
      // the sack folded on one shoulder, and the bale hook at his belt
      { on: 'chest', s: 'box', at: [0.27, 0.16, 0.0], size: [0.32, 0.16, 0.46], hue: CANVAS, turn: [0, 0, -0.16] }, { on: 'hips', s: 'box', at: [-0.34, -0.06, 0.02], size: [0.05, 0.26, 0.04], hue: STEEL }, { on: 'hips', s: 'rod', at: [0, 0.05, 0], size: [0.6, 0.44, 0.1], hue: WOOD, turn: [H, 0, 0] }],
    stances: { ...COMMON, ready: {}, broad: { hip: [0, -0.08, 0], trunk: [10, -10, 0], R: [-0.42, -0.4, 0.22], L: [0.42, -0.36, 0.26], fR: [-0.27, -0.14], fL: [0.26, 0.16] }, charge: { hip: [0, -0.24, 0.1], trunk: [58, 24, 0], nod: [-10, 0], R: [-0.34, -0.3, 0.06], L: [0.2, -0.2, 0.3], fR: [-0.24, -0.3], fL: [0.24, 0.3] } },
    swings: { charge: [{ hip: [0, -0.3, -0.16], trunk: [48, 26, 0], R: [-0.3, -0.44, 0.24], L: [0.34, -0.2, 0.1], fR: [-0.26, -0.5], fL: [0.26, 0.24] }, { hip: [0, -0.24, 0.1], trunk: [60, 26, 0], R: [-0.34, -0.3, 0.06], L: [0.2, -0.2, 0.3] }, { hip: [0, -0.2, 0.05], trunk: [50, 20, 0], R: [-0.34, -0.3, 0.06], L: [0.24, -0.2, 0.3] }], heave: HEAVE },
  },
  shield: {
    tall: 1.8, wide: 0.48, deep: 0.28, limb: 1.1, skin: SKIN, top: SLATE, legs: SLATE2, boots: DARK,
    gear: [...helmet(0x59646e, DARK), vest(SLATE2, 0.46, 0.32),
      // held on the left arm: from his chin to his shins
      { on: 'off', s: 'box', at: [0, -0.16, 0.05], size: [0.74, 1.24, 0.045], hue: 0x5d6b77 }, { on: 'off', s: 'box', at: [0, 0.3, 0.075], size: [0.4, 0.07, 0.02], hue: 0x12161a }, { on: 'off', s: 'box', at: [0, -0.12, 0.076], size: [0.74, 0.1, 0.012], hue: BAND },
      rod('tool', 0.62, 0.045, DARK, -0.06)],
    stances: { ...COMMON, ready: {}, shield: { hip: [0, -0.16, 0], trunk: [14, 14, 0], R: [-0.36, -0.1, -0.06], L: [0.03, -0.24, 0.42], tool: [10, 50], off: [0, 0], fR: [-0.26, -0.26], fL: [0.2, 0.18] }, locked: { hip: [0, -0.26, 0.02], trunk: [22, 10, 0], nod: [-6, 0], R: [-0.36, 0.0, -0.02], L: [0.0, -0.16, 0.4], tool: [6, 60], off: [0, 4], fR: [-0.24, -0.32], fL: [0.2, 0.2] }, wide: { trunk: [-8, 40, 0], R: [-0.42, -0.1, 0], L: [0.68, 0.06, -0.02], tool: [-60, 30], off: [96, 0] } },
    swings: { shove: [{ hip: [0, -0.2, -0.12], trunk: [6, 24, 0], L: [0.08, -0.26, 0.2], off: [0, -8] }, { hip: [0, -0.18, 0.22], trunk: [22, -6, 0], L: [0.0, -0.18, 0.66], off: [0, 10], fR: [-0.24, -0.4], fL: [0.2, 0.44] }, { hip: [0, -0.16, 0.18], trunk: [20, -4, 0], L: [0.0, -0.18, 0.6], off: [0, 8] }], poke: [{ hip: [0, -0.02, -0.02], trunk: [2, -26, 0], R: [-0.32, 0.4, -0.12], L: [0.12, -0.26, 0.36], tool: [0, 12], off: [0, 0] }, { hip: [0, 0, 0.12], trunk: [18, 20, 0], R: [-0.12, 0.3, 0.6], L: [0.22, -0.24, 0.26], tool: [0, -14], off: [30, 0] }, { hip: [0, 0, 0.1], trunk: [16, 18, 0], R: [-0.12, 0.26, 0.54], L: [0.22, -0.24, 0.26], tool: [0, -16], off: [30, 0] }] },
  },
  rifle: {
    tall: 1.76, wide: 0.43, deep: 0.26, limb: 0.98, skin: SKIN, top: SLATE, legs: SLATE2, boots: DARK, grip: 0.32,
    gear: [...helmet(0x2c343d, 0x6fb7c9), vest(DARK, 0.42, 0.34), { on: 'chest', s: 'box', at: [0, -0.1, -0.22], size: [0.3, 0.4, 0.16], hue: SLATE2 }, { on: 'thighR', s: 'box', at: [-0.09, 0, 0.16], size: [0.06, 0.12, 0.18], hue: DARK },
      { on: 'tool', s: 'box', at: [0, 0, 0.06], size: [0.06, 0.12, 0.56], hue: DARK }, rod('tool', 0.24, 0.05, 0x4a525a, 0.34), { on: 'tool', s: 'box', at: [0, -0.13, 0.12], size: [0.045, 0.2, 0.07], hue: 0x4a525a, turn: [0.2, 0, 0] }],
    stances: { ...COMMON, ready: {}, rifle: { hip: [0, -0.16, 0], trunk: [16, -30, 0], nod: [4, 0], R: [-0.13, 0.03, 0.24], tool: [2, 0], fR: [-0.22, -0.26], fL: [0.16, 0.24] }, run_low: { hip: [0, -0.24, 0], trunk: [48, 0, 0], nod: [-18, 0], R: [-0.18, -0.24, 0.22], tool: [50, -10] } },
    swings: { burst: [{ hip: [0, -0.18, 0.02], trunk: [20, -30, 0], R: [-0.12, 0.06, 0.22], tool: [0, 0] }, { hip: [0, -0.18, 0], trunk: [16, -30, 0], R: [-0.12, 0.06, 0.19], tool: [0, 2] }, { hip: [0, -0.17, 0], trunk: [16, -30, 0], R: [-0.12, 0.05, 0.2], tool: [0, 1] }], butt: BUTT },
  },
  marksman: {
    tall: 1.74, wide: 0.4, deep: 0.24, limb: 0.94, skin: SKIN, top: 0x4d5648, legs: 0x3a4038, boots: DARK, grip: 0.42,
    gear: [hair(), { on: 'head', s: 'ball', at: [0, 0.2, -0.04], size: [0.27, 0.27, 0.3], hue: 0x4d5648 }, { on: 'chest', s: 'box', at: [0, -0.26, -0.15], size: [0.58, 0.74, 0.05], hue: 0x565f4f, turn: [-0.08, 0, 0] },
      rod('tool', 0.4, 0.08, WOOD, -0.34), rod('tool', 1.18, 0.042, DARK, 0.06), rod('tool', 0.3, 0.075, 0x2b3035, 0, 0, 0.09), { on: 'tool', s: 'box', at: [0.09, -0.13, 0.78], size: [0.02, 0.28, 0.02], hue: DARK, turn: [0, 0, 0.5], when: 'whole' }, { on: 'tool', s: 'box', at: [-0.09, -0.13, 0.78], size: [0.02, 0.28, 0.02], hue: DARK, turn: [0, 0, -0.5], when: 'whole' }],
    stances: { ...COMMON, ready: {}, prone: { hip: [0, -0.7, -0.42], trunk: [80, 0, 0], nod: [-58, 0], R: [-0.13, 0.04, 0.3], tool: [0, 0], fR: [-0.26, -1.2], fL: [0.26, -1.2] }, run_low: { ...COMMON.run_low, R: [-0.2, -0.2, 0.1], tool: [40, 40] }, climb: { ...COMMON.climb, R: [-0.13, 0.5, 0.24], tool: [0, 88] } },
    swings: { shot: [{}, { R: [-0.13, 0.04, 0.25], tool: [0, 2] }, { R: [-0.16, 0.03, 0.2], tool: [4, 5] }] },
  },
  grenade: {
    tall: 1.75, wide: 0.5, deep: 0.34, limb: 1.06, skin: SKIN, top: 0x5b6350, legs: SLATE2, boots: DARK,
    gear: [hair(), { on: 'head', s: 'ball', at: [0, 0.25, 0.0], size: [0.29, 0.1, 0.31], hue: 0x5b6350 },
      // the drum on his chest and the tins round his belt
      { on: 'chest', s: 'rod', at: [0, -0.2, 0.23], size: [0.36, 0.36, 0.2], hue: 0x3a4036 }, ...[-1.3, -0.65, 0, 0.65, 1.3, 2.4, -2.4].map((a): Piece => ({ on: 'hips', s: 'rod', at: [Math.sin(a) * 0.3, 0.02, Math.cos(a) * 0.23], size: [0.115, 0.115, 0.17], hue: 0xc2a24a, turn: [H, 0, 0] })),
      { on: 'chest', s: 'ball', at: [0.02, -0.3, -0.26], size: [0.5, 0.5, 0.34], hue: 0x6d6448 }, { on: 'tool', s: 'rod', at: [0, 0, 0.05], size: [0.12, 0.12, 0.18], hue: 0xc2a24a, when: 'whole' }],
    stances: { ...COMMON, ready: {}, throw: { hip: [0, -0.1, -0.06], trunk: [-8, -30, 0], nod: [4, 0], R: [-0.5, 0.2, -0.26], L: [0.3, 0.12, 0.42], tool: [180, 70], fR: [-0.26, -0.26], fL: [0.22, 0.26] }, throw_done: { trunk: [24, 26, 0], R: [0.16, -0.3, 0.4], L: [0.36, -0.2, -0.2] } },
    swings: { lob: LOB, feet: [LOB[1], LOB[1], LOB[2]] },
  },
  hookman: {
    tall: 1.82, wide: 0.5, deep: 0.3, limb: 1.14, skin: SKIN, top: 0x8a8f86, legs: 0x4a4f4a, boots: DARK, bare: true,
    gear: [{ on: 'head', s: 'ball', at: [0, 0.2, 0], size: [0.21, 0.18, 0.24], hue: 0xd9a02e }, { on: 'head', s: 'rod', at: [0, 0.17, 0.02], size: [0.25, 0.3, 0.02], hue: 0xd9a02e, turn: [-H, 0, 0] },
      // the drum of line, across his back
      { on: 'chest', s: 'rod', at: [0, -0.1, -0.33], size: [0.62, 0.62, 0.34], hue: 0x5a4a35, turn: [0, H, 0] }, { on: 'chest', s: 'rod', at: [0.2, -0.1, -0.33], size: [0.78, 0.78, 0.05], hue: STEEL, turn: [0, H, 0] }, { on: 'chest', s: 'rod', at: [-0.2, -0.1, -0.33], size: [0.78, 0.78, 0.05], hue: STEEL, turn: [0, H, 0] },
      rod('off', 0.42, 0.05, STEEL, -0.08), { on: 'off', s: 'box', at: [0, 0, 0.36], size: [0.14, 0.05, 0.12], hue: STEEL },
      { ...rod('tool', 0.5, 0.02, 0x2c2a26, 0), when: 'whole' }, { on: 'tool', s: 'box', at: [0, 0.05, 0.54], size: [0.05, 0.2, 0.05], hue: STEEL, when: 'whole' }, { on: 'tool', s: 'box', at: [0, 0.14, 0.47], size: [0.05, 0.05, 0.17], hue: STEEL, when: 'whole' }],
    stances: { ...COMMON, ready: {}, coil: { hip: [0, -0.1, 0], trunk: [10, -14, 0], R: [-0.44, -0.1, 0.16], L: [0.36, -0.36, 0.2], tool: [-30, -78], off: [20, 40], fR: [-0.26, -0.16], fL: [0.24, 0.18] }, rag: { hip: [0, -0.08, -0.04], trunk: [-2, -30, 0], R: [-0.42, 0.38, -0.05], L: [0.36, -0.2, 0.34], tool: [-40, 20], off: [10, 50], fR: [-0.26, -0.22], fL: [0.24, 0.22] } },
    swings: { hook: [{ hip: [0, -0.08, -0.12], trunk: [-10, -48, 0], R: [-0.44, 0.36, -0.36], L: [0.24, 0, 0.44], tool: [-150, 20] }, { hip: [0, -0.16, 0.18], trunk: [22, 22, 0], R: [-0.06, 0.06, 0.68], L: [0.4, -0.3, 0], tool: [0, 0] }, { hip: [0, -0.2, -0.1], trunk: [-6, -6, 0], R: [-0.16, -0.16, 0.42], L: [0.16, -0.2, 0.4], tool: [0, 0] }], wrench: [{ trunk: [2, 40, 0], L: [0.56, 0.24, -0.2], off: [140, 50] }, { trunk: [16, -18, 0], L: [0.08, -0.06, 0.6], off: [-6, 0], hip: [0, -0.14, 0.12] }, { trunk: [16, -42, 0], L: [-0.32, -0.2, 0.36], off: [-100, -10], hip: [0, -0.14, 0.1] }] },
  },
  // the hook men's foreman: bare head, a drum as wide as he is with a crank out of either side, a long hook in both fists
  winchman: {
    tall: 1.95, wide: 0.6, deep: 0.38, limb: 1.32, skin: SKIN, top: 0x56636f, legs: 0x454c56, boots: DARK, bare: true,
    gear: [{ on: 'chest', s: 'rod', at: [0, -0.02, -0.4], size: [0.56, 0.56, 0.66], hue: 0x5a4a35, turn: [0, H, 0] }, { on: 'chest', s: 'rod', at: [0.36, -0.02, -0.4], size: [0.92, 0.92, 0.05], hue: STEEL, turn: [0, H, 0] }, { on: 'chest', s: 'rod', at: [-0.36, -0.02, -0.4], size: [0.92, 0.92, 0.05], hue: STEEL, turn: [0, H, 0] },
      { on: 'chest', s: 'box', at: [0.5, 0.14, -0.4], size: [0.24, 0.06, 0.06], hue: 0xd9a520 }, { on: 'chest', s: 'box', at: [-0.5, -0.18, -0.4], size: [0.24, 0.06, 0.06], hue: 0xd9a520 },
      ...(['tool', 'off'] as const).flatMap((on) => [rod(on, 0.42, 0.045, STEEL, 0), { on, s: 'box' as const, at: [0, 0.12, 0.46] as [number, number, number], size: [0.05, 0.28, 0.05] as [number, number, number], hue: STEEL }, { on, s: 'box' as const, at: [0, 0.25, 0.36] as [number, number, number], size: [0.05, 0.05, 0.24] as [number, number, number], hue: STEEL }])],
    stances: { ...COMMON, ready: {}, coil: { hip: [0, -0.12, 0], trunk: [12, 0, 0], R: [-0.56, -0.14, 0.24], L: [0.56, -0.14, 0.24], tool: [-20, -30], off: [-20, 30], fR: [-0.32, -0.1], fL: [0.32, 0.1] }, rag: { hip: [0, -0.1, -0.04], trunk: [-4, -26, 0], R: [-0.56, 0.4, -0.1], L: [0.5, -0.1, 0.4], tool: [-60, 10], off: [10, 20], fR: [-0.3, -0.24], fL: [0.28, 0.24] },
      taut: { hip: [0, -0.2, -0.16], trunk: [-14, 0, 0], R: [-0.4, 0.02, 0.5], L: [0.4, 0.02, 0.5], tool: [0, 0], off: [0, 0], fR: [-0.32, 0.2], fL: [0.32, 0.2] }, brake: { hip: [0, -0.14, 0.1], trunk: [24, 0, 0], R: [-0.14, 0.06, 0.56], L: [0.14, 0.06, 0.56], tool: [70, 0], off: [70, 0] }, down: { hip: [0, -0.4, 0], trunk: [38, 0, 0], R: [-0.3, -0.4, 0.4], L: [0.3, -0.4, 0.4], tool: [-40, 0], off: [-40, 0] } },
    swings: { left: [{ hip: [0, -0.1, -0.12], trunk: [-10, 44, 0], L: [0.54, 0.4, -0.34], R: [-0.4, -0.1, 0.4], off: [-140, -10] }, { hip: [0, -0.16, 0.18], trunk: [22, -22, 0], L: [0.08, 0.06, 0.72], R: [-0.5, -0.3, 0], off: [0, 0] }, { hip: [0, -0.14, 0.04], trunk: [8, -8, 0], L: [0.24, 0, 0.5], R: [-0.5, 0.1, 0.1], off: [0, 0] }],
      right: [{ hip: [0, -0.1, -0.12], trunk: [-10, -44, 0], R: [-0.54, 0.4, -0.34], L: [0.4, -0.1, 0.4], tool: [-140, 10] }, { hip: [0, -0.16, 0.18], trunk: [22, 22, 0], R: [-0.08, 0.06, 0.72], L: [0.5, -0.3, 0], tool: [0, 0] }, { hip: [0, -0.14, 0.04], trunk: [8, 8, 0], R: [-0.24, 0, 0.5], L: [0.4, 0, 0.4], tool: [0, 0] }],
      haul: [{ hip: [0, -0.24, -0.1], trunk: [6, 0, 0], R: [-0.36, 0, 0.62], L: [0.36, 0, 0.62], tool: [0, 0], off: [0, 0] }, { hip: [0, -0.2, -0.24], trunk: [-22, 0, 0], R: [-0.5, 0.1, 0.02], L: [0.5, 0.1, 0.02], tool: [-20, 0], off: [-20, 0] }, { hip: [0, -0.12, -0.06], trunk: [-6, 0, 0], R: [-0.56, 0, 0.16], L: [0.56, 0, 0.16], tool: [-10, 0], off: [-10, 0] }],
      irons: [{ trunk: [-6, 0, 0], R: [-0.76, 0.36, -0.1], L: [0.76, 0.36, -0.1], tool: [-60, -50], off: [-60, 50] }, { trunk: [20, 0, 0], R: [-0.06, 0, 0.62], L: [0.06, 0, 0.62], tool: [0, 10], off: [0, -10], hip: [0, -0.16, 0.14] }, { trunk: [22, 0, 0], R: [0.14, -0.14, 0.5], L: [-0.14, -0.14, 0.5], tool: [0, 40], off: [0, -40], hip: [0, -0.16, 0.12] }] },
  },
  torch: {
    tall: 1.84, wide: 0.52, deep: 0.32, limb: 1.18, skin: SKIN, top: 0x4b3a2c, legs: 0x3a3632, boots: DARK, grip: 0.46,
    gear: [{ on: 'head', s: 'box', at: [0, 0.16, 0.07], size: [0.25, 0.33, 0.2], hue: 0x2b3036 }, { on: 'head', s: 'box', at: [0, 0.21, 0.175], size: [0.17, 0.08, 0.02], hue: 0xe2a53a }, { on: 'head', s: 'ball', at: [0, 0.2, -0.03], size: [0.24, 0.24, 0.26], hue: 0x2b3036 }, skirt(0x5d4633, 0.56, 0.6, 0.08),
      // the bottle: taller than his head
      { on: 'chest', s: 'rod', at: [0.02, 0.08, -0.3], size: [0.3, 0.3, 0.92], hue: 0xb0392a, turn: [-H, 0, 0], when: 'whole' }, { on: 'chest', s: 'ball', at: [0.02, 0.54, -0.3], size: [0.28, 0.28, 0.28], hue: 0xb0392a, when: 'whole' }, { on: 'chest', s: 'rod', at: [0.02, 0.72, -0.3], size: [0.08, 0.08, 0.14], hue: STEEL, turn: [-H, 0, 0], when: 'whole' },
      rod('tool', 1.3, 0.05, STEEL, -0.2), { on: 'tool', s: 'rod', at: [0, 0, 1.1], size: [0.11, 0.11, 0.14], hue: 0xc08a3a }],
    stances: { ...COMMON, ready: {}, torch: { hip: [0, -0.1, 0], trunk: [10, -24, 0], R: [-0.32, -0.34, 0.04], tool: [10, 6], fR: [-0.26, -0.2], fL: [0.22, 0.2] }, bare: { hip: [0, -0.08, 0], trunk: [-2, 0, 0], R: [-0.3, -0.06, 0.34], tool: [80, -50], fR: [-0.24, -0.12], fL: [0.22, 0.1] } },
    swings: { flame: [{ hip: [0, -0.12, -0.08], trunk: [4, -30, 0], R: [-0.34, -0.24, -0.06], tool: [4, 10] }, { hip: [0, -0.2, 0.06], trunk: [18, -22, 0], R: [-0.26, -0.22, 0.16], tool: [2, -2] }, { hip: [0, -0.2, 0.04], trunk: [16, -22, 0], R: [-0.27, -0.22, 0.12], tool: [2, 0] }], shove: HEAVE },
  },
  dropper: {
    tall: 1.66, wide: 0.34, deep: 0.2, limb: 0.78, skin: 0xa9805f, top: 0x3c4a44, legs: 0x2d3330, boots: 0x4a4038, bare: true,
    gear: [{ on: 'head', s: 'ball', at: [0, 0.19, -0.01], size: [0.2, 0.22, 0.23], hue: 0x2a332f }, { on: 'chest', s: 'rod', at: [0, -0.14, -0.13], size: [0.34, 0.34, 0.09], hue: 0xc4a368 },
      ...(['tool', 'off'] as const).flatMap((on): Piece[] => [rod(on, 0.12, 0.035, WOOD, -0.06), { on, s: 'box', at: [0, 0, 0.17], size: [0.014, 0.05, 0.22], hue: STEEL }, { on, s: 'box', at: [0, 0.06, 0.29], size: [0.014, 0.15, 0.045], hue: STEEL }])],
    stances: { ...COMMON, ready: {}, hang: { hip: [0, -0.52, 0], trunk: [34, 0, 0], nod: [10, 0], R: [-0.2, 0.0, 0.32], L: [0.2, 0.0, 0.32], tool: [0, 80], off: [0, 80], fR: [-0.18, 0.08], fL: [0.18, 0.12] }, low: { hip: [0, -0.3, 0.02], trunk: [46, 0, 0], nod: [-22, 0], R: [-0.44, -0.2, 0.18], L: [0.44, -0.2, 0.18], tool: [-60, 30], off: [60, 30], fR: [-0.28, -0.28], fL: [0.26, 0.24] }, fall: { hip: [0, 0.06, 0], trunk: [18, 0, 0], R: [-0.4, 0.4, 0.1], L: [0.4, 0.4, 0.1], tool: [0, -60], off: [0, -60], fR: [-0.16, -0.2], fL: [0.16, 0.24] } },
    swings: { drop: [{ hip: [0, -0.5, 0], trunk: [40, 0, 0], R: [-0.3, 0.3, 0.1], L: [0.3, 0.3, 0.1] }, { hip: [0, -0.46, 0.05], trunk: [54, 0, 0], R: [-0.14, -0.4, 0.42], L: [0.14, -0.4, 0.42], tool: [0, -80], off: [0, -80] }, { hip: [0, -0.4, 0.05], trunk: [46, 0, 0], R: [-0.2, -0.4, 0.4], L: [0.2, -0.4, 0.4], tool: [0, -60], off: [0, -60] }], stab: [{ hip: [0, -0.28, -0.06], trunk: [30, -30, 0], R: [-0.4, 0.1, -0.24], L: [0.24, -0.1, 0.34], tool: [0, 20] }, { hip: [0, -0.3, 0.2], trunk: [40, 20, 0], R: [-0.06, -0.04, 0.62], L: [0.36, -0.1, -0.1], tool: [0, 0] }, { hip: [0, -0.3, 0.16], trunk: [38, 34, 0], R: [0.2, -0.1, 0.4], L: [0.36, 0, -0.1], tool: [60, 0] }] },
  },
  slinger: {
    tall: 1.7, wide: 0.36, deep: 0.21, limb: 0.82, skin: 0xb07f5c, top: 0xd8cfae, legs: 0x5e6b50, boots: 0x4a4038, bare: true,
    gear: [hair(), { on: 'head', s: 'rod', at: [0, 0.2, 0], size: [0.2, 0.23, 0.045], hue: 0xb0392a, turn: [-H, 0, 0] }, skirt(0x5e6b50, 0.44, 0.27, 0.06), { on: 'hips', s: 'ball', at: [0.27, -0.12, -0.02], size: [0.24, 0.3, 0.28], hue: 0x6b5134 },
      // the strap, out to its stone
      { on: 'tool', s: 'box', at: [0, 0, 0.36], size: [0.03, 0.03, 0.72], hue: 0x5a3d22 }, { on: 'tool', s: 'ball', at: [0, 0, 0.74], size: [0.13, 0.13, 0.13], hue: DARK }],
    stances: { ...COMMON, ready: {}, sling: { hip: [0, 0, 0], trunk: [-4, -20, 0], R: [-0.2, 0.52, -0.04], L: [0.3, 0.06, 0.38], tool: [-70, 24], fR: [-0.2, -0.18], fL: [0.18, 0.22] } },
    swings: { bolts: [{ trunk: [-12, -40, 0], R: [-0.36, 0.48, -0.2], L: [0.2, 0.16, 0.48], tool: [-160, 10] }, { hip: [0, -0.08, 0.14], trunk: [20, 20, 0], R: [-0.06, 0.26, 0.56], L: [0.36, -0.2, -0.1], tool: [0, 10] }, { trunk: [8, 0, 0], R: [-0.22, 0.44, 0.1], L: [0.32, -0.06, 0.2], tool: [60, 30] }] },
  },
  lampbreaker: {
    tall: 1.76, wide: 0.42, deep: 0.25, limb: 0.94, skin: 0x9c7657, top: 0x33363d, legs: 0x26282d, boots: DARK,
    gear: [{ on: 'head', s: 'ball', at: [0, 0.17, -0.03], size: [0.27, 0.31, 0.3], hue: 0x33363d }, skirt(0x33363d, 0.54, 0.5, 0.1),
      rod('tool', 3.1, 0.045, WOOD, -1.1), { on: 'tool', s: 'box', at: [0.1, 0, 1.96], size: [0.24, 0.035, 0.05], hue: STEEL }, { on: 'tool', s: 'box', at: [0.21, 0, 1.87], size: [0.035, 0.035, 0.2], hue: STEEL }],
    stances: { ...COMMON, ready: {}, pole: { hip: [0, -0.05, 0], trunk: [10, 8, 7], nod: [8, 0], R: [-0.34, -0.12, 0.2], L: [0.24, -0.42, 0.14], tool: [0, 86], fR: [-0.18, -0.1], fL: [0.16, 0.14] }, stalk: { hip: [0, -0.22, 0], trunk: [32, -20, 0], nod: [-12, 0], R: [-0.32, -0.2, 0.12], L: [0.1, -0.14, 0.42], tool: [14, 18], fR: [-0.22, -0.26], fL: [0.2, 0.24] } },
    swings: { smash: [{ trunk: [-14, 0, 0], R: [-0.2, 0.42, -0.1], tool: [0, 104] }, { trunk: [14, 0, 0], R: [-0.12, 0.34, 0.3], tool: [0, 66] }, { trunk: [18, 0, 0], R: [-0.16, 0.0, 0.34], tool: [0, 50] }], pole: FELL },
  },
  spear: {
    tall: 1.8, wide: 0.44, deep: 0.26, limb: 1, skin: 0x9c7657, top: 0x4a5a4c, legs: 0x2b2f2b, boots: DARK, grip: 0.78,
    gear: [hair(), { on: 'head', s: 'ball', at: [0, 0.3, -0.08], size: [0.1, 0.1, 0.1], hue: HAIR }, { on: 'chest', s: 'box', at: [0, -0.18, 0], size: [0.45, 0.42, 0.3], hue: 0x5d6f5c }, { on: 'hips', s: 'rod', at: [0, 0.05, 0], size: [0.42, 0.32, 0.08], hue: 0x7c3f2e, turn: [H, 0, 0] },
      rod('tool', 2.7, 0.045, WOOD, -0.9), { on: 'tool', s: 'cone', at: [0, 0, 1.95], size: [0.09, 0.32, 0.05], hue: STEEL, turn: [H, 0, 0] }, { on: 'tool', s: 'ball', at: [0, 0, 1.76], size: [0.13, 0.13, 0.14], hue: 0x9a2f22 }],
    stances: { ...COMMON, ready: {}, level: { hip: [0, -0.16, -0.04], trunk: [6, -52, 0], nod: [0, 40], R: [-0.38, -0.12, -0.18], tool: [10, 10], fR: [-0.24, -0.34], fL: [0.12, 0.34] }, aside: { hip: [0, -0.08, -0.1], trunk: [-4, 34, 0], nod: [4, -20], R: [0.1, -0.24, 0.34], tool: [96, -16], fR: [-0.22, -0.06], fL: [0.2, -0.2] }, short: { hip: [0, -0.1, -0.06], trunk: [2, -10, 0], R: [-0.3, -0.24, 0.26], tool: [62, 46], fR: [-0.24, -0.2], fL: [0.2, 0.16] } },
    swings: { thrust: [{ hip: [0, -0.18, -0.2], trunk: [2, -60, 0], nod: [0, 46], R: [-0.4, -0.06, -0.46], tool: [4, 4], fR: [-0.24, -0.4], fL: [0.12, 0.3] }, { hip: [0, -0.28, 0.26], trunk: [24, -6, 0], R: [-0.14, -0.06, 0.5], tool: [0, -2], fR: [-0.22, -0.46], fL: [0.14, 0.62] }, { hip: [0, -0.24, 0.1], trunk: [16, -26, 0], R: [-0.24, -0.1, 0.14], tool: [4, 2], fR: [-0.22, -0.42], fL: [0.14, 0.52] }], shaft: [{ hip: [0, -0.1, -0.12], trunk: [0, -34, 0], R: [-0.36, -0.1, 0], tool: [86, 40], fR: [-0.22, -0.24], fL: [0.2, 0.2] }, { hip: [0, -0.16, 0.18], trunk: [20, 10, 0], R: [-0.3, -0.05, 0.52], tool: [88, 4], fR: [-0.2, -0.34], fL: [0.2, 0.42] }, { hip: [0, -0.14, 0.14], trunk: [16, 20, 0], R: [-0.24, -0.08, 0.46], tool: [100, 0], fR: [-0.2, -0.32], fL: [0.2, 0.38] }] },
  },
  knives: {
    tall: 1.68, wide: 0.36, deep: 0.21, limb: 0.86, skin: 0xb98a68, top: 0x7a2f3a, legs: INK, boots: DARK, bare: true,
    gear: [hair(), { on: 'head', s: 'rod', at: [0, 0, -0.17], size: [0.06, 0.06, 0.52], hue: HAIR, turn: [-1.15, 0, 0] }, vest(0x2a2226, 0.36, 0.25),
      ...(['tool', 'off'] as const).flatMap((on): Piece[] => [rod(on, 0.14, 0.035, WOOD, -0.07), { on, s: 'box', at: [0, 0, 0.25], size: [0.014, 0.06, 0.36], hue: STEEL }])],
    stances: { ...COMMON, ready: {}, loose: { hip: [0, -0.24, 0], trunk: [20, 0, 0], nod: [-10, 0], R: [-0.52, -0.02, 0.12], L: [0.52, -0.02, 0.12], tool: [-46, -58], off: [46, -58], fR: [-0.32, -0.12], fL: [0.32, 0.14] }, winded: { hip: [0, -0.16, -0.04], trunk: [48, 0, 0], nod: [18, 0], R: [-0.2, -0.46, 0.2], L: [0.2, -0.46, 0.2], tool: [-20, -60], off: [20, -60], fR: [-0.24, 0.04], fL: [0.24, 0.06] } },
    swings: { cut: [{ hip: [0, -0.2, -0.08], trunk: [4, 0, 0], R: [-0.56, 0.24, -0.1], L: [0.56, 0.24, -0.1], tool: [-80, 40], off: [80, 40] }, { hip: [0, -0.24, 0.18], trunk: [28, 0, 0], R: [0.06, -0.02, 0.5], L: [-0.06, -0.08, 0.5], tool: [30, 0], off: [-30, 0] }, { hip: [0, -0.24, 0.14], trunk: [32, 0, 0], R: [0.36, -0.3, 0.28], L: [-0.36, -0.34, 0.28], tool: [80, -30], off: [-80, -30] }] },
  },
  dashsword: {
    tall: 1.78, wide: 0.42, deep: 0.24, limb: 0.94, skin: 0xb07f5c, top: 0x2d3a56, legs: 0x20242d, boots: DARK,
    gear: [hair(), { on: 'hips', s: 'rod', at: [0, 0.08, 0], size: [0.37, 0.28, 0.07], hue: 0xc9b48a, turn: [H, 0, 0] }, skirt(0x2d3a56, 0.5, 0.3, 0.06),
      // the scabbard, through his belt and out behind him
      { on: 'hips', s: 'box', at: [0.24, 0.02, -0.3], size: [0.04, 0.06, 0.95], hue: 0x14161a, turn: [-0.34, -0.3, 0] }, ...sword('tool', 0.96)],
    stances: { ...COMMON, ready: {}, drawn: { hip: [0, -0.34, 0.08], trunk: [28, -30, 0], nod: [-14, 24], R: [-0.46, -0.3, -0.36], L: [0.16, -0.1, 0.46], tool: [-164, 8], fR: [-0.18, -0.66], fL: [0.16, 0.36] }, step: { hip: [0, -0.3, 0.16], trunk: [40, -20, 0], nod: [-24, 14], R: [-0.44, -0.2, -0.42], L: [0.3, -0.2, 0.1], tool: [-170, 14], fR: [-0.16, -0.8], fL: [0.16, 0.5] } },
    swings: { steps: [{ hip: [0, -0.32, 0.1], trunk: [32, -36, 0], nod: [-16, 26], R: [-0.48, -0.14, -0.42], L: [0.2, -0.1, 0.44], tool: [-168, 14], fR: [-0.18, -0.7], fL: [0.16, 0.44] }, { hip: [0, -0.3, 0.26], trunk: [26, 20, 0], R: [-0.04, 0.02, 0.64], L: [0.36, -0.2, -0.2], tool: [0, 8], fR: [-0.2, -0.6], fL: [0.16, 0.62] }, { hip: [0, -0.3, 0.22], trunk: [22, 46, 0], R: [0.42, 0.2, 0.3], L: [0.34, -0.3, -0.3], tool: [110, 30], fR: [-0.2, -0.56], fL: [0.16, 0.58] }], seen: [{ hip: [0, -0.24, 0.02], trunk: [6, -30, 0], nod: [2, 28], R: [-0.3, 0.3, -0.02], L: [0.1, 0.16, 0.5], tool: [0, -4], fR: [-0.18, -0.6], fL: [0.16, 0.44] }, { hip: [0, -0.3, 0.26], trunk: [26, 20, 0], R: [-0.04, 0.02, 0.64], L: [0.36, -0.2, -0.2], tool: [0, 8], fR: [-0.2, -0.6], fL: [0.16, 0.62] }, { hip: [0, -0.3, 0.22], trunk: [22, 46, 0], R: [0.42, 0.2, 0.3], L: [0.34, -0.3, -0.3], tool: [110, 30], fR: [-0.2, -0.56], fL: [0.16, 0.58] }], flick: ROUND },
  },
  student: {
    tall: 1.7, wide: 0.36, deep: 0.21, limb: 0.86, skin: 0xb98a68, top: 0xbfc6bd, legs: 0x3b434c, boots: DARK,
    gear: [hair(), skirt(0xbfc6bd, 0.42, 0.26, 0.06), { on: 'hips', s: 'rod', at: [0, 0.07, 0], size: [0.34, 0.27, 0.07], hue: 0x2f5a55, turn: [H, 0, 0] },
      // the strap that holds the left arm
      { on: 'chest', s: 'box', at: [0.02, -0.2, -0.005], size: [0.42, 0.05, 0.27], hue: 0x2f5a55 }, ...sword('tool', 0.9)],
    stances: { ...COMMON, ready: {}, one_hand: { hip: [0, -0.05, 0], trunk: [0, 14, 0], nod: [0, -10], R: [-0.12, -0.02, 0.38], L: [0.1, -0.36, -0.18], tool: [0, 84], fR: [-0.1, 0.16], fL: [0.14, -0.16] }, wrist: { ...COMMON.sit, L: [-0.1, -0.3, 0.3], R: [-0.16, -0.3, 0.32], tool: [-90, -60] } },
    swings: { rising: [{ hip: [0, -0.18, -0.06], trunk: [16, -34, 0], R: [-0.44, -0.44, -0.08], L: [0.1, -0.36, -0.18], tool: [-150, -30] }, { hip: [0, -0.1, 0.16], trunk: [8, 10, 0], R: [-0.06, 0.06, 0.6], L: [0.1, -0.36, -0.18], tool: [0, 24], fR: [-0.14, 0.4], fL: [0.16, -0.26] }, { hip: [0, -0.02, 0.14], trunk: [-6, 26, 0], R: [0.14, 0.5, 0.3], L: [0.1, -0.36, -0.18], tool: [30, 96], fR: [-0.14, 0.38], fL: [0.16, -0.24] }], level: ROUND.map((p) => ({ ...p, L: [0.1, -0.36, -0.18] })) as unknown as Swing, falling: DOWN.map((p) => ({ ...p, L: [0.1, -0.36, -0.18] })) as unknown as Swing },
  },
  senior: {
    tall: 1.8, wide: 0.4, deep: 0.24, limb: 0.92, skin: 0xb98a68, top: 0x4b3f52, legs: 0x20282a, boots: DARK,
    gear: [hair(), { on: 'head', s: 'ball', at: [0, 0.27, -0.1], size: [0.12, 0.11, 0.12], hue: HAIR }, skirt(0x4b3f52, 0.74, 0.62, 0.08), { on: 'hips', s: 'rod', at: [0, 0.08, 0], size: [0.36, 0.28, 0.08], hue: 0xbfc6bd, turn: [H, 0, 0] }, ...sword('tool', 0.98)],
    stances: { ...COMMON, ready: {}, two_hands: { hip: [0, -0.12, -0.04], trunk: [-2, -34, 0], nod: [0, 28], R: [-0.3, 0.46, -0.06], L: [0.16, 0.02, 0.56], tool: [14, -4], fR: [-0.2, -0.28], fL: [0.12, 0.3] }, spent: { hip: [0, -0.18, 0.12], trunk: [30, 26, 0], nod: [10, 0], R: [0.24, -0.4, 0.32], L: [0.38, -0.3, -0.12], tool: [60, -50], fR: [-0.2, -0.3], fL: [0.18, 0.4] }, bow: { trunk: [38, 0, 0], nod: [16, 0], R: [-0.08, -0.2, 0.36], L: [0.06, -0.2, 0.36], tool: [0, -84] }, stand: { trunk: [0, 0, 0], R: [-0.24, -0.5, 0.02], L: [0.24, -0.5, 0.04], tool: [0, -78] } },
    swings: { first: ROUND, second: [{ hip: [0.04, -0.06, 0], trunk: [0, 40, 0], R: [0.36, 0.4, 0.06], L: [0.34, -0.2, -0.1], tool: [150, 60], fR: [-0.2, -0.2], fL: [0.2, 0.3] }, { hip: [0, -0.18, 0.18], trunk: [26, -6, 0], R: [-0.1, -0.06, 0.62], L: [0.36, -0.1, -0.16], tool: [0, 0], fR: [-0.2, -0.34], fL: [0.18, 0.48] }, { hip: [0, -0.26, 0.16], trunk: [42, -26, 0], R: [-0.4, -0.44, 0.36], L: [0.3, 0.1, -0.2], tool: [-50, -40], fR: [-0.2, -0.34], fL: [0.18, 0.48] }] },
  },
};
/** the player, for the test ground only: a long coat's hem, a straight sword, a hook at the wrist */
export const COURIER: Dress = {
  tall: 1.7, wide: 0.38, deep: 0.23, limb: 0.9, skin: 0xc79a78, top: 0x2f5a55, legs: 0x1e2224, boots: DARK,
  gear: [hair(), { on: 'head', s: 'ball', at: [0, 0.12, -0.13], size: [0.1, 0.24, 0.1], hue: HAIR }, skirt(0x2f5a55, 0.5, 0.34, 0.06), rod('tool', 0.14, 0.035, WOOD, -0.08), { on: 'tool', s: 'box', at: [0, 0, 0.5], size: [0.035, 0.012, 0.84], hue: 0xdfe6ea }, { on: 'off', s: 'box', at: [0, 0, -0.06], size: [0.09, 0.07, 0.14], hue: 0xe07a2c }],
  stances: { ...COMMON, ready: { hip: [0, -0.06, 0], trunk: [6, -18, 0], R: [-0.3, -0.24, 0.24], L: [0.24, -0.34, 0.14], tool: [24, 20], fR: [-0.18, -0.16], fL: [0.16, 0.18] }, ward: { hip: [0, -0.1, 0], trunk: [4, -20, 0], R: [-0.16, 0.08, 0.4], L: [0.2, -0.1, 0.3], tool: [74, 44] } },
  swings: { cut: ROUND, back: [ROUND[2], ROUND[1], { trunk: [12, -36, 0], R: [-0.6, 0.0, 0.2], tool: [-96, 10] }], down: DOWN, thrust: [{ trunk: [4, -36, 0], R: [-0.34, -0.12, -0.2], tool: [0, 0] }, { hip: [0, -0.2, 0.26], trunk: [24, 22, 0], R: [-0.06, 0, 0.7], tool: [0, 0], fR: [-0.2, -0.44], fL: [0.16, 0.52] }, { hip: [0, -0.18, 0.2], trunk: [20, 18, 0], R: [-0.08, -0.04, 0.6], tool: [0, -4] }] },
};

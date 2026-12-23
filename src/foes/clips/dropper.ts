// The dropper (rules: foes/kinds/dropper.ts). She waits under an edge, folded up so small that you take her for a bundle somebody has left there: her knees at her
// ears and both hooked knives between them. Then she's over you with her arms wide, and down. On the ground she never stands up straight.
import type { Blow } from '../../hero/anim/blows';
import { inChest, pair, type At } from './key';

const folded = (t: number, d = 0): At => pair(t, [-0.12, -0.36 + d, 0.42], [0.12, -0.37 + d, 0.42], [0, 0, 58, 0], [0, 0.6 - d, 0.02]);
const low = (t: number, x: number, d = 0): At => pair(t, [-0.26 + x, -0.24 + d, 0.42], [0.25 + x, -0.2 - d, 0.38], [-10, -8, 42, 0], [x, 0.24 - d, 0.02]);
/** one hand over the other on her rope: `up` is how much higher the right one is */
const rope = (t: number, up: number): At => pair(t, [-0.03, 0.16 + up, 0.5 - Math.abs(up) * 0.2], [0.03, 0.16 - up, 0.5 - Math.abs(up) * 0.2], [up * 40, up * 24, -4, 0], [0, 0.08, 0]);
const FISTS = { empty: true, free: 'fist' } as const;

export const DROPPER_CLIPS = {
  dropper_hangs: { ...FISTS, rooted: true, keys: inChest([folded(0), folded(1.5, -0.012), folded(3)]), steps: [], loop: 3.1 },
  dropper_low: { ...FISTS, keys: inChest([low(0, 0), low(0.9, 0.04, 0.02), low(1.9, -0.04, 0.01), low(3, 0)]), steps: [], loop: 1.3 },
  dropper_climbs: { ...FISTS, keys: inChest([rope(0, 0.15), rope(0.7, 0.04), rope(1.5, -0.15), rope(2.2, -0.04), rope(3, 0.15)]), steps: [], elbows: [0.6, -0.6, 0], loop: 0.62 },
  /** she stays folded for half of it (that's what the shadow is for), comes off with her arms wide, and lands on both feet with both knives */
  dropper_drop: {
    ...FISTS, elbows: [0.45, -0.8, 0.35],
    keys: inChest([
      folded(0), folded(0.42, -0.015), pair(0.56, [-0.5, 0.06, 0.24], [0.5, 0.06, 0.24], [0, 0, 34, 0], [0, 0.3, 0]), pair(0.8, [-0.34, 0.52, 0.34], [0.34, 0.52, 0.34], [0, 0, 6, 0], [0, 0.16, 0]), pair(0.9, [-0.22, 0.6, 0.36], [0.22, 0.6, 0.36], [0, 0, 4, 0], [0, 0.14, 0]),
      pair(1, [-0.18, -0.16, 0.5], [0.18, -0.16, 0.5], [0, 0, 42, 0], [0.02, 0.36, 0]), pair(1.4, [-0.16, -0.32, 0.34], [0.16, -0.32, 0.34], [0, 0, 52, 0], [0.02, 0.5, 0]), pair(2, [-0.18, -0.32, 0.4], [0.18, -0.32, 0.4], [0, 0, 48, 0], [0.02, 0.42, 0]), low(3, 0),
    ]),
    steps: [{ foot: 'L', from: 0.44, to: 0.985, at: [0.17, 0.12, 0.35], lift: 0.16, near: -1 }, { foot: 'R', from: 0.44, to: 0.99, at: [-0.17, -0.08, -0.35], lift: 0.2, near: -1 }],
  },
} satisfies Readonly<Record<string, Blow & { loop?: number }>>;

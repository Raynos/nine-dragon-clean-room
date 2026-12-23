// Lady Sung (rules: one/m9/sung.ts, who plays them: one/m9/body.ts). A card player: her back is straight, her left hand is behind it, and nothing hurries.
// Every stroke begins as the same picture: her sleeve goes up and the short sword stands on end over her shoulder, like a card held up. Up to 0.78 a lie and
// a true one do not differ by a finger, neither in the arm nor in the back nor in the feet: what tells them apart is where she looks, and that is not a clip's.
import type { Blow, BlowKey } from '../../hero/anim/blows';
import { facing, inChest, type At, type P3 } from './key';

/** A blade that leans back over her shoulder has gone up and over, and not round behind her: its direction is counted on past the upright */
const keys = (all: readonly At[]): BlowKey[] => inChest(all).map((k) => (Math.abs(k.blade[0]) > 90 && k.blade[1] > 45 ? { ...k, blade: [k.blade[0] - 180 * Math.sign(k.blade[0]), 180 - k.blade[1]] } : k));
const BEHIND: P3 = [0.05, -0.36, -0.15];
/** hand and blade as he sees them (left, up, ahead), whichever way her chest is turned */
const seen = (t: number, hand: P3, to: P3, trunk: At['trunk'], hips: P3, off: P3, roll = 90): At => ({ t, hand: facing(hand, trunk), to: facing(to, trunk), trunk, hips, off, roll });
const rest = (t: number, d = 0): At => ({ ...seen(t, [-0.26, -0.22 + d, 0.3], [0.16, 0.05 + d, 0.98], [-24, -16, -1, 0], [0, 0, 0], BEHIND), hips: [0, 0.035 + d * 0.5, 0], off: BEHIND });
/** the card goes up. A stroke that follows on another begins at 0.3, so it is all but there by then */
const LIFTS: At = { t: 0.3, hand: [-0.3, 0.3, 0.1], to: [-0.1, 0.98, -0.12], trunk: [-32, -20, -3, 0], hips: [-0.06, 0.03, -0.02], off: BEHIND };
const HIGH: At = { ...LIFTS, t: 0.5, hand: [-0.31, 0.37, 0.05], to: [-0.12, 0.94, -0.3], trunk: [-35, -23, -5, 0], hips: [-0.09, 0.03, -0.03] }, HELD: At = { ...HIGH, t: 0.78, hand: [-0.31, 0.38, 0.04], trunk: [-36, -24, -6, 0], hips: [-0.1, 0.035, -0.03] };
const steps: Blow['steps'] = [{ foot: 'R', from: 0.6, to: 0.94, at: [-0.12, 0.48, -0.05], lift: 0.05 }, { foot: 'L', from: 0.66, to: 1.45, at: [0.16, -0.26, 0.45], near: 0.34, drag: true }, { foot: 'R', from: 2.25, to: 2.6, at: 'home', lift: 0.05 }, { foot: 'L', from: 2.56, to: 2.97, at: 'home', lift: 0.04 }];

/** `through`: where the hand goes on to, and the blade with it. Then the sword comes home, and only then does she stand up straight */
const lands = (at: { hand: P3; to: P3; bend: number; low: number; roll: number }, through: { hand: P3; to: P3; turn: number }): Blow => ({
  keys: keys([
    rest(0), LIFTS, HIGH, HELD,
    seen(1, at.hand, at.to, [16, 14, at.bend, 0], [0.3, at.low, 0.01], [0.24, -0.3, -0.16], at.roll),
    seen(1.4, through.hand, through.to, [through.turn, through.turn * 0.9, at.bend * 1.05, 0], [0.31, at.low, 0.02], [0.26, -0.28, -0.2], at.roll),
    seen(1.9, through.hand, through.to, [through.turn, through.turn * 0.9, at.bend, 0], [0.3, at.low, 0.02], [0.24, -0.3, -0.2], at.roll),
    seen(2.5, [-0.1, -0.2, 0.36], [0.4, 0.05, 0.9], [-4, -2, at.bend * 0.4, 0], [0.1, at.low * 0.5, 0], [0.1, -0.35, -0.16]), rest(3),
  ]), steps, free: 'open',
});
/** there and back, and nothing else */
const holds = (a: At, b: Partial<At>, loop: number, on: Blow['steps'] = []): Blow & { loop: number } => ({ keys: keys([{ ...a, t: 0 }, { ...a, ...b, t: 1.5 }, { ...a, t: 3 }]), steps: on, loop, free: 'open' });

export const SUNG_CLIPS: Readonly<Record<string, Blow & { loop?: number }>> = {
  /** upright, the point a hand under his belt, her left hand where the other cards are */
  sung_rest: { keys: keys([rest(0), rest(1.5, -0.012), rest(3)]), steps: [], loop: 3.6, free: 'open' },
  /** the blade starts down, stops short of his, and is up again beside her ear: she never leaned into it */
  sung_lie: {
    keys: keys([
      rest(0), LIFTS, HIGH, HELD, { t: 0.92, hand: [-0.22, 0.24, 0.34], to: [0, 0.42, 0.9], trunk: [-16, -10, 2, 0], hips: [0.03, 0.05, 0], off: BEHIND },
      { t: 1.05, hand: [-0.29, 0.31, 0.16], to: [-0.08, 0.97, 0.1], trunk: [-29, -19, -2, 0], hips: [-0.04, 0.035, -0.02], off: BEHIND }, { ...HIGH, t: 1.4 }, { ...HIGH, t: 1.8 }, rest(3),
    ]), steps: [], free: 'open',
  },
  /** level, at the height of his collar, and out past his shoulder */
  sung_head: lands({ hand: [-0.1, 0.1, 0.6], to: [0.04, 0.06, 1], bend: 6, low: 0.1, roll: 0 }, { hand: [0.3, 0.12, 0.44], to: [0.95, 0.1, 0.3], turn: 27 }),
  /** down across his arm to her left hip */
  sung_arm: lands({ hand: [-0.09, -0.06, 0.6], to: [0.05, 0.02, 1], bend: 13, low: 0.16, roll: 45 }, { hand: [0.28, -0.26, 0.42], to: [0.85, -0.35, 0.4], turn: 25 }),
  /** she sinks for it, her back as straight as before, and the blade goes flat past his knees */
  sung_leg: lands({ hand: [-0.1, -0.34, 0.56], to: [0.04, -0.28, 0.96], bend: 25, low: 0.33, roll: 10 }, { hand: [0.3, -0.36, 0.42], to: [0.95, -0.2, 0.3], turn: 26 }),

  /** turned aside: her sword arm is flung down and out behind her, her left hand has come out from behind her back to catch her, she stands on her heels, and all of her front is his */
  sung_open: holds({ t: 0, hand: [-0.52, -0.3, -0.2], to: [-0.72, -0.62, -0.32], trunk: [-16, -12, -24, 12], hips: [-0.12, 0.15, -0.12], off: [0.52, 0.14, 0.16] }, { hand: [-0.5, -0.33, -0.16], trunk: [-14, -10, -19, 9], hips: [-0.1, 0.16, -0.11], off: [0.5, 0.06, 0.18] }, 1.4, [{ foot: 'R', from: 0, to: 0.02, at: [-0.16, -0.26, -0.5], lift: 0 }]),
  /** the same, and a lie: the sword is held out wide for him to see, but her back is straight, and her left hand is where it always is. Nothing has hurried her */
  sung_baits: holds({ t: 0, hand: [-0.58, 0.02, 0.06], to: [-0.95, 0.2, 0.1], trunk: [-6, -4, 0, 0], hips: [0, 0.03, 0], off: BEHIND }, { hand: [-0.58, 0, 0.07], trunk: [-6, -4, 1, 0], hips: [0, 0.035, 0] }, 2.6),
  /** she looks out for his lie: the blade on end before her, and it does not move */
  sung_watches: holds({ t: 0, hand: [-0.1, 0.02, 0.36], to: [-0.02, 0.99, 0.1], trunk: [-20, -12, 2, 0], hips: [-0.02, 0.09, 0], off: BEHIND }, { hand: [-0.1, 0.012, 0.36], trunk: [-20, -12, 3, 0], hips: [-0.02, 0.095, 0] }, 2.4),
  /** she has gone for a blow that is not there: across to her left with all of it, her right side bare */
  sung_fooled: holds({ t: 0, hand: [0.24, 0.24, 0.3], to: [0.45, 0.85, 0.15], trunk: [36, 28, 6, -5], hips: [0.02, 0.13, 0.1], off: [0.32, -0.12, 0.08] }, { hand: [0.26, 0.23, 0.3], trunk: [40, 30, 8, -6] }, 1.2),
  /** the point of her sword at the floor and her chest to him: the first blow is his */
  sung_offers: holds({ t: 0, hand: [-0.36, -0.46, 0.08], to: [-0.3, -0.92, 0.2], trunk: [-4, -2, -3, 0], hips: [0, 0.02, 0], off: BEHIND }, { hand: [-0.36, -0.45, 0.09], trunk: [-4, -2, -1, 0] }, 3.8),
  /** he has touched her, and she pays: two fingers put her glasses straight, and she nods to it. From 0 to 3, once */
  sung_pays: {
    keys: keys([
      rest(0), { t: 0.5, hand: [-0.34, -0.42, 0.12], to: [-0.25, -0.9, 0.3], trunk: [-14, -8, 2, 0], hips: [-0.03, 0.05, 0], off: [0.14, 0.05, 0.24] },
      { t: 1, hand: [-0.35, -0.44, 0.1], to: [-0.28, -0.92, 0.25], trunk: [-12, -7, 1, 0], hips: [-0.04, 0.05, 0], off: [0.055, 0.185, 0.185] }, { t: 1.5, hand: [-0.35, -0.44, 0.1], to: [-0.28, -0.92, 0.25], trunk: [-12, -7, 2, 0], hips: [-0.04, 0.05, 0], off: [0.05, 0.195, 0.18] },
      { t: 2, hand: [-0.35, -0.44, 0.1], to: [-0.28, -0.92, 0.25], trunk: [-14, -8, 17, 0], hips: [-0.02, 0.06, 0], off: [0.2, -0.16, 0.2] }, { t: 2.4, hand: [-0.33, -0.38, 0.16], to: [-0.15, -0.6, 0.75], trunk: [-18, -11, 8, 0], hips: [-0.01, 0.05, 0], off: [0.16, -0.32, 0] }, rest(3),
    ]), steps: [], free: 'sword',
  },
  /** over a table, 0 to 3: her left hand goes down on it, the sword stays out of the way behind her, and she comes down with her knees */
  sung_hop: {
    keys: keys([
      { t: 0, hand: [-0.3, -0.26, 0.2], to: [-0.3, -0.2, 0.9], trunk: [-10, -6, 18, 0], hips: [0.04, 0.16, 0], off: [0.24, -0.3, 0.26] }, { t: 0.7, hand: [-0.42, -0.02, 0.02], to: [-0.6, 0.5, -0.6], trunk: [6, 6, 26, -8], hips: [0.06, 0.05, 0.02], off: [0.24, -0.46, 0.26] },
      { t: 1.6, hand: [-0.46, 0.08, 0], to: [-0.7, 0.6, -0.4], trunk: [10, 8, 22, -10], hips: [0.05, 0.05, 0.03], off: [0.28, -0.48, 0.12] }, { t: 2.4, hand: [-0.4, -0.1, 0.16], to: [-0.4, 0.2, 0.8], trunk: [-6, -4, 14, 0], hips: [0, 0.1, 0], off: [0.34, -0.26, 0.06] }, { ...rest(3), trunk: [-20, -14, 10, 0], hips: [0, 0.14, 0] },
    ]), steps: [], free: 'open',
  },
  /** her sword meets his, close, the blade on end between them: a hand's breadth is enough for her */
  sung_catch: holds({ t: 0, hand: [0, -0.02, 0.36], to: [0.12, 0.98, 0.16], trunk: [-10, -6, -3, 0], hips: [-0.04, 0.07, 0], off: BEHIND }, { hand: [0.01, -0.03, 0.33], trunk: [-11, -6, -5, 0], hips: [-0.06, 0.08, 0] }, 0.6),
};

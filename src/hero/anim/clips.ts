// Keyed one-shot moves: the sword chain, the hook, draw and sheathe. A key is
// a few numbers (trunk turn, where the hand is in chest space, where the blade
// points); the solver does the rest. Keys are laid over whatever the body is
// doing, so a slash on the run keeps the legs running.
import { Vector3 } from 'three/webgpu';
import { Pose, type Solver } from './pose';
import type { FallWay, HeroActionName } from '../state';
import { clamp, ss } from '../rng';

/** Timing of each move, seconds: the wind-up ends, the strike lands, the next move may start, the move ends. */
export const ACTIONS: Record<HeroActionName, { windup: number; strike: number; cancel: number; dur: number }> = {
  slash1: { windup: 0.17, strike: 0.27, cancel: 0.4, dur: 0.66 },
  slash2: { windup: 0.17, strike: 0.28, cancel: 0.42, dur: 0.7 },
  slash3: { windup: 0.32, strike: 0.44, cancel: 0.7, dur: 1.0 },
  hookFire: { windup: 0.06, strike: 0.12, cancel: 0.12, dur: 0.34 },
  hookPull: { windup: 0.1, strike: 0.24, cancel: 0.3, dur: 0.5 },
  draw: { windup: 0.12, strike: 0.2, cancel: 0.24, dur: 0.34 },
  sheathe: { windup: 0.2, strike: 0.3, cancel: 0.34, dur: 0.46 },
  hit: { windup: 0.04, strike: 0.08, cancel: 0.18, dur: 0.32 },
  cough: { windup: 0.3, strike: 0.45, cancel: 1.2, dur: 1.9 },
  halt: { windup: 0.4, strike: 0.5, cancel: 1.2, dur: 1.7 },
  pointUp: { windup: 0.4, strike: 0.65, cancel: 2.2, dur: 2.6 },
  beckon: { windup: 0.25, strike: 0.5, cancel: 1.1, dur: 1.5 },
  pat: { windup: 0.3, strike: 0.45, cancel: 0.9, dur: 1.3 },
  nod: { windup: 0.15, strike: 0.3, cancel: 0.5, dur: 0.7 },
  shift: { windup: 0.6, strike: 0.9, cancel: 1.6, dur: 2.4 },
  tilt: { windup: 0.4, strike: 0.6, cancel: 1.4, dur: 2.0 },
  wring: { windup: 0.5, strike: 0.7, cancel: 2.4, dur: 3.2 },
  sigh: { windup: 0.7, strike: 1.0, cancel: 1.8, dur: 2.6 },
  shrug: { windup: 0.22, strike: 0.36, cancel: 0.8, dur: 1.2 },
  bounce: { windup: 0.12, strike: 0.22, cancel: 0.6, dur: 0.9 },
  hilt: { windup: 0.5, strike: 0.7, cancel: 2.6, dur: 3.4 },
  lean: { windup: 0.5, strike: 0.8, cancel: 1.6, dur: 2.4 },
  // a foe's blows: not seconds (state.ts)
  chop: { windup: 1, strike: 1.1, cancel: 2, dur: 2 },
  aim: { windup: 1, strike: 1.04, cancel: 2, dur: 2 },
  club: { windup: 1, strike: 1.1, cancel: 2, dur: 2 },
  shove: { windup: 1, strike: 1.08, cancel: 2, dur: 2 },
  whistle: { windup: 1, strike: 1.1, cancel: 2, dur: 2 },
  haymaker: { windup: 1, strike: 1.1, cancel: 2, dur: 2 },
  backhand: { windup: 1, strike: 1.1, cancel: 2, dur: 2 },
  slam: { windup: 1, strike: 1.12, cancel: 2, dur: 2 },
  sweep: { windup: 1, strike: 1.1, cancel: 2, dur: 2 },
  thrust: { windup: 1, strike: 1.06, cancel: 2, dur: 2 },
  plunge: { windup: 1, strike: 1.1, cancel: 2, dur: 2 },
  cast: { windup: 1, strike: 1.05, cancel: 2, dur: 2 },
  cleave: { windup: 1, strike: 1.1, cancel: 2, dur: 2 },
  claw: { windup: 1, strike: 1.1, cancel: 2, dur: 2 },
  stagger: { windup: 0.12, strike: 0.2, cancel: 1, dur: 1 },
  broken: { windup: 0.03, strike: 0.04, cancel: 1, dur: 1 },
  parry: { windup: 0.03, strike: 0.05, cancel: 0.2, dur: 0.42 },
  counter: { windup: 0.06, strike: 0.13, cancel: 0.34, dur: 0.54 },
  finish1: { windup: 0.12, strike: 0.22, cancel: 1.3, dur: 1.3 },
  finish2: { windup: 0.18, strike: 0.3, cancel: 1.2, dur: 1.2 },
  finished1: { windup: 0.22, strike: 0.24, cancel: 1.3, dur: 1.3 },
  finished2: { windup: 0.3, strike: 0.34, cancel: 1.2, dur: 1.2 },
};
/** Which finisher is done to whom: both bodies ask with the same number (the foe's) and get the two halves of one, and the way he falls after it. */
export function finisherOf(n: number): { hero: 'finish1' | 'finish2'; foe: 'finished1' | 'finished2'; way: FallWay } {
  return n % 2 ? { hero: 'finish2', foe: 'finished2', way: 'right' } : { hero: 'finish1', foe: 'finished1', way: 'knee' };
}
/**
 * A set piece's clock from the fight's: its blow lands (the clip's `strike`) when the move's does (`wind`), and its last
 * pose is reached as the move ends. For both bodies of a finisher, with the hero's clip's name.
 */
export function setPiece(name: HeroActionName, t: number, wind: number, end: number): number {
  const c = ACTIONS[name];
  return t < wind ? (Math.max(0, t) / wind) * c.strike : c.strike + Math.min(1, (t - wind) / Math.max(0.01, end - wind)) * (c.dur - c.strike - 0.03);
}
/** how long a foe's clip takes to come in and to go out, in its own time: they begin from the carry and end in it */
const FOE_FADE: Partial<Record<HeroActionName, [number, number]>> = { claw: [0.1, 0.25], chop: [0.1, 0.25], aim: [0.12, 0.3], club: [0.1, 0.25], shove: [0.1, 0.25], stagger: [0.06, 0.3], broken: [0.012, 0.08], parry: [0.03, 0.14], counter: [0, 0.2], finish1: [0.05, 0.3], finish2: [0.05, 0.3], finished1: [0.04, 0.02], finished2: [0.04, 0.02], whistle: [0.1, 0.3], haymaker: [0.1, 0.2], backhand: [0.08, 0.3], slam: [0.1, 0.3], sweep: [0.1, 0.25], thrust: [0.1, 0.25], plunge: [0.1, 0.3], cast: [0.1, 0.3], cleave: [0.1, 0.25] };

type V3 = [number, number, number];
interface Key {
  t: number;
  /** Ease into this key: 1 linear, above 1 starts slow (a wind-up settling), below 1 starts fast (a strike). */
  e?: number;
  /** Pelvis: forward, down and side shift in metres; pitch, yaw, roll in radians. Added to the body's own. */
  hips?: [number, number, number, number, number, number];
  /** Chest against the pelvis: pitch, yaw, roll (shared with the spine). */
  chest?: V3;
  head?: V3;
  /** Right hand on the sword: place in chest space, blade direction, edge direction. */
  R?: { at: V3; blade: V3; edge: V3; /** 0..1: how far the blade takes the line to the target instead (a gun) */ aimed?: number; /** and tipped up from it by this (rad): the kick */ kick?: number } | ({ arm: [number, number, number, number] } & Hand);
  L?: { at: V3; curl?: number } | ({ arm: [number, number, number, number] } & Hand) | { reach: number; curl?: number };
  /** Both hands on the grip; or, a number, the left hand this far up the blade from the right (m): a long gun's barrel. */
  twoHand?: boolean | number;
}

/** A hand's own shape in a key: the fist, the thumb, the fan, and what each finger adds to the fist, index to little. */
interface Hand { curl?: number; spread?: number; thumb?: number; shape?: [number, number, number, number] }
function setHand(h: Pose['handR'], k: Hand) {
  if (k.curl !== undefined) h.curl = k.curl;
  if (k.spread !== undefined) h.spread = k.spread;
  if (k.thumb !== undefined) h.thumb = k.thumb;
  if (k.shape) for (let i = 0; i < 4; i++) h.shape[i] = k.shape[i];
}

export interface ActionCtx { /** Unit direction to the hook's anchor, person space. */ aim: Vector3; armed: boolean; /** the right hand is full: what a move gives the right arm alone, the left does, mirrored */ left?: boolean }

const _p = new Vector3(), _b = new Vector3(), _e = new Vector3(), _pole = new Vector3();

function setKey(k: Key, base: Pose, p: Pose, S: Solver, c: ActionCtx) {
  p.copy(base);
  const left = !!c.left && !!k.R && 'arm' in k.R && !k.L, my = left ? -1 : 1;
  if (k.hips) {
    p.hips.z += k.hips[0]; p.hips.y -= k.hips[1]; p.hips.x += k.hips[2];
    p.hipsRot.x += k.hips[3]; p.hipsRot.y += k.hips[4]; p.hipsRot.z += k.hips[5];
  }
  if (k.chest) {
    p.spine.set(base.spine.x * 0.4 + k.chest[0] * 0.4, k.chest[1] * 0.4 * my, k.chest[2] * 0.4 * my);
    p.chest.set(base.chest.x * 0.4 + k.chest[0] * 0.6, k.chest[1] * 0.6 * my, k.chest[2] * 0.6 * my);
  }
  if (k.head) { p.neck.set(k.head[0] * 0.4, k.head[1] * 0.4 * my, k.head[2] * 0.4 * my); p.head.set(k.head[0] * 0.6, k.head[1] * 0.6 * my, k.head[2] * 0.6 * my); }
  S.trunk(p);
  if (k.R) {
    if ('arm' in k.R) { S.arm(p, left ? 'L' : 'R', ...k.R.arm); setHand(left ? p.handL : p.handR, k.R); }
    else {
      S.fromChest(...k.R.at, _p); S.dirFromChest(_b.set(...k.R.blade)); S.dirFromChest(_e.set(...k.R.edge));
      if (k.R.aimed) { _b.lerp(_pole.copy(c.aim).setY(c.aim.y + (k.R.kick ?? 0)).normalize(), k.R.aimed).normalize(); _e.addScaledVector(_b, -_b.dot(_e)).normalize(); }
      S.grip(p, 'R', _p, _b, _e);
      p.handR.pole.copy(S.dirFromChest(_pole.set(-0.55, -0.55, -0.6)));
      p.handR.curl = 1; p.handR.thumb = 0.9;
    }
  }
  if (k.L) {
    if ('arm' in k.L) { S.arm(p, 'L', ...k.L.arm); setHand(p.handL, k.L); }
    else if ('reach' in k.L) {
      // along the hook's line, from the shoulder
      const sh = S.wp[S.rig.id.armL];
      p.handL.pos.copy(sh).addScaledVector(c.aim, (S.upper + S.fore) * k.L.reach);
      p.handL.pole.set(0.5, -0.7, -0.3);
      p.handL.rotW = 0;
    } else {
      S.fromChest(...k.L.at, p.handL.pos);
      p.handL.pole.copy(S.dirFromChest(_pole.set(0.55, -0.55, -0.6)));
      p.handL.rotW = 0;
    }
    if (k.L.curl !== undefined) p.handL.curl = k.L.curl;
  }
  if (k.twoHand) {
    // the left hand takes the grip just under the right; or the barrel well up from it, from underneath
    if (k.twoHand === true) { p.handL.pos.copy(p.handR.pos).addScaledVector(_b, -0.075); p.handL.rotW = 0; }
    else S.hold(p, 'L', _p.copy(p.handR.pos).addScaledVector(_b, (k.twoHand * S.rig.m.H) / 1.75), _b, S.dirFromChest(_e.set(0.5, -0.8, 0.2).normalize()));
    p.handL.pole.copy(S.dirFromChest(_pole.set(0.6, -0.6, k.twoHand === true ? -0.4 : -0.2)));
    p.handL.curl = 1; p.handL.thumb = 0.9;
  }
}

const SLASH1: Key[] = [
  { t: 0, R: { at: [-0.24, -0.04, 0.26], blade: [0.1, 0.55, 0.8], edge: [0, -0.8, 0.55] }, L: { arm: [0.1, 0.2, 0.5, 0.2] } },
  // wind up: blade back over the right shoulder, weight on the back foot
  { t: 0.17, e: 1.6, hips: [-0.06, 0.03, -0.03, -0.04, -0.3, 0], chest: [-0.1, -0.6, -0.08], head: [0.05, 0.5, 0], R: { at: [-0.36, 0.4, -0.1], blade: [-0.25, 0.55, -0.8], edge: [0.2, 0.8, 0.5] }, L: { arm: [0.7, 0.25, 0.9, 0.5], curl: 0.5 } },
  // strike: down across the body to the left hip
  { t: 0.27, e: 0.55, hips: [0.14, 0.1, 0.03, 0.14, 0.34, 0], chest: [0.3, 0.7, 0.1], head: [-0.1, -0.45, 0], R: { at: [0.24, -0.16, 0.36], blade: [0.62, -0.38, 0.7], edge: [0.5, -0.6, -0.6] }, L: { arm: [-0.6, 0.5, 0.5, 0], curl: 0.6 } },
  { t: 0.38, e: 0.8, hips: [0.15, 0.11, 0.04, 0.15, 0.4, 0], chest: [0.32, 0.82, 0.1], head: [-0.1, -0.5, 0], R: { at: [0.33, -0.2, 0.2], blade: [0.86, -0.34, 0.36], edge: [0.3, -0.5, -0.8] }, L: { arm: [-0.7, 0.55, 0.45, 0], curl: 0.6 } },
  { t: 0.66, e: 1.4, R: { at: [-0.24, -0.04, 0.26], blade: [0.1, 0.55, 0.8], edge: [0, -0.8, 0.55] }, L: { arm: [0.1, 0.2, 0.5, 0.2] } },
];
const SLASH2: Key[] = [
  { t: 0, hips: [0.1, 0.08, 0.03, 0.1, 0.3, 0], chest: [0.25, 0.7, 0.08], R: { at: [0.3, -0.18, 0.24], blade: [0.8, -0.3, 0.45], edge: [0.3, -0.5, -0.8] }, L: { arm: [-0.6, 0.5, 0.5, 0] } },
  // wind up: coil further left, blade back past the left shoulder
  { t: 0.17, e: 1.6, hips: [0.02, 0.05, 0.05, 0.02, 0.45, 0], chest: [0.08, 0.95, -0.05], head: [0, -0.7, 0], R: { at: [0.26, 0.22, 0.02], blade: [0.72, 0.3, -0.62], edge: [-0.6, 0, -0.8] }, L: { arm: [-0.3, 0.7, 0.9, -0.3], curl: 0.5 } },
  // strike: level, left to right, arm opening out
  { t: 0.28, e: 0.55, hips: [0.16, 0.09, -0.04, 0.1, -0.35, 0], chest: [0.12, -0.75, 0.04], head: [0, 0.5, 0], R: { at: [-0.5, 0.14, 0.3], blade: [-0.72, 0.04, 0.7], edge: [-0.7, 0, -0.7] }, L: { arm: [0.5, 0.35, 1.2, 0.6], curl: 0.6 } },
  { t: 0.4, e: 0.8, hips: [0.17, 0.1, -0.05, 0.1, -0.42, 0], chest: [0.1, -0.9, 0.04], head: [0, 0.6, 0], R: { at: [-0.6, 0.12, 0.04], blade: [-0.96, 0.02, -0.2], edge: [0.2, 0, -1] }, L: { arm: [0.55, 0.35, 1.25, 0.6], curl: 0.6 } },
  { t: 0.7, e: 1.4, R: { at: [-0.24, -0.04, 0.26], blade: [0.1, 0.55, 0.8], edge: [0, -0.8, 0.55] }, L: { arm: [0.1, 0.2, 0.5, 0.2] } },
];
const SLASH3: Key[] = [
  { t: 0, hips: [0.1, 0.08, -0.03, 0.08, -0.3, 0], chest: [0.1, -0.6, 0], R: { at: [-0.5, 0.1, 0.1], blade: [-0.9, 0.05, 0], edge: [0, 0, -1] }, L: { arm: [0.5, 0.35, 1.2, 0.6] } },
  // wind up: both hands lift the blade overhead, the body rises and arches; held long enough to read
  { t: 0.2, e: 1.3, hips: [-0.05, -0.03, 0, -0.14, 0, 0], chest: [-0.24, 0, 0], head: [0.12, 0, 0], R: { at: [-0.06, 0.6, 0.0], blade: [0, 0.5, -0.86], edge: [0, 0.86, 0.5] }, twoHand: true },
  { t: 0.32, e: 1, hips: [-0.07, -0.04, 0, -0.18, 0, 0], chest: [-0.3, 0, 0], head: [0.14, 0, 0], R: { at: [-0.06, 0.64, -0.06], blade: [0, 0.36, -0.93], edge: [0, 0.93, 0.36] }, twoHand: true },
  // strike: straight down, the whole body drops behind it
  { t: 0.44, e: 0.5, hips: [0.2, 0.2, 0.03, 0.26, 0.16, 0], chest: [0.46, 0.14, 0], head: [-0.26, -0.1, 0], R: { at: [-0.04, -0.14, 0.5], blade: [0, -0.3, 0.95], edge: [0, -0.95, -0.3] }, twoHand: true },
  { t: 0.62, e: 0.8, hips: [0.21, 0.22, 0.03, 0.28, 0.18, 0], chest: [0.48, 0.16, 0], head: [-0.26, -0.1, 0], R: { at: [-0.04, -0.2, 0.48], blade: [0, -0.42, 0.9], edge: [0, -0.9, -0.42] }, twoHand: true },
  { t: 1.0, e: 1.5, R: { at: [-0.24, -0.04, 0.26], blade: [0.1, 0.55, 0.8], edge: [0, -0.8, 0.55] }, L: { arm: [0.1, 0.2, 0.5, 0.2] } },
];
const HOOK_FIRE: Key[] = [
  { t: 0, L: { arm: [0.2, 0.15, 0.6, 0.2], curl: 0.6 } },
  { t: 0.06, e: 1.2, chest: [0, 0.35, 0], L: { at: [0.26, 0.12, 0.02], curl: 0.9 } },
  { t: 0.12, e: 0.5, chest: [0, -0.3, 0], L: { reach: 0.97, curl: 0.05 } },
  { t: 0.24, chest: [0, -0.3, 0], L: { reach: 0.97, curl: 0.05 } },
  { t: 0.34, e: 1.3, L: { reach: 0.8, curl: 0.3 } },
];
const HOOK_PULL: Key[] = [
  { t: 0, L: { reach: 0.95, curl: 0.1 } },
  { t: 0.1, e: 1.3, hips: [0.06, 0.03, 0, 0.1, -0.15, 0], chest: [0.15, -0.3, 0], L: { reach: 0.99, curl: 1 } },
  { t: 0.24, e: 0.5, hips: [-0.1, 0.1, 0, -0.12, 0.4, 0], chest: [-0.15, 0.7, 0], L: { at: [0.2, -0.1, 0.05], curl: 1 } },
  { t: 0.5, e: 1.3, L: { arm: [0.1, 0.15, 0.4, 0.2], curl: 0.5 } },
];
const DRAW: Key[] = [
  { t: 0, R: { arm: [0.1, 0.15, 0.5, 0.3] } },
  { t: 0.12, e: 1.2, chest: [0.05, -0.2, 0], R: { at: [-0.3, -0.3, 0.14], blade: [-0.1, -0.86, -0.5], edge: [-1, 0, 0] } },
  { t: 0.2, e: 0.6, chest: [0, 0.2, 0], R: { at: [-0.34, 0.1, 0.34], blade: [0.1, -0.3, 0.95], edge: [0, -0.95, -0.3] } },
  { t: 0.34, e: 1.2, R: { at: [-0.24, -0.04, 0.26], blade: [0.1, 0.55, 0.8], edge: [0, -0.8, 0.55] } },
];
const HIT: Key[] = [
  { t: 0 }, { t: 0.08, e: 0.5, hips: [-0.08, 0.06, 0, -0.12, 0, 0.05], chest: [-0.25, 0.2, 0.1], head: [-0.2, 0.2, 0.1] }, { t: 0.32, e: 1.4 },
];
// ---- acting. Arms are [forward, out, elbow, twist in], radians.
const COUGH: Key[] = [
  { t: 0 },
  { t: 0.3, e: 1.2, chest: [0.2, 0.08, 0], head: [0.22, 0, 0], R: { arm: [1.0, 0.02, 2.3, 1.0], curl: 0.85, thumb: 0.75, shape: [-0.12, 0, 0.04, 0.08] } },
  { t: 0.45, e: 0.5, hips: [0, 0.02, 0, 0.06, 0, 0], chest: [0.4, 0.1, 0], head: [0.34, 0, 0], R: { arm: [1.05, 0.02, 2.35, 1.0], curl: 0.9, thumb: 0.75, shape: [-0.12, 0, 0.04, 0.08] } },
  { t: 0.62, chest: [0.24, 0.08, 0], head: [0.24, 0, 0], R: { arm: [1.0, 0.02, 2.3, 1.0], curl: 0.9, thumb: 0.75, shape: [-0.12, 0, 0.04, 0.08] } },
  { t: 0.78, e: 0.5, hips: [0, 0.02, 0, 0.05, 0, 0], chest: [0.38, 0.1, 0], head: [0.32, 0, 0], R: { arm: [1.05, 0.02, 2.35, 1.0], curl: 0.9, thumb: 0.75, shape: [-0.12, 0, 0.04, 0.08] } },
  { t: 1.2, e: 1.2, chest: [0.16, 0.05, 0], head: [0.12, 0, 0], R: { arm: [0.9, 0.05, 2.1, 0.9], curl: 0.7, thumb: 0.75, shape: [-0.12, 0, 0.04, 0.08] } },
  { t: 1.9, e: 1.3 },
];
const HALT: Key[] = [
  { t: 0 },
  { t: 0.4, e: 1.1, chest: [0.04, -0.1, 0], R: { arm: [1.05, 0.22, 1.45, 0.25], curl: 0.05, spread: 0.08, thumb: 0.12, shape: [0, 0, 0.03, 0.09] } },
  { t: 0.6, e: 0.7, chest: [0.06, -0.12, 0], R: { arm: [1.15, 0.24, 1.3, 0.25], curl: 0.02, spread: 0.08, thumb: 0.12, shape: [0, 0, 0.03, 0.09] } },
  { t: 1.2, chest: [0.05, -0.1, 0], R: { arm: [1.1, 0.24, 1.36, 0.25], curl: 0.05, spread: 0.08, thumb: 0.12, shape: [0, 0, 0.03, 0.09] } },
  { t: 1.7, e: 1.3 },
];
// "Up there": what he means is behind him, so the hand goes back over the shoulder and the head follows it; then
// the hand comes forward, palm out, and the head says no.
const POINT_UP: Key[] = [
  { t: 0 },
  { t: 0.4, e: 1.1, chest: [-0.03, 0.25, 0], L: { arm: [1.1, 0.5, 2.1, -0.3], curl: 0.95, thumb: 0, shape: [0.05, 0.05, 0.05, 0.05] } },
  { t: 0.65, e: 0.7, chest: [-0.06, 0.38, 0], L: { arm: [1.45, 0.6, 2.25, -0.3], curl: 0.95, thumb: 0, shape: [0.05, 0.05, 0.05, 0.05] } },
  { t: 1.1, chest: [-0.05, 0.32, 0], L: { arm: [1.35, 0.6, 2.15, -0.3], curl: 0.95, thumb: 0, shape: [0.05, 0.05, 0.05, 0.05] } },
  { t: 1.45, e: 1.0, chest: [0.04, 0, 0], head: [0.05, 0.2, 0], L: { arm: [0.9, 0.3, 1.5, 0.2], curl: 0.15, spread: 0.2, thumb: 0.35, shape: [-0.08, 0, 0.12, 0.26] } },
  { t: 1.7, chest: [0.04, 0, 0], head: [0.05, -0.2, 0], L: { arm: [0.9, 0.3, 1.5, 0.2], curl: 0.15, spread: 0.2, thumb: 0.35, shape: [-0.08, 0, 0.12, 0.26] } },
  { t: 1.95, chest: [0.04, 0, 0], head: [0.05, 0.15, 0], L: { arm: [0.8, 0.3, 1.4, 0.2], curl: 0.2, spread: 0.2, thumb: 0.35, shape: [-0.08, 0, 0.12, 0.26] } },
  { t: 2.2, chest: [0.03, 0, 0], head: [0.05, -0.1, 0], L: { arm: [0.7, 0.25, 1.2, 0.2], curl: 0.25, spread: 0.2, thumb: 0.35, shape: [-0.08, 0, 0.12, 0.26] } },
  { t: 2.6, e: 1.3 },
];
const BECKON: Key[] = [
  { t: 0 },
  { t: 0.25, e: 1.1, chest: [0, 0.2, 0], R: { arm: [1.15, 0.45, 1.1, 0.2], curl: 0.12, spread: 0.1, thumb: 0.3, shape: [-0.1, 0, 0.08, 0.16] } },
  { t: 0.5, e: 0.6, chest: [0, 0.25, 0], R: { arm: [1.25, 0.4, 2.0, 0.4], curl: 0.7, thumb: 0.25, shape: [0.22, 0.08, -0.1, -0.3] } },
  { t: 0.75, chest: [0, 0.2, 0], R: { arm: [1.15, 0.45, 1.1, 0.2], curl: 0.12, spread: 0.1, thumb: 0.3, shape: [-0.1, 0, 0.08, 0.16] } },
  { t: 1.0, e: 0.6, chest: [0, 0.25, 0], R: { arm: [1.25, 0.4, 2.0, 0.4], curl: 0.7, thumb: 0.25, shape: [0.22, 0.08, -0.1, -0.3] } },
  { t: 1.5, e: 1.3 },
];
const PAT: Key[] = [
  { t: 0 },
  { t: 0.3, e: 1.1, chest: [0.04, -0.1, 0], L: { arm: [1.0, 0.2, 0.9, 0.2], curl: 0.15, spread: 0.05, thumb: 0.5, shape: [0, 0.03, 0.08, 0.16] } },
  { t: 0.45, e: 0.6, chest: [0.06, -0.14, 0], L: { arm: [1.05, 0.22, 0.55, 0.2], curl: 0.1, spread: 0.05, thumb: 0.5, shape: [0, 0.03, 0.08, 0.16] } },
  { t: 0.65, chest: [0.04, -0.1, 0], L: { arm: [1.0, 0.2, 0.85, 0.2], curl: 0.15, spread: 0.05, thumb: 0.5, shape: [0, 0.03, 0.08, 0.16] } },
  { t: 0.85, e: 0.6, chest: [0.06, -0.14, 0], L: { arm: [1.05, 0.22, 0.55, 0.2], curl: 0.1, spread: 0.05, thumb: 0.5, shape: [0, 0.03, 0.08, 0.16] } },
  { t: 1.3, e: 1.3 },
];
const NOD: Key[] = [{ t: 0 }, { t: 0.2, e: 0.8, head: [0.26, 0, 0] }, { t: 0.4, head: [-0.04, 0, 0] }, { t: 0.7, e: 1.2 }];
// ---- listening. Nobody who hears another speak stands like a post: these are small, slow, and end where they began.
const SHIFT: Key[] = [
  { t: 0 },
  { t: 0.9, e: 1.2, hips: [0, 0.012, 0.085, 0, -0.07, 0.075], chest: [0.02, 0.05, -0.06], head: [0, -0.04, 0.03] },
  { t: 1.6, hips: [0, 0.012, 0.08, 0, -0.06, 0.07], chest: [0.02, 0.04, -0.05], head: [0, -0.03, 0.03] },
  { t: 2.4, e: 1.3 },
];
const TILT: Key[] = [
  { t: 0 },
  { t: 0.6, e: 1.1, chest: [0.03, 0, 0.03], head: [0.03, 0.06, 0.2] },
  { t: 1.4, chest: [0.03, 0, 0.03], head: [0.04, 0.05, 0.18] },
  { t: 2.0, e: 1.3 },
];
// both hands meet over the chest and work at each other: worry, in an old man
const WRING: Key[] = [
  { t: 0 },
  { t: 0.7, e: 1.1, chest: [0.08, 0, 0], head: [0.1, 0, 0], R: { arm: [0.72, 0.02, 2.05, 0.92], curl: 0.55, thumb: 0.8, shape: [0.12, 0.04, -0.04, -0.1] }, L: { arm: [0.7, 0.02, 2.0, 0.88], curl: 0.6, thumb: 0.55, shape: [-0.14, -0.04, 0.08, 0.2] } },
  { t: 1.2, chest: [0.09, 0.03, 0], head: [0.11, 0, 0], R: { arm: [0.76, 0.02, 2.12, 0.98], curl: 0.7, thumb: 0.8, shape: [0.12, 0.04, -0.04, -0.1] }, L: { arm: [0.68, 0.02, 1.94, 0.82], curl: 0.5, thumb: 0.55, shape: [-0.14, -0.04, 0.08, 0.2] } },
  { t: 1.7, chest: [0.08, -0.03, 0], head: [0.1, 0, 0], R: { arm: [0.7, 0.02, 2.0, 0.85], curl: 0.5, thumb: 0.8, shape: [0.12, 0.04, -0.04, -0.1] }, L: { arm: [0.74, 0.02, 2.08, 0.96], curl: 0.7, thumb: 0.55, shape: [-0.14, -0.04, 0.08, 0.2] } },
  { t: 2.4, chest: [0.09, 0.02, 0], head: [0.12, 0, 0], R: { arm: [0.75, 0.02, 2.1, 0.97], curl: 0.65, thumb: 0.8, shape: [0.12, 0.04, -0.04, -0.1] }, L: { arm: [0.69, 0.02, 1.96, 0.84], curl: 0.55, thumb: 0.55, shape: [-0.14, -0.04, 0.08, 0.2] } },
  { t: 3.2, e: 1.3 },
];
const SIGH: Key[] = [
  { t: 0 },
  { t: 0.7, e: 1.2, hips: [0, -0.012, 0, -0.02, 0, 0], chest: [-0.07, 0, 0], head: [-0.06, 0, 0] },
  { t: 1.3, e: 0.8, hips: [0, 0.02, 0, 0.03, 0, 0], chest: [0.14, 0, 0], head: [0.2, 0.05, 0] },
  { t: 1.9, hips: [0, 0.018, 0, 0.03, 0, 0], chest: [0.13, 0, 0], head: [0.18, 0.05, 0] },
  { t: 2.6, e: 1.3 },
];
const SHRUG: Key[] = [
  { t: 0 },
  { t: 0.3, e: 0.8, chest: [-0.05, 0, 0], head: [0, 0, 0.12], R: { arm: [0.2, 0.3, 1.35, -0.25], curl: 0.18, spread: 0.22, thumb: 0.15, shape: [-0.14, 0, 0.14, 0.3] }, L: { arm: [0.2, 0.3, 1.35, -0.25], curl: 0.18, spread: 0.22, thumb: 0.15, shape: [-0.14, 0, 0.14, 0.3] } },
  { t: 0.7, chest: [-0.04, 0, 0], head: [0, 0, 0.1], R: { arm: [0.18, 0.28, 1.25, -0.25], curl: 0.23, spread: 0.22, thumb: 0.15, shape: [-0.14, 0, 0.14, 0.3] }, L: { arm: [0.18, 0.28, 1.25, -0.25], curl: 0.23, spread: 0.22, thumb: 0.15, shape: [-0.14, 0, 0.14, 0.3] } },
  { t: 1.2, e: 1.3 },
];
const BOUNCE: Key[] = [
  { t: 0 }, { t: 0.14, e: 0.8, hips: [0, 0.03, 0, 0.04, 0, 0] }, { t: 0.3, e: 0.6, hips: [0.01, -0.035, 0, -0.03, 0, 0], chest: [-0.05, 0, 0] },
  { t: 0.48, hips: [0, 0.02, 0, 0.02, 0, 0] }, { t: 0.64, e: 0.7, hips: [0.005, -0.02, 0, -0.02, 0, 0] }, { t: 0.9, e: 1.3 },
];
// the left hand finds the sword's hilt and rests there
const HILT: Key[] = [
  { t: 0 },
  { t: 0.7, e: 1.1, hips: [0, 0.008, -0.04, 0, 0.05, -0.04], chest: [0, -0.05, 0.03], L: { arm: [0.32, 0.12, 1.25, 0.75], curl: 0.75, thumb: 0.9, shape: [-0.22, 0, 0.08, 0.12] } },
  { t: 2.6, hips: [0, 0.008, -0.045, 0, 0.05, -0.045], chest: [0, -0.04, 0.03], L: { arm: [0.3, 0.12, 1.22, 0.75], curl: 0.8, thumb: 0.9, shape: [-0.22, 0, 0.08, 0.12] } },
  { t: 3.4, e: 1.3 },
];
const LEAN: Key[] = [
  { t: 0 },
  { t: 0.8, e: 1.1, hips: [0.03, 0.01, 0, 0.07, 0, 0], chest: [0.16, 0, 0], head: [-0.1, 0, 0.06] },
  { t: 1.6, hips: [0.03, 0.01, 0, 0.07, 0, 0], chest: [0.15, 0, 0], head: [-0.09, 0, 0.05] },
  { t: 2.4, e: 1.3 },
];
// ---- a foe's blows (state.ts has their clock). Each is big, held at its top, and ends bent over what it missed.
const READY: Key['R'] = { at: [-0.3, -0.1, 0.24], blade: [-0.3, 0.75, 0.58], edge: [0.3, -0.5, 0.8] };
const CHOP: Key[] = [
  { t: 0, R: READY, L: { arm: [0.55, 0.2, 1.5, 0.5] } },
  // up it goes, round the outside, over the right shoulder, its flat to whoever it is meant for; the free hand out in front to measure the distance
  { t: 0.2, e: 1, hips: [-0.02, 0.01, -0.01, -0.02, -0.12, 0], chest: [-0.05, -0.25, -0.03], head: [0.02, 0.2, 0], R: { at: [-0.5, 0.2, 0.14], blade: [-0.3, 0.9, 0.1], edge: [-0.5, 0, 0.85] }, L: { arm: [0.7, 0.22, 1.1, 0.45], curl: 0.4, spread: 0.3 } },
  { t: 0.4, e: 1.3, hips: [-0.05, 0.02, -0.02, -0.05, -0.25, 0], chest: [-0.12, -0.5, -0.06], head: [0.05, 0.42, 0], R: { at: [-0.33, 0.48, -0.02], blade: [-0.18, 0.72, -0.66], edge: [-0.7, 0.4, 0.6] }, L: { arm: [0.85, 0.22, 0.7, 0.4], curl: 0.3, spread: 0.5 } },
  // the top: held, and still creeping higher. This is what the player reads
  { t: 0.8, hips: [-0.09, 0, -0.03, -0.1, -0.34, 0], chest: [-0.22, -0.62, -0.08], head: [0.1, 0.52, 0], R: { at: [-0.35, 0.64, -0.1], blade: [-0.24, 0.6, -0.76], edge: [-0.75, 0.45, 0.5] }, L: { arm: [1.05, 0.2, 0.42, 0.4], curl: 0.15, spread: 0.8 } },
  { t: 1, hips: [-0.11, -0.01, -0.03, -0.13, -0.38, 0], chest: [-0.27, -0.68, -0.08], head: [0.12, 0.56, 0], R: { at: [-0.35, 0.7, -0.15], blade: [-0.26, 0.5, -0.82], edge: [-0.6, 0.6, 0.5] }, L: { arm: [1.1, 0.2, 0.36, 0.4], curl: 0.15, spread: 0.8 } },
  // down, across to the left knee, the edge first and the whole body behind it; out in front on the way, an arm's length off
  { t: 1.05, e: 1, hips: [0.03, 0.06, 0, 0.05, -0.04, 0], chest: [0.08, -0.06, 0], head: [-0.02, 0.1, 0], R: { at: [-0.2, 0.42, 0.46], blade: [-0.05, 0.75, 0.66], edge: [0, -0.66, 0.75] }, L: { arm: [0.2, 0.35, 0.45, 0.2], curl: 0.4 } },
  { t: 1.1, e: 0.5, hips: [0.16, 0.13, 0.03, 0.22, 0.3, 0], chest: [0.42, 0.55, 0.1], head: [-0.16, -0.34, 0], R: { at: [0.1, -0.2, 0.44], blade: [0.3, 0.05, 0.95], edge: [0.15, -0.9, -0.4] }, L: { arm: [-0.6, 0.5, 0.5, 0], curl: 0.6 } },
  { t: 1.25, e: 0.8, hips: [0.18, 0.17, 0.04, 0.26, 0.36, 0], chest: [0.5, 0.62, 0.1], head: [-0.1, -0.36, 0], R: { at: [0.2, -0.28, 0.4], blade: [0.45, -0.08, 0.89], edge: [0.2, -0.9, -0.4] }, L: { arm: [-0.7, 0.55, 0.45, 0], curl: 0.6 } },
  // and there he stays, bent over it, getting his breath: the player's turn
  { t: 1.7, hips: [0.15, 0.14, 0.03, 0.22, 0.3, 0], chest: [0.44, 0.5, 0.08], head: [0.06, -0.2, 0], R: { at: [0.16, -0.27, 0.38], blade: [0.4, -0.16, 0.9], edge: [0.2, -0.9, -0.4] }, L: { arm: [-0.3, 0.4, 0.6, 0.1], curl: 0.5 } },
  { t: 2, e: 1.3, R: READY, L: { arm: [0.55, 0.2, 1.5, 0.5] } },
];
/** a long gun across the body: the right hand at the hip, the muzzle up and to the left */
const PORT: Key['R'] = { at: [-0.21, -0.2, 0.17], blade: [0.6, 0.45, 0.66], edge: [0.5, -0.7, 0.3] };
const AIM: Key[] = [
  { t: 0, R: PORT, twoHand: 0.46 },
  // to the shoulder: the left side turns to the target, the cheek comes down on the stock
  { t: 0.3, e: 1.2, hips: [0, 0.02, 0, 0, -0.3, 0], chest: [0.04, -0.42, 0], head: [0.06, 0.46, -0.1], R: { at: [-0.13, 0.15, 0.3], blade: [0.5, 0.1, 0.86], edge: [0.3, -0.9, 0.1], aimed: 1 }, twoHand: 0.32 },
  // held on the line, and leaning into it: the line on the ground fills meanwhile
  { t: 1, hips: [0.03, 0.04, 0, 0.05, -0.34, 0], chest: [0.1, -0.46, 0], head: [0.1, 0.48, -0.14], R: { at: [-0.12, 0.15, 0.32], blade: [0.5, 0.1, 0.86], edge: [0.3, -0.9, 0.1], aimed: 1 }, twoHand: 0.32 },
  // the kick: the muzzle jumps, the shoulder goes back
  { t: 1.04, e: 0.4, hips: [-0.06, 0.03, 0, -0.06, -0.4, 0], chest: [-0.12, -0.56, 0], head: [0, 0.46, -0.1], R: { at: [-0.15, 0.18, 0.24], blade: [0.5, 0.1, 0.86], edge: [0.3, -0.9, 0.1], aimed: 1, kick: 0.3 }, twoHand: 0.32 },
  { t: 1.25, e: 0.9, hips: [-0.02, 0.03, 0, 0, -0.34, 0], chest: [0, -0.46, 0], head: [0.04, 0.46, -0.1], R: { at: [-0.13, 0.14, 0.3], blade: [0.5, 0.1, 0.86], edge: [0.3, -0.9, 0.1], aimed: 1, kick: 0.06 }, twoHand: 0.32 },
  // down from the shoulder, a look over it at what he hit
  { t: 1.6, e: 1.1, chest: [0.05, -0.2, 0], head: [-0.04, 0.2, 0], R: { at: [-0.2, -0.08, 0.2], blade: [0.5, 0.3, 0.8], edge: [0.4, -0.85, 0.2] }, twoHand: 0.4 },
  { t: 2, e: 1.3, R: PORT, twoHand: 0.46 },
];
const CLUB: Key[] = [
  { t: 0, R: PORT, twoHand: 0.46 },
  // back over the right shoulder, like a bat
  { t: 0.5, e: 1.3, hips: [-0.05, 0.03, -0.02, -0.03, -0.35, 0], chest: [-0.06, -0.75, -0.05], head: [0, 0.6, 0], R: { at: [-0.25, 0.1, 0.24], blade: [-0.5, 0.7, -0.5], edge: [0.6, 0.7, 0.3] }, twoHand: 0.34 },
  { t: 1, hips: [-0.08, 0.03, -0.03, -0.05, -0.45, 0], chest: [-0.1, -0.9, -0.06], head: [0, 0.7, 0], R: { at: [-0.27, 0.14, 0.2], blade: [-0.58, 0.6, -0.55], edge: [0.6, 0.7, 0.3] }, twoHand: 0.34 },
  // round, flat, at the height of a head: the arms go out as it comes
  { t: 1.04, e: 1, hips: [0, 0.05, 0, 0.02, -0.1, 0], chest: [0, -0.2, 0], head: [0, 0.15, 0], R: { at: [-0.14, 0.14, 0.5], blade: [-0.2, 0.5, 0.2], edge: [0.9, 0.3, -0.3] }, twoHand: 0.34 },
  { t: 1.1, e: 1, hips: [0.12, 0.08, 0.02, 0.1, 0.4, 0], chest: [0.14, 0.75, 0.04], head: [0, -0.5, 0], R: { at: [0.12, 0.1, 0.34], blade: [0.7, 0.12, 0.7], edge: [0.7, 0, -0.7] }, twoHand: 0.34 },
  { t: 1.25, e: 0.8, hips: [0.14, 0.1, 0.03, 0.12, 0.5, 0], chest: [0.16, 0.92, 0.04], head: [0, -0.6, 0], R: { at: [0.24, 0.06, 0.22], blade: [0.95, 0.05, 0.3], edge: [0.3, 0, -0.95] }, twoHand: 0.34 },
  { t: 1.7, hips: [0.1, 0.09, 0.02, 0.12, 0.4, 0], chest: [0.22, 0.7, 0.04], head: [0.08, -0.4, 0], R: { at: [0.2, -0.1, 0.24], blade: [0.8, -0.3, 0.52], edge: [0.3, 0, -0.95] }, twoHand: 0.34 },
  { t: 2, e: 1.3, R: PORT, twoHand: 0.46 },
];
const SHOVE: Key[] = [
  { t: 0 },
  { t: 0.6, e: 1.3, hips: [-0.06, 0.05, 0, -0.06, 0, 0], chest: [-0.1, 0, 0], head: [0.08, 0, 0], R: { arm: [0.3, 0.35, 2.2, 0.3], curl: 0.1, spread: 0.6 }, L: { arm: [0.3, 0.35, 2.2, 0.3], curl: 0.1, spread: 0.6 } },
  { t: 1, hips: [-0.09, 0.07, 0, -0.1, 0, 0], chest: [-0.16, 0, 0], head: [0.1, 0, 0], R: { arm: [0.25, 0.4, 2.3, 0.3], curl: 0.1, spread: 0.7 }, L: { arm: [0.25, 0.4, 2.3, 0.3], curl: 0.1, spread: 0.7 } },
  { t: 1.08, e: 0.5, hips: [0.16, 0.08, 0, 0.2, 0, 0], chest: [0.3, 0, 0], head: [-0.2, 0, 0], R: { arm: [1.35, 0.12, 0.2, 0.2], curl: 0.05, spread: 0.7 }, L: { arm: [1.35, 0.12, 0.2, 0.2], curl: 0.05, spread: 0.7 } },
  { t: 1.5, hips: [0.12, 0.08, 0, 0.18, 0, 0], chest: [0.26, 0, 0], head: [-0.12, 0, 0], R: { arm: [1.1, 0.15, 0.5, 0.2], curl: 0.2 }, L: { arm: [1.1, 0.15, 0.5, 0.2], curl: 0.2 } },
  { t: 2, e: 1.3 },
];
// two fingers to the mouth, leaning back to fill the chest; then the whistle, bent into it, the free arm thrown up: over here
const TWO: Hand = { curl: 0.2, thumb: 0.7, shape: [0, 0, 0.75, 0.75] };
const WHISTLE: Key[] = [
  { t: 0 },
  { t: 0.25, e: 1.2, chest: [-0.05, 0, 0], R: { arm: [1.3, 0.3, 1.9, 1.0], ...TWO }, L: { arm: [0.1, 0.4, 0.5, 0], spread: 0.5 } },
  { t: 0.5, chest: [-0.14, 0, 0], head: [-0.1, 0, 0], R: { arm: [1.8, 0.15, 2.3, 1.3], ...TWO }, L: { arm: [0.05, 0.6, 0.5, 0], spread: 0.6 } },
  { t: 1, hips: [-0.03, 0, 0, -0.05, 0, 0], chest: [-0.22, 0, 0], head: [-0.2, 0, 0], R: { arm: [1.9, 0.15, 2.35, 1.3], ...TWO }, L: { arm: [0, 0.8, 0.4, 0], spread: 0.7 } },
  { t: 1.1, e: 0.6, hips: [0.04, 0.03, 0, 0.06, 0, 0], chest: [0.14, 0, 0], head: [0.1, 0, 0], R: { arm: [1.8, 0.15, 2.3, 1.3], ...TWO }, L: { arm: [1.5, 0.9, 0.5, 0], spread: 0.8 } },
  { t: 1.25, hips: [0.05, 0.03, 0, 0.07, 0, 0], chest: [0.16, 0, 0], head: [0.08, 0, 0], R: { arm: [1.75, 0.15, 2.25, 1.3], ...TWO }, L: { arm: [2.3, 0.55, 0.5, 0], spread: 0.9 } },
  { t: 1.7, chest: [0.05, 0, 0], R: { arm: [0.6, 0.4, 1.5, 0.5], curl: 0.3 }, L: { arm: [2.0, 0.6, 1.1, 0], spread: 0.6 } },
  { t: 2, e: 1.3 },
];
// a big man's right fist: far back and wide, the whole trunk wound round after it; then round at the height of a jaw
const FIST: Hand = { curl: 1, thumb: 0.9 };
const HAYMAKER: Key[] = [
  { t: 0 },
  { t: 0.35, e: 1.2, hips: [-0.04, 0.03, -0.02, -0.03, -0.3, 0], chest: [-0.05, -0.5, -0.05], head: [0, 0.4, 0], R: { arm: [-0.3, 0.7, 1.4, 0.2], ...FIST }, L: { arm: [0.8, 0.2, 1.6, 0.5], ...FIST } },
  { t: 1, hips: [-0.08, 0.05, -0.03, -0.05, -0.45, 0], chest: [-0.1, -0.8, -0.08], head: [0, 0.65, 0], R: { arm: [-0.55, 0.95, 1.6, 0.1], ...FIST }, L: { arm: [0.95, 0.2, 1.35, 0.5], ...FIST } },
  { t: 1.05, e: 1, hips: [0.04, 0.06, 0, 0.03, -0.05, 0], chest: [0, -0.1, 0], head: [0, 0.1, 0], R: { arm: [1.1, 1.05, 1.0, 0.5], ...FIST }, L: { arm: [0.5, 0.3, 1.8, 0.4], ...FIST } },
  { t: 1.1, e: 0.5, hips: [0.14, 0.09, 0.02, 0.1, 0.45, 0], chest: [0.12, 0.8, 0.05], head: [0, -0.55, 0], R: { arm: [1.4, 0.3, 1.2, 0.9], ...FIST }, L: { arm: [-0.2, 0.4, 1.4, 0.2], ...FIST } },
  { t: 1.25, e: 0.8, hips: [0.16, 0.1, 0.03, 0.12, 0.5, 0], chest: [0.16, 0.95, 0.05], head: [0, -0.6, 0], R: { arm: [1.35, 0, 1.4, 1.1], ...FIST }, L: { arm: [-0.3, 0.45, 1.3, 0.2], ...FIST } },
  { t: 1.7, hips: [0.1, 0.07, 0.02, 0.08, 0.3, 0], chest: [0.1, 0.5, 0], head: [0, -0.3, 0], R: { arm: [0.9, 0.15, 1.5, 0.8], ...FIST }, L: { arm: [0.2, 0.3, 1.5, 0.3], ...FIST } },
  { t: 2, e: 1.3 },
];
// and back the other way: the fist across by the left shoulder, then out flat to the right with the back of it
const BACKHAND: Key[] = [
  { t: 0 },
  { t: 0.4, e: 1.1, hips: [0.02, 0.04, 0, 0, 0.3, 0], chest: [0.05, 0.7, 0.05], head: [0, -0.45, 0], R: { arm: [1.25, -0.2, 1.6, 1.2], ...FIST }, L: { arm: [0.2, 0.5, 1.2, 0.2], ...FIST } },
  { t: 1, hips: [0.02, 0.05, 0, 0, 0.4, 0], chest: [0.08, 0.9, 0.06], head: [0, -0.6, 0], R: { arm: [1.3, -0.25, 1.8, 1.3], ...FIST }, L: { arm: [0, 0.6, 1.0, 0.2], ...FIST } },
  { t: 1.05, e: 1, hips: [0.06, 0.06, 0, 0.03, 0.05, 0], chest: [0.02, 0.2, 0], head: [0, -0.1, 0], R: { arm: [1.45, 0.25, 0.8, 0.6], ...FIST }, L: { arm: [0.3, 0.4, 1.3, 0.3], ...FIST } },
  { t: 1.1, e: 0.5, hips: [0.1, 0.07, 0, 0.06, -0.4, 0], chest: [0, -0.7, 0], head: [0, 0.5, 0], R: { arm: [1.45, 1.0, 0.15, 0], ...FIST }, L: { arm: [0.6, 0.2, 1.5, 0.4], ...FIST } },
  { t: 1.25, e: 0.8, hips: [0.12, 0.08, 0, 0.08, -0.5, 0], chest: [0, -0.9, 0], head: [0, 0.6, 0], R: { arm: [1.3, 1.3, 0.2, 0], ...FIST }, L: { arm: [0.7, 0.2, 1.5, 0.4], ...FIST } },
  { t: 1.7, hips: [0.06, 0.05, 0, 0.05, -0.3, 0], chest: [0.05, -0.5, 0], head: [0, 0.3, 0], R: { arm: [0.7, 0.8, 0.6, 0], ...FIST }, L: { arm: [0.5, 0.25, 1.5, 0.4], ...FIST } },
  { t: 2, e: 1.3 },
];
// the fist goes up as high as it will go and stays there, the whole man stretched under it; then all of him comes down
// with it onto one knee, and he is a long time getting up
const SLAM: Key[] = [
  { t: 0 },
  { t: 0.3, e: 1.2, hips: [-0.03, -0.01, 0, -0.05, 0, 0], chest: [-0.1, -0.15, 0], head: [-0.1, 0, 0], R: { arm: [1.8, 0.35, 0.9, 0.2], ...FIST }, L: { arm: [0.5, 0.35, 1.2, 0.3], ...FIST } },
  { t: 0.8, hips: [-0.06, -0.02, 0, -0.1, -0.1, 0], chest: [-0.25, -0.25, 0], head: [-0.2, 0.1, 0], R: { arm: [2.75, 0.3, 0.35, 0.1], ...FIST }, L: { arm: [0.3, 0.6, 0.8, 0], ...FIST } },
  { t: 1, hips: [-0.08, -0.03, 0, -0.12, -0.12, 0], chest: [-0.3, -0.3, 0], head: [-0.22, 0.12, 0], R: { arm: [2.9, 0.25, 0.25, 0.1], ...FIST }, L: { arm: [0.25, 0.65, 0.7, 0], ...FIST } },
  { t: 1.06, e: 1, hips: [0.1, 0.2, 0, 0.25, 0, 0], chest: [0.3, 0, 0], head: [0.1, 0, 0], R: { arm: [1.5, 0.2, 0.3, 0.1], ...FIST }, L: { arm: [0.3, 0.5, 0.9, 0], ...FIST } },
  { t: 1.12, e: 0.5, hips: [0.2, 0.46, 0, 0.5, 0.1, 0], chest: [0.7, 0.2, 0], head: [-0.3, 0, 0], R: { arm: [0.5, 0.1, 0.15, 0], ...FIST }, L: { arm: [0.2, 0.6, 0.9, 0], ...FIST } },
  { t: 1.25, e: 0.8, hips: [0.22, 0.5, 0, 0.55, 0.12, 0], chest: [0.75, 0.22, 0], head: [-0.25, 0, 0], R: { arm: [0.45, 0.1, 0.15, 0], ...FIST }, L: { arm: [0.2, 0.6, 1.0, 0], ...FIST } },
  { t: 1.8, hips: [0.18, 0.42, 0, 0.45, 0.1, 0], chest: [0.6, 0.15, 0], head: [-0.1, 0, 0], R: { arm: [0.5, 0.12, 0.3, 0], ...FIST }, L: { arm: [0.3, 0.5, 1.1, 0], ...FIST } },
  { t: 2, e: 1.3 },
];
// ---- a long knife (carry 'blade'): they begin from its guard and end in it
const GUARD: Key['R'] = { at: [-0.14, -0.2, 0.32], blade: [0.42, 0.62, 0.66], edge: [0.3, -0.6, 0.74] }, OPEN: Key['L'] = { arm: [0.4, 0.34, 1.25, 0.3], curl: 0.2, spread: 0.5 };
// flat, from far round on the right to far round on the left, at the height of a chest: the body unwinds under it
const SWEEP: Key[] = [
  { t: 0, R: GUARD, L: OPEN },
  { t: 0.3, e: 1.2, hips: [-0.03, 0.03, -0.01, 0, -0.2, 0], chest: [0, -0.4, 0], head: [0, 0.34, 0], R: { at: [-0.46, 0.02, 0.04], blade: [-0.7, 0.18, -0.7], edge: [-0.7, 0, 0.7] }, L: { arm: [0.9, 0.1, 0.5, 0.4], curl: 0.2, spread: 0.6 } },
  // held: the knife's flat behind the shoulder, the free hand out at you. This is what the player reads
  { t: 0.8, hips: [-0.06, 0.05, -0.02, -0.03, -0.34, 0], chest: [-0.04, -0.72, 0], head: [0, 0.6, 0], R: { at: [-0.5, 0.05, -0.1], blade: [-0.62, 0.2, -0.76], edge: [-0.76, 0, 0.62] }, L: { arm: [1.15, 0.05, 0.3, 0.4], curl: 0.1, spread: 0.8 } },
  { t: 1, hips: [-0.07, 0.06, -0.02, -0.04, -0.38, 0], chest: [-0.05, -0.8, 0], head: [0, 0.66, 0], R: { at: [-0.5, 0.06, -0.14], blade: [-0.56, 0.22, -0.8], edge: [-0.8, 0, 0.56] }, L: { arm: [1.2, 0.05, 0.25, 0.4], curl: 0.1, spread: 0.8 } },
  { t: 1.05, e: 1, hips: [0.06, 0.06, 0, 0.04, 0, 0], chest: [0.06, -0.05, 0], head: [0, 0.05, 0], R: { at: [-0.16, 0, 0.6], blade: [-0.1, 0.04, 1], edge: [1, 0, 0.1] }, L: { arm: [0.3, 0.4, 0.8, 0.2], curl: 0.5 } },
  { t: 1.1, e: 0.5, hips: [0.12, 0.08, 0.02, 0.1, 0.16, 0], chest: [0.12, 0.34, 0], head: [0, -0.26, 0], R: { at: [0.34, -0.03, 0.44], blade: [0.8, -0.02, 0.6], edge: [0.6, 0, -0.8] }, L: { arm: [-0.5, 0.5, 0.6, 0], curl: 0.6 } },
  { t: 1.25, e: 0.8, hips: [0.13, 0.09, 0.02, 0.12, 0.2, 0], chest: [0.14, 0.42, 0], head: [0, -0.3, 0], R: { at: [0.44, -0.06, 0.26], blade: [0.97, -0.06, 0.22], edge: [0.22, 0, -0.97] }, L: { arm: [-0.6, 0.55, 0.5, 0], curl: 0.6 } },
  // wound up the wrong way round, his right side open: the player's turn
  { t: 1.7, hips: [0.1, 0.07, 0.02, 0.1, 0.16, 0], chest: [0.12, 0.34, 0], head: [0, -0.2, 0], R: { at: [0.4, -0.14, 0.26], blade: [0.9, -0.24, 0.36], edge: [0.36, -0.2, -0.9] }, L: { arm: [-0.3, 0.45, 0.7, 0.1], curl: 0.5 } },
  { t: 2, e: 1.3, R: GUARD, L: OPEN },
];
// the point at you from the hip, the free hand measuring; then the back leg straight and everything behind the point
const THRUST: Key[] = [
  { t: 0, R: GUARD, L: OPEN },
  { t: 0.3, e: 1.2, hips: [-0.06, 0.1, 0, 0.04, -0.3, 0], chest: [0.1, -0.36, 0], head: [-0.06, 0.6, 0], R: { at: [-0.3, -0.3, -0.06], blade: [0.12, 0.06, 0.99], edge: [0, -1, 0.06] }, L: { arm: [1.25, 0.05, 0.25, 0.3], curl: 0.1, spread: 0.3 } },
  { t: 0.8, hips: [-0.1, 0.16, 0, 0.08, -0.4, 0], chest: [0.16, -0.5, 0], head: [-0.1, 0.84, 0], R: { at: [-0.33, -0.33, -0.16], blade: [0.14, 0.05, 0.99], edge: [0, -1, 0.05] }, L: { arm: [1.35, 0.02, 0.15, 0.3], curl: 0.1, spread: 0.3 } },
  { t: 1, hips: [-0.12, 0.18, 0, 0.1, -0.44, 0], chest: [0.18, -0.54, 0], head: [-0.12, 0.9, 0], R: { at: [-0.34, -0.34, -0.2], blade: [0.15, 0.05, 0.99], edge: [0, -1, 0.05] }, L: { arm: [1.4, 0.02, 0.12, 0.3], curl: 0.1, spread: 0.3 } },
  { t: 1.06, e: 0.5, hips: [0.26, 0.2, 0, 0.16, 0.3, 0], chest: [0.14, 0.44, 0], head: [-0.22, -0.6, 0], R: { at: [-0.12, 0.3, 0.68], blade: [0.04, 0.3, 0.95], edge: [0, -0.95, 0.3] }, L: { arm: [-0.9, 0.3, 0.2, 0], curl: 0.4 } },
  { t: 1.25, e: 0.8, hips: [0.28, 0.22, 0, 0.18, 0.34, 0], chest: [0.16, 0.5, 0], head: [-0.24, -0.64, 0], R: { at: [-0.1, 0.3, 0.7], blade: [0.04, 0.3, 0.95], edge: [0, -0.95, 0.3] }, L: { arm: [-1.0, 0.3, 0.15, 0], curl: 0.4 } },
  // stretched out over his front knee, a long way from his guard
  { t: 1.7, hips: [0.22, 0.18, 0, 0.16, 0.28, 0], chest: [0.14, 0.4, 0], head: [-0.18, -0.5, 0], R: { at: [-0.1, 0.12, 0.6], blade: [0.06, 0.05, 1], edge: [0, -1, 0.05] }, L: { arm: [-0.6, 0.35, 0.4, 0], curl: 0.4 } },
  { t: 2, e: 1.3, R: GUARD, L: OPEN },
];
// coming down from above: the knife in both hands over the head; then into the ground before him, on bent knees
const PLUNGE: Key[] = [
  { t: 0, R: GUARD, L: OPEN },
  { t: 0.3, e: 1.2, hips: [-0.02, -0.02, 0, -0.06, 0, 0], chest: [-0.12, 0, 0], head: [0.2, 0, 0], R: { at: [-0.1, 0.5, 0.12], blade: [0, 0.8, -0.6], edge: [0, 0.6, 0.8] }, L: { at: [-0.03, 0.42, 0.13], curl: 1 } },
  { t: 0.8, hips: [-0.04, -0.03, 0, -0.12, 0, 0], chest: [-0.26, 0, 0], head: [0.36, 0, 0], R: { at: [-0.08, 0.66, -0.02], blade: [0, 0.6, -0.8], edge: [0, 0.8, 0.6] }, L: { at: [-0.01, 0.58, -0.01], curl: 1 } },
  { t: 1, hips: [-0.05, -0.03, 0, -0.14, 0, 0], chest: [-0.3, 0, 0], head: [0.4, 0, 0], R: { at: [-0.08, 0.7, -0.06], blade: [0, 0.54, -0.84], edge: [0, 0.84, 0.54] }, L: { at: [-0.01, 0.62, -0.05], curl: 1 } },
  { t: 1.05, e: 1, hips: [0.06, 0.16, 0, 0.16, 0, 0], chest: [0.2, 0, 0], head: [0, 0, 0], R: { at: [-0.06, 0.2, 0.5], blade: [0, 0.2, 0.98], edge: [0, -0.98, 0.2] }, L: { at: [0.01, 0.14, 0.44], curl: 1 } },
  { t: 1.1, e: 0.5, hips: [0.12, 0.4, 0, 0.4, 0, 0], chest: [0.56, 0, 0], head: [-0.36, 0, 0], R: { at: [-0.05, -0.3, 0.44], blade: [0, -0.56, 0.83], edge: [0, -0.83, -0.56] }, L: { at: [0.02, -0.34, 0.38], curl: 1 } },
  { t: 1.25, e: 0.8, hips: [0.13, 0.44, 0, 0.44, 0, 0], chest: [0.6, 0, 0], head: [-0.3, 0, 0], R: { at: [-0.05, -0.34, 0.42], blade: [0, -0.62, 0.78], edge: [0, -0.78, -0.62] }, L: { at: [0.02, -0.38, 0.36], curl: 1 } },
  // bent over it: the player's turn
  { t: 1.75, hips: [0.1, 0.36, 0, 0.36, 0, 0], chest: [0.48, 0, 0], head: [-0.1, 0, 0], R: { at: [-0.06, -0.3, 0.4], blade: [0, -0.5, 0.87], edge: [0, -0.87, -0.5] }, L: { at: [0.02, -0.34, 0.34], curl: 1 } },
  { t: 2, e: 1.3, R: GUARD, L: OPEN },
];
// knocked back: the head and chest go first, the arms after them; then bent over the hurt, and up
const STAGGER: Key[] = [
  { t: 0 },
  { t: 0.14, e: 0.45, hips: [-0.15, 0.08, 0.03, -0.2, 0.15, 0.08], chest: [-0.36, 0.36, 0.14], head: [-0.12, 0.12, 0.08], R: { arm: [-0.5, 0.85, 0.55, 0] }, L: { arm: [0.25, 1.05, 0.6, 0], curl: 0.1, spread: 0.9 } },
  { t: 0.32, hips: [-0.17, 0.11, 0.03, -0.08, 0.14, 0.06], chest: [-0.14, 0.3, 0.1], head: [-0.24, 0.16, 0.1], R: { arm: [-0.35, 0.7, 0.7, 0] }, L: { arm: [0.2, 0.85, 0.8, 0], curl: 0.2, spread: 0.7 } },
  { t: 0.64, e: 1.1, hips: [-0.1, 0.16, 0, 0.17, 0, 0], chest: [0.42, -0.06, 0], head: [0.26, 0, 0], R: { arm: [0.1, 0.25, 0.5, 0.2] }, L: { arm: [0.5, 0.1, 1.9, 0.9], curl: 0.6 } },
  { t: 1, e: 1.3, hips: [-0.03, 0.05, 0, 0.06, 0, 0], chest: [0.15, 0, 0], head: [0.04, 0, 0] },
];
// The rope dart: the hand goes far back and high behind the right shoulder, the whole body wound up after it and the open
// hand out along the line to measure it. Then it is thrown along the line, and the arm stays out while the rope is out.
const CAST: Key[] = [
  { t: 0, R: GUARD, L: OPEN },
  { t: 0.35, e: 1.2, hips: [-0.04, 0.02, -0.02, -0.03, -0.3, 0], chest: [-0.06, -0.6, -0.05], head: [0.02, 0.5, 0], R: { at: [-0.48, 0.16, -0.04], blade: [-0.2, 0.5, -0.84], edge: [0.3, 0.8, 0.5] }, L: { arm: [1.2, 0.1, 0.3, 0.3], curl: 0.2, spread: 0.6 } },
  { t: 0.8, hips: [-0.08, 0.03, -0.03, -0.06, -0.42, 0], chest: [-0.12, -0.85, -0.06], head: [0.04, 0.72, 0], R: { at: [-0.52, 0.3, -0.16], blade: [-0.3, 0.3, -0.9], edge: [0.3, 0.9, 0.3] }, L: { arm: [1.35, 0.06, 0.2, 0.3], curl: 0.15, spread: 0.7 } },
  { t: 1, hips: [-0.1, 0.03, -0.03, -0.08, -0.46, 0], chest: [-0.15, -0.92, -0.06], head: [0.05, 0.78, 0], R: { at: [-0.54, 0.34, -0.2], blade: [-0.3, 0.2, -0.93], edge: [0.3, 0.93, 0.2] }, L: { arm: [1.4, 0.05, 0.16, 0.3], curl: 0.15, spread: 0.7 } },
  { t: 1.05, e: 0.6, hips: [0.12, 0.08, 0.02, 0.14, 0.16, 0], chest: [0.2, 0.26, 0.04], head: [-0.06, -0.2, 0], R: { at: [-0.22, 0.2, 0.62], blade: [0, 0.1, 1], edge: [0, -1, 0.1], aimed: 1 }, L: { arm: [-0.3, 0.4, 0.7, 0.1], curl: 0.6 } },
  { t: 1.25, e: 0.8, hips: [0.15, 0.1, 0.03, 0.16, 0.2, 0], chest: [0.24, 0.32, 0.04], head: [-0.06, -0.24, 0], R: { at: [-0.22, 0.14, 0.66], blade: [0, 0, 1], edge: [0, -1, 0], aimed: 1 }, L: { arm: [-0.4, 0.45, 0.8, 0.1], curl: 0.7 } },
  // the rope is out: he hauls on it, and has nothing else in his hands
  { t: 1.7, hips: [0.06, 0.08, 0.02, 0.08, 0.12, 0], chest: [0.1, 0.18, 0.02], head: [0, -0.12, 0], R: { at: [-0.18, 0, 0.46], blade: [0, 0.3, 0.95], edge: [0, -0.95, 0.3], aimed: 0.6 }, L: { arm: [0.5, 0.3, 1.1, 0.3], curl: 0.9 } },
  { t: 2, e: 1.3, R: GUARD, L: OPEN },
];
// A blade on a pole: carried across the body, it goes up over the head in both hands, blade behind, and is held there, the
// player's time to step aside; then straight down in front, the left hand sliding to the right, into a bend of the knees.
const CLEAVE: Key[] = [
  { t: 0, R: PORT, twoHand: 0.46 },
  { t: 0.35, e: 1.2, hips: [-0.03, 0, 0, -0.05, -0.1, 0], chest: [-0.1, -0.2, 0], head: [0.08, 0.16, 0], R: { at: [-0.12, 0.34, 0.2], blade: [0.3, 0.9, 0.1], edge: [0, 0.2, 1] }, twoHand: 0.42 },
  { t: 0.8, hips: [-0.07, -0.02, 0, -0.12, -0.14, 0], chest: [-0.24, -0.22, 0], head: [0.2, 0.2, 0], R: { at: [-0.1, 0.62, -0.02], blade: [0.16, 0.66, -0.74], edge: [0, 0.75, 0.66] }, twoHand: 0.4 },
  { t: 1, hips: [-0.09, -0.03, 0, -0.15, -0.14, 0], chest: [-0.3, -0.22, 0], head: [0.25, 0.2, 0], R: { at: [-0.1, 0.68, -0.08], blade: [0.14, 0.58, -0.8], edge: [0, 0.8, 0.58] }, twoHand: 0.4 },
  { t: 1.05, e: 1, hips: [0.05, 0.08, 0, 0.1, 0, 0], chest: [0.1, 0, 0], head: [0, 0, 0], R: { at: [-0.08, 0.3, 0.42], blade: [0.08, 0.72, 0.69], edge: [0, -0.69, 0.72] }, twoHand: 0.36 },
  { t: 1.1, e: 0.5, hips: [0.14, 0.22, 0, 0.3, 0.06, 0], chest: [0.46, 0.1, 0], head: [-0.26, 0, 0], R: { at: [-0.06, -0.22, 0.4], blade: [0.1, -0.12, 0.99], edge: [0, -0.99, -0.12] }, twoHand: 0.34 },
  { t: 1.25, e: 0.8, hips: [0.16, 0.26, 0, 0.34, 0.08, 0], chest: [0.5, 0.12, 0], head: [-0.22, 0, 0], R: { at: [-0.06, -0.28, 0.38], blade: [0.1, -0.22, 0.97], edge: [0, -0.97, -0.22] }, twoHand: 0.34 },
  // the blade is in the ground: the player's turn
  { t: 1.75, hips: [0.12, 0.2, 0, 0.28, 0.06, 0], chest: [0.4, 0.1, 0], head: [-0.06, 0, 0], R: { at: [-0.08, -0.24, 0.36], blade: [0.1, -0.16, 0.98], edge: [0, -0.98, -0.16] }, twoHand: 0.36 },
  { t: 2, e: 1.3, R: PORT, twoHand: 0.46 },
];
// A jiangshi's: from arms held straight out, both thrown up and back with the hands hooked, the plank of it tipped back;
// then raked down in front as it tips forward, and held low a moment (when its paper is loose).
const HOOKED: Hand = { curl: 0.5, spread: 0.9, thumb: 0.5 };
const CLAW: Key[] = [
  { t: 0 },
  { t: 0.5, e: 1.2, hips: [-0.03, 0, 0, -0.1, 0, 0], chest: [-0.14, 0, 0], head: [0.06, 0, 0], R: { arm: [2.3, 0.32, 0.7, 0.2], ...HOOKED }, L: { arm: [2.3, 0.32, 0.7, 0.2], ...HOOKED } },
  { t: 1, hips: [-0.05, 0, 0, -0.16, 0, 0], chest: [-0.22, 0, 0], head: [0.1, 0, 0], R: { arm: [2.7, 0.4, 0.55, 0.2], ...HOOKED }, L: { arm: [2.7, 0.4, 0.55, 0.2], ...HOOKED } },
  { t: 1.1, e: 0.5, hips: [0.12, 0.03, 0, 0.26, 0, 0], chest: [0.36, 0, 0], head: [-0.2, 0, 0], R: { arm: [1.0, 0.02, 0.3, 0.2], ...HOOKED }, L: { arm: [1.0, 0.02, 0.3, 0.2], ...HOOKED } },
  { t: 1.5, hips: [0.1, 0.03, 0, 0.22, 0, 0], chest: [0.3, 0, 0], head: [-0.12, 0, 0], R: { arm: [0.8, 0.06, 0.4, 0.2], ...HOOKED }, L: { arm: [0.8, 0.06, 0.4, 0.2], ...HOOKED } },
  { t: 2, e: 1.3 },
];
// ---- a fight's set pieces
const REST: Key['R'] = { at: [-0.24, -0.04, 0.26], blade: [0.1, 0.55, 0.8], edge: [0, -0.8, 0.55] }, REST_L: Key['L'] = { arm: [0.1, 0.2, 0.5, 0.2] };
const WARD: Key['R'] = { at: [-0.24, 0.16, 0.38], blade: [0.84, 0.48, 0.25], edge: [-0.2, -0.1, 0.97] }, WARD_L: Key['L'] = { at: [0.12, 0.36, 0.46], curl: 0.05 };
// the guard knocked wide, and it stays wide: the chest bare and turned up to you, the head back, the arm with the weapon
// hanging dead and the other out for a balance he has not got, one knee giving under him. It says: now.
const BROKEN: Key[] = [
  { t: 0 },
  { t: 0.04, e: 0.4, hips: [-0.14, 0.08, 0, -0.18, 0.1, 0], chest: [-0.4, 0.1, 0], head: [-0.34, 0, 0.1], R: { arm: [-0.5, 1.2, 0.35, 0] }, L: { arm: [-0.3, 1.15, 0.5, 0], curl: 0.1, spread: 0.9 } },
  { t: 0.16, e: 1.1, hips: [-0.15, 0.2, 0.07, -0.14, 0.16, 0.12], chest: [-0.3, 0.2, 0.1], head: [-0.36, 0.14, 0.16], R: { arm: [-0.22, 0.3, 0.12, 0] }, L: { arm: [-0.25, 0.95, 0.45, 0], curl: 0.1, spread: 0.8 } },
  { t: 0.4, hips: [-0.12, 0.24, -0.05, -0.1, -0.08, -0.1], chest: [-0.26, -0.12, -0.08], head: [-0.3, -0.12, -0.14], R: { arm: [-0.16, 0.26, 0.15, 0] }, L: { arm: [-0.15, 0.8, 0.55, 0], curl: 0.15, spread: 0.7 } },
  { t: 0.64, hips: [-0.15, 0.19, 0.06, -0.14, 0.12, 0.1], chest: [-0.3, 0.16, 0.08], head: [-0.38, 0.1, 0.14], R: { arm: [-0.24, 0.3, 0.12, 0] }, L: { arm: [-0.25, 0.9, 0.5, 0], curl: 0.1, spread: 0.8 } },
  { t: 0.88, hips: [-0.11, 0.22, -0.03, -0.08, -0.05, -0.06], chest: [-0.2, -0.08, -0.05], head: [-0.24, -0.08, -0.08], R: { arm: [-0.14, 0.26, 0.18, 0] }, L: { arm: [-0.1, 0.7, 0.6, 0], curl: 0.2, spread: 0.6 } },
  { t: 1, e: 1.3 },
];
// the blade across in front of the face, from the right hand up to the left, the flat of the left hand behind it: there in
// two frames; it gives a hand's width under the blow, and holds
const PARRY: Key[] = [
  { t: 0, R: REST, L: REST_L },
  { t: 0.05, e: 0.5, hips: [-0.05, 0.05, 0, -0.04, 0.2, 0], chest: [-0.06, 0.3, 0], head: [0, -0.2, 0], R: WARD, L: WARD_L },
  { t: 0.12, e: 0.6, hips: [-0.11, 0.08, 0, -0.07, 0.22, 0], chest: [-0.13, 0.32, 0], head: [-0.03, -0.2, 0], R: { at: [-0.24, 0.11, 0.31], blade: [0.84, 0.48, 0.25], edge: [-0.2, -0.1, 0.97] }, L: { at: [0.12, 0.31, 0.39], curl: 0.05 } },
  { t: 0.3, hips: [-0.07, 0.06, 0, -0.05, 0.2, 0], chest: [-0.08, 0.3, 0], head: [0, -0.2, 0], R: WARD, L: WARD_L },
  { t: 0.42, e: 1.4, R: REST, L: REST_L },
];
// from the parry: a hand's turn, and flat across from left to right at the height of a throat
const COUNTER: Key[] = [
  { t: 0, hips: [-0.07, 0.06, 0, -0.05, 0.2, 0], chest: [-0.08, 0.3, 0], head: [0, -0.2, 0], R: WARD, L: WARD_L },
  { t: 0.06, e: 1.2, hips: [-0.04, 0.08, 0.02, 0, 0.34, 0], chest: [0, 0.55, 0], head: [0, -0.4, 0], R: { at: [0.02, 0.16, 0.56], blade: [0.6, 0.4, 0.69], edge: [-0.7, 0, 0.7] }, L: { arm: [0.5, 0.3, 1.2, 0.4], curl: 0.4 } },
  { t: 0.13, e: 0.5, hips: [0.16, 0.08, -0.02, 0.1, -0.35, 0], chest: [0.14, -0.6, 0.03], head: [0, 0.42, 0], R: { at: [-0.4, 0.12, 0.42], blade: [-0.66, 0.08, 0.75], edge: [-0.75, 0, -0.66] }, L: { arm: [-0.6, 0.5, 0.5, 0], curl: 0.6 } },
  { t: 0.18, e: 1, hips: [0.16, 0.08, -0.02, 0.1, -0.35, 0], chest: [0.14, -0.6, 0.03], head: [0, 0.42, 0], R: { at: [-0.4, 0.12, 0.42], blade: [-0.66, 0.08, 0.75], edge: [-0.75, 0, -0.66] }, L: { arm: [-0.6, 0.5, 0.5, 0], curl: 0.6 } },
  { t: 0.3, e: 0.8, hips: [0.17, 0.09, -0.03, 0.1, -0.42, 0], chest: [0.12, -0.8, 0.03], head: [0, 0.55, 0], R: { at: [-0.56, 0.1, 0.12], blade: [-0.95, 0.05, 0.3], edge: [-0.3, 0, -0.95] }, L: { arm: [-0.7, 0.55, 0.45, 0], curl: 0.6 } },
  { t: 0.54, e: 1.4, R: REST, L: REST_L },
];
// run through: back to the hip, in with the whole body and a hand on his shoulder, held, and wrenched out as that hand shoves him off
const FINISH1: Key[] = [
  { t: 0, R: REST, L: REST_L },
  { t: 0.12, e: 1.3, hips: [-0.06, 0.08, 0, 0.04, -0.35, 0], chest: [0.08, -0.5, 0], head: [-0.04, 0.5, 0], R: { at: [-0.34, -0.2, -0.1], blade: [0.1, 0.05, 0.99], edge: [0, -1, 0.05] }, L: { arm: [1.2, 0.05, 0.3, 0.3], curl: 0.1, spread: 0.4 } },
  { t: 0.22, e: 0.5, hips: [0.3, 0.12, 0, 0.14, 0.3, 0], chest: [0.12, 0.45, 0], head: [-0.16, -0.5, 0], R: { at: [-0.1, 0.1, 0.62], blade: [0.04, 0.05, 0.99], edge: [0, -0.99, 0.05] }, L: { arm: [1.0, 0.1, 0.8, 0.3], curl: 0.5 } },
  { t: 0.7, hips: [0.33, 0.14, 0, 0.15, 0.32, 0], chest: [0.14, 0.47, 0], head: [-0.16, -0.5, 0], R: { at: [-0.1, 0.11, 0.66], blade: [0.04, 0.1, 0.99], edge: [0, -0.99, 0.1] }, L: { arm: [1.0, 0.1, 0.8, 0.3], curl: 0.5 } },
  { t: 0.86, e: 0.6, hips: [-0.05, 0.08, 0, 0, -0.2, 0], chest: [0, -0.35, 0], head: [0, 0.3, 0], R: { at: [-0.36, -0.12, 0.05], blade: [0.2, -0.05, 0.98], edge: [0, -1, -0.05] }, L: { arm: [1.15, 0.15, 0.25, 0.2], curl: 0.1, spread: 0.5 } },
  { t: 1.3, e: 1.4, R: REST, L: REST_L },
];
// cut down: both hands, from over the right shoulder to the left knee, and he stays down behind it on one knee for a breath
const FINISH2: Key[] = [
  { t: 0, R: REST, L: REST_L },
  // (up round the outside: straight up from the guard, the hand would pass through his own shoulder)
  { t: 0.09, e: 1, hips: [-0.02, -0.01, 0, -0.06, -0.1, 0], chest: [-0.1, -0.2, 0], head: [0.05, 0.15, 0], R: { at: [-0.42, 0.3, 0.2], blade: [-0.1, 0.9, 0.1], edge: [0, 0.1, 1] }, L: { arm: [0.9, 0.2, 1.0, 0.4] } },
  { t: 0.18, e: 1.2, hips: [-0.05, -0.03, 0, -0.14, -0.2, 0], chest: [-0.24, -0.3, 0], head: [0.12, 0.25, 0], R: { at: [-0.08, 0.6, 0.0], blade: [-0.14, 0.5, -0.85], edge: [0.08, 0.86, 0.5] }, twoHand: true },
  // (over the top: the blade stands up on the way, so that it turns over and never shrinks to nothing between the two)
  { t: 0.235, e: 0.7, hips: [0.06, 0.06, 0.01, 0, 0, 0], chest: [0, 0, 0], head: [-0.1, 0, 0], R: { at: [-0.05, 0.5, 0.36], blade: [0.1, 0.8, 0.6], edge: [0, -0.6, 0.8] }, twoHand: true },
  // (the blow: the blade is in him, at the root of the neck, and stays there three frames)
  { t: 0.3, e: 0.5, hips: [0.2, 0.1, 0.02, 0.12, 0.15, 0], chest: [0.2, 0.2, 0], head: [-0.25, -0.15, 0], R: { at: [-0.02, 0.18, 0.56], blade: [0.2, 0.3, 0.93], edge: [0.1, -0.93, 0.3] }, twoHand: true },
  { t: 0.35, hips: [0.21, 0.12, 0.02, 0.13, 0.17, 0], chest: [0.22, 0.22, 0], head: [-0.26, -0.16, 0], R: { at: [-0.01, 0.15, 0.56], blade: [0.22, 0.26, 0.94], edge: [0.1, -0.94, 0.26] }, twoHand: true },
  { t: 0.45, e: 0.5, hips: [0.22, 0.22, 0.03, 0.2, 0.3, 0], chest: [0.36, 0.4, 0], head: [-0.4, -0.3, 0], R: { at: [0.03, -0.18, 0.52], blade: [0.42, -0.05, 0.9], edge: [0.2, -0.96, -0.15] }, twoHand: true },
  { t: 0.86, hips: [0.23, 0.24, 0.03, 0.21, 0.32, 0], chest: [0.37, 0.42, 0], head: [-0.25, -0.3, 0], R: { at: [0.03, -0.2, 0.5], blade: [0.42, -0.1, 0.9], edge: [0.2, -0.96, -0.2] }, twoHand: true },
  // (up: the left hand lets go out in front of him, not back through his own shoulder)
  { t: 1.05, e: 1.1, hips: [0.1, 0.1, 0.01, 0.08, 0.14, 0], chest: [0.14, 0.18, 0], head: [-0.1, -0.12, 0], R: { at: [-0.12, -0.1, 0.42], blade: [0.25, 0.3, 0.92], edge: [0, -0.92, 0.3] }, L: { arm: [0.6, 0.3, 0.9, 0.3] } },
  { t: 1.2, e: 1.4, R: REST, L: REST_L },
];
// run through: folded round it, a hand to it, up on the toes while it is held, and drawn forward as it comes out
const FINISHED1: Key[] = [
  // (he is broken when it comes: the chest bare, the head back)
  { t: 0, hips: [-0.15, 0.19, 0.06, -0.14, 0.12, 0.1], chest: [-0.3, 0.16, 0.08], head: [-0.38, 0.1, 0.14], R: { arm: [-0.24, 0.3, 0.12, 0] }, L: { arm: [-0.25, 0.9, 0.5, 0], curl: 0.1, spread: 0.8 } },
  { t: 0.2, hips: [-0.15, 0.19, 0.06, -0.14, 0.12, 0.1], chest: [-0.3, 0.16, 0.08], head: [-0.38, 0.1, 0.14], R: { arm: [-0.24, 0.3, 0.12, 0] }, L: { arm: [-0.25, 0.9, 0.5, 0], curl: 0.1, spread: 0.8 } },
  { t: 0.25, e: 0.4, hips: [-0.12, 0.06, 0, 0.22, 0, 0], chest: [0.5, 0, 0], head: [-0.3, 0, 0], R: { arm: [0.5, 0.6, 0.8, 0.2] }, L: { arm: [0.7, 0.1, 1.6, 0.8], curl: 0.6 } },
  { t: 0.7, hips: [-0.1, -0.03, 0, 0.16, 0, 0], chest: [0.42, 0, 0.04], head: [0.1, 0.1, 0.1], R: { arm: [0.25, 0.3, 0.4, 0] }, L: { arm: [0.7, 0.1, 1.6, 0.8], curl: 0.6 } },
  { t: 0.9, e: 0.5, hips: [-0.14, 0.06, 0, 0.2, 0, 0], chest: [0.4, 0.1, 0], head: [0.3, 0, 0], R: { arm: [0.3, 0.25, 0.3, 0] }, L: { arm: [0.6, 0.1, 1.5, 0.8], curl: 0.5 } },
  { t: 1.3, hips: [-0.1, 0.2, 0, 0.26, 0, 0], chest: [0.36, 0.1, 0.05], head: [0.36, 0, 0.1], R: { arm: [0.3, 0.2, 0.3, 0] }, L: { arm: [0.5, 0.1, 1.3, 0.7], curl: 0.4 } },
];
// cut down: an arm up against it, too late; then turned half round by it and sinking where he stands
const FINISHED2: Key[] = [
  { t: 0, hips: [-0.15, 0.19, 0.06, -0.14, 0.12, 0.1], chest: [-0.3, 0.16, 0.08], head: [-0.38, 0.1, 0.14], R: { arm: [-0.24, 0.3, 0.12, 0] }, L: { arm: [-0.25, 0.9, 0.5, 0], curl: 0.1, spread: 0.8 } },
  { t: 0.27, e: 0.7, hips: [-0.1, 0.12, 0.03, -0.1, 0.06, 0.05], chest: [-0.2, 0.12, 0.04], head: [-0.26, 0.05, 0.08], R: { arm: [-0.24, 0.3, 0.12, 0] }, L: { arm: [1.7, 0.25, 1.2, 0.3], curl: 0.1, spread: 0.8 } },
  { t: 0.31, e: 0.4, hips: [-0.05, 0.08, -0.03, 0.04, -0.2, -0.08], chest: [0.12, -0.25, -0.16], head: [0.2, -0.2, -0.16], R: { arm: [-0.2, 0.7, 0.4, 0] }, L: { arm: [0.8, 0.5, 0.9, 0.2], curl: 0.2, spread: 0.7 } },
  { t: 0.35, hips: [-0.05, 0.09, -0.03, 0.05, -0.22, -0.09], chest: [0.14, -0.27, -0.17], head: [0.22, -0.2, -0.17], R: { arm: [-0.2, 0.7, 0.4, 0] }, L: { arm: [0.7, 0.5, 0.9, 0.2], curl: 0.2, spread: 0.7 } },
  { t: 0.45, e: 0.5, hips: [-0.06, 0.16, -0.06, 0.1, -0.5, -0.15], chest: [0.3, -0.6, -0.3], head: [0.3, -0.4, -0.2], R: { arm: [-0.3, 0.9, 0.4, 0] }, L: { arm: [0.2, 0.6, 0.6, 0], curl: 0.2, spread: 0.6 } },
  { t: 0.7, hips: [-0.08, 0.4, -0.08, 0.2, -0.7, -0.2], chest: [0.4, -0.6, -0.3], head: [0.5, -0.3, -0.2], R: { arm: [0.1, 0.3, 0.3, 0] }, L: { arm: [0.1, 0.25, 0.3, 0], curl: 0.3 } },
  { t: 1.2, hips: [-0.08, 0.5, -0.1, 0.24, -0.76, -0.24], chest: [0.44, -0.6, -0.32], head: [0.55, -0.3, -0.2], R: { arm: [0.1, 0.25, 0.3, 0] }, L: { arm: [0.1, 0.2, 0.3, 0], curl: 0.3 } },
];
const CLIPS: Record<HeroActionName, Key[]> = { broken: BROKEN, parry: PARRY, counter: COUNTER, finish1: FINISH1, finish2: FINISH2, finished1: FINISHED1, finished2: FINISHED2, claw: CLAW, chop: CHOP, aim: AIM, club: CLUB, shove: SHOVE, stagger: STAGGER, whistle: WHISTLE, haymaker: HAYMAKER, backhand: BACKHAND, slam: SLAM, sweep: SWEEP, thrust: THRUST, plunge: PLUNGE, cast: CAST, cleave: CLEAVE, shift: SHIFT, tilt: TILT, wring: WRING, sigh: SIGH, shrug: SHRUG, bounce: BOUNCE, hilt: HILT, lean: LEAN, cough: COUGH, halt: HALT, pointUp: POINT_UP, beckon: BECKON, pat: PAT, nod: NOD, slash1: SLASH1, slash2: SLASH2, slash3: SLASH3, hookFire: HOOK_FIRE, hookPull: HOOK_PULL, draw: DRAW, sheathe: [...DRAW].reverse().map((k, i, l) => ({ ...k, t: 0.46 - (k.t / 0.34) * 0.46, e: l[i - 1]?.e })), hit: HIT };

const A = new Pose(), B = new Pose();

/**
 * Lay an action over `pose` (the body's own pose, already built). Returns true while the sword should be in the hand.
 */
export function applyAction(name: HeroActionName, t: number, pose: Pose, S: Solver, c: ActionCtx): boolean {
  const keys = CLIPS[name], spec = ACTIONS[name];
  const tt = clamp(t, 0, spec.dur);
  let i = 0;
  while (i < keys.length - 2 && tt > keys[i + 1].t) i++;
  const k0 = keys[i], k1 = keys[i + 1];
  setKey(k0, pose, A, S, c); setKey(k1, pose, B, S, c);
  let u = clamp((tt - k0.t) / Math.max(1e-4, k1.t - k0.t), 0, 1);
  u = Math.pow(u * u * (3 - 2 * u), k1.e ?? 1);
  A.lerp(B, u, u);
  // fade in at once, fade out over the recovery
  const fade = FOE_FADE[name] ?? [0.05, 0.16], w = Math.min(fade[0] > 0 ? ss(0, fade[0], tt) : 1, ss(spec.dur, spec.dur - fade[1], tt));
  // the arms and trunk take the move whole; the pelvis only leans into it
  const hx = pose.hips.x + (A.hips.x - pose.hips.x) * w, hy = pose.hips.y + (A.hips.y - pose.hips.y) * w, hz = pose.hips.z + (A.hips.z - pose.hips.z) * w;
  const rx = pose.hipsRot.x + (A.hipsRot.x - pose.hipsRot.x) * w, ry = pose.hipsRot.y + (A.hipsRot.y - pose.hipsRot.y) * w, rz = pose.hipsRot.z + (A.hipsRot.z - pose.hipsRot.z) * w;
  pose.lerp(A, w, 0);
  pose.hips.set(hx, hy, hz); pose.hipsRot.set(rx, ry, rz);
  if (name === 'draw') return tt > spec.windup;
  if (name === 'sheathe') return tt < spec.strike;
  return name === 'slash1' || name === 'slash2' || name === 'slash3' || name === 'parry' || name === 'counter' || name === 'finish1' || name === 'finish2' ? true : c.armed;
}

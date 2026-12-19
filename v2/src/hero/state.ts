// What the player controller (or an NPC brain) tells a body every frame.
// The body never moves itself: it is placed at `pos`, turned to `facing`, and
// animates to match the velocity and mode it is given.

import type { FacePose } from './anim/face';

export interface Vec3Like { x: number; y: number; z: number }

/**
 * How the body is moving. The first seven are the Mover's own states (v2/src/actors/mover.ts `st`);
 * pass that field straight through. 'climb' and 'ladder' are for moves the Mover does not have yet.
 *
 * - move:   on foot or in the air under gravity. Idle, walk, run, sprint, jump and fall are all chosen
 *           from `vel`, `grounded` and `sprinting`.
 * - dodge:  the dash (0.4 s). The body lunges low along `vel`.
 * - zip:    hauled along the hook's line toward `hookTarget`.
 * - vault:  thrown over the lip at the end of a zip.
 * - glide:  hanging under the open umbrella.
 * - dive:   head-first freefall.
 * - stun:   the hard landing; the body crouches and gets up over the stun time.
 * - climb:  hand over hand up a wall straight ahead; holds are every 0.45 m of `pos.y`.
 * - ladder: on rungs every 0.3 m of `pos.y`, straight ahead.
 */
export type HeroMode = 'move' | 'dodge' | 'zip' | 'vault' | 'glide' | 'dive' | 'stun' | 'climb' | 'ladder';

/**
 * A one-shot move played over the body's mode. `t` is seconds since it began; the controller owns the
 * clock, so hit-stop is just not advancing `t`. Timings are in ACTIONS (anim/clips.ts).
 *
 * - slash1, slash2, slash3: the three-hit sword chain. Each has a wind-up, a strike and a recovery.
 * - hookFire: the left arm throws the hook at `hookTarget` (the Mover's grappleWindup).
 * - hookPull: the left arm hauls something toward the body (yanking a foe).
 * - draw, sheathe: the sword leaves or returns to the scabbard.
 * - hit: a flinch.
 * - cough, halt, pointUp, beckon, pat, nod: acting, for scenes. A fist to the mouth; a palm held up; a hand
 *   raised toward what is ahead and above; a come-on wave; a touch to the side; a nod.
 */
export type HeroActionName = 'slash1' | 'slash2' | 'slash3' | 'hookFire' | 'hookPull' | 'draw' | 'sheathe' | 'hit' | 'cough' | 'halt' | 'pointUp' | 'beckon' | 'pat' | 'nod'
  /* what a listener does: shift the weight, tilt the head, wring the hands, sigh, shrug, come up on the toes, rest a hand on the hilt, lean in */
  | 'shift' | 'tilt' | 'wring' | 'sigh' | 'shrug' | 'bounce' | 'hilt' | 'lean';

export interface HeroState {
  /** The feet, in the world. */
  pos: Vec3Like;
  /** Yaw of the body: forward is (sin facing, 0, cos facing), as in the Mover. */
  facing: number;
  /** World velocity, metres a second. Drives gait, lean, cloth and the air poses. */
  vel: Vec3Like;
  grounded: boolean;
  mode: HeroMode;
  /** True while sprinting; only changes the style of the run. */
  sprinting?: boolean;
  /** Where the eyes want to go, in the world (a point). Omit to look where the body is going. */
  lookAt?: Vec3Like | null;
  /** The anchor the hook flies to or hauls from, in the world. Needed for 'zip' and 'hookFire'. */
  hookTarget?: Vec3Like | null;
  action?: { name: HeroActionName; t: number } | null;
  /** True to carry the sword in the right hand; false to leave it in the scabbard. */
  armed?: boolean;
  /** Wind at the body, world metres a second. */
  wind?: Vec3Like | null;
  /** 0..1 how hot the vibro-edge glows. */
  edgeGlow?: number;
  /** 0..1 loudness, for a bark with no speech track: the mouth moves to it. */
  talk?: number;
  /** What the face is doing: speech shapes and feeling (anim/face.ts). Omit and it rests, blinks and breathes. */
  face?: FacePose | null;
  /** Where the eyes look, in the world; they move apart from the head. Omit and they follow `lookAt`, or wander. */
  gaze?: Vec3Like | null;
}

/** Ground height under a world point; yHint is the height the asker stands at, so a bridge is not mistaken for the street under it. */
export type GroundProbe = (x: number, z: number, yHint: number) => number;

export function idleState(): HeroState {
  return { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move' };
}

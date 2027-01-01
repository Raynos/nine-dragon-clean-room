// What the player controller (or an NPC brain) tells a body every frame.
// The body never moves itself: it is placed at `pos`, turned to `facing`, and
// animates to match the velocity and mode it is given.

import type { Breath } from '../move/breathing';
import type { BlowName } from './anim/blows';
import type { FacePose } from './anim/face';
import type { LoadPose } from './anim/loads';

export interface Vec3Like { x: number; y: number; z: number }

/**
 * How the body is moving. The first seven are the Mover's own states (src/actors/mover.ts `st`);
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
 * - down:   knocked off the feet, onto the back, away from where it faces. `down` says since when, and when it gets up.
 * - sit:    seated. `pos` is the floor under the hips and `facing` the way the sitter looks; `seat` is how high the seat
 *           is. Feet flat on the floor in front, hands on the thighs. `lookAt`, `face`, `talk` and one-shot actions work
 *           as they do standing. It takes 0.45 s to sit down or stand up. Standing, a body's feet are 0.36 m (at 1.75 m
 *           tall) in front of where it will sit: to sit down from a walk, stop there with the back to the seat and move
 *           `pos` to the seat over those 0.45 s, and the other way to stand up; the foot drawn back under the seat
 *           stays where it is and the other comes back under the body in one short step. A kettle carried for work
 *           stands on the knee with the hand on its handle.
 * - cower:  down on the heels, back rounded, head over the knees, arms over the head, shaking. `lookAt` is ignored.
 *           0.45 s down and up, where it stands. A hand that carries something for work keeps hold of it.
 *           Seated or cowering, everything that moves by itself (breath, sway, the shake) repeats every 2 s, to the
 *           bone, when no `lookAt` is given. All but the eyes and lids: they dart and blink when they will.
 */
// The new city's own (src/move/climber.ts), drawn by src/hero/anim/city-moves.ts from `wall`:
// - airdash: the dash in the air. wallrun: along or straight up a wall. hang: by the hands from a lip; mantle: up and over it.
// - swim: upright in deep water. dead: nothing is drawn, the picture is black.
export type HeroMode = 'move' | 'dodge' | 'zip' | 'vault' | 'glide' | 'dive' | 'stun' | 'climb' | 'ladder' | 'down' | 'sit' | 'cower'
  | 'airdash' | 'wallrun' | 'hang' | 'mantle' | 'swim' | 'dead';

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
/** How somebody goes down: onto the back, onto the face, onto the left or right side, or to a knee first and then over. */
export type FallWay = 'back' | 'front' | 'left' | 'right' | 'knee';
export type HeroActionName = 'slash1' | 'slash2' | 'slash3'
  /*
   * A fight's set pieces, in seconds. parry: the blade snapped across in front of the face, the flat of the free hand behind
   * it; there in two frames. counter: from the parry, flat across from left to right. finish1: run through, held, and
   * wrenched out; finish2: both hands, down from over the right shoulder to one knee. finished1, finished2: whoever that is
   * done to, on the same clock, standing 1.25 m off and face to face; the fall comes after (`down.way`: 'knee', 'right').
   * broken: the guard knocked wide open, then reeling with the head down; 0 to 1 over the whole of it, like `stagger`.
   */
  | 'parry' | 'counter' | 'finish1' | 'finish2' | 'finished1' | 'finished2' | 'broken' | 'hookFire' | 'hookPull' | 'draw' | 'sheathe' | 'hit' | 'cough' | 'halt' | 'pointUp' | 'beckon' | 'pat' | 'nod'
  /* what a listener does: shift the weight, tilt the head, wring the hands, sigh, shrug, come up on the toes, rest a hand on the hilt, lean in */
  | 'shift' | 'tilt' | 'wring' | 'sigh' | 'shrug' | 'bounce' | 'hilt' | 'lean'
  /*
   * A foe's blows. Their clocks are not seconds: 0 to 1 is the wind-up, however long the foe takes over it (the telegraph's
   * progress), 1 to 1.25 the blow itself in seconds, and from there to 2 the rest after it, however long that is.
   * chop: a chopper raised high over the right shoulder, then down. aim: a long gun brought to the shoulder and fired along
   * `hookTarget`. club: the long gun swung flat, from the right. shove: both hands, from the chest. stagger: knocked back,
   * 0 to 1 over the whole of it. whistle: two fingers to the mouth, the other arm thrown up to call somebody over.
   * haymaker: the right fist from far behind, round and across. backhand: the same fist back the other way, flat, at the
   * height of a head. slam: the right fist held high, then into the ground on one knee.
   * sweep: a long knife drawn back flat past the right shoulder, then across at the height of a chest. thrust: the knife
   * back at the hip, its point at you, then the whole body behind it. plunge: the knife in both hands over the head, then
   * down into a deep crouch (he is coming down from above).
   * cast: something on a rope, drawn far back behind the right shoulder, then thrown along `hookTarget`; the arm stays out
   * while the rope is. cleave: a blade on a pole in both hands, up over the head, then straight down in front.
   * claw: both arms thrown up and back, hands hooked, then raked down in front (a jiangshi's, from arms held out).
   */
  | 'chop' | 'aim' | 'club' | 'shove' | 'stagger' | 'whistle' | 'haymaker' | 'backhand' | 'slam' | 'sweep' | 'thrust' | 'plunge' | 'cast' | 'cleave' | 'claw';

/** World point at the wrist, or at the grip socket when a palm orientation is supplied. */
export interface ContactPoint extends Vec3Like {
  /** World directions from wrist to fingertips and out of the back of the hand. */
  palm?: { fingers: readonly [number, number, number]; back: readonly [number, number, number] };
  /** Put the point between the thumb and index pads, for a thin held prop. */
  pinch?: boolean;
  /** A separate grip for a hand supporting stock while the other uses a tool. */
  curl?: number;
  /** Preferred side of the bend, for example to keep a forearm above the floor. */
  elbow?: readonly [number, number, number];
}

export interface Contact {
  /** Put the right hand on the scabbard axis while drawing or returning the blade. */
  sheath?: { lift:number; weight:number };
  weight: number;
  /** Centre of a crouching stance, in world metres. Lets a performer
   * finish a last step onto the mark before putting weight on the hands. */
  stance?: Pick<Vec3Like, 'x' | 'z'>;
  left?: ContactPoint;
  right?: ContactPoint;
  /** Guide the right grip around the moving left upper arm. Radius is
   * measured in metres from the shoulder-to-elbow axis to the grip. */
  leftSleeve?: { radius: number; weight: number };
  /** How far to settle over both feet instead of shifting from hip to hip. */
  steady?: number;
  /** Reach from the waist as well as the shoulder. */
  lean?: number;
  /** Pitch relative to the current pose. Positive leans in. */
  bow?: number;
  tilt?: number;
  turn?: number;
  curl?: number;
}

/** Metres available to the jian in person space, Infinity on open sides. */
export interface SwordSpace {
  left: number; right: number; front: number;
  /** Forward clearance for the boot when the blade can pass above. */
  shin?: number;
  /** A counter or rail the blade can pass above. */
  overLeft: boolean; overRight: boolean; overFront: boolean;
  /** Unit direction and perpendicular distance to a glancing face. */
  nx: number; nz: number; gap: number;
  /** Point of first contact in the same space as his hands. */
  touch?: Vec3Like;
  /** A measured top edge where the point can travel above the contact. */
  rim?: boolean;
  /** The guard lifts the point while passing close to an obstacle. */
  lifted?: boolean;
  /** Catch a bollard or upright missed by the shoulder feelers. */
  edge?(palm: Vec3Like, dir: Vec3Like, length: number): void;
}

export interface HeroState {
  /** The two hands on a long shaft, timed by the live portion of the blow. */
  pole?: { move: 'ready' | 'guard' | 'cut' | 'thrust' | 'sweep'; load: number; strike: number; weight: number; arc?: number };
  contact?: Contact;
  /** What he carries, and how it weighs on him: somebody on his back, a child on each arm, a corner of a coffin (anim/loads.ts). */
  load?: LoadPose | null;
  /** The feet, in the world. */
  pos: Vec3Like;
  /** Yaw of the body: forward is (sin facing, 0, cos facing), as in the Mover. */
  facing: number;
  /** World velocity, metres a second. Drives gait, lean, cloth and the air poses. */
  vel: Vec3Like;
  grounded: boolean;
  /** Low overhead surface above the soles while he jumps, metres. */
  headroom?: number;
  /** what he stands on is moved, and he with it (up on a post, off it): his feet go along and are not left where they stood */
  carried?: boolean;
  mode: HeroMode;
  /** With mode 'wallrun': straight up it, or along it with the wall on the left (1) or the right (-1). */
  wall?: { up: boolean; side: number; /** Distance of the body axis from the running surface, m. */ gap?: number } | null;
  /** With modes 'hang' and 'mantle': the middle of the lip in his hands, in the world, and how far over it he is, 0 to 1. */
  lip?: (Vec3Like & {
    over: number;
    /** Rise per metre beyond the edge, for a pitched roof. */
    grade?: number;
    /** A rail inset this far from the wall he braces against (m). */
    rail?: number;
    /** Depth of the wall behind the lip under each boot, in metres. Null where there is only air. */
    brace?: { L: number | null; R: number | null };
  }) | null;
  /** On foot, stopped at the edge of a deadly drop: weight back, an arm out. */
  teeter?: boolean;
  /** With mode 'sit': the seat's height over `pos`, metres. Omit for a chair or a bench: 0.46. */
  seat?: number;
  /** Estimated seconds to the surface beneath a descending jump or umbrella. */
  floorIn?: number;
  /** True while sprinting; only changes the style of the run. */
  sprinting?: boolean;
  /** Where the eyes want to go, in the world (a point). Omit to look where the body is going. */
  lookAt?: Vec3Like | null;
  /** The anchor the hook flies to or hauls from, in the world. Needed for 'zip' and 'hookFire'. */
  hookTarget?: Vec3Like | null;
  /** `from`: for 'stagger' alone, the yaw in the world it was struck from, so that he reels the other way. Omit: from the front */
  action?: { name: HeroActionName; t: number; from?: number } | null;
  /** A blow of the one clip format (anim/blows.ts): which, and where in it, 0 to 3 (1 is the hit). It has the whole body, feet and all. */
  clip?: { name: BlowName | (string & {}); u: number } | null;
  /** How he carries himself between blows: hands, trunk and head as at the very start of this clip (anim/blows.ts), over whatever his legs do. */
  stance?: string | null;
  /** a line at his belt has him and he hangs on it: where it is fast, in the world, and whether he is hauling himself up it */
  rope?: (Vec3Like & { up: boolean; /** Room for his boots against a wall, metres. */ wall?: number }) | null;
  /** Planned drop to a moving deck, seconds to touchdown. Negative as the legs take the weight. */
  landsIn?: number;
  /** he is alive in that stance: it breathes, gives with his steps and shifts its weight. `phase`: his own (s), so that no two of a crew move together; `heat`: 0 watching, 1 about to go for somebody */
  life?: { phase: number; heat: number; /** Place in the stance clip (0 to 3) when a gesture follows a spoken line. */ gesture?: number | null } | null;
  /** Live opponent's weapon constraints. Wind is the duration of this tell, in seconds. */
  opponent?: { style: 'shield' | 'pitch' | 'gun' | 'general' | 'porter' | 'hawk' | 'han' | 'other'; phase: number; wind: number; attack: string; burstTime?: number };
  /** True to carry the sword in the right hand; false to leave it in the scabbard. */
  armed?: boolean;
  /** A load on the forearm and the long coat change how the Courier
   * stands, even when the blade is down. Choreographed poses opt out. */
  travelling?: boolean;
  /** Measured exertion through a run and its recovery. */
  breathing?: Breath;
  /** Weight over the feet as he turns his gaze down past the lapels, 0..1. */
  peering?: number;
  /** How far he brings a drawn point across his coat in a narrow space. */
  guardRoom?: number;
  /** Room for the blade through the swing and its recovery. */
  elbowRoom?: SwordSpace;
  /**
   * What the right hand has in it for good, and so how it is carried: 'chopper' low at the side, up and ready when `armed`;
   * 'long' a long gun across the body in both hands, lower and forward when `armed`; 'kettle' hanging at the side and
   * 'paddle' upright before the shoulder, which stay so through whatever else the body does; 'lantern' a lantern on a stick,
   * upright before the shoulder too, lifted high through a blow's wind-up and swung down with the blow, whatever the blow is; 'fists' nothing, and both
   * fists up before the chest when `armed`; 'claws' nothing, both arms straight out in front, and the whole body stiff: feet
   * together, legs that do not bend, and off the ground (`grounded` false) it goes up and comes down as a plank does. Omit for what the body was made holding (its outfit's `held`), or for the
   * Courier's sword.
   */
  carry?: 'chopper' | 'long' | 'kettle' | 'paddle' | 'fists' | 'blade' | 'lantern' | 'claws';
  /** the left arm is bound behind the small of the back, whatever the rest of the body does */
  tied?: boolean;
  /**
   * With mode 'down': seconds since it fell; `up`, the second at which it starts to get up again (omit: it stays down).
   * Not `grounded`: it is thrown, and tumbles the way it flies until it lands; `turn` (rad) is how far it has gone head over
   * heels by now (going over a rail). `way`: how it falls and lies ('knee' is `knee`); omit: onto the back.
   * `knee`: beaten, and not thrown: down on a knee first, held up by what is in the hand, and then over onto the side,
   * propped on a forearm with the head hanging. Getting up goes back the same way.
   */
  /** how deep he goes into his knees on top of whatever he does, 0 to 1: for him whose blows are read off that */
  dips?: number;
  /** a boxer: his left foot is the one ahead, where he stands and wherever a step takes a foot home */
  leads?: boolean;
  down?: { /** he stays there: how his arms and legs have come to lie, 0, 1 or 2 */ lies?: number; /** nothing threw him: his knees go first, and then the rest of him, forward */ crumples?: boolean; t: number; up?: number; /** gets up in so many seconds from `up` on, by hands and knees (else at once, by a crouch) */ gets?: number; knee?: boolean; way?: FallWay; turn?: number } | null;
  /**
   * Struck: `from`, the way the blow came from (rad, as `facing`: atan2 of the striker's x and z from here), `t` seconds
   * since, `power` 0 to 1 (omit: 1), `high` where it landed, -1 the legs, 0 the body, 1 the head (omit: the body). The body
   * goes with the blow, away from where it came from, and comes back: it lies on top of whatever else it is doing.
   */
  blow?: { from: number; t: number; power?: number; high?: number; /** he caught it on what he holds: his hands take it, and give */ caught?: boolean } | null;
  /** Wind at the body, world metres a second. */
  wind?: Vec3Like | null;
  /** 0..1 how hot the vibro-edge glows. */
  edgeGlow?: number;
  /** 0..1 loudness, for a bark with no speech track: the mouth moves to it, and the hands (see `speak`). */
  talk?: number;
  /**
   * Over 0 while they are the one speaking. A hand comes up and beats with the voice. (`talk`, or mouth shapes in `face`,
   * say the same without it; a line with no voice needs it.)
   */
  speak?: number;
  /** Over 0 while somebody is speaking to them: they nod, do something with their arms and shift their weight. */
  listen?: number;
  /**
   * Over 0 while something has stopped them where they stand, and `lookAt` says where it is: the head and the chest go back
   * until they see it, the mouth falls open, and a hand shades the eyes, points, or covers the mouth.
   */
  stare?: number;
  /** What the face is doing: speech shapes and feeling (anim/face.ts). Omit and it rests, blinks and breathes. */
  face?: FacePose | null;
  /** A gasp or wince in a silent scene. The mouth moves without calling for a speaker's hand gestures. */
  silentFace?: boolean;
  /** Where the eyes look, in the world; they move apart from the head. Omit and they follow `lookAt`, or wander. */
  gaze?: Vec3Like | null;
}

/** Ground height under a world point; yHint is the height the asker stands at, so a bridge is not mistaken for the street under it. */
export type GroundProbe = ((x: number, z: number, yHint: number) => number) & {
  /** Place a new footfall inside a usable tread, before the boot comes down. */
  plant?: (x: number, z: number, yHint: number, yaw: number) => { x: number; z: number } | null;
  /** Rise over run along the way he goes, if the asker knows it: then nothing is felt before and behind him. */
  rise?: () => number;
  /** How far a sole there is turned down at the toes (rad), looking along `yaw`: from the floor's own slope, if it is known. */
  tilt?: (x: number, z: number, yaw: number) => number;
  /** The floor under a foot in its stride there, if it is known. */
  under?: (x: number, z: number, y: number, near?: number) => number | null;
};

export function idleState(): HeroState {
  return { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move' };
}

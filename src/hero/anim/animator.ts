// The body's motion, made every frame from what it is told: velocity, mode
// and what is underfoot. Feet are planted in the world and stay there until
// the gait lifts them, so nothing slides; the pelvis, spine, arms and head are
// then hung on the feet. One-shot moves from clips.ts are laid over the top.
import { Quaternion, Vector3 } from 'three/webgpu';
import { Pose, Solver } from './pose';
import { staff } from './staff';
import { ACTIONS, applyAction, type ActionCtx } from './clips';
import { Flow } from './flow';
import { Suspension } from './suspension';
import { inSheath, SASH, stow, type Scabbard } from './stow';
import { SWORD } from '../jian';
import { spread } from '../../move/canopy';
import { BLOWS, MORE, hipsOf, poseBlow, type BlowName, type Blow, type Life, type Step } from './blows';
import { oppose, release } from './opponent';
import { CityMoves } from './city-moves';
import { Loads } from './loads';
import { Face, type FacePose } from './face';
import type { FallWay, GroundProbe, HeroState } from '../state';
import type { Rig, Side } from '../skeleton';
import { clamp, lerp, rng, ss, type Rng } from '../rng';

const SIDES: Side[] = ['L', 'R'];
const TAU = Math.PI * 2;
const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

class Foot {
  /** the tread it goes for is one of a stair up */ up = false; /** or of one down */ down = false; /** and how steep his way was when it left the floor (rise over run) */ rose = 0; /** the last floor felt under it on its way, and how many pictures ago */ felt = 0; since = 9; /** its beat has come and it waits for the other one */ due = false;
  planted = true;
  /** Ball of the foot in the world, and the body yaw the foot was set down at. */
  x = 0; y = 0; z = 0; yaw = 0;
  slope = 0;
  fx = 0; fy = 0; fz = 0; fyaw = 0; fslope = 0;
  /** Where the foot left the ground, from the body. */
  ox = 0; oz = 0;
  tx = 0; ty = 0; tz = 0;
  u = 1; dur = 0.25; lift = 0.05;
  stance = 0; pitch = 0;
  /** World slide of the planted ball in the last update, metres: the test reads it. */
  slid = 0;
  /** in a blow (blows.ts): the step it is on, or the last it took; and a step of its own to catch up with the body (s left) */
  step: Step | null = null; catch = 0;
  /** and whether it is behind him, to be drawn after him over the floor */
  drawn = false;
  /** and whether it was in the air already when that step began: then it sets out from him, not from a place in the world */
  flew = false;
  /** in his stride: snatched up off its beat, left behind or beside him */
  torn = false;
  /** how much of the way he goes the one he pushes off from still goes with him: it comes down, and stays behind till the leg is straight */
  along = 1;
  /** he stops himself on it, out of his walk, as a blow begins: see BRACE */
  brace = false;
  constructor(readonly side: Side, readonly sx: number) {}
}

/** Cadence, in strides a second, and the share of a stride a foot is down, for a ground speed. */
export function gait(speed: number, sprint: boolean, slope = 0) {
  const run = ss(2.6, 5.6, speed);
  // on stairs and steep ground the steps come shorter and quicker, or one stride spans three treads and the knee meets the chest;
  // and shorter still on the way down, or the foot behind is folded up level under him while the one before him reaches for the next tread
  const steep = ss(0.12, 0.5, Math.abs(slope));
  const hz = (0.86 + 0.13 * Math.min(speed, 7.5) + (sprint ? 0.12 : 0)) * (1 + (slope < 0 ? 0.9 : 0.5) * steep);
  const reach = (0.86 - 0.07 * run) * (1 - (slope < 0 ? 0.45 : 0.3) * steep);
  const duty = speed > 0.05 ? clamp((reach * hz) / speed, 0.2, 0.62) : 0.62;
  return { hz, duty, run, stride: speed / hz };
}

const _v = new Vector3(), _w = new Vector3(), _q = new Quaternion(), _aim = new Vector3(), _blade = new Vector3(), _edge = new Vector3(), _hp = new Vector3();

/**
 * The body's weight against a change of speed (the animator's `sway`). A push of 1 m/s2 leans it `gain` rad/s2; the spring
 * (`k`, `c`: nine turns a second, a little over half damped) brings it back. A run stopped dead (6.3 m/s lost in a tenth of
 * a second) leans it back about 0.15 rad, most a little over a tenth of a second later, and it rocks 0.02 past upright before
 * it rests. `most`: the hardest push it feels, m/s2; `far`: the furthest it leans, rad; `shift`, `sit`: how far the hips go
 * with the lean and how far down, metres a radian for a body 1.75 m tall; `brake`: how much further down when it leans back.
 */
export const SWAY = { k: 81, c: 9.9, gain: 0.42, most: 70, far: 0.24, shift: 0.22, sit: 0.25, brake: 0.4 };
/**
 * The legs' spring on landing: `take` of the fall's speed goes into it, and it gives about 11 cm under a jump's 4.9 m/s
 * (it was 1.5 cm: nobody was seen to land); `most` is the most speed it takes, so a long fall, which has a pose of its
 * own for the knees, does not fold them shut.
 */
/**
 * Talking and listening (Animator.converse). `hand`: a speaker's hand at rest in a gesture, as the upper arm forward and out,
 * the elbow's bend and the forearm's turn (rad); `beat`: how far the elbow opens, the head dips and the chest goes on a loud
 * sound. `nod`: a listener's nod (rad), `nods` and `hold`: the least and the spread of seconds between nods, and between
 * changes of the arms. `arms`: the listener's arms, the same four numbers. `shift`: how much further the weight goes over.
 */
export const CONVERSE = {
  hand: [0.56, 0.26, 1.6, 0.1], beat: [0.42, 0.1, 0.045], nod: 0.2, nods: [2.2, 2.6], hold: [5, 4], shift: 0.6,
  arms: { fold: [0.32, 0.12, 1.72, 1.25], hip: [-0.28, 0.5, 1.55, 1.0], back: [-0.2, 0.16, 1.45, 2.0] },
};
/**
 * Staring up at something (Animator.stare). `steep`: the neck alone sees this far up (rad); `back`: of what is steeper, how
 * much goes into the spine, the chest, the neck and the head; `hips`: how far the hips come forward under it (m a rad).
 * The hands: where the wrist goes from the head's joint [across to its own side, up, forward] (m at 1.75 m tall) and where
 * the elbow points; `point`: the arm that points, as Solver.arm has it, its first number added to how steep it is.
 */
export const STARE = {
  steep: 0.45, back: [0.2, 0.36, 0.16, 0.2], hips: 0.1,
  shade: { at: [0.09, 0.1, 0.12], pole: [0.8, -0.5, 0.3] },
  mouth: { at: [0.045, -0.085, 0.125], pole: [0.5, -0.85, 0.1] },
  head: { at: [0.115, 0.12, 0.03], pole: [0.9, 0, 0.45] },
  point: [1.6, 0.4, 0.14, 0.2],
  face: { jaw: 0.24, browUp: 0.7, wideEyes: 0.6 },
} as const;
/**
 * Beaten (Animator.poseKnee), in seconds from the blow: on the knee by `knee`; from `over[0]` to `over[1]` he goes over onto
 * his side. Getting up, from the second he is told to: back on the knee from `rise[0]` to `rise[1]`, on his feet by `rise[2]`.
 */
/** how somebody who stays down has come to lie on his back: legs (forward, out, knee), arms (forward, out, elbow, turn), his head to one side. 0 is poseDown's own */
const LIES = [
  { legL: [0.78, 0.14, 1.35], legR: [0.1, 0.18, 0.2], armL: [-0.05, 1.25, 0.55, 0], armR: [0.95, 1.05], head: 0.5, heels: [0, 1] },
  // (a hand on his belly, both legs long, his face to the other side)
  { legL: [0.1, 0.26, 0.12], legR: [0.08, 0.2, 0.16], armL: [0.42, 0.3, 1.45, -0.5], armR: [1.35, 0.35], head: -0.95, heels: [1, 1] },
  // (flung out: an arm up beside his head, one knee fallen outward)
  { legL: [0.3, 0.62, 1.0], legR: [0.1, 0.34, 0.12], armL: [-0.03, 2.25, 0.7, 0], armR: [1.15, 0.7], head: 0.85, heels: [0.6, 1] },
] as const;
/** from here on in a stagger (share of it) he is on his way back into the way he stands */
const REEL_ENDS = 0.42;
/** how far down the hips go in a full dip (HeroState.dips; m, on somebody 1.75 m tall) */
const DIPS = 0.21;
export const KNEE = { knee: 0.34, over: [1.15, 1.75], rise: [0, 0.5, 1.15] } as const;
/**
 * Struck (Animator.struck): the body is at its furthest `peak` s after the blow and back in `dur`. How far, for a blow of
 * full power: the hips (m), the spine and chest (rad) with it, the head against it first; `side`: the lean and the twist of
 * one from the side; `low`: how far the hips drop when it is the legs that are hit. It is held at its furthest for `hold`,
 * and a foot gives `step` (m) under him the way he is pushed.
 */
export const BLOW = { peak: 0.034, hold: 0.05, dur: 0.8, hips: 0.2, spine: 0.36, chest: 0.6, head: 0.42, side: [0.55, 0.4], low: 0.26, step: 0.32 } as const;
const TRUNK_ONLY: ReadonlySet<string> = new Set(['nod', 'shift', 'tilt', 'lean', 'bounce', 'sigh']);
export const LAND = { k: 75, damp: 0.75, take: 0.48, most: 3.4 };
const DECAY = LAND.damp * Math.sqrt(LAND.k), PULSE = Math.sqrt(LAND.k - DECAY * DECAY);
/** seconds to sit down, to stand up, to drop into a cower or to come out of one */
const SEAT_TIME = 0.45;
/** how far the heels come up when it is down on them */
const HEEL = 0.8;
/** how far under the hand that carries it a kettle's foot is, for a body 1.75 m tall */
const KETTLE_HANG = 0.375;
const ease = (w: number) => w * w * (3 - 2 * w);
/**
 * Blows. `in`: a blow is blended in over this long from the pose last shown (s); `out`, `run`: let go, it goes over into
 * what he does next in this long, standing or on the move. `leg`: a planted foot this far from the body is let go and comes
 * after it, in `catch` s; `heel`: how far a foot trailing behind comes up onto its ball (rad).
 */
/** how far a standing foot may pull the hips down in a blow (m) before it is let go */
const PULL = 0.1;
/** how much faster than he goes the rear foot is drawn after him (m/s) */
const DRAWN = 2.1;
/** the leg he pushes off with out of a stride: how straight it gets (a share of its length), and how much further back than its hip's reach the ball of the foot is, with the heel up and the ankle before it (m) */
const PUSHED = 0.96, BALL = 0.08;
/** and how fast one that comes down out of his stride stops going with him, a sixtieth of a second */
const STAYS = 0.72;
/** how far he leans into a run in to somebody, at the full speed of it (rad), and that speed (m/s) */
/** faster than this (m/s) a clip that `runs` leaves him the legs he is running on */
const RUNS = 1.4;
const LEANS = [0.3, 14] as const;
/** when in a blow the hips are lowest and furthest: from the hit until he gets up */
const LUNGE = [1, 1.3, 1.6, 1.9, 2.2] as const;
/** how far the hips come down after a leg that has just landed, in a sixtieth of a second */
const SINKS = 0.04;
/** s: on a stair he is off it with both feet no longer than on a level floor */ const ALOFT = 0.1;
/** the spring his hips are on where he goes up or down a stair (1/s), and how much faster or slower than the stair itself they may go (m/s: 3 cm in a sixtieth) */ const GLIDE = { k: 24, most: 1.8 };
/** m: going up a stair, a foot goes over the line of its edges, and they lie half a tread before the middles it goes from and to */ const EDGE = 0.13;
/** (rise over run) and that line goes up so much steeper than his own way */ const STEEPER = 0.1; /** the share of EDGE for a foot that leaves a level floor: its first edge is half a stride off */ const FLAT = 0;
/** pictures ahead that it looks for a step in its way, and m that it stays over one */ const AHEAD = 1, CLEARS = 0.01; /** m: the furthest it goes up or down in one picture, beside his own climb */ const HOPS = 0.1; /** and down a stair, where he begins to fall in the same picture */ const FALLS = 0.085; /** (rise over run) down from a level floor, a foot stays up until it is over the line of the stair, and that is taken to be this steep */ const STEEP = 0.8; /** how soon a foot goes up from a landing on its way down: gently, or he is off the floor before the other one is on its tread */ const PARTS = 2; /** pictures that it still goes by the last floor it felt under it, when there is no ray left for another */ const HOLDS = 2; /** pictures before it lands that a foot is over its tread, going down */ const SETTLED = 1.5; /** m */ const LANDS = 0.12; /** m: and one that stays where it was seen to land has so much of its tread beyond it */ const KERB = 0.03;
/** how early one that goes down a stair comes to its line before it lands */ const DOWNS = 3; /** of the toes up before it lands: so much of it going up a stair */ const TOES = 0.4;
/** going up, the foot he stands on waits until the other one is so far through its swing, */ const WAITS = 0.5; /** unless it is so far behind him (m); */ const TRAILS = 0.4; /** and once the other one is, it goes when it is this far behind (m) */ const LEAVES = 0.25;
/** rad: how far he comes up onto the ball of the foot he leaves behind him on a stair */ const PEELS = 0.7;
/** m: and so far over that line */ const OVER = 0.025;
/** of half a stride: the longest step down a stair, for one who walks, and for one who runs (kept as short, he came down where the stair was still far under him) */ const STRIDES = 1.2, LEAPS = 1.8; /** and up one */ const UPS = 1.4;
/** of its swing: from here on it goes to the tread it has chosen */ const CHOSEN = 0.55; /** m: unless he turns or stops, and it would be this far off */ const ANEW = 0.6; /** (in the last fifth of it no other one at all) */ const LATE = 0.8;
/** and how early it comes down to that line before it lands, going up. Still a hand over its tread one picture before, it fell the rest at once, and what makes jumps soft (flow.ts) held it up there for as long as it was to stand */ const LOWERS = 2.5;
/** a foot's least way from its hip, of the leg's length: a knee folded by 160 degrees */
const FOLD = 0.175;
/** and in a blow no leg is quite straight: of its length. (From straight, a foot that comes 3 cm nearer throws the knee out by 12) */
const BENT = 0.985;
/** How straight a leg is under somebody who only stands there: of all its length, hip to ankle. Residents, Ren, Ren with a blade out; and how much less the leg without his weight on it */
const TALL = { rest: 0.994, ren: 0.972, armed: 0.958, loose: 0.009, /** and no more than this, whatever he does */ end: 0.994 };
/** a step in brakes: at this speed he still goes so many seconds' worth of it (combat/fighter.ts, stepPace) */
const COMES = 0.05;
/** a foot that only comes after the body in a blow: half a stance behind */
const FOLLOW: Record<Side, readonly [number, number, number]> = { L: [0.15, -0.3, 0.35], R: [-0.15, -0.3, -0.35] };
/** the foot he stops himself on when a blow begins out of his walk: so far before his hips (of 1.75 m), further for each m/s he still has, in so many s */
const BRACE = { on: 0.16, by: 0.12, in: 0.16 } as const;
/** m/s a foot goes up at most that is snatched up off the beat of his stride */
const RISES = 5;
/** the same for one whose left foot leads: it stays ahead of him, also when the next punch begins before it was home */
const LEADS: typeof FOLLOW = { L: [0.13, 0.12, 0], R: [-0.15, -0.3, -0.45] };
/** how fast he gets up out of a blow once the fight has let go of it, as a share of the pace it had */
const RISE = 0.7;
export const BLEND = { /** from the last pose shown into: a blow of his own, one that lands on him, anything else (s) */ in: 0.1, hurt: 0.09, over: 0.13, out: 0.34, run: 0.18, leg: 0.74, catch: 0.13, heel: 0.95 } as const;
const _hips = new Vector3(), _turn = new Quaternion(), _unturn = new Quaternion(), _eul = new Euler();
const _knee = { L: new Vector3(), R: new Vector3() };
export class Animator {
  readonly S: Solver;
  private readonly sheath?: Scabbard;
  /** on walls, lips and in water */
  private readonly city: CityMoves;
  private readonly loads: Loads;
  readonly pose = new Pose();
  readonly feet: Record<Side, Foot> = { L: new Foot('L', 1), R: new Foot('R', -1) };
  phase = 0; speed = 0;
  /** Rise over run of the ground along the way it is going, smoothed. */
  slope = 0;
  /** True while the sword belongs in the hand; 0..1 how far the umbrella is open. */
  swordInHand = false; umbrella = 0;
  private reaching = 0;
  divingGrip = false;
  private tuck = 0;
  closing = -1;
  private braceF = 0; private braceS = 0;
  private reachFloor = 0; private loadAtFloor = 0; private bankAtFloor = 0;
  hooked = false;
  private readonly hung = new Suspension();
  /** The face: morph weights and the jaw, eye and lid angles. */
  readonly face: Face;
  private readonly travellingFace: FacePose = {};
  /** Seconds of the last update, for the budget test. */
  private tmp = new Pose(); private tmp2 = new Pose(); private tmp3 = new Pose();
  private r: Rng;
  private t = 0; private first = true;
  private pvx = 0; private pvz = 0; private ax = 0; private az = 0; private pFacing = 0; private yawRate = 0;
  /** what this body was made holding: how it is carried when the state does not say (state.ts, `carry`) */
  carry: HeroState['carry'] | null = null;
  private wSit = 0; private wCower = 0; private seat = 0.46;
  private wStiff = 0; private sinceLand = 9;
  private wAir = 0; private wDown = 0; private wCarry = 0; private wGlide = 0; private wDive = 0; private wZip = 0; private wDodge = 0; private wStun = 0; private wClimb = 0; private wLadder = 0; private wArmed = 0;
  private dipsNow = 0; private downLies = 0; private downCrumples = false; private wThrown = 0; private thrownT = 0; private wRope = 0; private ropeT = 0; private hauls = 0; private haul = 0;
  private stunT = 0; private downT = 9; private downUp = Infinity; private downGets = 0; private downKnee = false; private downWay: FallWay = 'back'; private downTurn = 0; private airT = 0; private wasGrounded = true; private lastVy = 0;
  private tailOn = false; private readonly tail: NonNullable<HeroState['action']> = { name: 'slash1', t: 0 };
  private land = 0; private landV = 0; private drop = 0; private wasMoving = false;
  private fromJump = false;
  /** The last unsupported frame distinguishes a fall from a stair tread.
   * The controller already reports its sticky downward speed on contact. */
  landsFromJump(st: HeroState): boolean {
    return !!st.travelling && st.grounded && this.airT > .11 && this.lastVy < -3 && this.wAir > .52
      && !st.action && !st.clip && !st.load;
  }
  /** the clip whose beginning is how he stands (state.ts, `stance`), and how much of it he does */
  private restsAs: Blow | null = null; private wRests = 0; private heat = 0;
  private readonly living: Life = { hand: [0, 0, 0], blade: [0, 0], trunk: [0, 0], lean: 0, off: [0, 0, 0], shrug: 0 };
  /** the blow he is in, or is coming out of: its phase, how long since it was let go (s), and how fast its phase then runs on */
  /** `pace`: phases a second, as the fight last ran it */
  /** 0 to 1: how far his hips and feet are the run's under a clip that `runs` */ private runsNow = 0;
  private blow: { clip: Blow; name: string; u: number; out: number; pace: number; /** how far forward his hips were last shown (m) */ ahead: number } | null = null;
  /** the pose last shown, the pose a change began from, and how long that has to go (s) */
  private wasInBlow = false; private cut = 0;
  private support = 1; private supportT = 4; private shift = 0; /** set: standing, he rests on this leg (1 or -1) and changes it only seconds after it is null again. Null for everybody but him behind the title, whose first picture shows him so */ onLeg: 1 | -1 | null = null;
  private lookYaw = 0; private lookPitch = 0; private glanceYaw = 0; private glancePitch = 0; private glanceT = 1;
  private blinkT = 2; private flip = 0;
  private holds: Record<string, { k: number; y: number; from: number; u: number }> = {};
  private restBall: Record<Side, Vector3>; private restVec: Record<Side, Vector3>;
  private plant: GroundProbe['plant']; private tilt: GroundProbe['tilt']; private under: GroundProbe['under'];
  private ballH: number; private s: number; private legMax: number;
  private runBlend = 0;
  /** the weight of the body: which way it leans against a change of speed, as a turn (rad) along the world's x and z, and how
   *  fast that is changing. A spring, so it comes a moment after the push and swings back past upright before it rests. */
  private swayX = 0; private swayZ = 0; private swayVX = 0; private swayVZ = 0;
  /** how much of a stride is in the arms and the hips, 0 to 1: it follows the speed, a little late */
  private amp = 0;
  private lx = 0; private ly = 0; private lz = 0;
  /** talking and listening (converse()): how much they speak, how loud just now, how much they listen */
  private spk = 0; private loud = 0; private lis = 0; private cv = 0;
  /** the speaker's hands: until the next change of them (s), which (0 right, 1 left, 2 both, 3 neither), how much of each is up, and a lean of the head */
  /** staring up: how much, how steep past the neck's own, and which way they do it this time (-1: not chosen yet) */
  private stW = 0; private stUp = 0; private stAng = 0; private stKind = -1; private stOn = false;
  private cvT = 0; private cvHands = 3; private cvR = 0; private cvL = 0; private cvTilt = 0;
  /** the listener's: until the next nod and the next change of arms (s), the nod's clock (under 0: none) and count, the arms (CONVERSE.arms) and how much of each */
  private nodT = 1; private nod = -1; private nodN = 1; private lsT = 0; private lsArms = 0; private readonly lsW = [0, 0, 0, 0]; private lsTilt = 0;

  /** 0 upright .. 1 bent with age. */
  stoop = 0;
  /** How much further from the body the arms hang at rest, radians: for somebody whose coat's skirt is wider than her shoulders. */
  armOut = 0;
  /** An optional relaxed stance for the pooled crowd. Authored actors use
   * their own marks, expression tracks and contacts. */
  street: { phase: number; side: number; pace: number; rest: number } | null = null;
  /** every change of move starts from the pose he was last seen in (flow.ts); what he was doing, to tell when it changes */
  private readonly flow: Flow; private readonly stands = { L: true, R: true };
  /** how long a foot has been off the floor: 0 to 1 */
  /** how surely the left hand holds the shaft in the right one, and the bones that see to it */
  private held = 1; private readonly arms: readonly number[];
  private readonly free = { L: 0, R: 0 }; private did = ''; private actT = 0; private blowT = Infinity; private hits = 0; private hit = 0; private acts = 0;
  constructor(readonly rig: Rig, grips: Record<string, { q: Quaternion; pos?: Vector3 }>, seed = 1, lidClose = 0.8) {
    this.S = new Solver(rig, grips);
    if (grips.sheath?.pos) this.sheath = grips.sheath;
    this.city = new CityMoves(this.S, rig, rig.m.H / 1.75);
    this.loads = new Loads(this.S, rig, rig.m.H / 1.75);
    this.flow = new Flow(rig); this.arms = ['armL', 'foreL', 'handL', 'armR', 'foreR', 'handR'].map((n) => rig.id[n]);
    this.r = rng(seed * 31 + 7);
    this.face = new Face(rng(seed * 53 + 3), lidClose);
    const id = rig.id, P = rig.restPos;
    this.restBall = { L: P[id.toeL].clone(), R: P[id.toeR].clone() };
    this.restVec = { L: P[id.toeL].clone().sub(P[id.footL]), R: P[id.toeR].clone().sub(P[id.footR]) };
    this.ballH = P[id.toeL].y;
    this.s = rig.m.H / 1.75;
    this.legMax = (this.S.thigh + this.S.shin) * 0.994;
    this.supportT = 3 + this.r() * 5;
  }

  /** Advance by dt seconds toward what st says. ground gives the height under a world point. */
  update(dt: number, st: HeroState, ground: GroundProbe | null = null) {
    const S = this.S, p = this.pose, s = this.s;
    const sinF = Math.sin(st.facing), cosF = Math.cos(st.facing);
    this.plant = ground?.plant; this.tilt = ground?.tilt; this.under = ground?.under; const climbs = this.climbs = ground?.rise?.() ?? 0; this.descends = climbs < -0.1; this.stair = ss(0.08, 0.2, Math.abs(climbs));
    const gnd = (x: number, z: number) => (ground ? ground(x, z, st.pos.y) : st.pos.y);
    const vx = st.vel.x, vz = st.vel.z, speed = Math.hypot(vx, vz);
    const vf = vx * sinF + vz * cosF, vs = vx * cosF - vz * sinF;
    const seated = st.mode === 'sit' || st.mode === 'cower';
    // (made already seated: it does not sit down in front of whoever comes round the corner)
    if (this.first) { if (st.mode === 'sit') this.wSit = 1; if (st.mode === 'cower') this.wCower = 1; }
    if (this.first) { this.pvx = vx; this.pvz = vz; this.pFacing = st.facing; this.plantBoth(st, gnd); this.first = false; this.lx = st.pos.x; this.ly = st.pos.y; this.lz = st.pos.z; }
    // moved somewhere else at once (a respawn, a door): the feet come along, mid-stride
    const jx = st.pos.x - this.lx, jy = st.pos.y - this.ly, jz = st.pos.z - this.lz;
    // (or from one floor to another half a metre off it, in one picture: no step does that)
    const warped = jx * jx + jy * jy + jz * jz > 2.25 || (st.grounded && this.wasGrounded && Math.abs(jy) > 0.5);
    // (and who stands still where he was put stands there, however he was running before)
    if (warped && st.grounded && (st.travelling || (speed < 1 && !this.blow))) this.plantBoth(st, gnd);
    else if (warped) for (const sd of SIDES) { const f = this.feet[sd]; f.x += jx; f.y += jy; f.z += jz; f.fx += jx; f.fy += jy; f.fz += jz; }
    if (warped || dt > 0.25) this.flow.reset();
    this.lx = st.pos.x; this.ly = st.pos.y; this.lz = st.pos.z; this.goneX = warped ? 0 : jx; this.goneZ = warped ? 0 : jz;
    if (st.carried && !warped) for (const f of [this.feet.L, this.feet.R]) { f.x += jx; f.y += jy; f.z += jz; f.fx += jx; f.fy += jy; f.fz += jz; f.tx += jx; f.ty += jy; f.tz += jz; }
    this.t += dt;
    let pushX = 0, pushZ = 0;
    if (dt > 0) {
      pushX = (vx - this.pvx) / dt; pushZ = (vz - this.pvz) / dt;
      this.ax = damp(this.ax, pushX, 9, dt); this.az = damp(this.az, pushZ, 9, dt);
      this.yawRate = damp(this.yawRate, wrap(st.facing - this.pFacing) / dt, 10, dt);
    }
    this.pvx = vx; this.pvz = vz; this.pFacing = st.facing;
    this.speed = speed;
    const af = this.ax * sinF + this.az * cosF, as = this.ax * cosF - this.az * sinF;

    // ---- which pose owns the body
    const m = st.mode, onGround = seated || (st.grounded && (m === 'move' || m === 'stun' || m === 'dodge' || m === 'down'));
    // ---- weight. Whoever moves them stops and turns them in a tenth of a second, which is right for the thumb and wrong for
    // the eye: nothing that heavy does it. So the body answers a moment late and for half a second: it leans against the
    // change (back into a stop, forward into a start, into a turn), sits into it, and comes back a little past upright.
    {
      const live = onGround && m === 'move' && !seated, mag = Math.hypot(pushX, pushZ), cut = live && mag > 1e-6 ? Math.min(1, SWAY.most / mag) : 0;
      for (let left = Math.min(dt, 0.1); left > 1e-6; left -= 1 / 90) {
        const h = Math.min(left, 1 / 90);
        this.swayVX += (-SWAY.k * this.swayX - SWAY.c * this.swayVX + SWAY.gain * pushX * cut) * h; this.swayVZ += (-SWAY.k * this.swayZ - SWAY.c * this.swayVZ + SWAY.gain * pushZ * cut) * h;
        this.swayX += this.swayVX * h; this.swayZ += this.swayVZ * h;
      }
      const far = Math.hypot(this.swayX, this.swayZ);
      if (far > SWAY.far) { this.swayX *= SWAY.far / far; this.swayZ *= SWAY.far / far; }
    }
    const swayF = this.swayX * sinF + this.swayZ * cosF, swayS = this.swayX * cosF - this.swayZ * sinF, sat = Math.hypot(swayF, swayS);
    this.wSit = clamp(this.wSit + (m === 'sit' ? dt : -dt) / SEAT_TIME, 0, 1); this.wCower = clamp(this.wCower + (m === 'cower' ? dt : -dt) / SEAT_TIME, 0, 1);
    if (m === 'sit') this.seat = st.seat ?? 0.46;
    // (a jiangshi: carry 'claws'. Standing or in the air it is a plank; knocked down it lies as anybody does)
    const stiff = (st.carry ?? this.carry) === 'claws' && m === 'move';
    if (this.first && stiff) this.wStiff = 1;
    this.wStiff = damp(this.wStiff, stiff ? 1 : 0, 9, dt);
    const landing = this.landsFromJump(st);
    this.fromJump = st.grounded && this.wAir>.002 && (this.fromJump || landing);
    this.sinceLand = st.grounded ? this.sinceLand + dt : 0;
    const air = !stiff && !st.grounded && (m === 'move' || m === 'vault' || m === 'stun');
    this.wAir = damp(this.wAir, air ? 1 : 0, air ? 14 : 22, dt);
    // A plunge from the open umbrella keeps the crook in his palm.
    // Reach with that arm again before the runner opens on the return.
    const leftFlight = m !== 'glide' && m !== 'dive';
    if (leftFlight || (warped && Math.abs(jy - st.vel.y*dt) > .65)) this.divingGrip = false;
    else if (m === 'dive' && this.reaching > 0) this.divingGrip = true;
    else if (m === 'glide' && this.reaching > .27) this.divingGrip = false;
    const folding = m === 'dive' && this.umbrella > .36;
    this.wGlide = damp(this.wGlide, m === 'glide' || folding || this.divingGrip ? 1 : 0, m === 'glide' ? 17 : 9, dt);
    if (this.divingGrip) {
      if (!folding) this.tuck = clamp(this.tuck + (m === 'dive' ? dt/.37 : -dt/.232),0,1);
      this.wDive = ss(0,1,this.tuck);
    } else {
      this.tuck = 0;
      this.wDive = damp(this.wDive, m === 'dive' && !folding ? 1 : 0, m === 'glide' ? 20 : 7, dt);
    }
    this.wZip = damp(this.wZip, m === 'zip' ? 1 : 0, 16, dt);
    this.wDodge = damp(this.wDodge, m === 'dodge' ? 1 : 0, 22, dt);
    this.wClimb = damp(this.wClimb, m === 'climb' ? 1 : 0, 10, dt);
    this.wLadder = damp(this.wLadder, m === 'ladder' ? 1 : 0, 10, dt);
    this.wStun = damp(this.wStun, m === 'stun' ? 1 : 0, m === 'stun' ? 30 : 7, dt);
    this.wDown = damp(this.wDown, m === 'down' ? 1 : 0, m === 'down' ? 30 : 9, dt);
    const thrown = m === 'down' && !st.grounded;
    this.wThrown = damp(this.wThrown, thrown ? 1 : 0, thrown ? 16 : 22, dt); this.thrownT = thrown ? this.thrownT + dt : 0;
    // (when it is told no more that it is down, the fall's clock runs on: it finishes getting up, it does not lie down again)
    if (m === 'down') { this.downT = st.down?.t ?? this.downT + dt; this.downUp = st.down?.up ?? Infinity; this.downGets = st.down?.gets ?? 0; this.downKnee = !!st.down?.knee || st.down?.way === 'knee'; this.downWay = st.down?.way ?? 'back'; this.downTurn = st.down?.turn ?? 0; this.downLies = st.down?.lies ?? 0; this.downCrumples = !!st.down?.crumples; } else this.downT += dt;
    this.stunT = m === 'stun' ? this.stunT + dt : 0;
    // The boots can take his weight before his hands are done with the
    // umbrella. A new action takes priority even halfway through the fold.
    const touchdown = st.grounded && !this.wasGrounded && this.reaching > 0 && this.umbrella > .97;
    if (touchdown) { this.closing = 0; this.hooked = true; }
    if (this.closing >= 0) {
      this.closing += dt;
      if (this.closing >= SASH.free || warped || !st.grounded || m !== 'move' || st.action || st.clip ||
        st.blow || st.stance || st.pole || st.load || st.carry || st.tied || st.contact || st.rope) {
        this.closing = -1;
        this.umbrella = 0;
      }
    }
    if (this.closing < 0) {
      const reach = st.floorIn===undefined ? 0 : ss(.31,.054,st.floorIn);
      this.reachFloor = warped || m!=='glide' ? 0 : clamp(reach,this.reachFloor-dt*6,this.reachFloor+dt*7);
    } else if (touchdown) {
      this.reachFloor = this.reachFloor>.4 ? 1 : 0;
      // Keep the last suspended velocity and lateral swing through
      // contact. The grounded controller already reports its stick force.
      this.loadAtFloor = clamp(-this.lastVy*.385,0,1.32);
      this.bankAtFloor = clamp(this.hung.side + .15*vs,-.7,.7);
    }
    this.reaching = m === 'glide' ? this.reaching + dt : 0;
    if (m === 'glide') {
      if (warped) this.hung.reset();
      this.hung.step(dt, st.vel, sinF, cosF);
    } else if (this.wGlide > .002) this.hung.reset();
    const drawn = spread(this.reaching);
    this.umbrella = m === 'glide' ? Math.max(this.umbrella, drawn)
      : this.closing >= 0 ? 1-ss(.064,SASH.folded,this.closing) : damp(this.umbrella, 0, 15, dt);
    if (!st.grounded) { this.airT += dt; if (st.vel.y > this.lastVy + 3 && this.airT > 0.12) this.flip = 1; } else this.airT = 0;
    this.flip = Math.max(0, this.flip - dt * 2.6);
    // landing: the legs take the fall on a spring
    if (st.grounded && !this.wasGrounded) {
      this.landV -= LAND.most * Math.tanh((clamp(-this.lastVy, 0, 30) * LAND.take) / LAND.most);
      this.plantBoth(st, gnd);
      if (speed > 0.6) {
        const duty = gait(speed, !!st.sprinting).duty;
        // The trailing leg swings through while the lead foot bears him.
        this.phase = landing ? (.5+duty-.001)%1 : duty*.5;
      }
    }
    this.wasGrounded = st.grounded; this.lastVy = st.vel.y;
    // Advance the damped spring through the whole frame. A single
    // Euler step gave half the bend at 20 Hz and actually sent the
    // hips up on a frame longer than 77 ms.
    if (this.land || this.landV) {
      const x = this.land, v = this.landV;
      const e = Math.exp(-DECAY * dt), a = e * Math.cos(PULSE * dt), b = e * Math.sin(PULSE * dt) / PULSE;
      this.land = clamp(x*a + (v + DECAY*x)*b, -.42, .06);
      this.landV = v*a - (LAND.k*x + DECAY*v)*b;
      if (Math.abs(this.land) < .00001 && Math.abs(this.landV) < .0001) this.land = this.landV = 0;
    }

    // ---- a blow: his feet, his trunk and his arms are its own while it lasts
    const clip = st.clip && m === 'move' ? st.clip : null;
    if (clip) {
      const again = !this.blow || this.blow.name !== clip.name || this.blow.out > 0 || clip.u < this.blow.u - 0.3;
      if (again) { this.blow = { clip: BLOWS[clip.name as BlowName] ?? MORE[clip.name] ?? BLOWS.cut, name: clip.name, u: clip.u, out: 0, pace: 2, ahead: this.blow?.ahead ?? 0 }; for (const sd of SIDES) this.feet[sd].step = null; this.cut++; }
      const b = this.blow!;
      if (dt > 0 && clip.u > b.u) b.pace = clamp((clip.u - b.u) / dt, 1, 2.6);
      b.u = clip.u;
    } else if (this.blow && this.blow.u < 3 && !this.blow.out && speed < 0.3 && m === 'move' && st.grounded && !st.action && !st.blow && !this.blow.clip.brief) {
      // nobody hurries him: he gets up out of it in his own time, and steps back to where he stands
      this.blow.u = Math.min(3, this.blow.u + this.blow.pace * RISE * dt);
    } else if (this.blow) {
      const b = this.blow, over = speed > 0.3 ? BLEND.run : BLEND.out;
      b.out += dt; b.u = Math.min(3, b.u + (dt / over) * Math.max(0.3, 3 - b.u));
      if (b.out >= over || m !== 'move') this.blow = null;
    }

    // ---- on foot
    let rise = 0;
    if (onGround && speed > 0.3) if (ground?.rise) rise = ground.rise(); else { const ax = (vx / speed) * 0.45, az = (vz / speed) * 0.45; rise = (gnd(st.pos.x + ax, st.pos.z + az) - gnd(st.pos.x - ax, st.pos.z - az)) / 0.9; }
    this.slope = damp(this.slope, rise, /* (his first step down is a short one already) */ this.descends && rise < this.slope ? 16 : 6, dt);
    const g = gait(speed, !!st.sprinting, this.slope);
    this.runBlend = damp(this.runBlend, g.run, 8, dt);
    const run = this.runBlend, sprint = st.sprinting ? ss(7, 9.4, speed) : 0;
    const moving = speed > 0.3 && !seated;
    // (seated, the feet are put where a sitter's are, further down; a startled cower holds both feet in place)
    const marked = m === 'cower' && st.contact?.stance;
    const runs = !!this.blow?.clip.runs && this.blow.u < 1 && speed > RUNS; this.runsNow = damp(this.runsNow, runs ? 1 : 0, 16, dt);
    const inBlow = !!this.blow && !this.blow.out && onGround && !runs;
    if (this.wasInBlow && !inBlow) for (const sd of SIDES) { const f = this.feet[sd]; f.catch = 0; if (!f.planted) { f.u = 0; f.dur = 0.18; f.lift = 0.03 * s; f.fx = f.x; f.fy = f.y; f.fz = f.z; f.fyaw = f.yaw; f.ox = f.x - st.pos.x; f.oz = f.z - st.pos.z; } }
    this.wasInBlow = inBlow;
    if (inBlow) this.blowFeet(dt, st, this.blow!, gnd); else if ((seated && !marked) || stiff) { /* held */ } else if (onGround) this.stepFeet(dt, st, g, moving, gnd); else { this.feet.L.planted = this.feet.R.planted = false; this.feet.L.slid = this.feet.R.slid = 0; }
    // (the arms and the hips do not stop with the feet: a stride's swing dies away over a quarter of a second)
    { const want = ss(0.25, 1.4, speed); this.amp = dt > 0 ? damp(this.amp, want, want > this.amp ? 16 : 8, dt) : want; }
    const amp = this.amp, th = this.phase * TAU;

    // idle: weight settles on one leg, then the other
    this.supportT -= dt;
    // (in a talk sooner and further: somebody who listens does not stand evenly on two feet for a minute)
    if (this.cv > 0.5 && this.supportT > 3.4) this.supportT = 1.4 + this.r() * 2;
    if (this.supportT < 0 && !moving) { this.support = -this.support; this.supportT = 4 + this.r() * 7; }
    if (this.onLeg && !moving) { this.shift = this.support = this.onLeg; this.supportT = 5; }
    this.shift = damp(this.shift, moving ? 0 : this.support, 1.6, dt);
    const manner = this.street, ownTime = manner ? this.t * manner.pace + manner.phase : this.t;
    const steady = st.contact?.steady ? st.contact.weight * st.contact.steady : 0;
    // His stride stops before the work of breathing subsides. Keep
    // shoulders and jaw moving on the heard cycle through recovery.
    const airNow = st.travelling && !st.speak ? st.breathing : undefined;
    const breath = airNow?.rise ?? Math.sin(ownTime * 1.7), exertion = airNow?.effort ?? 0;
    const idle = 1 - amp, sh = this.shift * idle * (1 + CONVERSE.shift * this.cv) * (1 - steady);

    p.hips.set(sh * 0.046 * s + amp * 0.018 * s * (1 - run) * Math.sin(th - 0.3), 0, 0);
    const bobA = lerp(0.022, -0.045, run) * s * amp;
    p.hips.y = bobA * Math.cos(2 * (th - Math.PI * g.duty)) - amp * lerp(0.012, 0.035, run) * s - idle * (0.012 + 0.012 * Math.abs(sh)) * s + this.land;
    p.hips.x += swayS * SWAY.shift * s; p.hips.z += swayF * SWAY.shift * s; p.hips.y -= (sat * SWAY.sit + Math.max(0, -swayF) * SWAY.brake) * s;
    // Drive the trunk over the next tread uphill. Downhill he checks
    // the run with his chest, looks under the brim and opens his arms
    // for balance. Project along travel so a turn doesn't reverse it.
    const slope = ground?.rise && onGround ? amp * ss(.065, .58, Math.abs(this.slope)) : 0;
    const up = this.slope > 0 ? slope : 0, down = slope - up;
    const grade = (up * .255 - down * (.045 + .11 * run)) / Math.max(1, speed);
    let leanF = clamp(af * 0.011, -0.16, 0.2) + amp * lerp(0.035, 0.2, run) + sprint * 0.1 + swayF + grade * vf;
    let leanS = clamp(-as * 0.008 - this.yawRate * speed * 0.006, -0.3, 0.3) - swayS - grade * vs;
    if (this.closing >= 0) {
      // He braces the shaft against a turn or a sudden stop. Dampen
      // the torso before solving either hand, keeping both grips firm.
      this.braceF = touchdown ? 0 : damp(this.braceF,leanF,5,dt);
      this.braceS = touchdown ? 0 : damp(this.braceS,leanS,5,dt);
      const ease = ss(.8,1.15,this.closing);
      leanF = lerp(this.braceF,leanF,ease);
      leanS = lerp(this.braceS,leanS,ease);
    }
    // As he looks down he carries the weight over his hips. His neck
    // is already moving forward. Let the shoulders trail his gaze.
    if (st.peering && onGround && st.travelling) {
      const down = st.peering;
      leanF = lerp(leanF,clamp(leanF*.21,-.035,.031),down);
      leanS = lerp(leanS,clamp(leanS*.31,-.071,.071),down);
      p.hips.z *= 1-.78*down;
    }
    if (st.guardRoom) {
      leanF *= 1-.71*st.guardRoom;
      p.hips.z *= 1-.82*st.guardRoom;
    }
    const pelYaw = -amp * lerp(0.11, 0.2, run) * Math.cos(th - 0.2);
    p.hipsRot.set(leanF * 0.45 - this.land * 0.5, pelYaw + sh * 0.07, leanS * 0.5 + amp * lerp(0.05, 0.035, run) * Math.sin(th - 0.2) + sh * 0.085);
    p.spine.set(leanF * 0.3 + breath * 0.008, -pelYaw * 0.8, leanS * 0.25 - sh * 0.05 - amp * 0.025 * Math.sin(th - 0.2));
    p.chest.set(leanF * 0.25 - breath * (.02 + .023*exertion) - this.land * 0.6, -pelYaw * 0.95 - sh * 0.05, leanS * 0.25 - sh * 0.065 - amp * 0.02 * Math.sin(th - 0.2));
    p.neck.set(-leanF * 0.25 + .22 * down - .07 * up, pelYaw * 0.35, -leanS * 0.3);
    p.head.set(-leanF * 0.35 + this.land * 0.4 + idle * 0.03 * Math.sin(this.t * 0.31 + 1), pelYaw * 0.4 + idle * 0.07 * Math.sin(this.t * 0.23) * Math.sin(this.t * 0.071 + 2), -leanS * 0.2 + sh * 0.035);
    p.shrugL = p.shrugR = breath * (.016 + .041*exertion) + .02 * run;
    if (this.stoop > 0) { const k = this.stoop; p.hips.y -= 0.03 * s * k; p.hipsRot.x += 0.05 * k; p.spine.x += 0.14 * k; p.chest.x += 0.26 * k; p.neck.x -= 0.1 * k; p.head.x -= 0.2 * k; p.hips.z -= 0.02 * s * k; p.shrugL -= 0.035 * k; p.shrugR -= 0.035 * k; }
    const easeIn = manner && !st.contact && !st.down && !seated ? idle * (1 - this.cv) : 0;
    const weight = manner ? manner.side * easeIn : 0;
    const scan = Math.sin(ownTime * 0.69);
    const flex = manner ? ss(0.28, 0.91, Math.sin(ownTime * 0.42)) * easeIn * manner.rest : 0;
    if (manner && easeIn > 0) {
      // A turned shoulder, an elbow coming to rest at the waist. Keep
      // the weight over the planted feet and compensate at the neck.
      const yaw = weight * (0.084 + 0.045 * scan + 0.068 * flex);
      p.hipsRot.y -= yaw * 0.57;
      p.spine.y += yaw * 0.53;
      p.chest.y += yaw;
      p.spine.x += easeIn * (0.032 + 0.024 * scan);
      p.neck.x -= easeIn * 0.026;
      p.neck.y -= yaw * 0.58;
      p.head.z += weight * (0.023 + 0.022 * breath);
      p.shrugR += weight * (0.036 + 0.018 * breath);
      p.shrugL -= weight * (0.044 + 0.018 * breath);
    }
    const carried = st.travelling ? 1 : 0;
    if (carried) {
      // Knees take the load. Counter the left forearm with the opposite
      // shoulder and let the chest turn on the planted feet.
      const set = st.armed ? .049 : .014;
      p.hips.y -= (set * idle + .019 * amp) * s;
      p.hipsRot.y -= .071 * idle;
      p.chest.y += .163 * idle;
      p.spine.x += (.041 * idle + .066 * run * amp) * (1-(st.peering ?? 0));
      p.neck.x -= .036 * idle + .041 * run * amp;
      p.neck.y -= .062 * idle;
    }
    S.trunk(p);
    const aA = amp * lerp(0.42, 0.78, run) + sprint * 0.3, bias = amp * lerp(0.04, 0.2, run), ph = Math.cos(th - 0.35);
    const bend = lerp(0.26, 1.42, run * amp) + sprint * 0.1 + .123 * carried * idle, tw = lerp(0.35, 0.55, run);
    // standing, the elbows hang in by the ribs and the two arms are not a pair
    const hang = this.stoop * 0.3; // a bent back: the arms still hang by their weight
    const out = lerp(0.045, 0.11, amp) + .085 * carried * idle + 0.07 * run + idle * 0.012 * breath + this.armOut * (1 - 0.6 * amp) + down * (.165 + .13 * run);
    // Drive the free elbow straight ahead. His chest already turns with
    // each stride. Turning the forearm as far again crosses the midline.
    const drive = carried && onGround && !st.contact && !st.load && !st.action && !st.blow &&
      !this.blow && !st.tied && !st.pole && !st.carry && !st.stance && this.closing < 0 ? run * amp : 0;
    const straight = drive * (.46 + .064 * sprint);
    p.handL.release(); p.handR.release();
    S.arm(p, 'L', hang + bias - aA * ph + idle * (0.07 - 0.03 * sh), out + idle * 0.02 * sh, bend + idle * 0.12 + 0.22 * amp * Math.max(0, -ph), tw + idle * 0.25 - straight);
    S.arm(p, 'R', hang + bias + aA * ph + idle * (0.01 + 0.03 * sh), out - idle * 0.02 * sh, bend + 0.22 * amp * Math.max(0, ph), tw + idle * 0.15 - (st.armed ? 0 : straight));
    if (manner && easeIn > 0) {
      const direction = manner.side;
      const elbow = flex * (0.82 + scan * 0.15);
      S.arm(p, direction > 0 ? 'R' : 'L', hang - 0.087 * easeIn + 0.02 * scan * easeIn,
        out + easeIn * 0.037 + 0.089 * elbow, bend + 0.087 * easeIn + 0.9 * elbow, 0.24 + 0.57 * elbow);
    }
    p.handL.curl = p.handR.curl = lerp(0.42, 0.72, run * amp) - sprint * 0.45; p.handL.thumb = p.handR.thumb = 0.4;
    p.handL.curl += idle * 0.08;
    if (manner) {
      p.handL.thumb += 0.51 + breath * 0.05;
      p.handR.thumb += 0.46 - breath * 0.06;
      p.handL.curl -= easeIn * (0.083 + 0.056 * scan);
      p.handR.curl += easeIn * (0.03 + 0.06 * breath);
      p.hand(manner.side > 0 ? 'R' : 'L').pinch = 0.27 * easeIn + 0.38 * flex;
    }
    if (carried) {
      p.handL.thumb += .19 + .026 * breath;
      p.handR.thumb += .12;
      p.handR.curl += .126 * idle + .058 * Math.sin(th) * amp;
      p.handL.curl += .085 * idle - .047 * Math.sin(th) * amp;
      // The index leads. Relax the two outside fingers on the return
      // swing without changing the hand shapes used by contact poses.
      const open = .09 * amp * Math.sin(th - .29);
      p.handL.spread = open;
      p.handR.spread = -open;
    }
    const opening = sprint * .3 - .2 * (1 - sprint);
    p.handL.spread = opening + (carried ? p.handL.spread : 0);
    p.handR.spread = opening + (carried ? p.handR.spread : 0);
    // In a running jump his left knee is already ahead. Reach with
    // that foot while the upper body continues to follow the flight.
    const reaching = st.travelling && this.airT>.1 && st.floorIn!==undefined && !st.action && !st.clip && !st.load
      ? ss(.16,.026,st.floorIn) : 0;
    if (reaching || (this.reachFloor > 0 && m==='glide')) {
      this.plantBoth(st,reaching ? () => st.pos.y : gnd,true);
      if (reaching && speed>.6) {
        const lead = clamp(vf*.036,-.1,.22)*s;
        this.feet.L.x += sinF*lead;
        this.feet.L.z += cosF*lead;
        this.feet.R.y += .134*s;
      } else this.feet.L.y += .052*s;
      this.feet.L.planted = this.feet.R.planted = false;
    }
    for (const sd of SIDES) this.footToPose(sd, st, sinF, cosF, p);

    // ---- off the ground and the special modes
    const legAir = this.fromJump ? 0 : this.wAir*(1-reaching);
    if (this.wAir > 0.002) { this.poseAir(this.tmp, st, m === 'vault'); p.lerp(this.tmp, this.wAir, legAir); }
    if (st.landsIn !== undefined && st.grounded) {
      // On the service walk there are .62 s of flight ahead. Load
      // both feet, send the free arm back, then through on take-off.
      if (st.landsIn > .6) {
        const load = ss(.96, .74, st.landsIn) * ss(.62, .74, st.landsIn);
        const push = ss(.745, .632, st.landsIn);
        p.hips.y -= .148 * s * load; p.hips.z -= .068 * s * load;
        p.hipsRot.x += .2 * load; p.spine.x += .18 * load; p.neck.x -= .16 * load;
        p.handL.pos.z += s * (.21 * push - .205 * load);
        p.handR.pos.z += s * (.095 * push - .134 * load);
        p.handL.pos.y += s * (.079 * push - .14 * load);
        p.handR.pos.y -= .097 * s * load;
      }
      // He yields further than the passive landing spring, from the
      // first boot to the second, before rising back into his guard.
      const t = -st.landsIn, take = ss(0, .096, t) * (1 - ss(.115, .36, t));
      const depth = .155 * s * take;
      p.hips.y -= depth; p.hips.z -= .053 * s * take;
      p.hipsRot.x += .21 * take; p.spine.x += .13 * take; p.neck.x -= .14 * take;
      p.handL.pos.y -= depth; p.handR.pos.y -= depth;
    }
    if (this.wDodge > 0.002) { this.poseDodge(this.tmp, vf, vs, speed); p.lerp(this.tmp, this.wDodge); }
    if (this.wStun > 0.002 && st.grounded) { this.poseStun(this.tmp, p); p.lerp(this.tmp, this.wStun); }
    if (this.wStiff > 0.002) { this.poseStiff(this.tmp, p, st, sinF, cosF, stiff); p.lerp(this.tmp, this.wStiff); }
    if (this.wDown > 0.002) {
      const slow = this.downGets > 0 && !this.downKnee, up = slow ? Infinity : this.downUp;
      const w = (this.downKnee ? this.poseKnee(this.tmp, p, this.downT, up, !!st.armed) : this.downCrumples ? this.poseCrumple(this.tmp, p, this.downT) : this.downWay === 'back' ? this.poseDown(this.tmp, p, this.downT, up) : this.poseFall(this.tmp, p, this.downT, up, this.downWay)) * this.wDown;
      if (slow && this.downT > this.downUp) this.getsUp(this.tmp, p, (this.downT - this.downUp) / this.downGets, this.downWay);
      p.lerp(this.tmp, w);
    }
    if (this.wThrown > 0.002) { this.poseThrown(this.tmp, p, vf, vs); p.lerp(this.tmp, this.wThrown); }
    this.wRope = damp(this.wRope, st.rope ? 1 : 0, st.rope ? 14 : 9, dt); this.ropeT = st.rope ? this.ropeT + dt : 0;
    if (this.wRope > 0.002 && st.rope) { this.poseRope(this.tmp, p, st, sinF, cosF, dt); p.lerp(this.tmp, this.wRope); }
    if (this.wSit > 0.002) { this.poseSit(this.tmp, p, st, sinF, cosF, dt); p.lerp(this.tmp, ease(this.wSit)); }
    if (this.wCower > 0.002) { this.poseCower(this.tmp, p); p.lerp(this.tmp, ease(this.wCower)); }
    if (this.wGlide > 0.002) {
      this.poseGlide(this.tmp, vf, vs, st);
      if (this.reachFloor > 0) {
        // Extend the leading leg first. Hold the other boot a little
        // higher until it is time for that knee to come through.
        if (!st.grounded) {
          const flex = .024*s*this.reachFloor;
          this.tmp.hips.y -= flex;
          this.tmp.handR.pos.y -= flex;
          this.tmp.handL.pos.y -= flex;
        }
        this.tmp.footR.lerp(p.footR,this.reachFloor);
        this.tmp.footL.lerp(p.footL,this.reachFloor*(st.grounded ? 1 : .91));
      }
      p.lerp(this.tmp, this.wGlide);
    }
    if (this.closing>=0 && this.reachFloor>0) {
      const t = this.closing;
      const load = this.loadAtFloor * ss(0,.13,t) * ss(.46,.133,t);
      p.hips.y -= .087*s*load;
      p.hips.x += (-.038+.032*this.bankAtFloor)*s*load;
      p.hips.z -= .043*s*load;
      p.hipsRot.x += .062*load;
      p.spine.x += .081*load;
      p.chest.z += (-.034+.061*this.bankAtFloor)*load;
      p.neck.x -= .082*load;
    }
    if (this.wDive > 0.002) { this.poseDive(this.tmp, vs, st.peering ?? 0); p.lerp(this.tmp, this.wDive); }
    if (this.divingGrip) {
      // Lift out to the right before the elbow comes down. A straight
      // wrist path takes the packet of folded silk through his brim.
      const arc = 4*this.wDive*(1-this.wDive)*s;
      p.handR.pos.x -= .23*arc;
      p.handR.pos.y += .08*arc;
      p.handR.pos.z += .08*arc;
    }
    this.aim(st, sinF, cosF);
    if (this.wZip > 0.002) { this.poseZip(this.tmp, st, sinF, cosF); p.lerp(this.tmp, this.wZip); }
    if (this.wClimb > 0.002) { this.poseClimb(this.tmp, st, dt, false); p.lerp(this.tmp, this.wClimb); }
    if (this.wLadder > 0.002) { this.poseClimb(this.tmp, st, dt, true); p.lerp(this.tmp, this.wLadder); }
    let stood = p.hips.y;
    this.city.pose(dt, st, p);
    this.loads.pose(dt, st, p, th, amp);

    stood -= p.hips.y; this.converse(dt, st, p, (m === 'move' && st.grounded && !moving) || m === 'sit'); stood += p.hips.y;

    // ---- the sword in hand, then any one-shot move
    let act = st.action && st.action.t < ACTIONS[st.action.name].dur ? st.action : null;
    // A cut the fight has done with is not done with by the body. The fight lets go of a move when the next may begin, which
    // is at the bottom of the cut: let go of there, he was upright again in one picture. The body plays the rest of it out
    // on its own clock (twice as fast if he is off at a run), unless something else takes him first.
    if (act) { this.tailOn = act.name === 'slash1' || act.name === 'slash2' || act.name === 'slash3'; this.tail.name = act.name; this.tail.t = act.t; }
    else if (this.tailOn) {
      this.tail.t += dt * (moving ? 2.2 : 1);
      if (this.tail.t >= ACTIONS[this.tail.name].dur || m !== 'move' || !st.grounded) this.tailOn = false; else act = this.tail;
    }
    const carry = st.carry ?? this.carry;
    // (on his knee he hangs on the hilt, its point in the floor: poseKnee has that arm. And thrown or lying nobody holds it out as for a fight: it stood in the floor)
    const drawing = this.closing >= 0 && this.closing < SASH.folded;
    this.wArmed = damp(this.wArmed, st.armed && !drawing && !this.divingGrip && m !== 'glide' && m !== 'climb' && m !== 'ladder' && m !== 'down' ? 1 : 0, m === 'down' ? 16 : carry ? 6 : 12, dt);
    this.wCarry = damp(this.wCarry, carry && m !== 'down' ? 1 : 0, 10, dt);
    if (carry === 'long' && this.wCarry > 0.01) {
      // a long gun in both hands across the body, the muzzle up by the left shoulder; when there is a fight, lower and forward
      S.trunk(p);
      const up = this.wArmed, sway = 0.12 * aA * ph;
      S.dirFromChest(_blade.set(lerp(0.66, 0.42, up), lerp(0.52, 0.2, up) + sway, lerp(0.54, 0.88, up)).normalize());
      S.dirFromChest(_edge.set(0.5, -0.7, 0.3).normalize());
      S.grip(this.tmp.copy(p), 'R', S.fromChest(-0.21, lerp(-0.25, -0.15, up) - 0.03 * run * amp, lerp(0.14, 0.2, up), _hp), _blade, _edge);
      this.tmp.handR.pole.copy(S.dirFromChest(_v.set(-0.7, -0.5, -0.5)));
      // the left hand under the barrel, palm up
      S.hold(this.tmp, 'L', _hp.copy(this.tmp.handR.pos).addScaledVector(_blade, 0.46 * s), _blade, S.dirFromChest(_edge.set(0.5, -0.8, 0.2).normalize())); this.tmp.handL.pole.copy(S.dirFromChest(_v.set(0.7, -0.6, -0.2)));
      this.tmp.handR.curl = this.tmp.handL.curl = 1; this.tmp.handR.thumb = this.tmp.handL.thumb = 0.9;
      p.handR.lerp(this.tmp.handR, this.wCarry); p.handL.lerp(this.tmp.handL, this.wCarry);
    } else if (carry === 'chopper' && this.wCarry > 0.01) {
      // a chopper: hanging by the leg when there is nothing to do, blade down; up in front of the right shoulder for a fight
      S.trunk(p);
      const up = this.wArmed, back = Math.max(run * amp, this.wAir);
      S.grip(this.tmp.copy(p), 'R', S.fromChest(lerp(-0.25, -0.3, up), lerp(-0.42, -0.1, up) - 0.1 * back * up + 0.03 * aA * ph, lerp(0.06, 0.24, up) - 0.2 * back * up + 0.1 * aA * ph * (1 - up), _hp),
        S.dirFromChest(_blade.set(lerp(-0.1, -0.3, up), lerp(-0.8, 0.75, up), lerp(0.6, 0.58, up) - 0.5 * back * up).normalize()), S.dirFromChest(_edge.set(0.3 * up, lerp(-0.6, -0.5, up), lerp(-0.8, 0.8, up)).normalize()));
      this.tmp.handR.pole.copy(S.dirFromChest(_v.set(-0.6, -0.5, -0.6)));
      this.tmp.handR.curl = 1; this.tmp.handR.thumb = 0.9;
      p.handR.lerp(this.tmp.handR, this.wCarry);
      // the free hand comes up as a guard
      if (up > 0.01) { S.arm(this.tmp, 'L', 0.55 + 0.2 * aA * ph, 0.2, 1.5, 0.5); this.tmp.handL.curl = 0.75; p.handL.lerp(this.tmp.handL, up * this.wCarry * (1 - 0.6 * back)); }
    } else if (carry === 'blade' && this.wCarry > 0.01) {
      // a long knife: point down by the leg when there is nothing to do; across the body for a fight, its point at the height of
      // your eyes and the open hand out beside it (clips.ts, GUARD: the blows begin here)
      S.trunk(p);
      const up = this.wArmed, back = Math.max(run * amp, this.wAir);
      S.grip(this.tmp.copy(p), 'R', S.fromChest(lerp(-0.27, -0.14, up), lerp(-0.44, -0.2, up) - 0.08 * back * up + 0.02 * aA * ph, lerp(0.04, 0.32, up) - 0.22 * back * up + 0.1 * aA * ph * (1 - up), _hp),
        S.dirFromChest(_blade.set(lerp(-0.04, 0.42, up) - 0.3 * back * up, lerp(-0.8, 0.62, up), lerp(0.6, 0.66, up) - 0.4 * back * up).normalize()), S.dirFromChest(_edge.set(0.3 * up, lerp(-0.6, -0.6, up), lerp(-0.8, 0.74, up)).normalize()));
      this.tmp.handR.pole.copy(S.dirFromChest(_v.set(-0.6, -0.5, -0.6)));
      this.tmp.handR.curl = 1; this.tmp.handR.thumb = 0.9;
      p.handR.lerp(this.tmp.handR, this.wCarry);
      if (up > 0.01) { S.arm(this.tmp, 'L', 0.4 + 0.12 * aA * ph, 0.34, 1.25, 0.3); this.tmp.handL.curl = 0.2; p.handL.lerp(this.tmp.handL, up * this.wCarry * (1 - 0.6 * back)); }
    } else if (carry === 'fists') {
      // nothing in the hands: both fists up before the chest when there is a fight, the left one leading; they drop as he runs
      if (this.wArmed > 0.01) {
        S.trunk(p);
        const w = this.wArmed * this.wCarry * (1 - 0.7 * Math.max(run * amp, this.wAir));
        this.tmp.copy(p);
        S.arm(this.tmp, 'R', 0.5 + 0.1 * aA * ph, 0.32, 1.95, 0.45); S.arm(this.tmp, 'L', 0.8 - 0.1 * aA * ph, 0.24, 1.7, 0.5);
        this.tmp.handR.curl = this.tmp.handL.curl = 1; this.tmp.handR.thumb = this.tmp.handL.thumb = 0.9;
        p.handR.lerp(this.tmp.handR, w); p.handL.lerp(this.tmp.handL, w);
      }
    } else if (carry === 'claws') {
      // (its arms are its pose's own: poseStiff)
    } else if (this.wArmed > 0.01) {
      S.trunk(p);
      const back = Math.max(run * amp, this.wAir, this.wDive);
      // Carry the point outside his right knee, rolling the edge out
      // with his forearm. Keep it forward through a stop so a change of
      // pace cannot turn into an unintended cut across a bystander.
      const h = S.arm(this.tmp.copy(p), 'R', -.53 - .23*back + .13*aA*ph,
        .263 + .066*back, .54 + .36*back, .118);
      S.dirFromChest(_blade.set(-.149 + .06*back, -.497 + .472*back, .916).normalize());
      // Let his wrist turn up as the trunk bows over the braking leg.
      // Reserve room for a stair, his palm and the weight still settling
      // onto the planted boot after the grip has been placed.
      if (onGround) {
        const low = clamp((.5*s+this.drop-h.pos.y)/((SWORD.guard+SWORD.blade)*s),-.96,0);
        if (_blade.y < low) {
          _blade.y = 0;
          if (_blade.lengthSq() < 1e-6) _blade.z = 1;
          _blade.setLength(Math.sqrt(1-low*low));
          _blade.y = low;
        }
      }
      S.dirFromChest(_edge.set(-.34,-1,-.21).normalize());
      S.grip(this.tmp, 'R', _hp.copy(h.pos), _blade, _edge);
      if (st.guardRoom) {
        // Turn the knuckles out, bringing the blade diagonally across
        // his coat, outside the sash and just below his line of sight.
        const w = st.guardRoom;
        const arm = S.hold(this.tmp2,'R',_hp.set(-.235,.922,.21).multiplyScalar(s),
          _blade.set(.594,.804,-.01).normalize(),_edge.set(.15,-.53,1).normalize());
        h.pos.lerp(arm.pos,w);
        h.rot.slerp(arm.rot,w);
        h.pole.lerp(_v.set(-.43,-.71,-.73),w);
      }
      this.tmp.handR.curl = 1; this.tmp.handR.thumb = 0.9;
      p.handR.lerp(this.tmp.handR, this.wArmed);
    }
    this.swordInHand = !!st.armed;
    const ctx: ActionCtx = { aim: _aim, armed: !!st.armed, left: carry === 'kettle' || carry === 'paddle' || carry === 'lantern' };
    const opponent = st.opponent;
    if (act) this.swordInHand = applyAction(act.name, opponent ? release(act, opponent) : act.t, p, S, ctx);
    if (st.action?.name === 'stagger' && st.action.from !== undefined) this.reels(p, st.action.t, st.action.from, sinF, cosF);
    if (opponent && opponent.style !== 'other' && m === 'move')
      oppose(p, this.tmp, S, opponent, act, this.wArmed, this.wCarry, this.t, run * amp, _aim);
    // what somebody has in hand for their work stays there through whatever else they do: the other hand does the talking
    if ((carry === 'kettle' || carry === 'paddle' || carry === 'lantern') && this.wCarry > 0.01) {
      S.trunk(p);
      if (carry === 'kettle') {
        // by its handle, at the side and a little out from the leg; it swings as she walks
        S.fromChest(-0.29, -0.41, 0.07 + 0.05 * aA * ph, _hp);
        // seated, it stands on her knee with her hand on its handle: at her side it would be in the seat
        const lap = ease(this.wSit);
        if (lap > 0) _hp.lerp(_w.set(_knee.R.x - 0.02 * this.s, _knee.R.y + KETTLE_HANG * this.s, _knee.R.z - 0.05 * this.s), lap);
        S.grip(this.tmp.copy(p), 'R', _hp, S.dirFromChest(_blade.set(0.12, -0.06 + 0.12 * aA * ph, 1).normalize()), S.dirFromChest(_edge.set(0.06, -1, 0.05).normalize()));
        this.tmp.handR.pole.copy(S.dirFromChest(_v.set(-0.5, -0.2, -0.8)));
      } else if (carry === 'lantern') {
        // a lantern on its stick, upright before the right shoulder and out from it, so that it hangs clear of his face. A blow
        // of his, whichever it is, lifts it high through the wind-up and swings it down and forward as the blow lands.
        const bt = act && act.name !== 'stagger' ? act.t : -1;
        const up = bt < 0 ? 0 : ss(0, 0.8, bt) * (1 - ss(1, 1.1, bt)), swing = bt < 0 ? 0 : ss(1, 1.1, bt) * (1 - ss(1.5, 2, bt));
        S.grip(this.tmp.copy(p), 'R', S.fromChest(-0.33 + 0.03 * up + 0.14 * swing, -0.3 + 0.36 * up - 0.04 * swing + 0.012 * aA * ph, 0.2 + 0.04 * up + 0.26 * swing, _hp),
          S.dirFromChest(_blade.set(-0.2 - 0.06 * up + 0.3 * swing, 0.97 - 0.45 * swing, 0.14 - 0.1 * up + 0.85 * swing).normalize()), S.dirFromChest(_edge.set(0.1, -0.16 - 0.8 * swing, 1 - 0.5 * swing).normalize()));
        this.tmp.handR.pole.copy(S.dirFromChest(_v.set(-0.6, -0.6, -0.4)));
      } else {
        // upright before the right shoulder, its face to whoever is in front
        S.grip(this.tmp.copy(p), 'R', S.fromChest(-0.23, -0.2 + 0.015 * aA * ph, 0.2, _hp), S.dirFromChest(_blade.set(-0.08, 0.97, 0.16).normalize()), S.dirFromChest(_edge.set(0, -0.16, 1).normalize()));
        this.tmp.handR.pole.copy(S.dirFromChest(_v.set(-0.5, -0.7, -0.4)));
      }
      this.tmp.handR.curl = 1; this.tmp.handR.thumb = 0.9;
      p.handR.lerp(this.tmp.handR, this.wCarry);
    }
    if (m === 'glide' || this.divingGrip || drawing || this.umbrella > .02) this.swordInHand = false;
    // (how he stands lies under a blow the whole time, so that the blow comes back to it and not to how anybody stands)
    // (nor does a reel end upright: he comes out of it into his stance, which begins under the last of it. Between the two he stood up straight for a moment and drew a foot off the floor)
    const rests = st.stance && m === 'move' && (!act || (act.name === 'stagger' && act.t > REEL_ENDS)) ? BLOWS[st.stance as BlowName] ?? MORE[st.stance] ?? null : null;
    if (rests) this.restsAs = rests;
    this.wRests = damp(this.wRests, rests ? 1 : 0, 12, dt);
    if (this.restsAs && this.wRests > 0.01 && m === 'move') {
      const q = this.tmp.copy(p), { loop } = this.restsAs;
      const u = st.life?.gesture ?? (loop ? (((this.t + (st.life?.phase ?? 0)) / loop) % 1) * 3 : 0);
      poseBlow(this.restsAs, u, q, S, true, st.life ? this.lives(q, dt, st.life, th, amp, run, leanF, leanS, pelYaw) : null);
      p.lerp(q, this.wRests, 0); p.hips.lerp(q.hips, this.wRests); p.hipsRot.lerp(q.hipsRot, this.wRests);
    }
    if (this.blow) {
      const b = this.blow, w = b.out ? 1 - ss(0, speed > 0.3 ? BLEND.run : BLEND.out, b.out) : 1, q = this.tmp.copy(p);
      poseBlow(b.clip, b.u, q, S);
      q.hips.y += this.land;
      // (his hips are the run's as long as his feet are: his back turns so much further, and his hands stay where the clip has them)
      const own = w * (1 - this.runsNow), turn = (q.hipsRot.y - p.hipsRot.y) * (w - own); p.lerp(q, w, 0); p.hips.lerp(q.hips, own); p.hipsRot.lerp(q.hipsRot, own); p.spine.y += turn * 0.5; p.chest.y += turn * 0.5;
      b.ahead = p.hips.z;
      // (running in he has his weight before him; by the hit he is over his front foot, and as the clip has him)
      this.leans = damp(this.leans, clamp((speed - 4) / (LEANS[1] - 4), 0, 1) * (1 - ss(0.55, 0.95, b.u)) * w, 22, dt);
      if (this.leans > 0.01) { const a = LEANS[0] * this.leans; p.hipsRot.x += 0.4 * a; p.spine.x += 0.35 * a; p.chest.x += 0.25 * a; p.neck.x -= 0.3 * a; p.head.x -= 0.5 * a; }
      this.swordInHand = true;
    }
    // (into his knees, and all of him with it: what he holds goes down as far as he does)
    this.dipsNow = st.dips !== undefined && m === 'move' ? st.dips : damp(this.dipsNow, 0, 12, dt);
    if (this.dipsNow > 0.002) { const k = this.dipsNow, down = DIPS * s * k; p.hips.y -= down; p.handL.pos.y -= down; p.handR.pos.y -= down; p.hipsRot.x += 0.1 * k; p.head.x -= 0.1 * k; }
    // ---- whatever he goes over to, he goes from the pose he was last seen in
    {
      const a = st.action, b = st.blow;
      if (a && a.t < this.actT - 0.05) this.acts++;
      if (b && b.t < this.blowT) this.hits++;
      this.actT = a ? a.t : 0; this.blowT = b ? b.t : Infinity;
      const cut = this.blow && !this.blow.out ? this.blow.name + this.cut : '', did = `${m} ${m === 'dodge' ? speed > 3 : st.grounded || stiff ? '' : 'up'} ${m === 'down' ? this.downWay : ''} ${act ? act.name + this.acts : ''} ${cut} ${b ? this.hits : ''}`;
      // (a blow of his own and one that lands on him are quick; anything else has a little longer)
      // The ordinary carry out of a jump lasts longer than a wall step.
      // Give the first boot half that time to meet the wall.
      // The cut to the stall changes his facing. The previous guard
      // would swing through the glass while blending to the scabbard.
      if (did!==this.did && st.contact?.sheath && act?.name==='sheathe') this.flow.reset();
      // On the way out the hand is already easing toward the hilt.
      // Starting a second spring would put the steel outside its slot.
      else if (did !== this.did && !st.contact?.sheath) this.flow.begin(cut && !this.did.includes(cut) ? BLEND.in
        : b && this.hits !== this.hit ? BLEND.hurt : m === 'wallrun' ? BLEND.over * .5 : BLEND.over);
      this.did = did; this.hit = this.hits;
    }

    // (what a load, a bow, a stance or a landing has him go down by, he goes down by, however straight he stands without it)
    const bends = Math.max(0, stood - p.hips.y) + Math.max(0, -this.land);
    // ---- the pelvis may not sit higher than planted legs can reach
    if (onGround && this.wDown < 0.5) {
      S.trunk(p);
      let need = 0;
      for (const sd of SIDES) {
        const f = this.feet[sd], a = p.foot(sd).pos, h = S.wp[this.rig.id['thigh' + sd]];
        const dh2 = (a.x - h.x) * (a.x - h.x) + (a.z - h.z) * (a.z - h.z), L = this.legMax;
        const top = dh2 < L * L ? a.y + Math.sqrt(L * L - dh2) : a.y + 0.2 * L;
        const want = h.y - top;
        // (a foot in the air does not pull the hips down after it: a leg trails at full stretch, it is the standing one
        // that has to reach the ground, and the one about to)
        // (in a blow the hips go where the blow takes them: it is the foot that is let go)
        if (inBlow && f.planted && want + speed * dt * 0.5 > PULL * s) this.letGo(f, sd); // (at a dash, before it is left behind)
        need = Math.max(need, f.planted ? want : inBlow ? (want - 0.04 * s) * ss(0.7, 1, f.u) : (want - 0.08 * s) * Math.max(ss(0.12, 0, f.u), ss(0.75, 1, f.u), 0.25));
      }
      need = clamp(need, 0, (inBlow ? PULL : 0.32) * s);
      const was = this.drop, most = (this.descends ? /* (down a stair he saw it coming, and falls already) */ 0.022 : 0.035) * s * Math.max(1, dt * 60);
      this.drop = need > this.drop ? damp(this.drop, need, 40, dt) : damp(this.drop, need, 9, dt);
      if (need - this.drop > 0.03) this.drop = need - 0.03;
      // (never all at once: a leg may be too short for a picture or two, hips that fall 20 cm in one are seen)
      this.drop = Math.min(this.drop, was + most);
      p.hips.y -= this.drop;
      // the hands were placed from the chest before it sank: they sink with it
      p.handL.pos.y -= this.drop; p.handR.pos.y -= this.drop;
    } else this.drop = damp(this.drop, 0, 12, dt);
    this.tall(st, p, dt, onGround && m === 'move' && !inBlow && !stiff ? idle * (1 - steady) : 0, bends);

    // ---- head and eyes: look where it is going, or at what it is told to
    this.look(dt, st, sinF, cosF, vf, vs, moving);
    const lookW = 1 - Math.max(this.wDive, this.wDown, this.wStun * 0.8, this.wClimb * 0.6, this.wLadder * 0.6, this.wCower);
    p.neck.y += this.lookYaw * 0.33 * lookW; p.head.y += this.lookYaw * 0.5 * lookW; p.chest.y += this.lookYaw * 0.08 * lookW;
    p.neck.x += this.lookPitch * 0.35 * lookW; p.head.x += this.lookPitch * 0.5 * lookW;
    this.stare(dt, st, p, m === 'move' && st.grounded && !moving);
    this.struck(st, p, sinF, cosF);
    if (st.pole) staff(p, S, st.pole);
    if (st.contact) {
      // Aim the two-bone solve at the prop. Do this after the gesture so
      // speech and a moving head cannot drag the hand off a stationary object.
      const c = st.contact, w = clamp(c.weight, 0, 1);
      if (c.lean) {
        p.hipsRot.x += 0.48 * c.lean * w;
        p.spine.x += 0.52 * c.lean * w;
        p.neck.x -= 0.67 * c.lean * w;
      }
      p.chest.x += (c.bow ?? 0) * w;
      p.neck.x += (c.tilt ?? 0) * w;
      p.head.y += (c.turn ?? 0) * w;
      for (const sd of SIDES) {
        const v = sd === 'L' ? c.left : c.right;
        if (!v) continue;
        const dx = v.x - st.pos.x, dz = v.z - st.pos.z, h = p.hand(sd);
        _v.set(dx * cosF - dz * sinF, v.y - st.pos.y, dz * cosF + dx * sinF);
        if (v.palm) {
          const { fingers: d, back: n } = v.palm;
          _blade.set(d[0] * cosF - d[2] * sinF, d[1], d[2] * cosF + d[0] * sinF);
          _edge.set(n[0] * cosF - n[2] * sinF, n[1], n[2] * cosF + n[0] * sinF);
          S.touch(p, sd, _v, _blade, _edge, w, v.pinch);
        } else {
          h.pos.lerp(_v, w);
          h.rotW *= 1 - w;
        }
        const e = v.elbow;
        if (e) _v.set(e[0] * cosF - e[2] * sinF, e[1], e[2] * cosF + e[0] * sinF);
        else _v.set(sd === 'L' ? 1 : -1, -.48, -.2);
        h.pole.lerp(_v, w);
        h.curl = lerp(h.curl, v.curl ?? c.curl ?? .18, w);
        h.spread = lerp(h.spread, v.pinch ? 0 : .12, w);
      }
    }
    const holds = onGround && m === 'move';
    // (while he still comes out of a dodge, the air or a wall his feet are on their way down, wherever they are to stand)
    const glide = this.closing<0 ? this.wGlide : this.wGlide*(1-this.reachFloor);
    const there = holds && Math.max(legAir, this.wDodge, glide, this.wDive, this.wZip, this.wClimb, this.wLadder, this.wThrown) < 0.1;
    this.stands.L = there && this.feet.L.planted; this.stands.R = there && this.feet.R.planted;
    _hips.copy(p.hips).add(this.rig.restPos[this.rig.id.hips]); _unturn.setFromEuler(_eul.set(p.hipsRot.x, p.hipsRot.y, p.hipsRot.z, 'YXZ')).invert();
    // (hands at work on a bench or on a ledge, or hands and feet on rungs: they keep to what they hold, and a spring would drag them off it)
    const keeps = !!st.contact || st.rope?.wall !== undefined || m === 'ladder' || m === 'climb' || m === 'hang' || m === 'mantle' || m === 'wallrun';
    // (and in his stride a foot leaves the floor as fast as in a blow: held back there, the knee goes ahead without it and up through the coat)
    const strides = there && !inBlow && speed > 1 && !st.action;
    // A hopper has rigid legs but no external handhold. Let the pelvis
    // follow the shove out of hit-stop instead of snapping the whole torso.
    this.flow.lower(p, dt, st.pos.x, st.pos.y, st.pos.z, st.facing, this.stands, keeps, strides || (inBlow && !!st.clip), inBlow ? this.drops : null,
      /* (on a stair a foot stays where it was seen to come down only if that is the tread it was meant for) */ this.stair && !inBlow ? (sd, x, z) => { const f = this.feet[sd], l = Math.hypot(x, z), k = l > 1e-3 ? 1 + KERB / l : 1, h = this.under?.(f.x + x * k, f.z + z * k, st.pos.y, 0.004) ?? null; return h !== null && Math.abs(h + this.ballH - f.y) < 0.05; } : null,
      landing || (touchdown && this.reachFloor===1));
    for (const sd of SIDES) if (this.stands[sd]) { const f = this.feet[sd], at = this.flow.set[sd]; f.x += at.x; f.z += at.z; }
    this.settle(p, dt, keeps || stiff || !holds, inBlow);
    this.within(p, dt, stiff || keeps, inBlow, holds);
    this.glides(p, dt, st.pos.y, speed, holds && !inBlow && !stiff && !keeps);
    // (both hands on one shaft: they go where his hips are carried, and then the left one stays on it, however the arms are)
    const both = carry === 'long' || !!st.pole;
    if (both) for (const sd of SIDES) {
      const h = p.hand(sd);
      h.pos.sub(_hips).applyQuaternion(_turn.setFromEuler(_eul.set(p.hipsRot.x, p.hipsRot.y, p.hipsRot.z, 'YXZ')).multiply(_unturn)).add(p.hips).add(this.rig.restPos[this.rig.id.hips]);
      h.rot.premultiply(_turn); h.pole.applyQuaternion(_turn);
    }
    if (st.tied) this.bind(p);
    if (st.contact?.sheath && this.sheath?.pos) {
      S.trunk(p);
      const {lift,weight}=st.contact.sheath;
      inSheath(this.tmp,S,this.rig.id.hips,s,this.sheath.pos,this.sheath.q,lift);
      p.handR.lerp(this.tmp.handR,weight);
    }
    const blade = this.closing >= 0 && st.armed ? this.sheath : undefined;
    S.crook.R = this.divingGrip ? 1 : m==='glide' ? ss(.025,.102,this.reaching) : 0;
    S.crook.L = 0;
    if (m==='glide') {
      // The free hand is still reaching. Leave it open until it sweeps
      // around the handle, a little earlier on the return from a plunge.
      const take = this.divingGrip ? ss(.133,.215,this.reaching) : ss(.186,.292,this.reaching);
      S.crook.L = take;
      p.handL.curl = lerp(.14,1,take);
      p.handL.thumb = lerp(.22,.9,take);
      p.handL.spread = .24*(1-take);
    }
    if (this.closing >= 0) {
      stow(p, this.tmp, S, this.rig.id.hips, this.rig.id.chest, s, this.closing, blade);
      if (blade && this.closing < SASH.hilt) this.swordInHand = false;
    }
    if (drive > .001) {
      // The thumb comes toward the index just after the wrist rises.
      // The fingers relax again on the downswing. Leave active grips alone.
      const trail = Math.cos(th - .55);
      for (const sd of SIDES) {
        const h = p.hand(sd);
        if ((sd === 'R' && st.armed) || S.shuts[sd] || h.rotW > .01) continue;
        const forward = sd === 'L' ? -trail : trail;
        h.curl = lerp(h.curl, .585 + .034 * forward, drive);
        h.thumb = lerp(h.thumb, .50 - .055 * forward, drive);
        h.pinch = (.603 + .19 * forward) * drive;
      }
    }
    // Shorten the lunge as the front boot meets the wall. His weight
    // stays back far enough for the shoulder to come through above it.
    const limit = st.elbowRoom?.front ?? Infinity;
    if (limit < .93) {
      const set = ease(clamp((p.hips.z-.01)/.26,0,1));
      p.hips.z = Math.min(p.hips.z,limit-.329-.197*set);
      p.handL.pos.z = Math.min(p.handL.pos.z,limit-.18);
    }
    const boot = Math.min(limit,st.elbowRoom?.shin ?? Infinity);
    if (boot < .93) {
      p.footL.pos.z = Math.min(p.footL.pos.z,boot-.19);
      p.footR.pos.z = Math.min(p.footR.pos.z,boot-.19);
    }
    S.solve(p, st.contact?.leftSleeve, dt, st.facing);
    const on = both ? S.grasp() : 0;
    // The draw runs along the scabbard. The folded umbrella rides the
    // wrist arc above. Smoothing either wrist again loses the clearance.
    this.flow.upper(S.localQ, dt, keeps || this.divingGrip || (!!blade && this.closing > .3), inBlow && !!st.clip);
    if (st.elbowRoom) S.braceBlade(st.elbowRoom,(SWORD.guard+SWORD.blade)*s);
    this.held = on > 0 ? Math.min(1, this.held + dt / BLEND.over) : 0;
    if (both) { S.regrasp(on * this.held); this.flow.keep(S.localQ, this.arms, dt); }
    // the eyes: aimed on their own at `gaze`, else they lead the head a little
    const id = this.rig.id;
    let gy = this.lookYaw * 0.22 * lookW + (st.lookAt || moving ? 0 : this.glanceYaw * 0.5), gp = this.lookPitch * 0.2 * lookW;
    // During live dialogue the head may be tipping, nodding or turning
    // with a gesture. Keep the eyes on the listener through that movement.
    // A director's explicit glance always takes precedence.
    const gz = st.gaze ?? (st.speak || st.listen ? st.lookAt : null);
    const F = this.face;
    F.focus = 0;
    let converge = 0;
    if (gz) {
      const dx = gz.x - st.pos.x, dz = gz.z - st.pos.z, l = this.rig.localPos[id.eyeL], r = this.rig.localPos[id.eyeR];
      // The trunk solver stops at the skull. Take the target into skull
      // space first so the origin between the eyes moves with its pitch.
      _v.set(dx * cosF - dz * sinF, gz.y - st.pos.y, dx * sinF + dz * cosF)
        .sub(S.wp[id.head]).applyQuaternion(_q.copy(S.wq[id.head]).invert()).addScaledVector(l, -0.5).addScaledVector(r, -0.5);
      const reach = Math.hypot(_v.x, _v.z);
      gy = Math.atan2(_v.x, _v.z); gp = -Math.atan2(_v.y, reach);
      if (Math.abs(gy) > 1.3) { gy = 0; gp = 0; }
      else {
        F.focus = Math.cos(gy) / Math.max(.01, reach);
        converge = Math.min(0.062, Math.atan(l.distanceTo(r) * 0.5 * F.focus));
      }
    }
    let expression = st.face ?? (this.stW > 0.3 ? STARE.face : null);
    if (st.travelling && !expression && !st.talk && !st.speak && !st.listen && !st.lookAt) {
      // In play the eyes lead a glance. A slower breath opens the jaw when
      // running, while drawing the sword sets it. Spoken acting owns the face.
      const moving = this.runBlend, set = st.armed ? 1 : 0;
      const inhale = .5 + .5 * breath, flow = airNow?.flow ?? 0;
      const opening = Math.abs(flow)*ss(.16,.72,exertion)*(1-.5*set);
      const f = this.travellingFace, glance = Math.min(1, Math.abs(gy)*3.6);
      f.squint = .119 + .064 * glance + .23 * moving + .164 * set;
      f.browDown = .174 + .091 * moving + .28 * set;
      f.browUpL = .096 + .092 * glance + .043 * inhale;
      f.press = (.078 + .115 * set) * (1 - moving) * (1 - opening);
      f.smileR = (.107 + .061 * inhale) * (1 - moving) * (1 - set) * (1 - opening);
      f.jaw = Math.max(moving * (.112 + .132 * inhale), opening*(flow>0 ? .215 : .163));
      f.round = flow<0 ? .122*opening : 0;
      expression = f;
    }
    F.update(dt, expression, st.talk ?? 0, gy, gp);
    for (const sd of SIDES) {
      S.localQ[id['eye' + sd]].setFromEuler(_eu.set(F.eyePitch, F.eyeYaw + (sd === 'L' ? -converge : converge), 0, 'YXZ'));
      S.localQ[id['lid' + sd]].setFromAxisAngle(_v.set(1, 0, 0), F.lid);
    }
    S.localQ[id.jaw].setFromAxisAngle(_v.set(1, 0, 0), F.jaw);
  }

  /**
   * A stance that is alive. Standing he breathes, goes from one foot to the other, and his stick and his empty hand are never
   * quite still; the hotter he is, the quicker and lower. Walking, the shoulders go against the hips and the arms with them, and he
   * leans where he is going. All on slow waves that never meet again at the same place, each man on his own.
   */
  private lives(q: Pose, dt: number, { phase, heat }: { phase: number; heat: number }, th: number, amp: number, run: number, leanF: number, leanS: number, pelYaw: number): Life {
    this.heat = damp(this.heat, heat, 5, dt);
    const L = this.living, s = this.s, h = this.heat, t = this.t + phase, still = 1 - amp, deg = 57.3;
    const breath = Math.sin(t * lerp(1.7, 2.6, h)), sway = Math.sin(t * lerp(1.1, 2.3, h)) + 0.35 * Math.sin(t * 0.61 + phase), slow = Math.sin(t * 0.83 + phase * 2) * Math.sin(t * 0.37), dip = Math.cos(2 * th);
    // (the weight: over one foot and the other, and down a little in between)
    q.hips.x += 0.032 * s * sway * still * (0.6 + 0.4 * h); q.hips.y -= (0.012 + 0.014 * h + 0.012 * Math.abs(sway)) * s * still;
    q.hips.z += 0.016 * s * Math.sin(t * 1.7 + 1) * still * h; q.hipsRot.z += 0.035 * sway * still; q.hipsRot.y += 0.05 * slow * still;
    L.trunk[0] = pelYaw * -1.35 * deg + (2.5 * sway + 4 * slow) * still; L.trunk[1] = leanF * 1.1 * deg + (6 + 5 * run) * amp + 1.3 * breath * still + 3 * h * still; L.lean = leanS * 0.8 * deg - 1.6 * sway * still;
    const swing = Math.cos(th - 0.35) * amp;
    L.hand[0] = 5 * slow * still + 11 * swing; L.hand[1] = 2.2 * breath * still - 3 * dip * amp - 16 * run * amp; L.hand[2] = 0.035 * swing;
    L.blade[0] = 7 * slow * still + 5 * swing; L.blade[1] = (5 * Math.sin(t * lerp(1.3, 2.9, h) + 0.8) + 3 * breath) * still - 7 * dip * amp;
    L.off[0] = 0.018 * slow * still; L.off[1] = 0.012 * breath * still - 0.018 * dip * amp - 0.06 * run * amp; L.off[2] = 0.022 * Math.sin(t * 1.3 + 2) * still - (0.08 + 0.1 * run) * swing - 0.05 * run * amp;
    L.shrug = 0.022 * breath * still + 0.03 * run * amp;
    return L;
  }

  // ------------------------------------------------------------ feet

  private plantBoth(st: HeroState, gnd: (x: number, z: number) => number, travel = st.travelling) {
    const sinF = Math.sin(st.facing), cosF = Math.cos(st.facing);
    for (const sd of SIDES) {
      const f = this.feet[sd], rb = this.restBall[sd];
      const bx = rb.x + (travel ? .072 : .045) * this.s * f.sx, bz = rb.z - (travel ? .048 : .02) * this.s * f.sx;
      f.x = st.pos.x + cosF * bx + sinF * bz; f.z = st.pos.z - sinF * bx + cosF * bz;
      const step = this.plant?.(f.x, f.z, st.pos.y, st.facing);
      if (step) { f.x = step.x; f.z = step.z; }
      f.y = gnd(f.x, f.z) + this.ballH; f.yaw = st.facing; f.planted = true; f.u = 1; f.stance = 0; f.slope = this.tilt?.(f.x, f.z, f.yaw) ?? 0; f.pitch = 0;
    }
  }

  /** What they stand on has moved, from one pose (its middle, its turn) to another: their feet go along with it. */
  carried(from: { x: number; y: number; z: number; yaw: number }, to: { x: number; y: number; z: number; yaw: number }) {
    const a = wrap(to.yaw - from.yaw), s = Math.sin(a), c = Math.cos(a);
    const x = (px: number, pz: number) => to.x + c * (px - from.x) + s * (pz - from.z), z = (px: number, pz: number) => to.z - s * (px - from.x) + c * (pz - from.z);
    // Keep the previous body origin in the same frame as its planted
    // soles. Otherwise a sword step borrows the speed of the cable.
    if (!this.first) {
      const px = x(this.lx, this.lz), pz = z(this.lx, this.lz);
      this.lx = px; this.ly += to.y - from.y; this.lz = pz;
      this.flow.carried(px, this.ly, pz);
    }
    for (const sd of SIDES) {
      const f = this.feet[sd];
      [f.x, f.z] = [x(f.x, f.z), z(f.x, f.z)]; [f.fx, f.fz] = [x(f.fx, f.fz), z(f.fx, f.fz)]; [f.tx, f.tz] = [x(f.tx, f.tz), z(f.tx, f.tz)]; [f.ox, f.oz] = [c * f.ox + s * f.oz, c * f.oz - s * f.ox];
      f.y += to.y - from.y; f.fy += to.y - from.y; f.ty += to.y - from.y; f.yaw += a; f.fyaw += a;
    }
  }

  private stepFeet(dt: number, st: HeroState, g: ReturnType<typeof gait>, moving: boolean, gnd: (x: number, z: number) => number) {
    const sinF = Math.sin(st.facing), cosF = Math.cos(st.facing), s = this.s;
    const vx = st.vel.x, vz = st.vel.z, speed = this.speed;
    // A normal duck holds the feet wherever the surprise caught the actor.
    // On a directed crouch, finish stepping onto the mark as the body lowers.
    const mark = st.mode === 'cower' ? st.contact?.stance : undefined;
    const base = mark ?? st.pos;
    // setting off: the foot that is further behind goes first, and goes now
    if (moving && !this.wasMoving && this.feet.L.planted && this.feet.R.planted) {
      const back = (f: Foot) => (f.x - st.pos.x) * vx + (f.z - st.pos.z) * vz;
      this.phase = (g.duty - 0.001 + (back(this.feet.L) <= back(this.feet.R) ? 0 : 0.5)) % 1;
    }
    // a foot in the air when he stops or sets off: it goes on from where it is, by the new way of stepping
    if (moving !== this.wasMoving) for (const f of [this.feet.L, this.feet.R]) if (!f.planted) {
      f.ox = f.x - st.pos.x; f.oz = f.z - st.pos.z; f.fx = f.x; f.fy = f.y; f.fz = f.z; f.fyaw = f.yaw; f.u = 0; f.dur = clamp(f.dur * 0.7, 0.14, 0.22); f.lift = 0.04 * s;
    }
    this.wasMoving = moving;
    this.aloft = this.feet.L.planted || this.feet.R.planted ? 0 : this.aloft + dt;
    let prev = this.phase;
    if (moving) this.phase = (this.phase + g.hz * dt) % 1;
    for (const sd of SIDES) {
      const f = this.feet[sd], off = sd === 'L' ? 0 : 0.5, rb = this.restBall[sd];
      const p0 = (prev + off) % 1, p1 = (this.phase + off) % 1;
      const ox = f.x, oz = f.z, wasPlanted = f.planted, tipped = f.pitch, high = f.y;
      // where this foot wants to be set down
      let tx: number, tz: number, left0 = 0;
      if (moving) {
        // time until this foot is down again: by the gait's clock, or by its own swing if it lifted off the beat
        const left = f.planted ? (1 - p1) / g.hz : f.dur * (1 - f.u); left0 = left; const half = (speed * g.duty) / g.hz / 2;
        const side = rb.x * lerp(1, 0.42, g.run), dx = vx / speed, dz = vz / speed;
        // a runner lands under the body and pushes off well behind it
        const lead = left * speed + half + rb.z * 0.5 - 0.09 * g.run * s;
        tx = st.pos.x + dx * lead + cosF * side; tz = st.pos.z + dz * lead - sinF * side;
      } else {
        // standing: feet a little wider than the hips, the right a touch ahead; wider still to fight
        const stance = st.action || st.armed ? 1 : 0, wide = ((st.travelling ? .072 : .045) + stance * (st.travelling ? .079 : .05)) * s * f.sx, stag = (st.leads ? 1 : -1) * ((st.travelling ? .048 : .02) + stance * .1) * s * f.sx;
        tx = base.x + cosF * (rb.x + wide) + sinF * (rb.z + stag); tz = base.z - sinF * (rb.x + wide) + cosF * (rb.z + stag);
      }
      // (on a stair no step is longer than the stair's own. The first one, begun on the landing at the landing's stride, went for the fifth tread down, half a metre under him and out of his
      // reach; or for the third one up, and he stood on one leg with the other foot at his hip. Before he is on it, the tread he goes for says that it is one, if his floor can tell a stair from a crate)
      if (!moving) f.due = false;
      if (f.planted || !moving) f.up = f.down = false; else if (this.under && !this.descends && !f.down && f.ty - this.ballH > st.pos.y + 0.1) f.up = true; else if (this.under && !f.up && f.ty < Math.max(f.fy, st.pos.y + this.ballH) - 0.1) f.down = true;
      if (moving && (this.descends || f.up) && !f.planted) {
        const o = this.feet[sd === 'L' ? 'R' : 'L'], dx = vx / speed, dz = vz / speed, hz = this.descends ? g.hz : gait(speed, !!st.sprinting, 0.5).hz;
        // (from where the other one stands, or stood; or where it will, if it left before this one)
        const before = !o.planted && o.u > f.u, ax = o.planted ? o.x : before ? o.tx : o.fx, az = o.planted ? o.z : before ? o.tz : o.fz;
        const by = (tx - ax) * dx + (tz - az) * dz - ((this.descends ? lerp(STRIDES, LEAPS, g.run) : UPS) * speed) / hz / 2;
        if (by > 0) { tx -= dx * by; tz -= dz * by; }
      }
      // (on a stair one that is nearly there keeps the tread it has chosen: at the edge between two it was drawn over the upper one until it landed on the lower)
      if (moving && (this.stair || f.up || f.down) && !f.planted && f.u > CHOSEN && Math.hypot(tx - f.tx, tz - f.tz) < (f.u > LATE ? 0.6 : this.descends || f.down ? 0.2 : ANEW) * s) { tx = f.tx; tz = f.tz; }
      // (in his stride only a foot that is about to come down looks where: one that stands stays there)
      const step = moving && (f.planted || f.u < 0.4) ? null : this.plant?.(tx, tz, st.pos.y, st.facing);
      if (step) { tx = step.x; tz = step.z; }
      const other = this.feet[sd === 'L' ? 'R' : 'L'];
      if (f.planted) {
        // The hips settle after landing and ease over steps. Only the ball's
        // XZ remains fixed. A lift deck, spawn or change of floor can change Y.
        if (st.travelling || mark) f.y = gnd(f.x, f.z) + this.ballH;
        f.stance += dt;
        let lift = false, snatched = false;
        if (moving) {
          // the gait lifts it at the end of its stance; a foot left too far behind lifts early
          const behind = -((f.x - st.pos.x) * vx + (f.z - st.pos.z) * vz) / speed, half = (speed * g.duty) / g.hz / 2;
          // the gait lifts it at the end of its stance; a foot the body has left behind lifts whatever the beat says
          // (or to one side of it: after a cut the foot is out beside the body, not behind it, and the hips were sinking to
          // keep hold of it)
          const wide = Math.hypot(f.x - st.pos.x, f.z - st.pos.z) > 0.7 * s && behind > 0.05 * s;
          // (it is asked where the foot will be half a picture on: at thirty pictures a second a runner goes 20 cm in one, and
          // a foot let go only once it was too far was by then a leg's length behind, on the ground)
          const late = (behind + speed * dt * 0.5 > half + (0.09 * g.run + 0.05) * s || wide) && f.stance > 0.02 && (g.duty < 0.5 || other.planted || other.u > 0.6);
          const byBeat = p0 < g.duty && p1 >= g.duty;
          // (and up a stair it goes once the other one is past him and this leg runs out: at a slow walk it waited for the beat, and was dragged against the next edge)
          if (this.stair && other.up && !other.planted && other.u > WAITS && behind > LEAVES * s) f.due = true;
          lift = byBeat || late || f.due;
          // (on a stair the foot he stands on waits for the other one: that one has further to go. The first step up was hurried through in a third of its time, and the boot hung behind it)
          if (lift && !other.planted && other.u < (this.descends ? 0.8 : other.up ? WAITS : 0) && behind < (this.descends ? 0.5 : TRAILS) * s) { lift = false; if (!this.descends) f.due = true; }
          if (lift) { f.dur = clamp((1 - g.duty) / g.hz, 0.12, 0.5); f.lift = (lerp(0.07, 0.35, g.run) + (st.sprinting ? 0.07 : 0)) * s; }
          if (late && !byBeat) {
            // A foot left behind lifts off the beat, so the beat is moved to where this foot's swing will end: it comes down
            // on it. The other foot, if it is in the air, is hurried or held so that it comes down on its own beat as well.
            // (Without that the two were never half a stride apart again: one stood too long, the other too short, and a run
            // was a gallop with both legs trailing.) Left behind with the other foot behind too (a turn about, a cut to one
            // side) it does not come through at a stride's leisure: it is snatched up and put down.
            // (the right foot has not been moved yet in this picture: in the air it is where it was, a step of the body back)
            const ahead = ((other.x - st.pos.x) * vx + (other.z - st.pos.z) * vz) / speed + (sd === 'L' && !other.planted ? speed * dt : 0);
            if (ahead < -0.25 * s || wide) { f.dur = clamp(f.dur * 0.5, 0.14, 0.24); f.lift *= 0.7; snatched = true; }
            const off = sd === 'L' ? 0 : 0.5;
            this.phase = (((1 - f.dur * g.hz - off) % 1) + 1) % 1; prev = this.phase;
            if (!other.planted && other.u < 0.95) other.dur = clamp((1 - ((this.phase + 0.5 - off) % 1)) / g.hz / (1 - other.u), 0.1, 0.6);
          }
        } else if (other.planted || other.u > 0.7) {
          const err = Math.hypot(f.x - tx, f.z - tz), yawErr = Math.abs(wrap(f.yaw - st.facing));
          const oErr = Math.hypot(other.x - (2 * base.x - tx), other.z - (2 * base.z - tz));
          lift = mark ? err > .004 * s || yawErr > .09
            : (err > /* (a heel in the step behind it is not left there) */ (step ? .025 : .09) * s || yawErr > .45) && (!!step || err >= oErr * .6 || !other.planted || yawErr > .45);
          if (lift && !other.planted) lift = other.u > 0.9 && (this.closing<0 || !this.reachFloor);
          if (lift) { f.dur = clamp(0.2 + err * 0.25, 0.2, 0.34); f.lift = (clamp(0.03 + err * 0.12, 0.03, 0.09) + (st.life ? 0.045 * Math.min(1, yawErr) : 0)) * s; }
        }
        // (pushed off it, or drawn along by a blow of his own: whatever the other foot is doing, he cannot stand on this one. Getting up from a seat he can: they are out in front of it)
        if (!moving && !lift && this.wSit < 0.02 && Math.hypot(f.x - st.pos.x, f.z - st.pos.z) > 0.42 * s) { lift = snatched = true; f.dur = 0.16; f.lift = 0.07 * s; }
        if (lift) {
          f.torn = snatched; f.planted = false; f.u = 0; f.due = false; f.rose = this.climbs; f.since = 9; f.fx = f.x; f.fy = f.y; f.fz = f.z; f.fyaw = f.yaw; f.fslope = f.slope; f.ox = f.x - st.pos.x; f.oz = f.z - st.pos.z;
          // (no further off than a leg trails: it is in the air now, and whatever it was left behind by is not drawn out)
          const far = Math.hypot(f.ox, f.oz), most = 0.54 * s;
          if (moving && far > most) { f.ox *= most / far; f.oz *= most / far; }
        }
      }
      if (!f.planted) {
        // (the beat of the stair is a quicker one: a foot that set out on the landing comes down by it, or both are in the air down three treads)
        if (this.stair && moving) {
          const was = f.dur;
          f.dur = Math.min(f.dur, Math.max(0.12, (1 - g.duty) / g.hz));
          // (and once the other one is off the stair too, the one before him is on it in ALOFT)
          const other = this.feet[sd === 'L' ? 'R' : 'L']; if (!this.descends && !other.planted && f.u > other.u && f.u < 1) f.dur = Math.min(f.dur, Math.max(0.07, ALOFT - this.aloft) / (1 - f.u));
          // (with less time left it goes on from where it is. Where it is comes from the time it has left: it was half a metre further on in one picture)
          const w = clamp((f.u - 0.04 * g.run) / (1 - 0.04 * g.run), 0, 1), e = w * w * (3 - 2 * w);
          if (f.dur < was && e < 0.95) { const less = (left0 - f.dur * (1 - f.u)) * e / (1 - e); f.ox -= vx * less; f.oz -= vz * less; left0 = f.dur * (1 - f.u); }
        }
        f.u = Math.min(1, f.u + dt / f.dur);
        // Stop the boot short of the door before sampling the floor.
        // On level ground the ankle still swings with him until it too
        // reaches that plane. Pulling the entire step back would put
        // the trailing leg almost a metre behind him at a dead stop.
        const room = st.elbowRoom;
        let back = 0, shift = 0;
        if (room) {
          const x = tx - st.pos.x, z = tz - st.pos.z;
          const side = x*cosF - z*sinF;
          back = Math.max(0, x*sinF + z*cosF - (Math.min(room.front,room.shin ?? Infinity) - .1*s));
          shift = clamp(side,.093*s-room.right,room.left-.093*s) - side;
          tx += shift*cosF - back*sinF;
          tz -= shift*sinF + back*cosF;
        }
        f.tx = tx; f.tz = tz; f.ty = gnd(tx, tz) + this.ballH;
        const rise = f.ty - f.fy, run = g.run * (moving ? 1 : 0);
        // the swing is drawn from the body, not the ground: the foot trails, folds up behind, then comes
        // through under the hips to where it will land. (Drawn across the ground it reached a stride ahead.)
        const w = clamp((f.u - 0.04 * run) / (1 - 0.04 * run), 0, 1), e = w * w * (3 - 2 * w);
        /* (down a stair it is over its tread a picture before it stands there: it came past the last edge as it landed, and fell the whole step at once) */ const still = f.down ? Math.max(0, left0 - dt * SETTLED) : left0;
        let lx = tx - still * vx - st.pos.x, lz = tz - still * vz - st.pos.z;
        if (back || shift) {
          const lead = clamp(still*(vx*sinF + vz*cosF),0,back);
          const across = clamp(still*(vx*cosF - vz*sinF),Math.min(0,-shift),Math.max(0,-shift));
          lx += across*cosF + lead*sinF;
          lz += lead*cosF - across*sinF;
        }
        const trail = moving ? -0.1 * run * s * Math.sin(Math.PI * Math.min(1, f.u / 0.5)) / Math.max(speed, 1) : 0;
        f.x = st.pos.x + lerp(f.ox, lx, e) + vx * trail; f.z = st.pos.z + lerp(f.oz, lz, e) + vz * trail;
        // clear whatever is between: lift more when stepping up; a runner's heel peaks early, behind
        const arc = Math.sin(Math.PI * Math.pow(f.u, rise > 0.04 ? 0.7 : lerp(0.9, 0.62, run)));
        // going up, the foot only has to clear the edge of the step: the climb itself lifts the knee
        // (going down a stair it comes down with him, not after him: held back at the step it left, it was up at his hip)
        f.y = lerp(f.fy, f.ty, rise > 0 ? ss(0, 0.6, f.u) : lerp(ss(0.4, 1, f.u), f.u, ss(0.15, 0.45, -rise))) + (rise > 0.04 ? f.lift * 0.45 + rise * 0.1 : f.lift + Math.abs(rise) * 0.3) * arc;
        // (on a stair no higher than it takes: over the line from the tread it left to the one it goes to by half a riser, where the edges are, and a hand's breadth.
        // Lifted as on a level floor besides, the shin behind him folded up level, and past it)
        const edges = f.up || f.down ? 1 : this.stair, down = this.descends || f.down;
        if (edges) {
          const gx = f.tx - f.fx, gz = f.tz - f.fz, l = Math.max(1e-2, Math.hypot(gx, gz)), on = clamp(((f.x - f.fx) * gx + (f.z - f.fz) * gz) / (l * l), 0, 1), soon = Math.min(1, 6 * f.u), up = f.ty - f.fy, /* (how level the floor was that it left) */ level = clamp((0.5 + f.rose) / 0.2, 0, 1);
          // (up, by the stair's own pitch from the tread it left, until it is as high as where it goes: onto the landing at its head the straight line went through the last edges. By the pitch he had as it left: off the landing at its foot it is the straight one, or it was up at his knee before the first edge)
          const line = down || up <= 0 ? Math.min(f.fy, f.ty + Math.max(-up / l, STEEP * level) * (1 - on) * l) : Math.min(f.ty, f.fy + Math.max(up / l, clamp(f.rose + STEEPER, 0, 0.8)) * (on * l + EDGE * soon * lerp(FLAT, 1, clamp(f.rose / 0.5, 0, 1))));
          f.y = lerp(f.y, Math.min(f.y, line + (down ? 0.12 * s * Math.min(1, lerp(6, PARTS, level) * f.u, DOWNS * (1 - f.u) + 0.2) : OVER * s * Math.min(1, 6 * f.u, LOWERS * (1 - f.u)))), edges);
          // (and off a landing not under that line either: let down early, it went through the landing's own edge)
          if (f.down) f.y = lerp(f.y, Math.max(f.y, line), level);
          // (and never through a step: up it looks as far ahead as it goes in one picture)
          const wx = f.x - ox, wz = f.z - oz, w = down ? 0 : AHEAD, felt = this.under?.(f.x + wx * w, f.z + wz * w, st.pos.y) ?? null;
          if (felt !== null) { f.felt = felt; f.since = 0; } else f.since++;
          const here = f.since <= (down ? 1 : HOLDS) ? f.felt : null;
          if (here !== null) f.y = Math.max(f.y, here + this.ballH + CLEARS);
          // (no foot goes further up or down in one picture than a runner's does, beside his own climb)
          if (f.u > 0.06) { const own = high + this.climbs * speed * dt, most = (down ? FALLS : HOPS) * s * Math.max(1, dt * 60); f.y = clamp(f.y, own - most, own + most); }
        }
        // (one snatched up off the beat has little time for its swing, and was a hand and a half up in its first picture)
        if (f.torn) f.y = Math.min(f.y, high + (RISES * s + /* (and up a stair he rises himself) */ Math.max(0, this.climbs) * speed) * dt);
        f.yaw = f.fyaw + wrap(st.facing - f.fyaw) * e;
        // heel up as it leaves, toes up before it lands (up a stair he sets it down level)
        // (going down it leaves the step level, over the edge: thrown up behind him, the heel was at his seat)
        f.pitch = lerp(lerp(0.55, 1.0, run), 0, ss(0, 0.5, f.u)) * (moving ? 1 : 0.3) * (this.descends ? 1 - 0.7 * this.stair : 1) - lerp(0.3, 0.06, run) * ss(0.45, 0.8, f.u) * ss(1.02, 0.86, f.u) * (moving ? 1 : 0) * (f.up ? TOES : 1);
        f.slope = f.fslope * (1 - e);
        // (and down a stair it does not stand while it is still so far over its tread: it comes down one picture later)
        if (f.u >= 1 && f.down && f.y > f.ty + LANDS * s) f.u = 0.999;
        if (f.u >= 1) {
          f.planted = true; f.stance = 0; f.x = f.tx; f.z = f.tz; f.y = f.ty; f.yaw = st.facing;
          // A steel plate is level even when a probe beyond its lip hits
          // the top landing, only half a riser above it.
          if (this.tilt) f.slope = this.tilt(f.x, f.z, f.yaw);
          else if (step) f.slope = 0;
          else {
            const fx = Math.sin(f.yaw), fz = Math.cos(f.yaw), d = 0.1 * s;
            const dy = gnd(f.x - fx * d * 1.6, f.z - fz * d * 1.6) - gnd(f.x + fx * d * 0.6, f.z + fz * d * 0.6);
            f.slope = Math.abs(dy) < 0.1 * s ? Math.atan2(dy, d * 2.2) : 0;
          }
        }
      } else {
        // heel peels off late in the stance
        const stanceLen = (g.duty / g.hz) || 1, k = moving ? clamp(f.stance / stanceLen, 0, 1.2) : 0;
        f.pitch = lerp(0.45, 0.85, g.run) * ss(0.55, 1.05, k) * (moving ? 1 : 0);
        // (up a stair he comes up onto its ball as he goes away from it, whatever the beat says: flat on its tread 40 cm behind him and half a metre down, the leg
        // didn't reach, the sole hung a hand over the tread, and the hips sank until the other shin lay level)
        if (moving && this.stair && !this.descends) f.pitch = Math.max(f.pitch, PEELS * ss(0.1, 0.4, -((f.x - st.pos.x) * vx + (f.z - st.pos.z) * vz) / speed / s) * this.stair);
      }
      // On descent, lead with the ball and lower the heel as weight
      // transfers. A heel strike here catches on the tread above.
      if (moving && this.descends) {
        const load = f.planted ? 1 - ss(0, .063, f.stance) : ss(.52, .94, f.u);
        f.pitch = Math.max(f.pitch, .31 * load * this.stair);
      }
      // (a foot let go early has not come up onto its ball yet: it does so in a few pictures, or the ankle is thrown up)
      f.pitch = clamp(f.pitch, tipped - 14 * dt, tipped + 14 * dt);
      f.slid = wasPlanted && f.planted ? Math.hypot(f.x - ox, f.z - oz) : 0;
    }
  }

  /** The springs may bring the hips down later than the leg that has just landed needs them: it would hang short of the floor and be pulled in along it. So they come down with it here, and up again in their own time */
  private settle(p: Pose, dt: number, free: boolean, inBlow: boolean): void {
    const { S } = this, L = this.legMax * (inBlow ? BENT : 1); let need = 0;
    if (!free) {
      S.trunk(p);
      for (const sd of SIDES) {
        // (and before it: they are on their way down when it lands)
        const f = this.feet[sd], due = this.stands[sd] ? 1 : inBlow ? 0 : ss(0.6, 1, f.u);
        if (due <= 0) continue;
        const a = p.foot(sd).pos, h = S.wp[this.rig.id['thigh' + sd]], d2 = (a.x - h.x) ** 2 + (a.z - h.z) ** 2;
        if (d2 < L * L) need = Math.max(need, due * (h.y - a.y - Math.sqrt(L * L - d2)));
      }
    }
    // (never all at once, however far off he set it down: a leg that is short for a picture is not seen, hips that fall are)
    if (dt) this.sunk = Math.max(Math.min(need, inBlow ? Math.max(0, 0.085 * this.s - this.drop) : 0.32 * this.s, this.sunk + (this.descends ? 0.018 : SINKS) * this.s * Math.max(1, dt * 60)), damp(this.sunk, 0, 14, dt));
    if (this.sunk < 1e-4) return;
    p.hips.y -= this.sunk; p.handL.pos.y -= this.sunk; p.handR.pos.y -= this.sunk;
  }
  /** on his way down a stair: there his whole body falls already, and hips that sank as fast besides were a jolt at every tread */ private descends = false; /** how much of a stair he is on, going up or down it: 0 to 1 */ private stair = 0; /** and how steeply, up or down */ private climbs = 0;
  /** On a stair his hips go with its slope, on a spring: each tread's drop and each leg's reach came through to them, up to 15 cm in one picture. It may leave a foot a finger's breadth short of its
   * tread for a moment, which is not seen. On a level floor it is not there at all */
  private glides(p: Pose, dt: number, base: number, speed: number, holds: boolean): void {
    const y = base + p.hips.y;
    // (it begins at the height his hips had in the picture before, or the first tread would still come through)
    if (holds && this.stair && !this.gliding) { this.gliding = true; this.glideV = 0; }
    if (!holds || !this.gliding || (!this.stair && Math.abs(this.glide - y) < 0.002) || Number.isNaN(this.glide) || Math.abs(this.glide - y) > 0.6) { this.glide = holds ? y : NaN; this.glideV = 0; this.gliding = false; return; }
    const way = this.climbs * speed; for (let left = dt; left > 1e-6; left -= 1 / 120) {
      // The hips follow the grade at a known velocity. Ask the spring
      // only for the error at this instant, excluding the distance the
      // grade itself will carry them before the end of the picture.
      const h = Math.min(left, 1 / 120), error = y - way * left - this.glide;
      this.glideV = clamp(this.glideV + (GLIDE.k * GLIDE.k * error - 2 * GLIDE.k * this.glideV) * h, -GLIDE.most * this.s, GLIDE.most * this.s);
      this.glide += (way + this.glideV) * h;
    }
    const by = this.glide - y; p.hips.y += by; p.handL.pos.y += by; p.handR.pos.y += by;
  }
  /** s that neither foot has been on the floor */ private aloft = 0;
  private glide = NaN; private glideV = 0; private gliding = false;
  private sunk = 0; private leans = 0;
  /** Who only stands there stands on his bones: the hips go up until the leg with his weight on it is all but straight (never quite: at the very end of its reach a knee
   * snaps), and the other one keeps a little more bend. A guard keeps the bend it has. On a slope or a stair the leg whose foot is lower is the one that says how high. */
  private tall(st: HeroState, p: Pose, dt: number, idle: number, bends: number): void {
    const { S, s, feet } = this, ready = !!st.armed && !st.travelling, want = ready ? 0 : idle; let up = 0, room = 0, stands = false;
    if (want > 0.01 || this.rises > 1e-4) {
      S.trunk(p); const L = S.thigh + S.shin, most = st.travelling ? (st.armed ? TALL.armed : TALL.ren) : TALL.rest; up = room = 0.09 * s;
      for (const sd of SIDES) {
        const a = p.foot(sd).pos, h = S.wp[this.rig.id['thigh' + sd]], flat = (a.x - h.x) ** 2 + (a.z - h.z) ** 2, bears = 0.5 + (sd === 'L' ? 0.5 : -0.5) * this.shift, reach = L * (most - TALL.loose * (1 - bears));
        if (!feet[sd].planted) continue; // (a foot on its way says nothing: the hips come down as the step begins, not all at once)
        stands = true; up = Math.min(up, a.y + Math.sqrt(Math.max(0, reach * reach - flat)) - h.y); room = Math.min(room, a.y + Math.sqrt(Math.max(0, L * L * TALL.end * TALL.end - flat)) - h.y);
      }
      up = stands ? Math.max(0, up - bends) * want : 0;
    }
    this.rises = dt > 0 ? damp(this.rises, up, up > this.rises ? 4 : 7, dt) : up;
    // (what a leg on the ground has not got it does not get, however slowly he settles)
    this.rises = Math.min(this.rises, Math.max(0, room));
    if (this.rises < 1e-4) return;
    p.hips.y += this.rises; p.handL.pos.y += this.rises; p.handR.pos.y += this.rises;
  }
  private rises = 0;
  /** how far he went over the floor since the last picture (m) */
  private goneX = 0; private goneZ = 0;
  /** a rear foot whose toe is on the floor and drawn after him, for the spring */
  private readonly drops: Record<Side, boolean> = { L: false, R: false };
  /** one that was drawn after him, until it stands or is within his reach again, whatever has become of the blow */
  private readonly trails: Record<Side, boolean> = { L: false, R: false };
  /** which foot he gives with, and how far into the hit he was */
  private gave: Side | null = null; private gaveT = 0;
  /** a foot in the air goes no further from its hip than the leg is long, and comes to that softly: a leg that snaps straight throws its knee */
  private within(p: Pose, dt: number, stiff: boolean, inBlow: boolean, walks: boolean): void {
    const { S, legMax: L, free } = this;
    S.trunk(p);
    for (const sd of SIDES) {
      // (one that stands is left where it stands. A step is at full stretch as it leaves the floor and as it comes down: that is given up in between, and never on the floor.)
      const f = this.feet[sd], drags = !!f.step?.drag && f.drawn && inBlow, drawn = drags || (this.trails[sd] && !this.stands[sd]), most = stiff || this.stands[sd] ? 0 : drawn ? 1 : walks ? ss(0, 0.3, f.u) * ss(1, 0.75, f.u) : 1;
      // (struck or gone in the middle of a blow he still has it behind him: let go of at once, it sprang back to where the leg does not reach)
      free[sd] = Math.min(most, free[sd] + dt / 0.1);
      const at = p.foot(sd).pos, h = S.wp[this.rig.id['thigh' + sd]], d = at.distanceTo(h), from = (drawn ? 0.95 : 0.92) * L, room = drawn ? (BENT + 0.01 - 0.95) * L : 0.068 * L;
      this.trails[sd] = drags || (drawn && d > from && !stiff);
      // (nor closer to it than a knee can fold: up a stair it was drawn right under him)
      if (!stiff && !this.stands[sd] && d < FOLD * L) { at.sub(h).multiplyScalar((FOLD * L) / Math.max(d, 1e-3)).add(h); continue; }
      // (a toe that is drawn after him stays on the floor: it comes nearer along it)
      if (drawn && free[sd] > 0 && d > from) {
        const to = lerp(d, from + room * (1 - Math.exp((from - d) / room)), free[sd]), up = at.y - h.y, flat = Math.hypot(at.x - h.x, at.z - h.z), near = Math.sqrt(Math.max(0, to * to - up * up));
        if (near > 0.1 * L && flat > near) { at.x = h.x + ((at.x - h.x) * near) / flat; at.z = h.z + ((at.z - h.z) * near) / flat; continue; }
      }
      if (free[sd] > 0 && d > from) at.sub(h).multiplyScalar(lerp(1, (from + room * (1 - Math.exp((from - d) / room))) / d, free[sd])).add(h);
    }
  }
  /** the left hand at the small of the back: it goes with the hips, and nothing else moves it */
  private bind(p: Pose): void {
    const h = p.handL, s = this.s; _turn.setFromEuler(_eul.set(p.hipsRot.x, p.hipsRot.y, p.hipsRot.z, 'YXZ'));
    h.pos.set(0.03 * s, 0.09 * s, -0.145 * s).applyQuaternion(_turn).add(p.hips).add(this.rig.restPos[this.rig.id.hips]);
    h.pole.set(0.8, -0.35, -0.5).applyQuaternion(_turn); h.rotW = 0; h.curl = 0.95; h.thumb = 0.85; h.spread = 0; h.pinch = 0;
  }
  /** he has gone on past what this leg reaches: the foot comes off the floor and after him */
  private letGo(f: Foot, sd: Side): void { f.flew = false; f.planted = false; f.drawn = true; f.catch = this.drawn(f, sd) ? 0 : BLEND.catch; f.u = 0; f.fx = f.x; f.fy = f.y; f.fz = f.z; f.fyaw = f.yaw; f.fslope = f.slope; }
  /** how far back the ball of the rear foot may stand (m, from where he stands; less than 0 is behind him) for his leg to reach it all through a lunge, however low he goes */
  private furthest(clip: Blow, pushes = false): number {
    const s = this.s; let most = -Infinity;
    for (const u of LUNGE) {
      const [ahead, low] = hipsOf(clip, u), up = this.rig.restPos[this.rig.id.hips].y - (low + 0.16) * s;
      most = Math.max(most, ahead * s - Math.sqrt(Math.max(0.05, (0.95 * this.legMax) ** 2 - up * up)) + (pushes ? -BALL : 0.07) * s);
    }
    return most;
  }
  /** a foot left behind that is to be drawn after him anyway is so from now on: first caught up in an arc and then drawn, its knee was thrown */
  private drawn(f: Foot, sd: Side): boolean {
    const b = this.blow, next = b?.clip.steps.find((step) => step.foot === sd && step.drag && step.from > b.u && step.from < 1);
    if (next) f.step = next;
    return !!next;
  }
  /** where a step goes, from the body: [left, forward, turned out], for somebody 1.75 m tall */
  private stepTo(sd: Side, step: Step, st: HeroState): readonly [number, number, number] {
    if (step.at !== 'home') return step.at;
    // (the same place stepFeet() has for one who stands armed, or he would shuffle there afterwards)
    const rb = this.restBall[sd], sx = sd === 'L' ? 1 : -1, there = this.home[sd];
    there[0] = rb.x / this.s + (st.travelling ? .151 : .095) * sx; there[1] = rb.z / this.s - (st.leads ? -1 : 1) * (st.travelling ? .148 : .12) * sx;
    return there;
  }
  private readonly home: Record<Side, [number, number, number]> = { L: [0, 0, 0], R: [0, 0, 0] };
  /** a foot this far from under his hips (m, as above; they are `ahead` of where he stands) has been left behind; one that stands where its step was to put it has not, however long the step */
  private reaches(sd: Side, step: Step | null, st: HeroState, ahead: number): number { const at = step && this.stepTo(sd, step, st); return at ? Math.max(BLEND.leg, Math.hypot(at[0], at[1] - ahead) + 0.1) : BLEND.leg; }
  /**
   * The feet in a blow. They stay where they stand; the clip says which lifts, when, and where from the body it comes down,
   * and it goes there by the blow's own phase, so a held blow holds it in the air. One the body has left behind comes after.
   */
  private blowFeet(dt: number, st: HeroState, b: { clip: Blow; u: number; ahead: number }, gnd: (x: number, z: number) => number) {
    const sinF = Math.sin(st.facing), cosF = Math.cos(st.facing), s = this.s, dash = Math.hypot(st.vel.x, st.vel.z);
    this.wasMoving = false;
    // Out of a walk a blow finds both his feet behind him a moment later, and nothing under his hips. So he stops himself on one: the one still
    // coming forward, else the one that is to step in, and the other stands behind him and takes his weight.
    const comes = st.vel.x * sinF + st.vel.z * cosF, far = (f: Foot): number => (f.x - st.pos.x) * sinF + (f.z - st.pos.z) * cosF;
    if (!b.clip.braces || b.u >= 0.55) this.feet.L.brace = this.feet.R.brace = false;
    else if (b.u < 0.45 && !this.feet.L.brace && !this.feet.R.brace) {
      const to = b.clip.steps.find((x) => x.from >= 0.5 && x.from < 1 && x.at !== 'home' && x.at[1] > 0)?.foot ?? (far(this.feet.L) < far(this.feet.R) ? 'L' : 'R'), f = this.feet[to], other = this.feet[to === 'L' ? 'R' : 'L'];
      // (the one he pushes off from lies on the floor long before it counts as down: only one that is itself on its way to a place in front holds this back)
      const helps = !other.planted && !other.flew && !!other.step && other.step.at !== 'home' && other.step.at[1] > 0;
      if (f.planted ? !helps && Math.max(far(f), far(other)) < b.ahead + (comes > 0.6 ? 0.05 : 0) * s : comes > 0.6 && !f.step && far(other) < b.ahead + 0.3 * s) {
        f.brace = true; f.catch = BRACE.in; f.step = null; f.drawn = f.flew = false; f.planted = false; f.fx = f.x; f.fy = f.y; f.fz = f.z; f.fyaw = f.yaw; f.fslope = f.slope;
      }
    }
    for (const sd of SIDES) {
      const f = this.feet[sd], ox = f.x, oz = f.z, stood = f.planted;
      let last: Step | null = null;
      for (const step of b.clip.steps) if (step.foot === sd && step.from <= b.u) last = step;
      // (one that stands well in front of him has to be lifted back past him: only one behind is drawn)
      const lift = () => { f.drawn = !f.planted || (f.x - st.pos.x) * sinF + (f.z - st.pos.z) * cosF < 0.3 * s; f.flew = !f.planted; if (f.planted) f.along = 1; f.planted = false; f.fx = f.x; f.fy = f.y; f.fz = f.z; f.fyaw = f.yaw; f.fslope = f.slope; };
      // (one that was left behind before its step was due: see below)
      const early = f.step && f.step.from > b.u && b.clip.steps.includes(f.step);
      // (the rear foot, as a blow begins in the middle of a stride: it is the one he pushes off from. In the air it comes straight down, on the floor it stays there while the other has not landed)
      const rear = b.clip.steps.some((step) => step.foot === sd && step.drag), other = this.feet[sd === 'L' ? 'R' : 'L'];
      if (rear && last && last !== f.step && !early && !last.drag && last.to < 1 && f.planted && !other.planted && other.flew) f.step = last;
      // (he has stopped himself on the other one: this one stays behind him, whatever the clip wanted in front)
      else if (last && last !== f.step && !early && other.brace && f.planted && last.from < 0.5 && last.at !== 'home' && last.at[1] > 0) f.step = last;
      else if (last && last !== f.step && !early) {
        const [left, on] = this.stepTo(sd, last, st), off = Math.hypot(st.pos.x + (cosF * left + sinF * on) * s - f.x, st.pos.z + (cosF * on - sinF * left) * s - f.z);
        f.step = last; f.catch = 0;
        if (!f.planted || off > (last.near ?? 0.05) * s || (last.drag && (f.x - st.pos.x) * sinF + (f.z - st.pos.z) * cosF < this.furthest(b.clip) - 0.02 * s)) { lift(); if (last.to <= b.u) f.catch = BLEND.catch; } // (its time is over already, as when he goes straight to a pose he holds: a step all the same)
      }
      else if (f.catch <= 0 && (f.planted ? Math.hypot(f.x - st.pos.x - sinF * b.ahead, f.z - st.pos.z - cosF * b.ahead) > this.reaches(sd, f.step, st, b.ahead / s) * s || Math.abs(wrap(f.yaw - st.facing)) > 1 : !f.step)) {
        f.catch = this.drawn(f, sd) ? 0 : BLEND.catch;
        lift();
      }
      if (!f.planted) {
        if (f.flew) { if (rear && b.u < 1) f.along *= STAYS ** (dt * 60); f.fx += this.goneX * f.along; f.fz += this.goneZ * f.along; }
        // where it is to stand: its step's place, or for a foot that only follows, half a stance behind
        const at = f.step ? this.stepTo(sd, f.step, st) : f.brace ? ([f.sx * 0.15, b.ahead / s + BRACE.on + BRACE.by * Math.max(0, comes), f.sx * 0.1] as const) : (st.leads ? LEADS : FOLLOW)[sd], own = f.catch > 0;
        const u = own ? 1 - Math.max(0, f.catch - dt) / (f.brace && !f.step ? BRACE.in : BLEND.catch) : clamp((b.u - f.step!.from) / (f.step!.to - f.step!.from), 0, 1), e = ease(u);
        if (own) f.catch -= dt;
        f.u = u; f.lift = (f.step?.lift ?? 0.06) * s;
        // (down before he is there himself: it stands where it will be right for him once he has come to rest over it)
        // (and no further off than his leg will reach from where his hips are by then)
        const drag = !!f.step?.drag && f.drawn, [fwd, down] = f.step && !own ? hipsOf(b.clip, f.step.to) : [b.ahead / s, 0.3], high = this.rig.restPos[this.rig.id.hips].y - (down + 0.16) * s;
        const far = Math.sqrt(Math.max(0.1, (0.97 * this.legMax) ** 2 - high * high)) + 0.1 * s; let on = clamp(at[1] * s + (own || drag ? 0 : Math.min(COMES * dash, 0.35 * s)), fwd * s - far, fwd * s - 0.05 * s + far);
        // (and the one drawn after him stays there while his hips go on forward and down: near enough for the lowest they come)
        if (drag) on = f.flew ? this.furthest(b.clip, true) : Math.max(on, this.furthest(b.clip));
        // The plant drives the sole, the step sound and any water
        // displaced on landing. Shorten it before choosing the floor.
        const room = st.elbowRoom;
        if (room) on = Math.min(on,Math.min(room.front,room.shin ?? Infinity)-.1*s);
        const side = room ? clamp(at[0]*s,.093*s-room.right,room.left-.093*s) : at[0]*s;
        const tx = st.pos.x + cosF * side + sinF * on, tz = st.pos.z + cosF * on - sinF * side, ty = gnd(tx, tz) + this.ballH;
        f.x = lerp(f.fx, tx, e); f.z = lerp(f.fz, tz, e);
        f.y = lerp(f.fy, ty, e) + (own ? 0.07 * s : f.lift) * Math.sin(Math.PI * u);
        f.yaw = f.fyaw + wrap(st.facing + at[2] - f.fyaw) * e; f.slope = f.fslope * (1 - e);
        // (eased: a quick step is five ticks long, and a sole that tips all at once throws the knee)
        if (rear && f.flew && !drag && b.u < 1) { f.lift = 0; f.y = ty; }
        this.drops[sd] = drag || (rear && f.flew && b.u < 1);
        if (drag) { // (its toe never leaves the floor: he has pushed off it, and draws it after him, no further behind than the leg is long)
          const [ahead, low] = hipsOf(b.clip, b.u), up = this.rig.restPos[this.rig.id.hips].y - (low + 0.16) * s; let back = ahead * s - Math.sqrt(Math.max(0.05, ((f.flew ? PUSHED : 0.93) * this.legMax) ** 2 - up * up)) - (f.flew ? BALL + 0.07 : 0) * s - ((f.x - st.pos.x) * sinF + (f.z - st.pos.z) * cosF);
          f.lift = 0; f.y = ty;
          // (after him, and not in under him at once; in a picture that is held, not at all)
          const went = (f.x - ox) * sinF + (f.z - oz) * cosF; back = Math.min(Math.max(back, 0), (dash + DRAWN * s) * dt - went);
          f.x += sinF * back; f.z += cosF * back;
        }
        f.pitch = drag ? damp(f.pitch, BLEND.heel * 0.8, 30, dt) : damp(f.pitch, 0.5 * Math.sin(Math.PI * clamp(u * 1.6, 0, 1)) - 0.3 * ss(0.5, 0.8, u) * ss(1, 0.88, u), 18, dt);
        if (u >= 1 && dash < (drag ? 1.2 : 9.5)) { f.planted = true; f.catch = 0; f.stance = 0; if (!f.step) f.step = last; }
        else if (u >= 1 && !drag) f.y += 0.04 * s; // (at a dash no foot can stand: it would be down for one picture and torn off again)
      } else {
        // the back foot comes up onto its ball as the body goes away from it
        const behind = -((f.x - st.pos.x) * sinF + (f.z - st.pos.z) * cosF) / s;
        f.y = gnd(f.x, f.z) + this.ballH;
        f.stance += dt; f.pitch = damp(f.pitch, BLEND.heel * ss(0.24, 0.62, behind), f.step?.drag ? 12 : 30, dt); // (one that was drawn after him sets its heel down in its own time)
      }
      f.slid = stood && f.planted ? Math.hypot(f.x - ox, f.z - oz) : 0;
    }
  }

  /** A foot's world ball and heel lift, as an ankle target in person space. */
  private footToPose(sd: Side, st: HeroState, sinF: number, cosF: number, p: Pose) {
    const f = this.feet[sd], ft = p.foot(sd), rv = this.restVec[sd];
    const yaw = wrap(f.yaw - st.facing) + f.sx * 0.13, pitch = f.pitch + f.slope;
    const dx = f.x - st.pos.x, dz = f.z - st.pos.z;
    const bx = dx * cosF - dz * sinF, bz = dx * sinF + dz * cosF;
    let by = f.y - st.pos.y;
    // The probe already found the height of the ball on a slope. Raise it
    // only for the heel strike, or a planted boot floats on uphill ground.
    if (f.pitch < 0) by += 0.17 * this.s * Math.sin(-f.pitch);
    const cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
    const y1 = rv.y * cp - rv.z * sp, z1 = rv.y * sp + rv.z * cp;
    ft.pos.set(bx - (rv.x * cy + z1 * sy), by - y1, bz - (-rv.x * sy + z1 * cy));
    ft.pitch = pitch; ft.yaw = yaw; ft.roll = 0; ft.spread = 1;
    ft.pole.set(Math.sin(yaw * 0.6) + f.sx * 0.1, 0.1, Math.cos(yaw * 0.6));
  }

  // ------------------------------------------------------------ poses

  /**
   * Nobody who talks, or is talked to, stands like a post. Whoever speaks (`speak`, `talk` or a mouth that moves) has a hand up that beats
   * with the voice, one hand, the other, both or neither for a phrase at a time, and a head that goes with it. Whoever
   * listens (`listen`) nods, a nod or two every few seconds, and does something with the arms: folds them, puts a hand on
   * a hip, puts both behind the back. Both shift their weight sooner and further. It is made to be read from a street's
   * width away, where a body is 85 pixels tall on a phone: a hand has to travel, a tilt of the head is nothing.
   * A one-shot move takes the arms from it while it plays; what a hand carries keeps that hand.
   */
  /**
   * Something overhead has stopped them: back go the head and the chest until they see it, and a hand shades the eyes,
   * points at it, covers the mouth, or both go to the head; some only stand and stare. After the look, before the solve.
   */
  private stare(dt: number, st: HeroState, p: Pose, still: boolean) {
    const at = st.lookAt, on = still && (st.stare ?? 0) > 0 && !st.armed && !!at;
    if (on && !this.stOn && this.stW < 0.4) this.stKind = -1;
    this.stOn = on;
    this.stW = damp(this.stW, on ? 1 : 0, on ? 6 : 2.5, dt);
    if (this.stW < 0.002) return;
    const C = STARE, S = this.S, s = this.s, id = this.rig.id, w = ease(clamp(this.stW, 0, 1));
    if (this.stKind < 0) { const k = this.r(); this.stKind = k < 0.22 ? 0 : k < 0.34 ? 1 : k < 0.56 ? 2 : k < 0.74 ? 3 : k < 0.84 ? 4 : 5; }
    if (at) {
      const ang = Math.atan2(at.y - (st.pos.y + 1.62 * s), Math.hypot(at.x - st.pos.x, at.z - st.pos.z));
      this.stAng = damp(this.stAng, clamp(ang, 0, 1.3), 6, dt); this.stUp = damp(this.stUp, clamp(ang - C.steep, 0, 0.8), 6, dt);
    }
    const more = this.stUp * w, B = C.back;
    p.spine.x -= B[0] * more; p.chest.x -= B[1] * more; p.neck.x -= B[2] * more; p.head.x -= B[3] * more; p.hips.z += C.hips * more * s;
    S.trunk(p);
    const carry = st.carry ?? this.carry, kind = carry == null ? this.stKind : this.stKind === 5 ? 5 : 1;
    const hq = S.wq[id.head], hp = S.wp[id.head], cq = S.wq[id.chest];
    const put = (sd: Side, to: { readonly at: readonly number[]; readonly pole: readonly number[] }, curl: number) => {
      const sx = sd === 'L' ? 1 : -1, h = S.arm(this.tmp, sd, 1.2, 0.3, 1.8, 0.5);
      h.pos.set(sx * to.at[0] * s, to.at[1] * s, to.at[2] * s).applyQuaternion(hq).add(hp);
      h.pole.set(sx * to.pole[0], to.pole[1], to.pole[2]).normalize().applyQuaternion(cq);
      h.curl = curl; h.spread = 0.05; h.thumb = 0.2;
      // (up in front of the chest, not straight up past the shoulder, which no elbow folds for)
      const to2 = p.hand(sd); to2.lerp(h, w); to2.pos.z += 0.22 * s * Math.sin(Math.PI * w);
    };
    if (kind === 0) put('R', C.shade, 0.08);
    else if (kind === 1) put('L', C.shade, 0.08);
    else if (kind === 2) {
      const P = C.point, h = S.arm(this.tmp, 'R', Math.min(2.7, P[0] + this.stAng * 0.92 + 0.04 * Math.sin(this.t * 1.3)), P[1], P[2] + 0.05 * Math.sin(this.t * 1.3 + 1), P[3]);
      h.curl = 0.1; h.spread = 0.1; h.thumb = 0.3;
      p.hand('R').lerp(h, w);
    } else if (kind === 3) put('R', C.mouth, 0.25);
    else if (kind === 4) { put('R', C.head, 0.3); put('L', C.head, 0.3); }
  }

  private converse(dt: number, st: HeroState, p: Pose, still: boolean) {
    // (a line with a speech track has no loudness: its mouth shapes come in `face`, and the jaw is how loud it is; a line
    // with no voice at all has only `speak`, and beats to a rhythm of its own)
    const f = st.silentFace ? null : st.face, shapes = f ? Math.max((f.jaw ?? 0) * 1.5, f.round ?? 0, f.funnel ?? 0, (f.wide ?? 0) * 0.7) : 0, told = (st.speak ?? 0) > 0;
    const mute = told && shapes < 0.04 && (st.talk ?? 0) < 0.02 ? 0.3 + 0.7 * Math.max(0, Math.sin(this.t * 7.3) * Math.sin(this.t * 2.1 + 1)) : 0;
    const C = CONVERSE, talk = Math.max(st.talk ?? 0, Math.min(1, shapes), told ? 0.05 : 0, mute), carry = st.carry ?? this.carry, onLeft = carry === 'kettle' || carry === 'paddle' || carry === 'lantern';
    const may = still && !st.armed && (carry == null || onLeft);
    this.spk = damp(this.spk, may && talk > 0.02 ? 1 : 0, talk > 0.02 ? 9 : 1.4, dt);
    this.loud = damp(this.loud, talk, 16, dt);
    this.lis = damp(this.lis, may && (st.listen ?? 0) > 0 && talk <= 0.02 ? 1 : 0, 3, dt);
    const sk = this.spk, ls = this.lis * (1 - sk);
    this.cv = Math.max(sk, ls);
    // (a nod, a tilt, a lean are the trunk's: the hands go on under them)
    const a = st.action, arms = a && a.t < ACTIONS[a.name].dur && !TRUNK_ONLY.has(a.name) ? 0 : 1;
    this.cvT -= dt;
    if (this.cvT < 0) { this.cvT = 1.5 + this.r() * 2.2; const k = this.r(); this.cvHands = k < 0.38 ? 0 : k < 0.58 ? 1 : k < 0.88 ? 2 : 3; this.cvTilt = this.r() * 2 - 1; }
    const hs = this.cvHands;
    this.cvR = damp(this.cvR, !onLeft && (hs === 0 || hs === 2) ? sk * arms : 0, 6, dt);
    this.cvL = damp(this.cvL, hs === 1 || hs === 2 || (onLeft && hs === 0) ? sk * arms : 0, 6, dt);
    this.lsT -= dt;
    if (this.lsT < 0) { this.lsT = C.hold[0] + this.r() * C.hold[1]; const k = this.r(); this.lsArms = onLeft ? (k < 0.5 ? 2 : 0) : k < 0.34 ? 1 : k < 0.6 ? 2 : k < 0.8 ? 3 : 0; this.lsTilt = this.r() * 2 - 1; }
    for (let i = 1; i < 4; i++) this.lsW[i] = damp(this.lsW[i], this.lsArms === i ? ls * arms : 0, 3.2, dt);
    this.nodT -= dt;
    if (ls > 0.5 && this.nodT < 0) { this.nodT = C.nods[0] + this.r() * C.nods[1]; this.nod = 0; this.nodN = this.r() < 0.45 ? 2 : 1; }
    let nod = 0;
    if (this.nod >= 0) { this.nod += dt; const u = this.nod / 0.46; if (u >= this.nodN) this.nod = -1; else nod = 0.5 - 0.5 * Math.cos(2 * Math.PI * u); }
    if (this.cv < 0.002 && this.lsW[1] + this.lsW[2] + this.lsW[3] + this.cvR + this.cvL < 0.004) return;
    const S = this.S, t = this.t;
    const beat = clamp(this.loud * 1.7, 0, 1), roll = Math.sin(t * 5.3 + this.cvTilt * 2), slow = Math.sin(t * 1.7 + this.cvTilt * 3);
    p.spine.x += 0.03 * sk + 0.02 * ls;
    p.chest.x += 0.05 * sk + C.beat[2] * sk * beat + 0.06 * nod * ls + 0.02 * ls; p.chest.y += 0.08 * sk * slow; p.chest.z += 0.03 * sk * this.cvTilt;
    p.neck.x += 0.5 * C.nod * nod * ls;
    p.head.x += C.beat[1] * sk * beat * (0.6 + 0.4 * roll) + C.nod * nod * ls; p.head.y += 0.06 * sk * slow; p.head.z += 0.08 * sk * this.cvTilt + 0.09 * ls * this.lsTilt;
    S.trunk(p);
    const set = (sd: Side, w: number, fwd: number, out: number, bend: number, twist: number, curl: number, spread: number) => {
      if (w < 0.002) return;
      const h = S.arm(this.tmp, sd, fwd, out, bend, twist); h.curl = curl; h.spread = spread; h.thumb = 0.25;
      p.hand(sd).lerp(h, ease(clamp(w, 0, 1)));
    };
    // listening: folded, a hand on the hip, both behind the back
    const A = C.arms, w1 = this.lsW[1], w2 = this.lsW[2], w3 = this.lsW[3];
    set('R', w1, A.fold[0], A.fold[1], A.fold[2], A.fold[3], 0.55, 0); set('L', w1, A.fold[0] - 0.09, A.fold[1], A.fold[2] - 0.1, A.fold[3], 0.55, 0);
    set(onLeft ? 'L' : 'R', w2, A.hip[0], A.hip[1], A.hip[2], A.hip[3], 0.6, 0.1);
    set('R', w3, A.back[0], A.back[1], A.back[2], A.back[3], 0.5, 0); set('L', w3, A.back[0], A.back[1], A.back[2] + 0.1, A.back[3], 0.5, 0);
    // speaking: the hand at the ribs, open, coming down on what is said loud and never quite still between
    const G = C.hand, b = C.beat[0];
    set('R', this.cvR, G[0] + 0.1 * slow + 0.12 * beat, G[1] + 0.08 * slow, G[2] - b * beat - 0.1 * roll, G[3], 0.2, 0.3);
    set('L', this.cvL, G[0] - 0.06 * slow + 0.12 * beat, G[1] - 0.06 * slow, G[2] - b * beat * 0.85 + 0.1 * Math.sin(t * 5.3 + 1.9), G[3], 0.22, 0.28);
  }

  /** A planned drop. Bring the leading knee up for clearance, reach
   *  down with the other boot, then fold over it as it takes the load.
   *  The ground spring and foot solver handle actual contact. */
  private poseDrop(p: Pose, left: number): void {
    const S = this.S, ready = ss(.4, .54, left), reach = ss(.26, .035, left);
    const gather = (1 - ready) * (1 - reach);
    p.hips.set(.025 * this.s * reach, -.072 * this.s * ready, 0);
    p.hipsRot.set(.12 * ready + .085 * gather, -.19 * gather, -.061 * reach);
    p.spine.set(.13 + .074 * gather, .09 * gather, -.06 * reach);
    p.chest.set(.12 + .066 * ready, .21 * gather, .051 * reach);
    p.neck.set(-.07, 0, 0); p.head.set(.07 - .13 * reach, 0, 0);
    p.shrugL = .055 * gather; p.shrugR = .026 * gather;
    S.trunk(p);
    S.leg(p, 'L', .49 + .69 * gather, .13 + .09 * gather, 1.01 + .53 * gather);
    S.leg(p, 'R', .44 * ready + .24 * gather + .11 * reach, .14, .91 * ready + 1.25 * gather + .35 * reach);
    p.footL.pitch = .12 + .25 * gather; p.footR.pitch = .09 + .47 * gather;
    p.footL.yaw = p.footR.yaw = p.footL.spread = p.footR.spread = 0;
    S.arm(p, 'L', .64 + .41 * gather, .36 + .49 * gather + .35 * reach, .73 - .38 * gather, .14);
    S.arm(p, 'R', -.36 + .51 * reach, .39 + .34 * gather, .78, .16);
    p.handL.curl = .14; p.handL.spread = .61; p.handR.curl = 1; p.handR.spread = 0;
  }

  private poseAir(p: Pose, st: HeroState, vault: boolean) {
    if (st.landsIn !== undefined) return this.poseDrop(p, st.landsIn);
    const S = this.S, vy = st.vel.y, up = ss(1.5, 7, vy), down = ss(-2, -11, vy), mid = 1 - up - down;
    const t = this.t, flail = down * Math.min(1, this.airT * 0.7), fl = this.flip, tuck = Math.max(fl, vault ? 0.7 : 0);
    p.hips.set(0, 0.03 * this.s * mid, 0);
    p.hipsRot.set(0.16 * up - 0.1 * down + 0.5 * tuck, 0.12 * up, 0.03 * Math.sin(t * 5) * flail);
    p.spine.set(0.1 * up - 0.06 * down + 0.3 * tuck, -0.06 * up, 0); p.chest.set(0.08 * up - 0.12 * down + 0.3 * tuck, -0.08 * up, 0);
    p.neck.set(-0.1 * up + 0.12 * down, 0, 0); p.head.set(-0.12 * up + 0.2 * down - 0.2 * tuck, 0, 0);
    p.shrugL = p.shrugR = 0.1 * down;
    S.trunk(p);
    // rising: one knee drives up, the other leg trails. falling: both reach for the ground
    // (off a run it is a leap, a stride held in the air: the knee in front stays up and the leg behind folds, heel to the
    // seat. Seen from behind, two legs hanging level were a pencil.)
    const leap = ss(2.5, 5.5, Math.hypot(st.vel.x, st.vel.z)) * (1 - tuck) * (up + mid);
    S.leg(p, 'L', 0.95 * up + 0.5 * mid + 0.28 * down + 0.9 * tuck + 0.4 * leap * mid + 0.08 * Math.sin(t * 6) * flail, 0.06 + 0.1 * down, 1.25 * up + 1.0 * mid + 0.5 * down + 1.2 * tuck + 0.3 * leap * mid);
    S.leg(p, 'R', -0.3 * up + 0.15 * mid + 0.08 * down + 0.8 * tuck - 0.5 * leap * mid - 0.08 * Math.sin(t * 6) * flail, 0.06 + 0.12 * down, 0.45 * up + 0.75 * mid + 0.32 * down + 1.3 * tuck + leap * (0.9 * up + 0.8 * mid));
    p.footL.pitch = 0.5 * up + 0.3 * mid + 0.1 * down; p.footR.pitch = 0.8 * up + 0.4 * mid + 0.1 * down; p.footL.yaw = p.footR.yaw = 0; p.footL.spread = p.footR.spread = 0;
    // (over the top of a jump the arms are forward of the body and bent, a hand's width out: held straight out to the sides
    // he was a scarecrow from behind, which is where he is seen from. They go wide only as a fall gets long.)
    const wide = down * Math.min(1, this.airT * 1.4);
    S.arm(p, 'L', 0.9 * up + 0.42 * mid + 0.5 * down + 0.3 * Math.sin(t * 7) * flail, 0.2 + 0.16 * mid + 0.3 * down + 0.7 * wide, 1.0 * up + 0.85 * mid + 0.6 * down - 0.2 * wide, 0.3);
    S.arm(p, 'R', -0.5 * up + 0.3 * mid + 0.4 * down - 0.3 * Math.sin(t * 7 + 1) * flail, 0.22 + 0.18 * mid + 0.32 * down + 0.75 * wide, 0.7 * up + 0.8 * mid + 0.62 * down - 0.2 * wide, 0.3);
    p.handL.curl = p.handR.curl = 0.5 - 0.35 * down; p.handL.spread = p.handR.spread = down;
  }

  private poseDodge(p: Pose, vf: number, vs: number, speed: number) {
    const S = this.S, s = this.s, df = speed > 0.1 ? vf / speed : 1, ds = speed > 0.1 ? vs / speed : 0;
    p.hips.set(0, -0.3 * s, 0);
    p.hipsRot.set(0.5 * df, 0, -0.45 * ds); p.spine.set(0.25 * df, 0, -0.15 * ds); p.chest.set(0.2 * df, 0, -0.1 * ds);
    p.neck.set(-0.25 * df, 0, 0.1 * ds); p.head.set(-0.3 * df, 0, 0.1 * ds); p.shrugL = p.shrugR = 0.1;
    S.trunk(p);
    // lead leg folds under, the other trails long behind the dash
    S.leg(p, 'L', 0.95 * df + 0.3, 0.1 + 0.5 * Math.max(0, ds), 1.5);
    S.leg(p, 'R', -0.55 * df, 0.12 + 0.5 * Math.max(0, -ds), 0.35);
    p.footL.pitch = 0.4; p.footR.pitch = 0.9; p.footL.yaw = p.footR.yaw = 0; p.footL.spread = p.footR.spread = 0;
    S.arm(p, 'L', -0.7, 0.5, 0.5, 0); S.arm(p, 'R', 0.5, 0.25, 1.2, 0.5);
    p.handL.curl = p.handR.curl = 0.5;
  }

  /** The hard landing: down on one knee with a hand to the ground, then up. */
  private poseStun(p: Pose, ground: Pose) {
    const S = this.S, s = this.s, u = ss(0.1, 0.0, this.stunT) * 0 + (1 - ss(0.18, 0.42, this.stunT));
    p.copy(ground);
    p.hips.y -= 0.4 * s * u; p.hips.z += 0.03 * s * u;
    p.hipsRot.x += 0.5 * u; p.spine.x += 0.3 * u; p.chest.x += 0.25 * u; p.neck.x -= 0.1 * u; p.head.x += 0.2 * u;
    S.trunk(p);
    S.arm(this.tmp2.copy(p), 'L', 0.75, 0.2, 0.25, 0.2); p.handL.lerp(this.tmp2.handL, u);
    S.arm(this.tmp2, 'R', -0.5, 0.6, 0.7, 0); p.handR.lerp(this.tmp2.handR, u);
    p.handL.curl = lerp(p.handL.curl, 0.05, u); p.handL.spread = u;
  }

  /**
   * Off the feet: the knees give, the body goes over backwards and lies there, one knee up, the arms where they fell. If it
   * gets up (`up`, s), that is by way of a crouch. Gives how much of this pose there is: the rest is `ground`, standing.
   */
  /**
   * Thrown: no weight on anything. Pulled or knocked forward it goes chest first, back arched, arms and legs trailing; knocked
   * backward it folds round the blow, arms and legs left behind in front of it. `vf`: its speed the way it faces.
   */
  private poseThrown(p: Pose, ground: Pose, vf: number, vs: number) {
    const S = this.S, s = this.s, t = this.thrownT, b = clamp(vf / 2.5, -1, 1), f = b >= 0 ? 1 : -1, a = Math.max(0.35, Math.abs(b)), roll = Math.sin(t * 2.6 + 0.4);
    // A blow from the side takes that shoulder over first. He folds his
    // legs up under him as he rolls and reaches with the trailing arm.
    const side = clamp(vs / Math.max(3.2, Math.hypot(vf, vs)), -1, 1);
    const turn = side * ss(0, .24, t), fold = Math.abs(turn) * (1 - ss(.38, .72, t));
    p.copy(ground);
    p.hips.set(0, 0.08 * s, 0);
    p.hipsRot.set(f * a * (0.75 + 0.2 * Math.min(1, t * 1.5)) + this.downTurn, 0.12 * roll + .23 * turn, 0.22 * roll * (1 - Math.abs(turn)) - .76 * turn);
    p.spine.set(-0.2 * f * a, 0, 0.06 * roll + .12 * turn); p.chest.set(-0.18 * f * a, 0.1 * roll - .13 * turn, 0.05 * roll);
    p.neck.set(-0.12 * f * a, 0, 0); p.head.set(-0.2 * f * a, 0.15 * roll, 0);
    p.shrugL = p.shrugR = 0.2;
    S.trunk(p);
    const q = this.tmp2.copy(p), k1 = Math.sin(t * 7.3), k2 = Math.sin(t * 6.1 + 1.7);
    S.leg(q, 'L', 0.25 - 0.45 * f * a + 0.22 * k1 + fold * .72, 0.16, 0.55 + 0.3 * k2 + fold);
    S.leg(q, 'R', 0.1 - 0.4 * f * a - 0.22 * k1 + fold * .81, 0.2, 0.75 - 0.3 * k2 + fold * .83);
    q.footL.pitch = 0.5; q.footR.pitch = 0.6; q.footL.yaw = q.footR.yaw = 0;
    S.arm(q, 'L', lerp(1.5, -0.7, (f * a + 1) / 2) + 0.25 * k2, 0.75 + .55 * Math.max(0, -turn), 0.55 + 0.2 * k1);
    S.arm(q, 'R', lerp(1.7, -0.6, (f * a + 1) / 2) - 0.25 * k2, 0.6 + .55 * Math.max(0, turn), 0.45 - 0.2 * k1);
    p.footL.copy(q.footL); p.footR.copy(q.footR); p.handL.copy(q.handL); p.handR.copy(q.handR);
    p.handL.curl = p.handR.curl = 0.25; p.handL.spread = p.handR.spread = 0.5;
  }

  /**
   * On his line. It has him by the belt, so he sits back in it: first the jerk folds him up and his legs go on without him, then he
   * has it in his fist and kicks for something to stand on, less and less. Hauling himself up it is hand over hand, a knee to each pull.
   */
  private poseRope(p: Pose, ground: Pose, st: HeroState, sinF: number, cosF: number, dt: number): void {
    const S = this.S, s = this.s, t = this.ropeT, a = st.rope!, jerk = Math.exp(-t * 3.2) * Math.cos(t * 7), wild = 0.22 + 0.78 * Math.exp(-t * 0.8);
    this.hauls = damp(this.hauls, a.up ? 1 : 0, 9, dt); if (a.up) this.haul += dt * 1.75;
    const h = this.hauls, turn = this.haul * TAU, k1 = Math.sin(t * 5.6 + 0.5) * wild, k2 = Math.sin(t * 4.7 + 2) * wild, sway = Math.sin(t * 1.9), pull = Math.sin(turn);
    p.copy(ground);
    p.hips.set(0, 0, -0.05 * s);
    p.hipsRot.set(lerp(-0.42 + 0.3 * jerk, -0.12, h), 0.14 * sway * (1 - h), 0.08 * sway + 0.07 * pull * h);
    p.spine.set(0.16 + 0.22 * jerk, 0.05 * k1, 0.04 * k2); p.chest.set(0.14 + 0.24 * jerk, 0.1 * k1 * (1 - h) - 0.2 * pull * h, 0.04 * k2);
    p.neck.set(-0.1 - 0.12 * h, 0, 0); p.head.set(-0.16 - 0.2 * h + 0.35 * jerk, 0.1 * k2, 0); p.shrugL = 0.14 + 0.08 * h * pull; p.shrugR = 0.1 - 0.08 * h * pull;
    S.trunk(p);
    const q = this.tmp2.copy(p);
    // (his belt stops and his legs do not: they are shot out straight under him, and swing after)
    const shot = Math.exp(-t * 5) * Math.cos(t * 6);
    S.leg(q, 'L', lerp(0.5 + 0.42 * k1 * (1 - shot) - 0.3 * shot, 0.85 + 0.45 * pull, h), 0.14, lerp(0.6 + 0.4 * k2 - 0.45 * shot, 1.25 + 0.3 * pull, h)); S.leg(q, 'R', lerp(0.24 - 0.42 * k1 * (1 - shot) - 0.2 * shot, 0.85 - 0.45 * pull, h), 0.17, lerp(0.5 - 0.35 * k2 - 0.35 * shot, 1.25 - 0.3 * pull, h));
    q.footL.pitch = 0.5; q.footR.pitch = 0.6; q.footL.yaw = 0.1; q.footR.yaw = -0.1;
    if (a.wall !== undefined) for (const side of SIDES) {
      // Fold the knee as the boot reaches the cabin. Leave the length
      // of the toe in front of its ankle when he pushes off the wall.
      const foot = q.foot(side), stop = a.wall - this.restVec[side].z - .025 * s;
      const press = Math.max(0, foot.pos.z - stop);
      foot.pos.z -= press;
      foot.pos.y += .48 * press;
      foot.pitch -= Math.min(.52, press * 3);
    }
    // along the line, from the ring at his belt
    const dx = a.x - st.pos.x, dz = a.z - st.pos.z, ring = _hp.set(0.12 * s, 1.0 * s, 0.13 * s); _v.set(dx * cosF - dz * sinF, a.y - st.pos.y, dx * sinF + dz * cosF).sub(ring); _v.z = Math.max(_v.z, 0.1); _v.normalize();
    const on = (u: number, out: Vector3): Vector3 => out.copy(ring).addScaledVector(_v, u * s);
    on(lerp(0.52, 0.5 + 0.17 * Math.cos(turn), h), q.handL.pos); q.handL.pole.set(0.8, -0.6, -0.2); q.handL.curl = 1; q.handL.thumb = 0.9; q.handL.spread = 0; q.handL.rotW = 0;
    // (the stick arm flies out for balance, until he needs that hand too)
    S.arm(q, 'R', 0.5 + 0.45 * k2 - 0.5 * jerk, 0.95 + 0.25 * k1, 0.55 + 0.25 * k1); on(0.5 - 0.17 * Math.cos(turn), _w); _w.x -= 0.035 * s; q.handR.pos.lerp(_w, h); q.handR.pole.lerp(_blade.set(-0.8, -0.6, -0.2), h); q.handR.curl = 1; q.handR.thumb = 0.9;
    p.footL.copy(q.footL); p.footR.copy(q.footR); p.handL.copy(q.handL); p.handR.copy(q.handR);
  }

  /** The stagger clip goes over backwards. From behind it is his chest that is thrown forward, and from the side he goes over that hip */
  private reels(p: Pose, t: number, from: number, sinF: number, cosF: number): void {
    const wx = -Math.sin(from), wz = -Math.cos(from), px = wx * cosF - wz * sinF, pz = wx * sinF + wz * cosF, k = ss(0, 0.14, t) * (1 - ss(0.34, 0.8, t)), on = (1 + pz) * k;
    p.hipsRot.x += 0.12 * on; p.spine.x += 0.06 * on; p.chest.x += 0.2 * on; p.neck.x -= 0.1 * on; p.head.x -= 0.02 * on;
    p.hips.x += 0.09 * px * k * this.s; p.hips.z += 0.13 * on * this.s;
    p.hipsRot.z -= 0.16 * px * k; p.spine.z -= 0.12 * px * k; p.chest.z -= 0.24 * px * k; p.chest.y += 0.2 * px * k; p.head.z -= 0.14 * px * k;
  }

  /**
   * Struck: the hips go with the blow, the spine and chest over them, and the head, which is heavy, stays behind for a moment
   * and then follows. A blow from the side leans and turns him; one to the legs takes them from under him; one to the head
   * is all neck. On top of whatever the body does, standing or in a move. Before the solve.
   */
  private struck(st: HeroState, p: Pose, sinF: number, cosF: number) {
    const b = st.blow, B = BLOW;
    if (!b || b.t < 0 || b.t >= B.dur) return;
    const s = this.s, P = clamp(b.power ?? 1, 0, 1.3), hi = clamp(b.high ?? 0, -1, 1), up = Math.max(0, hi), low = Math.max(0, -hi);
    // out fast, back slow, and once a little past where it was
    const u = b.t / B.dur, back = Math.max(0, b.t - B.peak - B.hold), k = (b.t < B.peak ? ss(0, B.peak, b.t) : Math.exp(-back * 6.5) * Math.cos(back * 7)) * (1 - ss(0.8, 1, u)) * P;
    const lag = (b.t < B.peak * 2 ? -ss(0, B.peak * 2, b.t) * (1 - ss(B.peak, B.peak * 2.6, b.t)) : 0) * P;
    // the way it is pushed, in its own frame: x to its left, z forward
    const wx = -Math.sin(b.from), wz = -Math.cos(b.from), px = wx * cosF - wz * sinF, pz = wx * sinF + wz * cosF;
    const body = 1 - 0.6 * up - 0.3 * low;
    p.hips.x += px * B.hips * k * s * (body + 0.6 * low); p.hips.z += pz * B.hips * k * s * (body + 0.6 * low); p.hips.y -= B.low * low * Math.abs(k) * s;
    p.hipsRot.x += pz * 0.1 * k * body - 0.2 * low * k; p.hipsRot.y += px * 0.12 * k * body;
    p.spine.x += pz * B.spine * k * body + 0.25 * low * k; p.spine.z -= px * B.side[0] * 0.4 * k * body;
    p.chest.x += pz * B.chest * k * body + 0.2 * low * k; p.chest.z -= px * B.side[0] * 0.6 * k * body; p.chest.y += px * B.side[1] * k * body;
    const neck = 0.45 + 0.75 * up;
    p.neck.x += (pz * B.head * 0.4 * k - pz * B.head * 0.5 * lag) * neck; p.neck.z -= px * 0.2 * k * neck;
    p.head.x += (pz * B.head * 0.6 * k - pz * B.head * 0.8 * lag) * neck; p.head.z -= px * 0.3 * k * neck; p.head.y += px * 0.3 * k * neck;
    // a foot gives: the one on the side he is pushed to steps out under him, lifted on the way, and comes back as he does
    // (which one is settled as he is hit: asked again as he turned, it was the other one from one picture to the next. And in a
    // blow of his own his feet are the blow's)
    if (b.t < this.gaveT || !this.gave) this.gave = px > 0.3 ? 'L' : px < -0.3 ? 'R' : pz < 0 ? 'R' : 'L';
    this.gaveT = b.t;
    // (nor does a plank take a step)
    if (st.grounded && st.mode === 'move' && (st.carry ?? this.carry) !== 'claws' && !(this.blow && !this.blow.out)) {
      const out = ss(0, 0.1, b.t), home = ss(B.dur - 0.34, B.dur - 0.1, b.t), far = out * (1 - home) * Math.min(1, P) * (1 - 0.5 * up) * B.step * s;
      const ft = p.foot(this.gave);
      ft.pos.x += px * far; ft.pos.z += pz * far; ft.pos.y += 0.07 * s * Math.min(1, P) * (Math.sin(Math.PI * out) + Math.sin(Math.PI * home));
    }
    // (the arms are left where they were for a moment: the hands lag the body)
    if (b.caught) { const c = k * s; p.handR.pos.x += px * 0.2 * c; p.handR.pos.z += pz * 0.2 * c; p.handR.pos.y += 0.07 * Math.abs(c); p.handL.pos.z += pz * 0.08 * c; p.shrugR += 0.25 * Math.abs(k); return; }
    for (const h of [p.handL, p.handR]) { h.pos.x -= px * 0.1 * k * s; h.pos.z -= pz * 0.1 * k * s; h.pos.y += 0.05 * Math.abs(k) * s * (1 - low); }
  }

  /**
   * Beaten: the legs go, and he is on his right knee with the left foot still under him, hanging on what he holds; then
   * over onto his left side, on the hip and the forearm, the head down. He does not lie flat: he is not dead, and his hat
   * stays clear of the floor. `KNEE` has the seconds.
   */
  private poseKnee(p: Pose, ground: Pose, t: number, up: number, armed: boolean): number {
    const S = this.S, s = this.s, r = this.rig, hipY = r.restPos[r.id.hips].y, K = KNEE;
    const back = ss(up + K.rise[0], up + K.rise[1], t), stood = ss(up + K.rise[1] - 0.1, up + K.rise[2], t);
    const kneel = ss(0, K.knee, t) * (1 - stood), lie = ss(K.over[0], K.over[1], t) * (1 - back);
    // (he comes down hard on the knee, and breathes there)
    const hit = 0.04 * s * Math.max(0, Math.sin((t - K.knee) * 16)) * ss(K.knee + 0.4, K.knee, t), air = Math.sin(t * 5.2) * (1 - lie);
    const thud = 0.035 * s * Math.max(0, Math.sin((t - K.over[1]) * 17)) * ss(K.over[1] + 0.35, K.over[1], t);
    p.copy(ground);
    p.hips.set(lerp(0.02, 0.13, lie) * s, lerp(-(hipY - 0.45 * s) - hit, -(hipY - 0.17 * s) + thud, lie), lerp(0.05, -0.04, lie) * s);
    p.hipsRot.set(lerp(0.3, 0.12, lie), lerp(0.1, 0.3, lie), lerp(0, -1.32, lie));
    p.spine.set(lerp(0.26 + 0.02 * air, 0.1, lie), 0, lerp(0, 0.06, lie)); p.chest.set(lerp(0.3 + 0.035 * air, 0.14, lie), lerp(-0.1, 0, lie), lerp(0, 0.1, lie));
    p.neck.set(lerp(0.26, 0.16, lie), 0, lerp(0, 0.3, lie)); p.head.set(lerp(0.34, 0.26, lie), lerp(0, -0.12, lie), lerp(0, 0.32, lie));
    p.shrugL = 0.1 + 0.25 * lie; p.shrugR = 0.1;
    S.trunk(p);
    const q = this.tmp2.copy(p);
    // the knee: left foot forward and flat, right shin along the floor behind
    S.leg(q, 'L', lerp(1.3, 0.55, lie), lerp(0.08, 0, lie), lerp(1.68, 1.05, lie)); S.leg(q, 'R', lerp(-0.16, 0.95, lie), lerp(0.05, -0.08, lie), lerp(1.42, 1.25, lie));
    q.footL.pitch = lerp(0, 0.5, lie); q.footR.pitch = lerp(1.05, 0.5, lie); q.footL.yaw = q.footR.yaw = 0;
    // (going down, the feet do not leave the floor: the left stays flat on it, the right slides back on its toes)
    q.footL.pos.y = lerp(ground.footL.pos.y, q.footL.pos.y, lie); q.footR.pos.y = lerp(ground.footR.pos.y + 0.05 * s, q.footR.pos.y, lie);
    const k = ss(0.02, 0.2, t) * kneel;
    p.footL.lerp(q.footL, k); p.footR.lerp(q.footR, k);
    // the arms: on the knee the right hangs on the hilt, its point in the floor, or is a fist on it; the left lies on the left knee.
    // Down, the left forearm is on the floor under the shoulder and the right hand has let go, in front of the belly
    S.arm(q, 'L', 0.2, 1.2, 1.45, 0);
    // (on the knee the left hand is on the left knee: that is over the left foot, a shin up)
    _v.copy(q.footL.pos); _v.y += S.shin + 0.07 * s; _v.z -= 0.03 * s; q.handL.pos.lerp(_v, 1 - lie);
    S.arm(q, 'R', lerp(0.62, 0.75, lie), lerp(0.22, -0.1, lie), lerp(armed ? 0.75 : 0.3, 0.9, lie), lerp(0.2, 0.6, lie));
    if (armed) S.grip(q, 'R', _hp.copy(q.handR.pos), _blade.set(lerp(0.05, -0.5, lie), lerp(-1, 0.03, lie), lerp(0.12, 0.86, lie)).normalize(), _edge.set(0.1, lerp(0, -1, lie), lerp(1, 0, lie)).normalize(), kneel);
    p.handL.lerp(q.handL, kneel); p.handR.lerp(q.handR, kneel);
    p.handL.curl = lerp(p.handL.curl, lerp(0.45, 0.2, lie), kneel); p.handL.spread = 0.3 * lie * kneel;
    if (!armed) p.handR.curl = lerp(p.handR.curl, lerp(0.9, 0.3, lie), kneel);
    return kneel;
  }

  /**
   * Down another way than onto the back. 'front': the knees go and the chest follows them, onto the face, which is turned
   * aside, one arm bent by the head and one down by the hip. 'left', 'right': over sideways onto that hip and shoulder, the
   * legs drawn up a little, the arm underneath out in front. Clocks as poseDown's.
   */
  private poseFall(p: Pose, ground: Pose, t: number, up: number, way: FallWay): number {
    const S = this.S, s = this.s, r = this.rig, id = r.id, hipY = r.restPos[id.hips].y;
    const rise = ss(up, up + 0.3, t), over = ss(0.04, 0.42, t) * (1 - rise), squat = ss(0, 0.16, t) * (1 - over) * (1 - ss(up + 0.22, up + 0.5, t));
    const bounce = 0.04 * s * Math.max(0, Math.sin((t - 0.4) * 18)) * ss(0.72, 0.4, t), lie = Math.max(over, squat * 0.999);
    p.copy(ground);
    const q = this.tmp2;
    if (way === 'front') {
      p.hips.set(0, lerp(-0.3 * s * squat, -(hipY - 0.13 * s) + bounce, over), lerp(0.08 * s * squat, 0.62 * s, over));
      p.hipsRot.set(lerp(0.4 * squat, 1.5, over), -0.1 * over, 0.06 * over);
      p.spine.set(lerp(0.2 * squat, 0.02, over), 0, 0); p.chest.set(lerp(0.2 * squat, 0.03, over), 0.1 * over, 0);
      p.neck.set(-0.12 * over, 0.5 * over, 0); p.head.set(lerp(0.2 * squat, -0.1, over), 0.8 * over, 0.1 * over);
      p.shrugL = 0.3 * over; p.shrugR = 0.1 * over;
      S.trunk(p);
      q.copy(p);
      const H = S.wp[id.hips], leg = (S.thigh + S.shin) * 0.97;
      const toes = 0.166 * s; q.footL.pos.set(H.x + 0.12 * s, toes, H.z - leg * 1.0); q.footL.pole.set(1, -0.25, 0.1).normalize(); q.footL.pitch = 1.3; q.footL.yaw = 0.25;
      q.footR.pos.set(H.x - 0.24 * s, toes, H.z - leg * 0.93); q.footR.pole.set(-1, -0.12, 0.1).normalize(); q.footR.pitch = 1.3; q.footR.yaw = -0.5;
      const aL = S.wp[id.armL], aR = S.wp[id.armR];
      q.handL.pos.set(aL.x + 0.16 * s, 0.05 * s, aL.z + 0.3 * s); q.handL.pole.set(1, 0.25, -0.2).normalize();
      q.handR.pos.set(aR.x - 0.14 * s, 0.05 * s, aR.z - 0.46 * s); q.handR.pole.set(-1, 0.4, -0.2).normalize();
      if (this.downLies === 1) { q.handL.pos.set(aL.x + 0.2 * s, 0.05 * s, aL.z - 0.4 * s); q.handL.pole.set(1, 0.4, -0.2).normalize(); q.handR.pos.set(aR.x - 0.22 * s, 0.05 * s, aR.z + 0.34 * s); q.handR.pole.set(-1, 0.25, -0.2).normalize(); p.neck.y = -0.5 * over; p.head.y = -0.75 * over; }
      else if (this.downLies === 2) { q.footL.pos.set(H.x + 0.34 * s, toes, H.z - leg * 0.66); q.footL.pole.set(1, -0.1, 0.45).normalize(); q.footL.yaw = 0.7; q.handL.pos.set(aL.x + 0.02 * s, 0.05 * s, aL.z + 0.44 * s); }
    } else {
      const m = way === 'left' ? 1 : -1, under = way === 'left' ? 'L' : 'R', top = way === 'left' ? 'R' : 'L';
      p.hips.set(lerp(0, 0.45 * m * s, over), lerp(-0.3 * s * squat, -(hipY - 0.17 * s) + bounce, over), lerp(-0.04 * s * squat, -0.05 * s, over));
      p.hipsRot.set(lerp(0.2 * squat, 0.14, over), 0.28 * m * over, -1.36 * m * over);
      p.spine.set(lerp(0.2 * squat, 0.12, over), 0, 0.06 * m * over); p.chest.set(lerp(0.2 * squat, 0.18, over), 0, 0.1 * m * over);
      p.neck.set(0.16 * over, 0, 0.3 * m * over); p.head.set(lerp(0.2 * squat, 0.24, over), -0.12 * m * over, 0.34 * m * over);
      p.shrugL = p.shrugR = 0.1; if (m > 0) p.shrugL = 0.1 + 0.25 * over; else p.shrugR = 0.1 + 0.25 * over;
      S.trunk(p);
      q.copy(p);
      S.leg(q, under, lerp(0.9, 0.22, over), 0, lerp(1.6, 0.5, over)); S.leg(q, top, lerp(0.8, 0.72, over), -0.08 * over, lerp(1.6, 1.0, over));
      const low = r.restPos[id.footL].y, u = q.foot(under), o = q.foot(top); u.pos.y = Math.max(u.pos.y, low * over); o.pos.y = Math.max(o.pos.y, (low + 0.04 * s) * over);
      q.footL.pitch = q.footR.pitch = 0.1 * over; q.footL.yaw = q.footR.yaw = 0;
      S.arm(q, under, lerp(0.5, 0.9, over), lerp(0.4, 0.5, over), lerp(0.9, 0.5, over), 0); S.arm(q, top, lerp(0.4, 0.75, over), lerp(0.4, -0.1, over), 0.9, 0.6);
      // (the arm he lies on is on the floor, not in it)
      const h = q.hand(under); h.pos.y = Math.max(h.pos.y, 0.05 * s); h.pole.y = lerp(h.pole.y, 0.4, over); q.hand(top).pos.y = Math.max(q.hand(top).pos.y, 0.08 * s);
    }
    if (lie > 0) {
      const k = over > 0 ? Math.max(over, 1 - rise) * ss(0.05, 0.25, t) : 0;
      p.footL.lerp(q.footL, k); p.footR.lerp(q.footR, k);
      S.grip(q, 'R', _hp.copy(q.handR.pos), _blade.set(-0.3, 0.07, 0.95).normalize(), _edge.set(0.1, -1, 0), over);
      p.handL.lerp(q.handL, lie); p.handR.lerp(q.handR, lie);
      p.handL.curl = lerp(p.handL.curl, 0.3, over); p.handL.spread = 0.4 * over;
    }
    return Math.max(lie, ss(0, 0.1, t) * (1 - ss(up + 0.3, up + 0.55, t)));
  }

  /** Cut down where he stands: his knees give, he is on them for a moment with his arms hanging and his chin on his chest, and goes over on to his face */
  private poseCrumple(p: Pose, ground: Pose, t: number): number {
    const S = this.S, s = this.s, r = this.rig, hipY = r.restPos[r.id.hips].y, q = this.tmp3, down = ss(0, 0.36, t), over = ss(0.52, 0.98, t);
    if (over > 0) this.poseFall(p, ground, 0.42 * over + Math.max(0, t - 0.98) + 0.001, Infinity, 'front'); else p.copy(ground);
    if (over >= 1) return 1;
    const jolt = 0.02 * s * Math.max(0, Math.sin((t - 0.34) * 16)) * ss(0.6, 0.34, t), nod = ss(0.3, 0.5, t);
    q.copy(ground); q.hips.set(0.03 * s, -(hipY - 0.55 * s) - jolt, lerp(-0.02, 0.1, over) * s); q.hipsRot.set(lerp(-0.16, 0.16, nod) + 0.4 * over, 0.1, 0.05); q.spine.set(lerp(-0.06, 0.24, nod), 0, 0.05); q.chest.set(lerp(-0.12, 0.28, nod), 0.1, 0.05);
    q.neck.set(0.12 + 0.2 * nod, 0, 0.05); q.head.set(0.1 + 0.3 * nod, 0.1, 0.08); q.shrugL = q.shrugR = -0.1; S.trunk(q);
    q.footL.pos.set(0.13 * s, 0.155 * s, -0.42 * s); q.footL.pole.set(0.12, -0.5, 1).normalize(); q.footR.pos.set(-0.15 * s, 0.155 * s, -0.38 * s); q.footR.pole.set(-0.14, -0.5, 1).normalize(); q.footL.pitch = q.footR.pitch = 1.1; q.footL.yaw = 0.1; q.footR.yaw = -0.15;
    S.arm(q, 'L', 0.15 + 0.2 * over, 0.16, 0.3); S.arm(q, 'R', 0.08 + 0.2 * over, 0.2, 0.25); q.handL.curl = 0.25; q.handL.rotW = 0;
    S.grip(q, 'R', _hp.copy(q.handR.pos), _blade.set(-0.2, -0.25, 0.95).normalize(), _edge.set(0.1, -1, 0), 1);
    const k = 1 - over; q.lerp(p, over); p.copy(q); p.lerp(ground, (1 - down) * k);
    return Math.max(down, over);
  }

  private poseDown(p: Pose, ground: Pose, t: number, up: number): number {
    const S = this.S, s = this.s, r = this.rig, hipY = r.restPos[r.id.hips].y;
    // how far over (0 upright .. 1 flat), and, getting up, how far it is still a crouch
    const rise = ss(up, up + 0.3, t), over = ss(0.05, 0.4, t) * (1 - rise), squat = ss(0, 0.16, t) * (1 - over) * (1 - ss(up + 0.22, up + 0.5, t));
    const bounce = 0.05 * s * Math.max(0, Math.sin((t - 0.38) * 18)) * ss(0.7, 0.38, t);
    p.copy(ground);
    p.hips.set(0, lerp(-0.36 * s * squat, -(hipY - 0.115 * s) + bounce, over), lerp(-0.1 * s * squat, -0.62 * s, over));
    p.hipsRot.set(lerp(0.35 * squat * rise - 0.3 * squat * (1 - rise), -1.5, over), 0.12 * over, 0.05 * over);
    p.spine.set(lerp(0.25 * squat * rise, 0.06, over), 0, 0.05 * over); p.chest.set(lerp(0.2 * squat * rise - 0.2 * squat * (1 - rise), 0.1, over), -0.08 * over, 0.04 * over);
    p.neck.set(lerp(0, -0.12, over), 0.2 * over, 0); p.head.set(lerp(-0.2 * squat * (1 - rise), -0.16, over), 0.3 * over, 0.1 * over);
    p.shrugL = p.shrugR = 0.12 * over;
    S.trunk(p);
    const lie = Math.max(over, squat * 0.999);
    if (lie > 0) {
      // (legs and arms are swung from the body, not set on the ground: it has no weight on them)
      S.leg(this.tmp2.copy(p), 'L', lerp(0.9, 0.78, over), 0.14, lerp(1.7, 1.35, over)); S.leg(this.tmp2, 'R', lerp(0.75, 0.1, over), 0.18 * over + 0.08, lerp(1.6, 0.2, over));
      // (the sole of the bent leg flat on the floor; the straight one on its heel, toes up)
      const low = r.restPos[r.id.footL].y; this.tmp2.footL.pos.y = lerp(this.tmp2.footL.pos.y, low, over); const v = this.downLies, W = LIES[v];
      if (v) { S.leg(this.tmp2, 'L', lerp(0.9, W.legL[0], over), W.legL[1], lerp(1.7, W.legL[2], over)); S.leg(this.tmp2, 'R', lerp(0.75, W.legR[0], over), W.legR[1] * over + 0.08, lerp(1.6, W.legR[2], over)); for (const f of [this.tmp2.footL, this.tmp2.footR]) f.pos.y = Math.max(f.pos.y, 0.075 * s * over); }
      this.tmp2.footR.pos.y = Math.max(this.tmp2.footR.pos.y, 0.075 * s * over);
      this.tmp2.footL.pitch = v ? -over * W.heels[0] : 0.2 * (1 - over); this.tmp2.footR.pitch = -over; this.tmp2.footL.yaw = this.tmp2.footR.yaw = 0;
      // (standing up, the feet stay where they are planted; only the fall takes them off the ground)
      const k = over > 0 ? Math.max(over, 1 - rise) * ss(0.05, 0.25, t) : 0;
      p.footL.lerp(this.tmp2.footL, k); p.footR.lerp(this.tmp2.footR, k);
      S.arm(this.tmp2, 'L', lerp(0.6, -0.05, over), lerp(0.5, 1.25, over), lerp(0.9, 0.55, over), 0); S.arm(this.tmp2, 'R', lerp(-0.4, -0.02, over), lerp(0.6, v ? W.armR[0] : 0.95, over), lerp(0.7, v ? W.armR[1] : 1.05, over), 0);
      if (v) { S.arm(this.tmp2, 'L', lerp(0.6, W.armL[0], over), lerp(0.5, W.armL[1], over), lerp(0.9, W.armL[2], over), W.armL[3] * over); const h = this.tmp2.handL;
        if (v === 1) { h.pos.lerp(S.fromChest(0.03, -0.3, 0.17, _v), over); h.pole.lerp(S.dirFromChest(_v.set(1, -0.5, -0.25)), over).normalize(); } else { h.pos.y = lerp(h.pos.y, 0.05 * s, over); h.pole.lerp(_v.set(0.8, 0.05, -0.6), over).normalize(); }
        p.neck.y = W.head * 0.4 * over; p.head.y = W.head * 0.6 * over; }
      // (what is in the hand lies along the ground beside it)
      S.grip(this.tmp2, 'R', _hp.copy(this.tmp2.handR.pos), _blade.set(-0.45, 0.03, 0.89), _edge.set(0.1, -1, 0), over);
      p.handL.lerp(this.tmp2.handL, lie); p.handR.lerp(this.tmp2.handR, lie);
      p.handL.curl = lerp(p.handL.curl, 0.3, over); p.handL.spread = 0.5 * over;
    }
    return Math.max(lie, ss(0, 0.1, t) * (1 - ss(up + 0.3, up + 0.55, t)));
  }

  /**
   * Up again, `k` from 0, lying, to 1, on his feet. Nobody is lifted by the collar: from his back he rolls up on one hand and gets
   * his feet under him, from his face or his side he pushes himself on to hands and knees; then one foot in front and the other
   * knee down, his eyes already on whoever did it; then the front leg pushes, and he comes up out of it leaning forward. `p` is how he lies.
   */
  private getsUp(p: Pose, ground: Pose, k: number, way: FallWay): void {
    const S = this.S, s = this.s, r = this.rig, id = r.id, hipY = r.restPos[id.hips].y, low = r.restPos[id.footL].y, q = this.tmp3, back = way === 'back';
    const put = (l: { pos: Vector3; pole: Vector3 }, x: number, y: number, z: number, px: number, py: number, pz: number): void => { l.pos.set(x * s, y * s, z * s); l.pole.set(px, py, pz).normalize(); };
    const stick = (x: number, y: number, z: number, bx: number, by: number, bz: number): void => { S.grip(q, 'R', _hp.set(x * s, y * s, z * s), _blade.set(bx, by, bz).normalize(), _edge.set(0.1, -1, 0), 1); q.handR.pole.set(-1, 0.3, -0.4).normalize(); q.handR.curl = 1; q.handR.thumb = 0.9; };
    const a = ss(0, 0.34, k), b = ss(0.3, 0.62, k), c = ss(0.58, 1, k);
    if (a > 0) {
      q.copy(ground);
      if (back) {
        q.hips.set(-0.04 * s, 0.17 * s - hipY, -0.36 * s); q.hipsRot.set(-0.3, 0.4, 0.12); q.spine.set(0.3, 0.05, 0); q.chest.set(0.32, -0.15, -0.05); q.neck.set(0.05, -0.1, 0); q.head.set(-0.12, -0.15, 0); S.trunk(q);
        put(q.handL, 0.3, 0.04, -0.72, 0.8, 0.3, -0.7); stick(-0.34, 0.34, -0.1, -0.2, 0.25, 1);
        put(q.footL, 0.16, low / s, 0.12, 0.35, 1, 0.5); put(q.footR, -0.12, low / s, 0.02, -0.2, 1, 0.5);
      } else {
        const m = way === 'left' ? 0.12 : way === 'right' ? -0.12 : 0;
        q.hips.set(m * s, 0.46 * s - hipY, -0.06 * s); q.hipsRot.set(1.12, 0, m * -0.6); q.spine.set(0.12, 0, 0); q.chest.set(0.1, 0.12, 0); q.neck.set(-0.35, 0, 0); q.head.set(-0.4, 0, 0); S.trunk(q);
        put(q.handL, 0.24, 0.05, 0.46, 1, 0.3, -0.3); stick(-0.24, 0.07, 0.42, -0.35, 0.02, 1);
        put(q.footL, 0.13, 0.08, -0.42, 0.05, -0.6, 1); put(q.footR, -0.14, 0.08, -0.36, -0.05, -0.6, 1);
      }
      q.handL.curl = 0.1; q.handL.spread = 0.5; q.footL.pitch = q.footR.pitch = back ? 0 : 1.1; q.footL.yaw = q.footR.yaw = 0;
      p.lerp(q, a);
    }
    if (b > 0) {
      q.copy(ground); q.hips.set(0.02 * s, 0.5 * s - hipY, -0.08 * s); q.hipsRot.set(0.4, -0.14, 0); q.spine.set(0.22, 0.05, 0); q.chest.set(0.24, 0.1, 0); q.neck.set(-0.25, 0, 0); q.head.set(-0.35, 0, 0); S.trunk(q);
      put(q.handL, 0.17, 0.44, 0.26, 1, 0.3, -0.5); q.handL.curl = 0.35; stick(-0.24, 0.52, 0.32, 0.15, 0.1, 1);
      put(q.footR, -0.13, low / s, 0.27, -0.15, 0.2, 1); put(q.footL, 0.12, 0.1, -0.4, 0.08, -0.4, 1); q.footL.pitch = 1.05; q.footR.pitch = 0; q.footL.yaw = q.footR.yaw = 0;
      p.lerp(q, b);
    }
    if (c > 0) { p.lerp(ground, c); const lean = Math.sin(Math.PI * c); p.hipsRot.x += 0.16 * lean; p.spine.x += 0.1 * lean; p.head.x -= 0.2 * lean; }
  }

  /**
   * Seated: the pelvis rolled back on the seat, the back a little slack, knees over the feet, a hand on each thigh.
   * The two sides are not a pair: one foot is drawn back, one hand lies nearer the knee. What moves repeats every 2 s.
   */
  private poseSit(p: Pose, ground: Pose, st: HeroState, sinF: number, cosF: number, dt: number) {
    const S = this.S, s = this.s, r = this.rig, id = r.id, k = this.stoop;
    const breath = Math.sin(this.t * Math.PI), sway = Math.sin(this.t * Math.PI + 1.3);
    p.copy(ground);
    p.hipsRot.set(-0.14 + 0.05 * k, 0.012 * sway, 0.012 * sway);
    p.spine.set(0.1 + 0.14 * k + 0.008 * breath, 0, -0.01 * sway); p.chest.set(0.1 + 0.26 * k - 0.016 * breath, 0, -0.008 * sway);
    p.neck.set(-0.02 - 0.1 * k, 0, 0); p.head.set(-0.03 - 0.2 * k, 0, -0.004 * sway);
    p.shrugL = p.shrugR = 0.014 * breath - 0.035 * k;
    // the hip joints a thigh's half thickness over the seat, the pelvis over `pos`
    p.hips.set(0, 0, 0); S.trunk(p);
    p.hips.set(-S.wp[id.hips].x, this.seat + 0.088 * s - S.wp[id.thighL].y, -0.5 * (S.wp[id.thighL].z + S.wp[id.thighR].z) - 0.02 * s);
    S.trunk(p);
    const ankleY = r.restPos[id.footL].y;
    for (const sd of SIDES) {
      const sx = sd === 'L' ? 1 : -1, f = this.feet[sd], ft = p.foot(sd), h = S.wp[id['thigh' + sd]], rv = this.restVec[sd];
      // the shin leans: this foot out ahead of its knee, that one drawn back under it
      const lean = sd === 'L' ? 0.1 : -0.16, yaw = sx * 0.16;
      const kx = h.x + sx * 0.035 * s, ky = ankleY + S.shin * Math.cos(lean), dy = clamp(h.y - ky, -0.8 * S.thigh, 0.97 * S.thigh), kz = h.z + Math.sqrt(S.thigh * S.thigh - dy * dy);
      _knee[sd].set(kx, h.y - dy, kz);
      // (a seat too high for these legs: the feet hang)
      ft.pos.set(kx + sx * 0.012 * s, h.y - dy - S.shin * Math.cos(lean), kz + S.shin * Math.sin(lean));
      ft.pole.set(sx * 0.1, 0.5, 1); ft.pitch = 0; ft.yaw = yaw; ft.roll = 0; ft.spread = 1;
      // the feet it stands up on are these
      const cy = Math.cos(yaw), sy = Math.sin(yaw), bx = ft.pos.x + rv.x * cy + rv.z * sy, bz = ft.pos.z - rv.x * sy + rv.z * cy;
      const wx = st.pos.x + cosF * bx + sinF * bz, wz = st.pos.z - sinF * bx + cosF * bz, w = st.mode === 'sit' ? 1 - Math.exp(-8 * dt) : 0;
      f.x += (wx - f.x) * w; f.z += (wz - f.z) * w; f.fx = f.x; f.fz = f.z;
      if (st.mode === 'sit') { f.y = st.pos.y + ft.pos.y + rv.y; f.fy = f.y; f.yaw = st.facing + yaw - sx * 0.13; f.planted = true; f.u = 1; f.pitch = 0; f.slope = 0; f.slid = 0; }
      // a hand on the thigh, palm down, fingers toward the knee
      const hd = p.hand(sd), at = sd === 'L' ? 0.52 : 0.4;
      _edge.subVectors(_knee[sd], h).normalize();
      _hp.copy(h).addScaledVector(_edge, at * S.thigh); _hp.y += 0.098 * s; _hp.x += sx * 0.012 * s;
      S.grip(p, sd, _hp, _blade.set(-sx, 0.12, 0).normalize(), _edge.clone().setY(_edge.y - 0.12).normalize(), 0.9);
      hd.pole.set(sx * 0.75, -0.25, -1); hd.curl = sd === 'L' ? 0.16 : 0.24; hd.thumb = 0.3; hd.spread = 0.1;
    }
  }
  /**
   * A jiangshi: the dead do not bend. Feet together, legs straight, the trunk a plank tipped a little forward, both arms
   * straight out in front at the height of the shoulders, the hands hooked. It goes by hops: the fight throws it (`grounded`
   * false, `pos` in the air), the toes hang, and it lands on legs that give a hand's width for a fifth of a second.
   */
  private poseStiff(p: Pose, ground: Pose, st: HeroState, sinF: number, cosF: number, own: boolean) {
    const S = this.S, s = this.s, r = this.rig, id = r.id;
    // Both soles stop together. The knees absorb the fall over the next
    // 65 ms before the rigid body rises back up, arms following the trunk.
    const land = st.grounded ? ss(0, .065, this.sinceLand) * ss(.22, .065, this.sinceLand) : 0;
    const air = st.grounded ? 0 : 1, up = clamp(st.vel.y / 4, -1, 1) * air, rock = Math.sin(this.t * 1.1) * 0.01;
    p.copy(ground);
    p.hipsRot.set(0.05 + 0.05 * air + 0.1 * land + rock, 0, 0);
    p.spine.set(0.02, 0, 0); p.chest.set(0.02 - 0.03 * land, 0, 0); p.neck.set(-0.04, 0, 0); p.head.set(-0.05 + 0.12 * land, 0, rock);
    p.shrugL = p.shrugR = 0.1;
    p.hips.set(0, -0.06 * s * land, 0.01 * s);
    S.trunk(p);
    const ankleY = r.restPos[id.footL].y;
    for (const sd of SIDES) {
      const sx = sd === 'L' ? 1 : -1, f = this.feet[sd], ft = p.foot(sd), rv = this.restVec[sd], yaw = sx * 0.07;
      ft.pos.set(sx * 0.07 * s, ankleY + 0.012 * s * air, r.restPos[id['foot' + sd]].z);
      ft.pole.set(sx * 0.06, 0, 1); ft.pitch = 0.42 * air; ft.yaw = yaw; ft.roll = 0; ft.spread = 1;
      // where its feet are is where it stands when it is knocked down, and gets up from
      if (own) {
        const cy = Math.cos(yaw), sy = Math.sin(yaw), bx = ft.pos.x + rv.x * cy + rv.z * sy, bz = ft.pos.z - rv.x * sy + rv.z * cy;
        f.x = f.fx = st.pos.x + cosF * bx + sinF * bz; f.z = f.fz = st.pos.z - sinF * bx + cosF * bz;
        f.y = f.fy = st.pos.y + ft.pos.y + rv.y; f.yaw = st.facing + yaw - sx * 0.13; f.planted = st.grounded; f.u = 1; f.pitch = 0; f.slope = 0; f.slid = 0;
      }
      S.arm(p, sd, 1.5 + 0.12 * up - 0.14 * land, 0.03, 0.06, 0.1);
      const hd = p.hand(sd); hd.curl = 0.42; hd.spread = 0.7; hd.thumb = 0.4;
    }
  }
  /** Down on the heels and as small as it can be made: back rounded, head between the knees, both arms over the head. It shakes. */
  private poseCower(p: Pose, ground: Pose) {
    const S = this.S, s = this.s, r = this.rig, id = r.id, t = this.t, T = Math.PI;
    // (every rate here is a whole number of turns in 2 s)
    const breath = Math.sin(t * T * 2), fit = 0.6 + 0.4 * Math.sin(t * T + 0.7), sh1 = Math.sin(t * T * 13) * fit, sh2 = Math.sin(t * T * 17 + 1) * fit, sh3 = Math.sin(t * T * 11 + 2) * fit;
    p.copy(ground);
    // (bent over the knees, not folded flat on them: the head stays above them, the back a curve from seat to crown)
    p.hipsRot.set(0.12, 0, 0.012 * sh1);
    p.spine.set(0.28 + 0.02 * breath, 0.01 * sh2, 0); p.chest.set(0.32 - 0.03 * breath, 0, 0.012 * sh3);
    p.neck.set(0.34, 0.012 * sh1, 0); p.head.set(0.3, 0.016 * sh2, 0);
    p.shrugL = p.shrugR = 0.2 + 0.02 * breath;
    // heels up, the weight on the balls of the feet where they stand; the seat down on the heels
    let ax = 0, ay = 0, az = 0;
    for (const sd of SIDES) {
      const ft = p.foot(sd), rv = this.restVec[sd], sx = sd === 'L' ? 1 : -1;
      const cy = Math.cos(ft.yaw), sy = Math.sin(ft.yaw), c0 = Math.cos(ft.pitch), s0 = Math.sin(ft.pitch), c1 = Math.cos(HEEL), s1 = Math.sin(HEEL);
      const y0 = rv.y * c0 - rv.z * s0, z0 = rv.y * s0 + rv.z * c0, y1 = rv.y * c1 - rv.z * s1, z1 = rv.y * s1 + rv.z * c1;
      ft.pos.x += (z0 - z1) * sy; ft.pos.y += y0 - y1; ft.pos.z += (z0 - z1) * cy;
      ft.pitch = HEEL; ft.spread = 1; ft.pole.set(sx * 0.45, 0.2, 1);
      ax += ft.pos.x * 0.5; ay += ft.pos.y * 0.5; az += ft.pos.z * 0.5;
    }
    p.hips.set(0, 0, 0); S.trunk(p);
    const hx = 0.5 * (S.wp[id.thighL].x + S.wp[id.thighR].x), hy = S.wp[id.thighL].y, hz = 0.5 * (S.wp[id.thighL].z + S.wp[id.thighR].z);
    p.hips.set(ax - hx + 0.0025 * s * sh2, ay + 0.125 * s - hy + 0.002 * s * sh1, az - 0.13 * s - hz + 0.002 * s * sh3);
    S.trunk(p);
    // the arms: wrists by the crown, hands over it, elbows forward by the knees
    const hq = S.wq[id.head], hp = S.wp[id.head], hk = r.m.hk;
    for (const sd of SIDES) {
      const sx = sd === 'L' ? 1 : -1, hd = p.hand(sd);
      hd.pos.set(sx * 0.082 * hk, (sd === 'L' ? 0.135 : 0.115) * hk, (sd === 'L' ? -0.035 : -0.005) * hk).applyQuaternion(hq).add(hp);
      hd.pole.set(sx * 0.75, -0.2, 0.62).applyQuaternion(hq); hd.rotW = 0;
      hd.curl = 0.5; hd.thumb = 0.5; hd.spread = 0.25;
    }
  }
  private poseGlide(p: Pose, vf: number, vs: number, st: HeroState) {
    const S = this.S, t = this.t, s = this.s;
    const { fore, side, tension: pull, shoulders, legs } = this.hung;
    const snap = shoulders - legs;
    const bank = clamp(-this.yawRate * .087 - vs * .018, -.32, .32);
    const roll = bank + .56 * side + Math.sin(t * 1.3) * .032;
    const curl = clamp(-st.vel.y / 26, 0, 1);
    p.hips.set(.111 * s * side, .025 * s * pull, s * (-.03 + .125 * fore));
    p.hipsRot.set(-.11 + clamp(vf * .012, 0, .16) - .55 * fore - .063 * pull, -.22 * bank, roll);
    p.spine.set(-.04 + .076 * pull, .11 * bank, -roll * .24);
    p.chest.set(-.08 + .129 * fore, .22 * bank, -roll * .24);
    p.neck.set(.05 + .14 * snap, 0, 0);
    p.head.set(.12 + .11 * curl, -.34 * bank, -roll * .39);
    p.shrugL = p.shrugR = .3 + .195 * pull + .093 * shoulders;
    S.trunk(p);
    // both hands on the umbrella's shaft over the head; legs trail and swing
    S.dirFromChest(_blade.set(.03 - .23 * side, 1, .058 + .16 * fore).normalize());
    S.dirFromChest(_edge.set(.3, 0, 1));
    // Fix the centres of both fists on the shaft. A wrist target leaves
    // the lower palm a hand's breadth clear of the handle in the turns.
    S.hold(p, 'R', S.fromChest((-.025 - .016 * side) * s, (.692 + .013 * pull + .024 * shoulders) * s,
      (.243 + .009 * pull - .018 * shoulders) * s, _hp), _blade, _edge);
    p.handR.pole.set(-0.8, -0.2, 0.3); p.handR.curl = 1; p.handR.thumb = 0.9;
    S.dirFromChest(_edge.set(-.37, 0, 1));
    S.hold(p, 'L', _hp.addScaledVector(_blade, -.093 * s), _blade, _edge);
    p.handL.pole.set(.8, -.2, .3); p.handL.curl = 1; p.handL.thumb = .9;
    const swing = .58 * fore - clamp(vf * .021, -.07, .25);
    // Both boots are dragged down as the shaft catches him. Keep a
    // little bend in each knee, then gather the right one first.
    const recover = Math.max(0, pull - .72 * shoulders);
    S.leg(p, 'L', lerp(-.08 + .087 * Math.sin(t * 1.3 + 1) + .19 * recover, -.136, legs) + swing,
      .067 + .18 * side, lerp(.45 + .1 * Math.sin(t * 1.1) + .29 * recover, .15, legs));
    S.leg(p, 'R', lerp(.32 + .09 * Math.sin(t * 1.3) + .43 * recover, -.015, legs) + swing,
      .063 - .19 * side, lerp(.825 + .1 * Math.sin(t * 1.1 + 2) + .42 * recover, .23, legs));
    p.footL.pitch = .62 - .24 * fore; p.footR.pitch = .49 - .26 * fore;
    p.footL.yaw = p.footR.yaw = .16 * bank;
    p.footL.spread = p.footR.spread = 0;
  }

  private poseDive(p: Pose, vs: number, bow: number) {
    const S = this.S, t = this.t, roll = clamp(-vs * 0.03 - this.yawRate * 0.1, -0.5, 0.5), sh = Math.sin(t * 11) * 0.012;
    p.hips.set(0, 0.25 * this.s, 0);
    p.hipsRot.set(1.32 + sh, 0, roll); p.spine.set(-0.06, 0, 0); p.chest.set(-0.1, 0, 0); p.neck.set(-0.3, 0, 0); p.head.set(-0.42, 0, 0);
    // When he peers straight down the eyes lead. Pitch around the
    // shoulders, letting the hips trail instead of passing over his head.
    if (bow > .001) {
      p.hips.y -= .068 * bow * this.s;
      p.hips.z -= .284 * bow * this.s;
      p.hipsRot.x -= .461 * bow;
      p.hipsRot.z *= 1 - .87 * bow;
    }
    p.shrugL = p.shrugR = 0.05;
    S.trunk(p);
    S.arm(p, 'L', -0.42 + sh * 3, 0.24, 0.12, 0); S.arm(p, 'R', -0.42 - sh * 3, 0.24, 0.12, 0);
    p.handL.curl = p.handR.curl = 0.1; p.handL.spread = p.handR.spread = 0.2;
    if (this.divingGrip) {
      // Fold outside the right shoulder. The slipstream takes the
      // ferrule upward as the chest pitches down past the hand.
      S.hold(p,'R',S.fromChest(-.478*this.s,.362*this.s,.105*this.s,_hp),
        _blade.set(-.14,1,-.113).normalize(),_edge.set(.26,0,1).normalize());
      p.handR.pole.set(-.87,-.38,-.42);
      p.handR.curl = 1; p.handR.thumb = .9; p.handR.spread = 0;
    }
    S.leg(p, 'L', -0.1 - sh * 2, 0.07, 0.12); S.leg(p, 'R', -0.05 + sh * 2, 0.07, 0.2);
    p.footL.pitch = p.footR.pitch = 1.0; p.footL.yaw = p.footR.yaw = 0; p.footL.spread = p.footR.spread = 0;
  }

  /** Unit direction from the left shoulder to the hook's anchor, in person space. */
  private aim(st: HeroState, sinF: number, cosF: number) {
    const h = st.hookTarget;
    if (!h) { _aim.set(0.1, 0.45, 0.9).normalize(); return; }
    const dx = h.x - st.pos.x, dz = h.z - st.pos.z;
    _aim.set(dx * cosF - dz * sinF - 0.18 * this.s, h.y - st.pos.y - 1.42 * this.s, dx * sinF + dz * cosF);
    if (_aim.lengthSq() < 1e-6) _aim.set(0, 0.5, 1);
    _aim.normalize();
  }

  private poseZip(p: Pose, st: HeroState, sinF: number, cosF: number) {
    const S = this.S, t = this.t, elev = Math.asin(clamp(_aim.y, -1, 1)), yaw = Math.atan2(_aim.x, Math.max(.05, _aim.z));
    // The throw starts on the legs. Only a loaded line pulls the hips out
    // behind the left shoulder. Gather the leading knee before the vault.
    const a = st.hookTarget, speed = Math.hypot(st.vel.x, st.vel.z);
    const draw = ss(2, 25, speed), lift = (1 - draw) * ss(1, 8, st.vel.y);
    const gather = a ? draw * ss(6.4, 1.35, Math.hypot(a.x - st.pos.x, a.z - st.pos.z)) : 0;
    const lean = clamp((Math.PI / 2 - elev) * .62, 0, 1.1) * (.23 + .77 * draw - .53 * gather);
    const roll = .095 * (draw - gather);
    p.hips.set(.024 * this.s * draw, (.06 + .04 * draw) * this.s, 0);
    p.hipsRot.set(lean, yaw * .3 + roll, roll); p.spine.set(-.08 * lean, yaw * .2 - .1, -.38 * roll); p.chest.set(-.12 * lean, yaw * .2 - .15, -.5 * roll);
    p.neck.set(-.2 * lean, 0, 0); p.head.set(-.25 * lean + .14 * gather, .1, 0); p.shrugL = .17 + .13 * draw; p.shrugR = 0;
    S.trunk(p);
    // His shoulder has travelled with the torso since the initial aim.
    const shoulder = S.wp[this.rig.id.armL];
    if (a) {
      const x = a.x - st.pos.x, z = a.z - st.pos.z;
      _v.set(x * cosF - z * sinF, a.y - st.pos.y, x * sinF + z * cosF).sub(shoulder);
      if (_v.lengthSq() > .01) _aim.copy(_v).normalize();
    }
    p.handL.pos.copy(shoulder).addScaledVector(_aim, (S.upper + S.fore) * (.96 + .025 * draw));
    p.handL.pole.set(.6, -.7, -.2); p.handL.curl = .9; p.handL.thumb = .8; p.handL.rotW = 0;
    S.arm(p, 'R', -.36 - .31 * draw + .22 * gather, .35 + .43 * draw, .46 + .12 * gather); p.handR.curl = .5;
    S.leg(p, 'L', .82 + .27 * lift + .41 * gather + .04 * Math.sin(t * 9), .14, 1.24 + .22 * lift + .14 * gather);
    S.leg(p, 'R', -.26 + .58 * gather + .05 * Math.sin(t * 9 + 2), .12, .44 + .55 * gather);
    p.footL.pitch = .5 - .24 * gather; p.footR.pitch = .78 + .17 * draw - .33 * gather;
    p.footL.yaw = p.footR.yaw = p.footL.spread = p.footR.spread = 0;
  }

  /** A limb's hold on a wall or ladder: fixed in the world, swapped for the next when the body has passed it. */
  private hold(key: string, y: number, spacing: number, stagger: number, dt: number) {
    let h = this.holds[key];
    const k = Math.round((y - stagger) / spacing);
    if (!h) h = this.holds[key] = { k, y: k * spacing + stagger, from: k * spacing + stagger, u: 1 };
    if (k !== h.k) { h.from = this.holdY(h); h.k = k; h.y = k * spacing + stagger; h.u = 0; }
    h.u = Math.min(1, h.u + dt / 0.2);
    return h;
  }
  private holdY(h: { y: number; from: number; u: number }) { const e = h.u * h.u * (3 - 2 * h.u); return lerp(h.from, h.y, e); }

  private poseClimb(p: Pose, st: HeroState, dt: number, ladder: boolean) {
    const S = this.S, s = this.s, y = st.pos.y, sp = ladder ? 0.6 : 0.9, wallZ = (ladder ? 0.4 : 0.36) * s;
    const hl = this.hold('hl' + ladder, y + 1.62 * s, sp, 0, dt), hr = this.hold('hr' + ladder, y + 1.62 * s, sp, sp / 2, dt);
    const fl = this.hold('fl' + ladder, y + 0.32 * s, sp, sp / 2, dt), fr = this.hold('fr' + ladder, y + 0.32 * s, sp, 0, dt);
    const sway = (this.holdY(hl) - this.holdY(hr)) / sp;
    p.hips.set(sway * 0.035 * s, -0.06 * s, (ladder ? 0.1 : 0.13) * s);
    p.hipsRot.set(ladder ? 0.05 : 0.1, 0, sway * 0.08); p.spine.set(0.02, -sway * 0.1, -sway * 0.05); p.chest.set(-0.05, -sway * 0.12, -sway * 0.05);
    p.neck.set(-0.2, 0, 0); p.head.set(-0.25, 0, 0); p.shrugL = p.shrugR = 0.15;
    const hx = (ladder ? 0.17 : 0.26) * s, fx = (ladder ? 0.11 : 0.2) * s;
    const arc = (h: { u: number }) => Math.sin(h.u * Math.PI) * 0.09 * s;
    p.handL.pos.set(hx, this.holdY(hl) - y, wallZ - arc(hl)); p.handR.pos.set(-hx, this.holdY(hr) - y, wallZ - arc(hr));
    p.handL.pole.set(0.7, -0.6, -0.35); p.handR.pole.set(-0.7, -0.6, -0.35);
    p.handL.curl = hl.u < 1 ? 0.3 : 0.95; p.handR.curl = hr.u < 1 ? 0.3 : 0.95; p.handL.rotW = p.handR.rotW = 0; p.handL.thumb = p.handR.thumb = 0.7;
    const rv = this.restVec.L, toe = (ladder ? 0.3 : 0.31) * s;
    p.footL.pos.set(fx, this.holdY(fl) - y - rv.y, toe - rv.z - arc(fl)); p.footR.pos.set(-fx, this.holdY(fr) - y - rv.y, toe - rv.z - arc(fr));
    p.footL.pole.set(ladder ? 0.25 : 0.7, 0.2, 1); p.footR.pole.set(ladder ? -0.25 : -0.7, 0.2, 1);
    p.footL.pitch = p.footR.pitch = ladder ? 0.05 : 0.35; p.footL.yaw = ladder ? 0 : 0.4; p.footR.yaw = ladder ? 0 : -0.4; p.footL.spread = p.footR.spread = 0;
    void S;
  }

  private look(dt: number, st: HeroState, sinF: number, cosF: number, vf: number, vs: number, moving: boolean) {
    let yaw = 0, pitch = 0;
    if (st.lookAt) {
      const faces = this.blow ? !!this.blow.clip.faces : this.wRests > 0.5 && !!this.restsAs?.faces, own = this.S.wp[this.rig.id.head];
      const headY = this.street || faces ? this.S.wp[this.rig.id.head].y + this.rig.localPos[this.rig.id.eyeL].y : 1.62 * this.s;
      const dx = st.lookAt.x - st.pos.x, dz = st.lookAt.z - st.pos.z, dy = st.lookAt.y - (st.pos.y + headY);
      const px = dx * cosF - dz * sinF - (faces ? own.x : 0), pz = dx * sinF + dz * cosF - (faces ? own.z : 0);
      yaw = Math.atan2(px, pz); pitch = -Math.atan2(dy, Math.hypot(px, pz));
      if (Math.abs(yaw) > 2.2) yaw = 0;
    } else if (moving) {
      yaw = clamp(Math.atan2(vs, Math.max(0.2, vf)) * 0.6 + this.yawRate * 0.14, -0.8, 0.8);
    } else if (st.mode === 'sit' || st.mode === 'cower') {
      // seated or cowering it looks ahead unless it is told where: nothing here moves that does not come round again in 2 s
    } else {
      this.glanceT -= dt;
      if (this.glanceT < 0) { this.glanceT = 1.5 + this.r() * 3.5; this.glanceYaw = (this.r() - 0.5) * 0.7; this.glancePitch = (this.r() - 0.4) * 0.16; }
      yaw = this.glanceYaw; pitch = this.glancePitch;
    }
    this.lookYaw = damp(this.lookYaw, clamp(yaw, -1.25, 1.25), 6, dt);
    this.lookPitch = damp(this.lookPitch, clamp(pitch, -0.6, 0.6), 6, dt);
  }
}

import { Euler } from 'three/webgpu';
const _eu = new Euler();
void _w;

// The hero's fighting numbers: weapons, moves and the rules of a fight. Movement numbers live in metrics.ts.
// Times are seconds from the press, lengths metres, arcs whole degrees, `stop` ticks of hit-stop.

export type MeleeId = 'jian' | 'butterfly' | 'guandao';
export type RangedId = 'crossbow' | 'firework' | 'rail-rifle';
export type WeaponId = MeleeId | RangedId;
export const MELEE_IDS: readonly MeleeId[] = ['jian', 'butterfly', 'guandao'];
export const RANGED_IDS: readonly RangedId[] = ['crossbow', 'firework', 'rail-rifle'];
export const WEAPON_ORDER: readonly WeaponId[] = ['jian', 'crossbow', 'butterfly', 'guandao', 'firework', 'rail-rifle'];
export const isRanged = (id: string): id is RangedId => RANGED_IDS.some((gun) => id === gun);

/** one swing */
export interface Move {
  id: string;
  /** the blade is live from here ... */
  wind: number;
  /** ... for this long */
  active: number;
  /** the next swing may start */
  next: number;
  /** the hero is free again */
  end: number;
  /** no dodge out of it between these two; none: a dodge cancels it any time */
  commit?: readonly [number, number];
  reach: number;
  arc: number;
  mul: number;
  /** what it takes off a foe's poise */
  poise: number;
  /** the most it steps in to reach its target */
  lunge: number;
  /** m/s it sends a foe back */
  knock: number;
  stop: number;
  /** breaks a guard, and tears a fallen jiangshi's talisman */
  heavy?: boolean;
  stamina?: number;
  /** goes through the target and comes out behind it */
  through?: number;
  /** Initial vertical speed on a launcher. */
  lift?: number;
  /** needs elbow room: close walls cut its arc down */
  wide?: boolean;
}
export interface Melee { kind: 'melee'; id: MeleeId; name: string; zh: string; unlock: number; base: number; lights: readonly Move[]; heavy: Move; elbow?: number }
export interface Ranged {
  kind: 'ranged'; id: RangedId; name: string; zh: string; unlock: number; base: number;
  mag: number; reload: number; interval: number; speed: number; range: number; spread: number; knock: number; poise: number; stop: number;
  /** held on aim this long, the next bolt is charged */
  charge: number;
  charged: { mul: number; speed: number; interval: number; poise: number; stop: number; jumps: number; jump: number; falloff: number };
  head: number;
  blast?: { radius: number; chargedRadius: number; gravity: number; loft: number };
  ray?: { chargedHits: number; through: number };
}

/** out of a parry: the next press, whatever blade is in the hand (`mul` is of the sword's) */
export const COUNTER: Move = { id: 'counter', wind: 0.12, active: 0.09, next: 0.42, end: 0.56, reach: 3, arc: 130, mul: 2, poise: 4, lunge: 3, knock: 7, stop: 9, heavy: true };
/** on somebody broken: nothing stops it */
export const FINISHER: Move = { id: 'finisher', wind: 0.46, active: 0.1, next: 1.4, end: 1.4, commit: [0, 1.4], reach: 3.4, arc: 360, mul: 0, poise: 0, lunge: 3, knock: 0, stop: 9, heavy: true };

export const WEAPONS = {
  /** from the start: even-handed, wants room */
  jian: {
    kind: 'melee', id: 'jian', name: 'Vibro-jian', zh: '顫刃劍', unlock: 1, base: 10,
    lights: [
      { id: 'cut', wind: 0.15, active: 0.07, next: 0.33, end: 0.5, reach: 2.6, arc: 120, mul: 1, poise: 1, lunge: 1.6, knock: 2.6, stop: 4, wide: true },
      { id: 'back cut', wind: 0.15, active: 0.07, next: 0.33, end: 0.5, reach: 2.6, arc: 120, mul: 1, poise: 1, lunge: 1.6, knock: 2.6, stop: 4, wide: true },
      { id: 'thrust', wind: 0.24, active: 0.08, next: 0.5, end: 0.66, reach: 3, arc: 60, mul: 1.6, poise: 2, lunge: 2.2, knock: 6, stop: 6 },
    ],
    heavy: { id: 'draw cut', wind: 0.36, active: 0.1, next: 0.7, end: 0.8, commit: [0.26, 0.46], reach: 3.2, arc: 170, mul: 2.4, poise: 4, lunge: 2, knock: 8, stop: 9, heavy: true, stamina: 26, wide: true },
  },
  /** for the Maze's alleys: fast, short, at its best behind a foe, and its heavy puts you there */
  butterfly: {
    kind: 'melee', id: 'butterfly', name: 'Butterfly swords', zh: '蝴蝶雙刀', unlock: 3, base: 5.6,
    lights: [
      { id: 'left', wind: 0.06, active: 0.05, next: 0.18, end: 0.3, reach: 1.7, arc: 110, mul: 1, poise: 0.6, lunge: 1.6, knock: 1, stop: 3 },
      { id: 'right', wind: 0.06, active: 0.05, next: 0.18, end: 0.3, reach: 1.7, arc: 110, mul: 1, poise: 0.6, lunge: 1.2, knock: 1, stop: 3 },
      { id: 'left again', wind: 0.06, active: 0.05, next: 0.18, end: 0.3, reach: 1.7, arc: 110, mul: 1, poise: 0.6, lunge: 1.2, knock: 1, stop: 3 },
      { id: 'scissor', wind: 0.12, active: 0.06, next: 0.36, end: 0.46, reach: 1.9, arc: 120, mul: 1.9, poise: 1.4, lunge: 1.4, knock: 4, stop: 6 },
    ],
    heavy: { id: 'slip cut', wind: 0.16, active: 0.16, next: 0.4, end: 0.5, commit: [0.1, 0.32], reach: 1.6, arc: 140, mul: 1.9, poise: 2, lunge: 2.6, knock: 0, stop: 4, heavy: true, stamina: 20, through: 1.7 },
  },
  guandao: {
    kind: 'melee', id: 'guandao', name: 'Guandao', zh: '關刀', unlock: 4, base: 12, elbow: 1.65,
    lights: [
      { id: 'guandao-cut', wind: .22, active: .1, next: .46, end: .62, reach: 3.6, arc: 125, mul: 1, poise: 1.45, lunge: .65, knock: 3, stop: 5, wide: true },
      { id: 'guandao-thrust', wind: .28, active: .09, next: .54, end: .7, reach: 4.45, arc: 46, mul: 1.45, poise: 2.6, lunge: .75, knock: 5, stop: 6 },
    ],
    heavy: { id: 'guandao-sweep', wind: .41, active: .15, next: .82, end: .98, commit: [.29, .58], reach: 4.05, arc: 200, mul: 1.9, poise: 4, lunge: .45, knock: 8, stop: 8, heavy: true, stamina: 30, wide: true },
  },
  /** first person: quick bolts, or one held on aim that jumps between foes on wet ground */
  crossbow: {
    kind: 'ranged', id: 'crossbow', name: 'Arc crossbow', zh: '電弧弩', unlock: 2, base: 7,
    mag: 8, reload: 1.3, interval: 0.2, speed: 110, range: 70, spread: 0.012, knock: 1, poise: 0.5, stop: 1,
    charge: 0.6, charged: { mul: 3, speed: 150, interval: 0.4, poise: 3, stop: 5, jumps: 3, jump: 7, falloff: 0.7 },
    head: 1.5,
  },
  firework: {
    kind: 'ranged', id: 'firework', name: 'Firework launcher', zh: '煙花發射器', unlock: 5, base: 10,
    mag: 3, reload: 1.7, interval: .56, speed: 21, range: 37, spread: .017, knock: 4, poise: 1.65, stop: 2,
    charge: .7, charged: { mul: 1.5, speed: 25, interval: .76, poise: 2.8, stop: 4, jumps: 0, jump: 0, falloff: 0 }, head: 1,
    blast: { radius: 2.7, chargedRadius: 3.65, gravity: 14, loft: .16 },
  },
  'rail-rifle': {
    kind: 'ranged', id: 'rail-rifle', name: 'Rail rifle', zh: '磁軌步槍', unlock: 6, base: 14,
    mag: 4, reload: 1.9, interval: .66, speed: 240, range: 105, spread: .021, knock: 2.4, poise: 1.4, stop: 3,
    charge: .85, charged: { mul: 1.8, speed: 360, interval: .92, poise: 3.4, stop: 5, jumps: 0, jump: 0, falloff: 0 }, head: 1.85,
    ray: { chargedHits: 2, through: .58 },
  },
} as const satisfies Record<WeaponId, Melee | Ranged>;

export function weaponLevel(id: WeaponId, stack: boolean): number {
  if (!stack) {
    if (id === 'butterfly') return 4;
    if (id === 'guandao' || id === 'firework' || id === 'rail-rifle') return Infinity;
  }
  return WEAPONS[id].unlock;
}

export const weaponAt = (level: number, stack: boolean): WeaponId | undefined => WEAPON_ORDER.find((id) => weaponLevel(id, stack) === level);

/** how the camera frames a melee (combat/framing.ts): angles in radians, lengths in metres */
export const FRAME = {
  /** whom it frames: an attacker this near, else whoever is this near */
  attacker: 12,
  near: 7,
  /** a new foe must have the better claim this long before the camera changes its mind */
  settle: 0.35,
  /** the boom let out by this factor, and the look point raised */
  boom: 1.12,
  /** ... on an upright phone drawn in instead: there the hero is to stand about a third of the picture high */
  boomTall: 0.72,
  /** ... while whoever matters is this near (m); from there out to the second it steps back to `boom` */
  closeTall: [2.4, 4.5],
  /** and to the left of its middle, so that whoever he fights shows past his shoulder (m) */
  sideTall: 0.7,
  rise: 0.2,
  /** ways it may stand: off the line to the foe, to either side; and tilts down from where the player points it */
  off: [0, 0.18, 0.34, 0.52],
  /** with a wall at their back, from the side as well */
  round: [0.8, 1.05, 1.3, 1.7],
  /** and this one on level ground */
  level: -0.26,
  tilt: [0.25, 0.05, -0.12, -0.26, -0.4, -0.55],
  /** With a wall at the hero's back there is no boom. Then it may go up and over instead: the look point this much
   *  higher (m), tilted down this far; tried only when the boom is cut under this length (m) */
  over: [1.3, 2.3],
  overTilt: [-0.5, -0.7, -0.9],
  /** However the player left it, a fight is never looked at from steeper than this, nor from steeper than this up and over
   *  a wall: past it there is only floor in the picture. */
  steep: -0.55,
  steepOver: -0.9,
  /** ... and two alone are looked at from the height of their shoulders, wherever the player's hand has left it: from above it is two hats and no blow to be seen */
  steepDuel: -0.34,
  steepDuelOver: -0.5,
  /** up there a short boom does: a long one reaches over the top of the wall and is snatched back */
  overBoom: 0.5,
  /** and it comes out this much faster than elsewhere */
  haste: 4,
  cramped: 2.6,
  /** the same with nobody to fight */
  walkOver: [0.35, 0.7],
  walkTilt: [-0.08, -0.2, -0.32],
  /** once up it stays this long (s), and until there is this much boom again (m): it must not bob */
  overStay: 1.6,
  roomy: 3.8,
  /** up at once, or the moment is over; down again slowly (1/s) */
  up: 9,
  down: 2,
  /** the hero may fill this share of the picture for nothing; more costs this much a share, and a lens in their coat this */
  coverFree: 0.08,
  coverCost: 2.5,
  insideCost: 0.7,
  /** and one without the hero in it: straight over their head the foe may show well, and nobody sees whom they play */
  lostCost: 0.6,
  overCost: 0.06,
  /** what a shot is worth: the foe seen, less turning there (a radian), tilting, and a boom cut short */
  turnCost: 0.22,
  tiltCost: 0.18,
  shortCost: 0.5,
  hold: 0.08,
  /** looks for a better one this often (s) */
  every: 0.1,
  /** it never turns until the player's hand has been off the camera this long, and then no faster than this (rad/s) */
  handsOff: 0.6,
  /** ... or this long, when whoever is about to strike is out of the picture */
  handsOffLate: 0.25,
  turnRate: 1.6,
  /** ... unless the foe is off the screen: up to this, the more the further round he is */
  turnFar: 3.4,
  /** A wall at his back and less boom than `stuck` (m; `enough`: done with it): the lens goes round so far (rad) to one side, at this rate (`turnLost`: he is out of the picture already), even while the player walks or turns it.
   *  Nearer to the upright line over him than `beside` (m) it sees the ground and not him, and that costs */
  stuck: 1.5, enough: 2.2, /* (s) */ lost: 0.04, aside: [0.4, 0.8, 1.2, 1.6, 2, 2.4], turnStuck: 5.5, turnLost: 10, /* (m/s: no faster round him than this at the end of a long arm, or the first wall stops it dead. Only for a man who is about to strike it may) */ sweep: 14, beside: 1.2, aboveCost: 1,
  /** ... and this much faster on an upright phone, which sees half as far to the side */
  tallFar: 1.5,
  ease: 3.6,
  /** how fast that speed may change (rad/s in a second): it gets going and comes to rest over a few pictures, never in one. Harder when the player takes it over */
  turnPush: 18,
  turnDrop: 60,
  /** and the climb over his head (m/s in a second) */
  climbPush: 110,
  /** it looks where a foe in the middle of his blow will be this much later (s) */
  ahead: 0.25,
  /** the other one who matters (a second attacker, or the one being fought while another attacks) counts this much */
  second: 0.55,
  /** in and out of a fight's framing (1/s) */
  blend: 3,
} as const;

/** the rules of a fight */
export const RULES = {
  /** an attack pressed early waits this long for its turn; so do a dodge and a jump */
  buffer: 0.3,
  /** the attack button held this long is a heavy: the light it began with comes first, so a press is never late */
  holdHeavy: 0.22,
  /** the light chain starts over after this long without a swing */
  chainReset: 0.45,
  /** A melee swing turns to a foe this far past its reach and lunge, this far off the stick (degrees), and steps in to it:
   *  so far at most (m), so fast (m/s); the cut waits for the step. */
  reachOut: 1.5,
  stepMost: 3,
  stepSpeed: 14,
  turnTo: 75,
  /** his body comes round to the blow by this share of what is left, each tick (a rate of 22 a second: four or five ticks) */
  turnIn: 0.307,
  /** with no stick: whom he fought this lately (s) counts as this much nearer (m), and nobody behind him farther off than this (m) */
  keepFoe: 2,
  keepPull: 1,
  behind: 1.2,

  /** nothing lands on the hero this long into a dodge, or this long after a hit: two foes are never one blow */
  dodgeSafe: 0.3,
  /** the right answer to a blow, the one the sign over him gives, holds until that blow is over, if he gave it no longer than this before it (s):
   *  whoever follows the sign as soon as it lights is never too early */
  sure: 0.5,
  mercy: 0.5,
  /** a dodge begun this late slips the blow: the stamina back, and the next cut harder */
  slipWindow: 0.2,
  slipStamina: 18,
  slipTime: 1.6,
  slipMul: 1.5,

  critChance: 0.05,
  /** out of a fight this long, health comes back, this share a second */
  restAfter: 5,
  restRate: 0.12,
  stopMax: 9,
  stopKill: 3,
  stopBlock: 3,
  /** time drags: this share of it, for so long (s): a blow turned aside, somebody strong broken, a finisher, the last of them, a blow slipped */
  slow: { slip: [0.35, 0.35], parry: [0.35, 0.22], broken: [0.35, 0.2], finish: [0.3, 0.42], last: [0.35, 0.5] },

  /** The parry: a blow that arrives this soon after the press is turned aside, and this one's bullet goes back where it
   *  came from; pressed too early, and this long nothing else may follow. Then, this long, the next press is a counter. */
  parry: 0.24,
  parryMiss: 0.42,
  parryStamina: 22,
  counter: 0.9,
  /** from this level on the counter has its full force only on whoever struck, and this part of it on those beside him */
  counterFrom: 14, counterBeside: 0.5,
  parryStop: 7,
  /** bullets of one burst follow each other: the blade stays up */
  parryShots: 0.35,

  /** a broken foe within this reach is finished: an ordinary one altogether, a strong one when it has no more than this
   *  share of its health left, else this much of it goes; and the hero gets this share of theirs back */
  finishReach: 2.6,
  pairDistance: 1.25,
  pairStep: 0.24,
  finishUnder: 0.3,
  finishTakes: 0.2,
  finishHeals: 0.04,
  finishStop: 9,

  /** a side wall nearer than this spoils a wide cut, down to this arc */
  elbow: 1.15,
  elbowArc: 70,

  /** drop strike: least air under the hero, speed, and what the fall is worth */
  dropAir: 2.5,
  dropSpeed: 22,
  dropAim: 2.5,
  dropBase: 1.5,
  dropPerMetre: 0.42,
  dropMax: 5.6,
  dropRadius: 2.2,
  dropSplash: 0.5,
  dropEnd: 0.35,
  dropPoise: 6,
  dropStop: 8,

  /** the hook on a foe: a light one flies to this far in front of the hero, a heavy one reels the hero in */
  yankTime: 0.36,
  yankTo: 1.9,
  yankStun: 1.1,
  yankRest: 4,
  /** and between two foes of any kind */
  hookRest: 5,
  yankPoise: 4,

  /** first person: blend in and out, fire from this far in, eye over the feet */
  drawTime: 0.2,
  drawn: 0.85,
  aimTime: 0.12,
  eyeHeight: 1.56,
  aimPace: 0.42,
  /** how near the crosshair a foe must be to be helped (rad), for a thumb and for a mouse */
  assistTouch: 0.05,
  assistMouse: 0.012,
  assistLook: 0.16,
  /** a thumb only: a drag over a foe turns this much less; the view goes along with a foe near the crosshair by
   *  this share of his movement; and drawing the bow turns to a foe this near the middle of the view (rad) */
  assistSlow: 0.4,
  assistFollow: 0.6,
  assistDraw: 0.45,

  /** a thrown foe's fall: share of its health a metre, and the fall that kills outright */
  fallFrom: 1.5,
  fallPerMetre: 0.07,
  fallKill: 9,
} as const;

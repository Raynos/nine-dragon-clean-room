// Every number of how Ren Tao climbs, runs on walls, hooks, glides, falls and dies in the new city (rows P6, P7, P8).
// What he does on foot, his jumps and his size stay in src/metrics.ts. The city is laid out by these: a change here
// moves ledges, bridges and closed walls, so tests/move/ measures again what they add up to.
//
// status, as in src/metrics.ts: 'start' is chosen; 'measured' is read off the real controller.
import type { Metric, Unit } from '../metrics';

const start = (value: number, unit: Unit, source: string): Metric => ({ value, unit, status: 'start', source });
const measured = (value: number, unit: Unit, source: string): Metric => ({ value, unit, status: 'measured', source });

export const MOVES = {
  // ---- hands on a lip
  handReach: start(2.2, 'm', 'feet to the highest lip his hands close on: he is 1.75 m tall'),
  handLow: start(0.45, 'm', 'a lip lower than this is a step, and the controller walks up it'),
  walksOver: start(0.8, 'm', 'the floor this near under his feet, off it without a jump: he is walking down it, his hands stay where they are, and he runs up no wall'),
  hangBelow: start(1.25, 'm', 'lips nearer the feet than this are gone over in one, with no hang'),
  handOut: start(0.55, 'm', 'plan: lip within 0.5 m of his hands; from the front of his body'),
  handOutFalling: start(0.95, 'm', 'a lunge at a lip as it goes by, on a pressed jump'),
  hangDrop: start(1.92, 'm', 'feet this far under the lip while he hangs'),
  mantleTime: start(0.45, 's', 'plan'),
  downTime: start(0.6, 's', 'from standing at the edge to on the holds below it'),
  downWalk: start(4, 'm/s', 'and to the edge before that'),
  downReach: start(1.5, 'm', 'he climbs down from no farther behind the edge'),
  clamberTime: start(0.28, 's', 'a wall at his waist costs less'),
  shimmySpeed: start(1.5, 'm/s', 'hand over hand along a lip'),
  letGoTime: start(0.35, 's', 'hands stay open this long after he lets go'),
  ledgeByItself: start(5, 'm', 'plan: down to here his hands catch by themselves'),
  ledgeCost: start(0.1, 'x', 'plan: of full health, for a lip caught by a pressed jump further down'),
  ledgeSeen: start(0.9, 's', 'a lip is marked this long before his hands are at it: once marked, a press holds'),
  ledgeFair: start(0.7, 's', 'a mark that could not stand this long asks for no press: in a deadly fall his hands catch by themselves'),
  ledgeWide: start(2, 'm', 'and this far aside from the way he falls: there is time to go to it'),
  ledgePass: start(0.2, 'm', 'he goes by the lip this much further out than he hangs from it'),
  ledgeLunge: start(14, 'm/s', 'his hands go to it no faster than this, sideways'),
  ledgePress: start(0.25, 's', 'a jump pressed this long before the lip goes by still catches it'),

  // ---- a run on a wall
  wallFrom: start(4.4, 'm/s', 'level speed he must bring: less than a run, more than a walk'),
  wallOut: start(0.4, 'm', 'the wall is this near the front of his body'),
  wallHeadOn: start(37, 'deg', 'nearer to square on than this he runs up, else along'),
  wallUp: start(2.5, 'm', 'plan'),
  wallUpTime: start(0.62, 's', 'fast off the ground, still at the top'),
  wallAlong: start(8, 'm', 'plan'),
  wallSpeed: start(8, 'm/s', 'plan: 8 m in a second'),
  wallLift: start(2.2, 'm/s', 'the first run of a jump rises a little and then sinks; later ones only sink'),
  wallSink: start(5.5, 'm/s2', 'what weight is left on the wall'),
  wallLeap: start(7.5, 'm/s', 'up, off the first run along a wall'),
  wallLeapTired: start(2.5, 'm/s', 'up, off every later one before he has stood or held on'),
  wallLeapOut: start(6, 'm/s', 'away from the wall'),
  wallSteep: start(15, 'deg', 'a wall leans no more than this'),

  // ---- the dash in the air
  dashLength: start(6, 'm', 'the plan guessed 8: with two jumps that crossed 24 m, further than the hook reaches'),
  dashTime: start(0.2, 's', 'the plan guessed 0.25'),
  dashKeep: start(8, 'm/s', 'level speed left when it is over'),

  // ---- marked holds
  climbSpeed: start(2.2, 'm/s', 'plan'),
  climbSide: start(1.6, 'm/s', 'across the holds'),
  climbCost: start(8, 'pts/s', 'plan: about 27 m on a full bar. Hanging still costs nothing and gives nothing back'),
  slipOut: start(0.6, 'm/s', 'away from the wall, when he lets go or his breath is gone'),
  climbLeap: start(6.5, 'm/s', 'away from the holds'),

  // ---- the umbrella (from Kang, in mission 3)
  umbrellaCost: start(5, 'pts/s', 'plan: twice the old game'),
  umbrellaBrake: start(62, 'm/s2', 'how hard it takes hold: from a full fall it needs 8 m of air'),
  flySpeed: start(17, 'm/s', 'the owner wants to fly all over the city: across the cube in half a minute'),
  flyFast: start(30, 'm/s', 'held: just under topSpeed, which the ground is streamed for'),
  flyTurn: start(3.2, '1/s', 'how fast he comes to that speed, and to rest'),
  flyRise: start(5, 'm/s', 'off the ground'),
  flyOff: start(0.35, 's', 'so long he goes up by himself'),
  flyOut: start(2, 's', 'out of deep water: it lets him go for so long at most, should something lie over it'),
  flyLevel: start(13, 'deg', 'the lens a little up or down is still straight on'),
  flySinks: start(14, 'm/s', 'let go, he comes down so fast, straight under himself'),
  flyLands: start(4, 'm/s', 'and so softly over the last of it'),
  flyNear: start(9, 'm', 'which begins here'),
  flyTop: start(492, 'm', 'the lid of the cube'),
  flyFloor: start(-6, 'm', 'its bottom: whoever falls out below flies, and is not lost'),
  softFrom: start(26, 'm', 'so far above a floor that would kill him the umbrella opens by itself'),
  softDrop: start(14, 'm', 'or after so much of a fall with no floor in sight'),
  flySide: start(247, 'm', 'its sides'),
  worldSide: start(249, 'm', 'and here nobody gets further, on foot or by hand'),
  umbrellaHeld: start(8, 'm/s', 'it holds him, and the fall starts again, once he falls slower than this'),
  umbrellaLate: start(4, 'm/s', 'forward, opened on an empty bar: it is only good for landing'),

  // ---- the hook
  hookFalling: start(25, 'm', 'the owner set 15 m; this only in a fast fall'),
  hookFallSpeed: start(18, 'm/s', 'a fall is fast from here'),

  // ---- the fall
  fallClean: start(7, 'm', 'plan'),
  fallDeadly: start(25, 'm', 'owner'),
  hurtLeast: start(0.05, 'x', 'plan: of full health, at fallClean'),
  hurtMost: start(0.4, 'x', 'plan: at fallDeadly'),
  hurtFloor: start(0.1, 'x', 'plan: a fall that only hurts never takes the last tenth'),
  legsTo: start(7, 'm', 'plan: fallen further, his legs have nothing to push on'),
  awningTakes: start(15, 'm', 'plan: what an awning, a stall roof or a sign takes off the fall'),
  awningLeaves: start(10, 'm', 'and never more than this is left: his speed is the same after 11 m as after 250'),
  awningSlows: start(0.45, 'x', 'of his speed kept as he goes through'),
  waterDeep: start(2.2, 'm', 'plan: over his head'),

  // ---- the last moment
  lastHeight: start(20, 'm', 'plan: over a deadly landing'),
  lastSlow: start(0.4, 'x', 'plan: how fast time goes'),
  lastLeast: start(1, 's', 'where the ground comes up sooner, time slows more, to give him this'),
  lastSlowest: start(0.2, 'x', 'but never more than this'),

  // ---- the edge
  edgeRun: start(0.45, 's', 'on the move this long, or sprinting, he runs off; sooner he stops at a deadly edge'),
  edgeAhead: start(0.42, 'm', 'how far ahead of the middle of him his foot feels for the floor'),

  // ---- water
  swimSpeed: start(2.4, 'm/s', 'a man in a coat'),
  swimOut: start(2, 'm', 'the highest bank over the water he gets out at: he throws himself up it. The city has 1.3 m'),
  swimUnder: start(1.1, 's', 'he stays down after a long fall, before he comes up'),
  swimDeep: start(1.35, 'm', 'feet this far under the top while he swims'),

  // ---- death, and back
  blackTime: start(0.9, 's', 'the picture is black'),
  fadeTime: start(0.5, 's', 'and comes back; he has his legs again as it starts'),
  worldEnd: start(-300, 'm', 'lower than anything is built: whoever falls past it is off the end of the world'),
  backWithin: start(10, 'm', 'plan: of where he left the ground'),
  backHealth: start(0.5, 'x', 'plan: at least this'),
  backSteady: start(1, 's', 'just back from the dead he stops at an edge, even with sprint still held'),
  room: start(3, 'm', 'the lead, 2026-12-22: back on a roof, so far from its edges and from every man'),
  roomTime: start(1.5, 's', 'the lead, 2026-12-22: and so long nobody strikes'),
  roomStep: start(0.45, 's', 'guess: who is close walks back for so long, about a step'),

  // ---- the camera in a fall
  // ---- what moves (P8)
  cableSpeed: start(7, 'm/s', 'plan'),
  cableSway: start(2, 'deg', 'plan: to each side'),
  cableSwayTime: start(4.5, 's', 'one swing over and back, at full speed'),
  beltSpeed: start(0.75, 'm/s', 'plan: what an escalator adds'),
  guardsAtOnce: start(10, 'x', 'plan: of the opening\'s twenty'),
  guardsPhone: start(6, 'x', 'plan: on a phone'),
  guardsApart: start(1.2, 's', 'between one who comes in and the next'),

  camFrom: start(4, 'm', 'plan: after this much of it'),
  camFromDeadly: start(0.4, 'm', 'and off a deadly edge, so that it is over the edge before the edge is in its way'),
  camTurn: start(0.5, 's', 'plan'),
  camLeast: start(40, 'deg', 'plan: down'),
  camMost: start(68, 'deg', 'far enough to have the landing in the picture under him'),
  camBoom: start(6.5, 'm', 'plan; 4.3 on foot'),
  wallNear: start(6, 'm', 'a wall this near ahead is what he jumped for'),
  camHigh: start(2.2, 'm', 'the lens over the water while the spray stands and he is under'),
  camDry: start(0.45, 'm', 'the lens stays this far over the water he is in'),
  camWider: start(8, 'deg', 'plan'),
  camYield: start(1.1, 's', 'plan: the look stick wins for this long'),

  // ---- what it all adds up to: the city is laid out by these (tests/move/reach.test.ts reads them off the controller)
  lipStanding: measured(6.7, 'm', 'highest lip he holds with no run-up, from right under it: two jumps and his hands'),
  lipOneJump: measured(6.8, 'm', 'with a sprint and one press of jump: a run up the wall, and his hands'),
  lipHighest: measured(8.7, 'm', 'with everything, perfectly timed; no more in a corner, an alley or a light well (8.9 at most)'),
  wallCloses: measured(9, 'm', 'bare wall, with no hook point in reach, that nothing he does gets over'),
  gapDash: measured(21.7, 'm', 'widest level gap he lands over: a sprint, two jumps and the dash, perfectly timed'),
  gapHands: measured(23.9, 'm', 'and with his hands on the far lip'),
  gapCloses: measured(25, 'm', 'a level gap nothing but the hook or the umbrella crosses'),
  umbrellaAcross: measured(226, 'm', 'one full bar'),
  umbrellaDown: measured(51, 'm', 'one full bar'),
  climbBar: measured(27.5, 'm', 'up marked holds on one full bar'),
} as const satisfies Record<string, Metric>;

export type MoveName = keyof typeof MOVES;
/** the bare values: `N.wallUp` */
export const N = Object.fromEntries(Object.entries(MOVES).map(([k, m]) => [k, m.value])) as { readonly [K in MoveName]: number };

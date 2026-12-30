// Every movement number of Nine Dragon City V2, in one place (project/archive/v2/V2-PLAN.md section 3).
//
// The hero, the physics, the camera, the kit, the generator and the tests read these; nothing else may
// spell one out (tests/metrics.test.ts looks). Change a number here and the test course moves with it.
//
// status: 'start'    an input: a chosen start value that play may still tune
//         'measured' an output: read off the real controller on the test course with the inputs below.
//                    Change an input and tests/course.test.ts says which of these to measure again.

export type Unit = 'm' | 'm/s' | 'm/s2' | 's' | 'deg' | '1/s' | 'count' | 'pts' | 'pts/s' | 'x';
export type Status = 'start' | 'measured';
export interface Metric { readonly value: number; readonly unit: Unit; readonly status: Status; readonly source: string }

const start = (value: number, unit: Unit, source: string): Metric => ({ value, unit, status: 'start', source });
const measured = (value: number, unit: Unit, source: string): Metric => ({ value, unit, status: 'measured', source });

const GRAPPLE = 15;

export const METRICS = {
  // ---- the simulation
  tick: start(1 / 60, 's', 'V1 physics step; fixed, so both tiers move alike at 30 and 60 fps'),

  // ---- the body and the character controller (V1 physics.ts, unchanged)
  bodyRadius: start(0.32, 'm', 'V1'),
  bodyHalfHeight: start(0.55, 'm', 'V1; the straight part, so the hero is 1.74 m tall'),
  bodySkin: start(0.03, 'm', 'V1 controller offset'),
  stepHeight: start(0.5, 'm', 'V1 autostep'),
  stepDepth: start(0.15, 'm', 'V1 autostep: least tread'),
  groundSnap: start(0.35, 'm', 'V1'),
  slopeClimb: start(52, 'deg', 'V1'),
  slopeSlide: start(62, 'deg', 'V1'),

  // ---- on foot
  walkSpeed: start(2.3, 'm/s', 'V1'),
  runSpeed: start(6.3, 'm/s', 'V1'),
  sprintSpeed: start(9.6, 'm/s', 'V1'),
  groundAccel: start(13, '1/s', 'V1'),
  groundStop: start(16, '1/s', 'V1'),
  turnGround: start(14, '1/s', 'V1: how fast the hero faces the stick'),
  turnAir: start(8, '1/s', 'V1'),

  // ---- jumps
  gravityUp: start(27, 'm/s2', 'V1'),
  gravityDown: start(40, 'm/s2', 'V1'),
  jumpSpeed: start(10.6, 'm/s', 'V1'),
  airJumpSpeed: start(9.8, 'm/s', 'V1'),
  airJumps: start(1, 'count', 'V1'),
  jumpCut: start(0.55, 'x', 'V1: speed kept when jump is let go early'),
  jumpCutTime: start(0.35, 's', 'V1: early is before this'),
  coyoteTime: start(0.12, 's', 'V1'),
  airSteer: start(3.2, '1/s', 'V1'),
  airDrift: start(0.4, '1/s', 'V1: steer with no stick'),
  airCarry: start(14, 'm/s', 'V1: most level speed a jump keeps'),

  // ---- dodge
  dodgeSpeed: start(16.5, 'm/s', 'V1'),
  dodgeTime: start(0.4, 's', 'V1'),
  dodgeCost: start(18, 'pts', 'V1'),
  staminaMax: start(100, 'pts', 'V1'),
  staminaRegen: start(26, 'pts/s', 'V1'),

  // ---- falling
  freefallCap: start(30, 'm/s', 'spider-man 30-32; V1 had 62'),
  topSpeed: start(32, 'm/s', 'spider-man; any move, any direction; the dive reaches it. V1 had 58'),
  diveHeight: start(9, 'm', 'V1: least air under a dive'),
  diveAccel: start(46, 'm/s2', 'V1'),
  diveDrift: start(13, 'm/s', 'V1: level speed steered in a dive'),
  diveSteer: start(2.2, '1/s', 'V1'),
  hardLanding: start(24, 'm/s', 'V1: falls faster than this stagger'),
  diveStart: start(6, 'm/s', 'V1: least fall as a dive begins'),
  diveTurn: start(4, '1/s', 'V1'),
  divePullout: start(0.35, 'x', 'V1: fall speed kept as the umbrella snaps open'),
  hardLandingTime: start(0.42, 's', 'V1; there is no fall damage'),

  // ---- umbrella
  glideSpeed: start(11.5, 'm/s', 'V1'),
  glideSink: start(2.6, 'm/s', 'V1'),
  glideSteer: start(2.4, '1/s', 'V1'),
  glideTurn: start(2.6, '1/s', 'V1'),
  glideHold: start(0.2, 's', 'V1: hold jump this long in the air to open it'),
  glideAir: start(0.25, 's', 'V1: least time off the ground first'),
  glideOpen: start(6, 'm/s', 'V1: fastest fall as it opens'),
  glideSettle: start(5, '1/s', 'V1: how fast the fall becomes the sink'),
  glideCost: start(2.5, 'pts/s', 'V1: 40 s of air on full stamina'),
  updraftLift: start(7, 'm/s', 'V1 vent; dying-light-2 asks for more than the sink'),
  updraftSettle: start(2, '1/s', 'V1'),

  // ---- grapple: a point-to-point hook onto marked anchors (Jake, 2026-12-18)
  grappleRange: start(GRAPPLE, 'm', 'settled by Jake 2026-12-18; sekiro. Eye to anchor'),
  grappleFind: start(25, 'm', 'sekiro: grey ring from here in'),
  grappleMin: start(3, 'm', 'sekiro'),
  grappleFrom: start(1.5, 'm', 'V1: the rope leaves the hero this far over the feet'),
  hookAim: start(75, 'deg', 'inference: an anchor further off both heading and camera is not offered'),
  hookByHeading: start(1, 'x', 'Jake 2026-12-18: heading first'),
  hookByCamera: start(0.8, 'x', 'then camera: enough that turning it changes the pick'),
  hookByDistance: start(0.3, 'x', 'then distance'),
  hookHold: start(0.06, 'x', 'inference: a new anchor must beat the marked one by this'),
  grappleWindup: start(0.12, 's', 'V1: the rope flies'),
  grappleCooldown: start(0.25, 's', 'V1'),
  zipSpeed: start(14, 'm/s', 'V1 speed as the rope bites'),
  zipAccel: start(95, 'm/s2', 'V1; runs up to topSpeed (V1 to 40 m/s)'),
  hookArrive: start(0.9, 'm', 'inference: the hand lets go this near the anchor. V1 2.0'),
  hookClear: start(0.4, 'm', 'inference: feet pass the landing lip by this'),
  maxClimb: start(2 * GRAPPLE, 'm', 'brief: no climb over two grapple lengths'),

  // ---- rides: real travel time, never a jump cut
  liftSpeed: start(8, 'm/s', 'a fast city lift; the whole Throat Lift, 425 m, in about a minute'),
  liftAccel: start(3, 'm/s2', 'inference: twice a real one, for a game'),
  liftWait: start(1.5, 's', 'inference: stand in the cage this long and it goes'),
  liftStay: start(6, 's', 'inference: time to get off before it goes on to a stop further along; back it takes nobody'),
  railSpeed: start(20, 'm/s', 'V1 had 23; with a sprint down the train this stays under topSpeed'),
  railAccel: start(2.5, 'm/s2', 'V1 braked at 4.2; a hero stands in it'),
  railDwell: start(9, 's', 'V1'),

  // ---- what those add up to: the numbers the kit and the reachability graph build gaps from
  jumpApex: measured(2.1, 'm', 'one jump, flat ground'),
  doubleJumpApex: measured(4, 'm', 'both jumps, second at the top of the first'),
  ledgeJump: measured(2.65, 'm', 'highest ledge one jump gets onto: the apex and the controller step'),
  ledgeDoubleJump: measured(4.5, 'm', 'highest ledge two jumps get onto; there is no mantle move'),
  gapRun: measured(5.9, 'm', 'widest level gap, running, one jump, best timing'),
  gapSprint: measured(8.7, 'm', 'widest level gap, sprinting, one jump, best timing'),
  gapDouble: measured(15.1, 'm', 'widest level gap, sprinting, two jumps, best timing; no dodge, no umbrella'),
  updraftRadius: measured(5, 'm', 'narrowest column a bot circles up in (4 m throws it out)'),

  // ---- what the generator builds: every jump the player MUST make. The limits above need perfect timing; at
  //      these sizes the jump may be pressed over a quarter of a second or more (tests/design.test.ts times it)
  designGapRun: start(4.4, 'm', '3/4 of gapRun: a press from 0.13 s before the edge to the end of the coyote time lands; at the limit only one tick does'),
  designGapSprint: start(6.5, 'm', '3/4 of gapSprint: from 0.13 s before the edge, and a press past the coyote time still lands on the air jump'),
  designGapDouble: start(11, 'm', 'under 3/4 of gapDouble: 0.3 s for the first press, with the second anywhere 0.4 to 0.7 s later'),
  designLedgeJump: start(2.3, 'm', '0.35 m under ledgeJump: 0.5 s of run-up works, not 0.3'),
  designLedgeDoubleJump: start(3.5, 'm', 'one storey, 1 m under ledgeDoubleJump: 0.7 s of run-up, second press anywhere 0.2 to 0.6 s later'),
  headroomMin: start(1.8, 'm', 'no margin to spare: the hero walks under 1.80 m every time and under 1.78 m never (1.74 m and two skins)'),

  // ---- the world the moves are for
  cubeSize: start(500, 'm', 'brief'),
  cellSize: start(64, 'm', 'spider-man: streaming cube'),
  streamNear: start(64, 'm', 'inference: every cell this near is in, whichever way they turn; 2 s at topSpeed'),
  streamAhead: start(5, 's', 'this far ahead along the way they go: 160 m at topSpeed. tests/stream.test.ts measures what load times it stands'),
  streamKeep: start(112, 'm', 'inference: a cell goes once this far behind, so a step back never loads it again'),
  storeyHeight: start(3.5, 'm', 'README synthesis'),
  wellMin: start(18, 'm', 'narrowest Well or canyon: 2.9 m over gapDouble, so none is ever jumped; an air dodge adds nothing to that jump'),
  wellMax: start(40, 'm', 'spider-man'),
  linksPerCluster: start(3, 'count', 'mirrors-edge: least ways on from a cluster'),
  alleyMin: start(1.5, 'm', 'the camera is tested from here up'),

  // ---- camera (V1 camera.ts; the lens is the bible's, section 9.5b)
  boomWide: start(4.3, 'm', 'V1 landscape'),
  boomTall: start(5.1, 'm', 'V1 portrait'),
  shoulderWide: start(0.62, 'm', 'V1 landscape'),
  shoulderTall: start(0, 'm', 'V1 portrait'),
  shoulderGlide: start(1.17, 'm', 'V3 flight view past the rim of the open umbrella'),
  glideBoomNear: start(2.3, 'm', 'Below this arm length, keep the pilot centred while passing walls'),
  glideBoomFar: start(5.6, 'm', 'At this arm length the entire landing arc fits below the pilot'),
  pivotWide: start(1.5, 'm', 'V1 landscape: look point over the feet'),
  pivotTall: start(1.72, 'm', 'V1 portrait'),
  lensRadius: start(0.22, 'm', 'bible 9.5b; must hold the whole near plane'),
  boomOut: start(4.5, '1/s', 'V1: how fast the boom lets out again; it pulls in at once'),
  crampedBoom: start(2.6, 'm', 'V3 lens: the longest boom it tries where something hides him; shorter ones come after it'),
  crampedOut: start(2.4, 'm/s', 'V3 lens: the most the boom lets out by in a cramped place while he is in the picture'),
} as const satisfies Record<string, Metric>;

export type MetricName = keyof typeof METRICS;

/** the bare values: `M.runSpeed` */
export const M = Object.fromEntries(Object.entries(METRICS).map(([k, m]) => [k, m.value])) as { readonly [K in MetricName]: number };

/** feet to the middle of the hero's capsule */
export const BODY_C = M.bodyRadius + M.bodyHalfHeight;

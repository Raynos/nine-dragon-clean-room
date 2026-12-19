// The test course: every movement metric in plain boxes. Each station has two lanes side by side, one built
// just inside the metric (green) and one just outside it (red). tests/course.test.ts runs the real hero down
// both: the green one must work and the red one must not. `?course=1` plays the same boxes. The limits need
// perfect timing, so each jump has a third lane (grey) at the size the generator builds required jumps to.
//
// Lanes run along -z (the way a camera with yaw 0 looks) from a start pad; stations stand side by side in x.
import { turn } from '../core/physics';
import type { Vec } from '../core/hook';
import type { PlaceGeo, Solid, Tone } from '../core/place';
import type { RideSpec } from '../core/rides';
import { along, Track } from '../core/track';
import { M } from '../metrics';
import { CAGE, GAP, TRAM } from './cars';

/** the course floor's height; away from y 0 so a fall has somewhere to go */
export const FLOOR = 20;
/** raised lanes stand this far over the floor */
const DECK = 4;
const LANE = 4;

export interface Lane {
  /** what it was built to */
  value: number;
  inside: boolean;
  /** the hero's feet at the start, facing -z */
  start: Vec;
  /** the lane's middle */
  x: number;
  /** the feet got there: over this height, past this z */
  goal: { y: number; z: number };
  /** z where the jump is taken, for lanes that have one */
  edge: number;
}
export type StationId =
  | 'step' | 'slope' | 'ledgeJump' | 'ledgeDoubleJump' | 'gapRun' | 'gapSprint' | 'gapDouble'
  | 'hook' | 'climb' | 'updraft' | 'alley';
export interface Station { id: StationId; inside: Lane; outside: Lane; design?: Lane }
export interface Course extends PlaceGeo { stations: Record<Exclude<StationId, 'alley'>, Station>; alleys: { width: number; from: Vec; to: Vec }[]; rides: RideSpec[] }

/** how far past the metric the red lane is: small enough that the pair pins the number down */
export const MARGIN = { step: 0.06, slope: 3, ledge: 0.15, gap: 0.25, hook: 0.1, climb: 3 } as const;

export function buildCourse(): Course {
  const solids: Solid[] = [];
  const geo: PlaceGeo = { solids, anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: FLOOR, z: 34 } };
  /** a box by its edges: x0..x1, its foot and top, z0..z1 */
  const block = (tone: Tone, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    solids.push({ tone, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
  /** a slope of `deg` whose top edge is at (z, y), rising toward -z from the floor */
  const ramp = (t: Tone, x: number, y: number, z: number, deg: number, up: 1 | -1 = 1) => {
    const a = (deg * Math.PI) / 180, rise = y - FLOOR, len = rise / Math.sin(a) + 1, thick = 0.4;
    // the middle of the top face, then half the thickness in along the normal
    const cy = y - (len / 2) * Math.sin(a) - (thick / 2) * Math.cos(a), cz = z + up * ((len / 2) * Math.cos(a) - (thick / 2) * Math.sin(a));
    solids.push({ tone: t, x, y: cy, z: cz, hx: LANE / 2, hy: thick / 2, hz: len / 2, rot: turn('x', up * a) });
  };
  const label = (text: string, x: number, y: number, z: number) => geo.labels.push({ text, x, y, z });

  let x = -60;
  const pair = (id: StationId, name: string, unit: string, values: [number, number], width: number, build: (v: number, t: Tone, x: number) => Lane, design?: number): Station => {
    const lanes = [...(design === undefined ? [] : [design]), ...values].map((v, i, all) => {
      const t: Tone = i === all.length - 1 ? 'fail' : i === all.length - 2 ? 'pass' : 'wall';
      const lane = build(v, t, x + width / 2);
      label(`${t === 'wall' ? 'fair ' : ''}${name} ${+v.toFixed(2)} ${unit}`, lane.x, lane.start.y + 4.5, lane.start.z - 5);
      x += width + 1.5;
      return lane;
    });
    x += 2.5;
    const [inside, outside] = lanes.slice(-2);
    return { id, inside, outside, ...(design === undefined ? {} : { design: lanes[0] }) };
  };

  // ---- up from the floor: a step, a slope, a ledge
  const rise = (h: number, tone: Tone, cx: number): Lane => {
    block(tone, cx - LANE / 2, cx + LANE / 2, FLOOR, FLOOR + h, -8, 0);
    return { value: h, inside: tone !== 'fail', start: { x: cx, y: FLOOR, z: 6 }, x: cx, goal: { y: FLOOR + h - 0.05, z: -2 }, edge: 0 };
  };
  const slope = (deg: number, tone: Tone, cx: number): Lane => {
    ramp(tone, cx, FLOOR + DECK, -4, deg);
    block('wall', cx - LANE / 2, cx + LANE / 2, FLOOR, FLOOR + DECK, -10, -4);
    return { value: deg, inside: tone !== 'fail', start: { x: cx, y: FLOOR, z: 8 }, x: cx, goal: { y: FLOOR + DECK - 0.1, z: -5 }, edge: 0 };
  };
  // ---- a gap between two decks, with a ramp up to the first and down from the last
  const gap = (w: number, tone: Tone, cx: number): Lane => {
    const top = FLOOR + DECK;
    ramp('floor', cx, top, 14, 30);
    block('floor', cx - LANE / 2, cx + LANE / 2, FLOOR, top, 0, 14);
    block(tone, cx - LANE / 2, cx + LANE / 2, FLOOR, top, -w - 10, -w);
    ramp('floor', cx, top, -w - 10, 30, -1);
    return { value: w, inside: tone !== 'fail', start: { x: cx, y: top, z: 12 }, x: cx, goal: { y: top - 0.1, z: -w }, edge: 0 };
  };
  // ---- a tower with its anchor on an arm off the lip: the eye is `d` from it at the start
  const ARM = 0.6;
  const hold = (id: string, cx: number, lip: number, face: number) => {
    geo.anchors.push({ id, x: cx, y: lip + 0.2, z: face + ARM, land: { x: cx, y: lip, z: face - 1.5 } });
  };
  const hook = (d: number, tone: Tone, cx: number): Lane => {
    const h = 9, dy = h + 0.2 - M.grappleFrom, z0 = 10, face = z0 - Math.sqrt(d * d - dy * dy) - ARM;
    block(tone, cx - LANE / 2, cx + LANE / 2, FLOOR, FLOOR + h, face - 6, face);
    block('pass', cx - 1, cx + 1, FLOOR - 0.1, FLOOR + 0.02, z0 - 0.3, z0 + 0.3); // the line to stand on
    hold(`hook-${tone === 'pass' ? 'in' : 'out'}`, cx, FLOOR + h, face);
    return { value: d, inside: tone !== 'fail', start: { x: cx, y: FLOOR, z: z0 }, x: cx, goal: { y: FLOOR + h - 0.1, z: face }, edge: face };
  };
  // ---- two hooks up one tower with a rest ledge halfway
  const CLIMB_BACK = 4;
  const climb = (h: number, tone: Tone, cx: number): Lane => {
    const z0 = 4, face = z0 - CLIMB_BACK - ARM, depth = CLIMB_BACK + ARM + 1.5, W = 4;
    block(tone, cx - W, cx + W, FLOOR, FLOOR + h / 2, face - depth, face);
    block(tone, cx - W, cx + W, FLOOR, FLOOR + h, face - depth - 8, face - depth);
    hold(`climb-${tone === 'pass' ? 'in' : 'out'}-1`, cx, FLOOR + h / 2, face);
    hold(`climb-${tone === 'pass' ? 'in' : 'out'}-2`, cx, FLOOR + h, face - depth);
    return { value: h, inside: tone !== 'fail', start: { x: cx, y: FLOOR, z: z0 }, x: cx, goal: { y: FLOOR + h - 0.1, z: face - depth }, edge: face };
  };
  // ---- a deck, a column of rising air over the drop, and a ledge the glide alone can never reach
  const updraft = (r: number, tone: Tone, cx: number): Lane => {
    const top = FLOOR + DECK, high = top + 12, W = 12, far = -2 * r - 3;
    ramp('floor', cx, top, 14, 30);
    block('floor', cx - LANE / 2, cx + LANE / 2, FLOOR, top, 0, 14);
    block(tone, cx - W, cx + W, FLOOR, high, far - 12, far);
    // the red lane is the same place with the vent off
    if (tone === 'pass') geo.updrafts.push({ x: cx, z: -1 - r, r, y0: FLOOR, y1: high + 8, lift: M.updraftLift });
    return { value: r, inside: tone !== 'fail', start: { x: cx, y: top, z: 12 }, x: cx, goal: { y: high - 0.1, z: far }, edge: 0 };
  };

  const stations = {
    step: pair('step', 'step', 'm', [M.stepHeight, M.stepHeight + MARGIN.step], LANE, rise),
    slope: pair('slope', 'slope', 'deg', [M.slopeClimb - 1, M.slopeClimb + MARGIN.slope], LANE, slope),
    ledgeJump: pair('ledgeJump', 'ledge, one jump', 'm', [M.ledgeJump, M.ledgeJump + MARGIN.ledge], LANE, rise, M.designLedgeJump),
    ledgeDoubleJump: pair('ledgeDoubleJump', 'ledge, two jumps', 'm', [M.ledgeDoubleJump, M.ledgeDoubleJump + MARGIN.ledge], LANE, rise, M.designLedgeDoubleJump),
    gapRun: pair('gapRun', 'gap, running', 'm', [M.gapRun, M.gapRun + MARGIN.gap], LANE, gap, M.designGapRun),
    gapSprint: pair('gapSprint', 'gap, sprinting', 'm', [M.gapSprint, M.gapSprint + MARGIN.gap], LANE, gap, M.designGapSprint),
    gapDouble: pair('gapDouble', 'gap, sprint and two jumps', 'm', [M.gapDouble, M.gapDouble + MARGIN.gap], LANE, gap, M.designGapDouble),
    hook: pair('hook', 'hook', 'm', [M.grappleRange - MARGIN.hook, M.grappleRange + MARGIN.hook], LANE, hook),
    climb: pair('climb', 'two hooks', 'm', [M.maxClimb, M.maxClimb + MARGIN.climb], 2 * LANE, climb),
    updraft: pair('updraft', 'updraft radius', 'm', [M.updraftRadius, M.updraftRadius], 24, updraft),
  } satisfies Record<string, Station>;

  // ---- alleys for the camera: in, round a kink, out
  const alleys: Course['alleys'] = [];
  for (const w of [M.alleyMin, 2, 3]) {
    const t = 0.3, hi = FLOOR + 6, z1 = -8, dx = 5;
    // first leg along -z, a leg along +x, then on along -z
    block('wall', x - t, x, FLOOR, hi, z1 - w, 6);
    block('wall', x + w, x + w + t, FLOOR, hi, z1, 6);
    block('wall', x, x + dx + w + t, FLOOR, hi, z1 - w - t, z1 - w);
    block('wall', x + w, x + dx + w + t, FLOOR, hi, z1, z1 + t);
    alleys.push({ width: w, from: { x: x + w / 2, y: FLOOR, z: 4 }, to: { x: x + dx + w / 2, y: FLOOR, z: z1 - w / 2 } });
    // the leg ends blind: the worst place to turn a camera round
    block('wall', x + dx + w, x + dx + w + t, FLOOR, hi, z1 - w, z1);
    label(`alley ${w} m`, x + w / 2, FLOOR + 3, 6.2);
    x += dx + w + 3;
  }
  const x0 = -80, x1 = x + 20;
  block('floor', x0, x1, FLOOR - 2, FLOOR, -70, 60);

  // ---- the rides, behind the start: a monorail round the whole course, and a lift from the floor to its platform
  // and on up a tower. Every station has its way up on foot, and opens at the green pad there.
  const rides: RideSpec[] = [];
  const pad = (px: number, y: number, pz: number) => { block('pass', px - 1, px + 1, y - 0.1, y + 0.02, pz - 1, pz + 1); return { x: px, y, z: pz, r: 1.2 }; };
  const near = FLOOR + 8, far = FLOOR + 14, zNear = 48, zFar = -55, side = TRAM.hx + GAP;
  const corners = [{ x: x0 + 14, y: near, z: zNear }, { x: x1 - 14, y: near, z: zNear }, { x: x1 - 14, y: far, z: zFar }, { x: x0 + 14, y: far, z: zFar }];
  const platform = { x0: -14, x1: 13.4, z0: 42 }, back = { x0: -40, x1: -12, z1: -49 };
  block('wall', platform.x0, platform.x1, FLOOR, near, platform.z0, zNear - side);
  ramp('floor', -11, near, platform.z0, 30, -1);
  block('wall', back.x0, back.x1, FLOOR, far, zFar + side, back.z1);
  ramp('floor', -26, far, back.z1, 30);
  rides.push({
    id: 'monorail', kind: 'rail', corners, radius: 22, car: TRAM, cars: 2, pitch: 2 * TRAM.hz + 0.6,
    stops: [{ id: 'near platform', at: { x: 0, y: near, z: zNear }, doors: [0] }, { id: 'far platform', at: { x: -26, y: far, z: zFar }, doors: [0] }],
  });
  const track = new Track(corners, true, 22);
  for (let s = 0, piece = 4; s < track.length; s += piece) {
    const p = track.at(s + piece / 2);
    solids.push({ tone: 'floor', x: p.x, y: p.y - 0.8, z: p.z, hx: 0.5, hy: 0.3, hz: piece / 2 + 0.1, rot: along(p) });
    if (Math.round(s / piece) % 7 === 0) block('floor', p.x - 0.35, p.x + 0.35, FLOOR, p.y - 1.2, p.z - 0.35, p.z + 0.35);
  }

  const cx = platform.x1 + GAP + CAGE.hx, cz = 44.2, step = FLOOR + 12, top = FLOOR + 24, edge = CAGE.hx + GAP, tx0 = cx + edge, tx1 = tx0 + 8;
  block('wall', tx0, tx1, FLOOR, top, 38, zNear - side);
  block('wall', tx0, tx1, FLOOR, step, 33, 38);
  block('wall', platform.x1, tx0, FLOOR, FLOOR + 3, cz + edge, cz + edge + 0.2);
  const up = (id: string, lip: number, face: number) => geo.anchors.push({ id, x: (tx0 + tx1) / 2, y: lip + 0.2, z: face - ARM, land: { x: (tx0 + tx1) / 2, y: lip, z: face + 1.5 } });
  up('tower-1', step, 33); up('tower-2', top, 38);
  const gateW = 1.4, foot = FLOOR + 0.14; // (the cage floor lies on the ground here)
  rides.push({
    id: 'lift', kind: 'lift', car: CAGE, corners: [{ x: cx, y: foot, z: cz }, { x: cx, y: top, z: cz }],
    stops: [
      { id: 'lift, ground', at: { x: cx, y: foot, z: cz }, doors: [0], street: pad(tx1 + 2.5, FLOOR, 41),
        gates: [{ x: cx, y: FLOOR + gateW, z: cz - edge - 0.1, hx: edge, hy: gateW, hz: 0.1 }] },
      { id: 'lift, platform', at: { x: cx, y: near, z: cz }, doors: [1], street: pad(-11, near, 44.2),
        gates: [{ x: cx - edge - 0.1, y: near + gateW, z: cz, hx: 0.1, hy: gateW, hz: CAGE.hz }] },
      { id: 'lift, tower', at: { x: cx, y: top, z: cz }, doors: [2], street: pad(tx1 - 2, top, 41),
        gates: [{ x: cx + edge + 0.1, y: top + gateW, z: cz, hx: 0.1, hy: gateW, hz: CAGE.hz }] },
    ],
  });
  const sign = (text: string, lx: number, y: number, z: number, t = Math.PI) => geo.labels.push({ text, x: lx, y, z, turn: t });
  sign('lift: each gate opens once you', cx - 5, FLOOR + 3.6, platform.z0 - 0.05);
  sign('stand on its green pad, on foot', cx - 5, FLOOR + 2.7, platform.z0 - 0.05);
  sign('monorail: wait on the platform', -11, FLOOR + 2.5, 27);
  return { ...geo, stations, alleys, rides };
}

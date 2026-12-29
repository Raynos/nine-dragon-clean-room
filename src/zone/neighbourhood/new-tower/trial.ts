// Two loaded turns. His brother has to take the long way round
// the white arc. The apprentice keeps the plane on the offcut.
import type { Bend } from '../../../crowd/poses';
import type { Live } from '../../../crowd/view';
import { INK, IRON, JADE, MILK, PLANK, SILK, WOOD } from '../../../districts/meal-rail/kit';
import type { Shape } from '../../../look/parts/shape';
import { bowl, BRASS } from '../../../look/things/make';
import { DAY } from '../../clock';
import { visitRoute } from '../residents';
import type { Scenery } from '../scenery';
import { held, reach, shiftAt } from './crew';
import { HINGE, period, smooth } from './fitter';
import { blue, chalk, patina, shaving, wear } from './joinery';
import { strikes } from './sound';
import { district, foot, stops } from './stops';

const floor = (x: number, z: number) => foot(x, z, stops.pin.y - .075);
const busy = () => true;
const bridge = district('bench');
const supper: Bend = d => {
  reach(d, 'L', .301, 1.028, .365);
  reach(d, 'R', -.301, 1.028, .365);
};
const serve: Bend = d => {
  reach(d, 'L', .301, .898, .398);
  reach(d, 'R', -.301, .898, .398);
};

function bowls(s: Shape) {
  s.box([-.266, -.023, -.167], [.266, -.002, .167], WOOD, { bevel: .007, top: PLANK });
  for (const k of [-1, 1]) {
    s.box([-.266, -.005, .165 * k - .008], [.266, .029, .165 * k + .008], patina);
    s.tube([[.263 * k, -.011, -.11], [.301 * k, .004, -.092], [.301 * k, .004, .092], [.263 * k, -.011, .11]], .013, BRASS, 6);
    for (let i = -1; i < 2; i++) {
      const x = .168 * i, z = .079 * k;
      bowl(s, [x, -.001, z], .076, .074, i === k ? blue : MILK, MILK, 10);
      s.tube([[x, .054, z], [x, .058, z]], .068, i === -k ? JADE : patina, 9, true);
      s.tube([[x - .049, .076, z - .056], [x + .084, .079, z + .06]], .005, i ? SILK : INK, 5);
    }
  }
}

// x, z, seconds since asking, turn from the stair (quarter turns).
// Keep the west edge of the tray clear as he pivots round the brass stop.
const course = [
  [60.32, 146.38, 0, 1], [60.32, 146.38, .62, .5], [61.515, 146.38, 1.94, .5],
  [61.515, 146.38, 2.28, 1], [61.52, 145.15, 3.15, 1], [61.52, 145.15, 3.42, .5],
  [63.23, 145.15, 4.4, .5], [65.16, 145.15, 5.73, .5], [65.16, 145.15, 6.15, 1.37],
  [64.14, 144.66, 7.03, 1.5], [60.32, 144.66, 9.54, 1.5], [60.32, 144.66, 9.87, 2],
  [60.32, 146.38, 11.42, 2], [60.32, 146.38, period, 1],
];

export function porter() {
  const p = visitRoute({ id: 'supper-turn', coat: [.15, .347, .331], pace: 1.39, voice: 'porter',
    path: [{ at: floor(60.32, 146.38), facing: Math.PI, pose: 'crate', wait: 1 }], arrives: busy,
  })(0, 0)!;
  p.who.role = 'porter';
  p.pose = supper;
  return (since: number) => {
    const t = since >= 0 ? since % period : 0;
    let i = 1;
    while (course[i][2] < t) i++;
    const a = course[i - 1], b = course[i], dt = b[2] - a[2], u = (t - a[2]) / dt;
    p.vel.x = (b[0] - a[0]) / dt;
    p.vel.z = (b[1] - a[1]) / dt;
    p.pos.x = a[0] + p.vel.x * u * dt;
    p.pos.z = a[1] + p.vel.z * u * dt;
    p.doing = p.vel.x || p.vel.z ? 'walk' : 'stand';
    p.facing = (a[3] + (b[3] - a[3]) * smooth(u)) * Math.PI;
    return p;
  };
}

function hammer(s: Shape) {
  s.tube([[0, 0, -.076], [0, 0, .171]], .021, WOOD, 8, true);
  s.tube([[0, -.052, .163], [0, .059, .163]], .048, wear, 9, true);
  s.tube([[0, -.057, .163], [0, -.033, .163]], .05, BRASS, 9, true);
}
function plane(s: Shape) {
  s.box([-.126, -.069, -.052], [.126, -.008, .052], WOOD, { bevel: .009 });
  s.box([-.029, -.071, -.056], [.002, .043, .056], IRON);
  s.box([.046, -.009, -.024], [.103, .044, .024], patina, { bevel: .011 });
  s.tube([[-.108, -.015, -.036], [-.108, .063, -.036], [-.068, .063, .036], [-.068, -.015, .036]], .013, BRASS, 6);
  shaving(s, [-.042, .037, .017], 12);
}
function curls(s: Shape) {
  s.box([-.147, -.021, -.115], [.147, .008, .102], JADE);
  for (let i = 0; i < 7; i++) shaving(s, [-.127 + .033 * i, .014, -.047 + (i % 3) * .05], -33 + 48 * i);
  s.tube([[0, -.006, -.206], [0, -.006, -.063]], .016, chalk, 6);
}

export const gauge = floor(63.153, 146.64), cut = floor(64.404, 146.44), bin = floor(65.619, 146.395);
export function apprentice() {
  const length = (a: typeof gauge, b: typeof gauge) => Math.hypot(a.x - b.x, a.z - b.z);
  const pace = 1.42, travel = (length(gauge, cut) + length(cut, bin) + length(bin, gauge)) / pace;
  const atPin = 3.13, atPlane = 3.33;
  return visitRoute({ id: 'yuen', coat: [.371, .178, .084], voice: 'shop', pace,
    offset: period - 7.35, arrives: busy, path: [
      { at: gauge, wait: atPin, facing: 0, pose: 'points' },
      { at: cut, wait: atPlane, facing: 0, pose: 'over' },
      { at: bin, wait: period - atPin - atPlane - travel, facing: 0, pose: 'hip' },
    ] });
}

export function brothers(street: Scenery) {
  const runner = porter(), yuen = apprentice();
  const evenings = visitRoute({ id: 'supper-turn', coat: [.15, .347, .331], pace: 1.08, voice: 'porter',
    path: [
      { at: floor(60.32, 146.38), facing: Math.PI, pose: 'crate', wait: 1.2 },
      { at: floor(stops.table.x, 146.202), facing: 0, pose: 'crate', wait: 6.3 },
    ], arrives: busy,
  });
  const tray = held(street, bridge, stops.load, 'Six bowls', bowls, .602);
  const mallet = held(street, bridge, gauge, 'Gauge mallet', hammer);
  const blade = held(street, bridge, cut, 'Wood plane', plane, .175);
  const pan = held(street, bridge, bin, 'Pan of shavings', curls);
  let now = 0, trial = -Infinity;
  const tap: Bend = d => {
    const t = now % period;
    let lift = .15;
    for (const hit of strikes) lift = Math.min(lift, .15 * smooth(Math.abs(t - hit) / .16));
    reach(d, 'L', .022, 1.09, .319);
    reach(d, 'R', -.283, 1.198 + lift, .285 - lift * .52);
  };
  const shave: Bend = d => {
    const x = .145 * Math.sin(now * 5.3);
    reach(d, 'L', x + .0875, .94, .397);
    reach(d, 'R', x - .0875, .94, .397);
  };
  const empty: Bend = d => reach(d, 'R', -.257, .945, .321);
  shiftAt(street, bridge, floor(55, 144), floor(66, 147), (time, hour) => {
    const state = street.life.read(HINGE);
    if (state?.step === 'pin') {
      const laps = Math.floor((time - state.updated) / period);
      trial = state.updated + laps * period;
    }
    const since = time - trial;
    // Finish the last test turn before starting the evening run. The
    // route goes right to the near edge of the new table at supper.
    if (state?.choice === 'table' && hour >= 16 && time >= state.updated + period) {
      const age = Math.min(time - state.updated - period, (hour - 16) * DAY / 24);
      const p = evenings(age, hour)!;
      p.who.role = 'porter';
      p.pose = p.idle && p.pos.x === stops.table.x ? serve : supper;
      p.inHands = tray;
      return p;
    }
    const p = runner(state?.step === 'pin' || since < period ? since : -1);
    p.inHands = tray;
    return p;
  }, (time, hour) => {
    now = time;
    const stage = street.life.read(HINGE);
    const trimmed = stage?.step === 'fit' && !stage.result;
    const p = yuen(trimmed ? stage.updated : time, hour)!;
    const at: Live = p;
    at.inHands = undefined;
    if (trimmed) {
      // Leave room for the swing towards the bench. The location the
      // apprentice sets off from survives unloading with the same pin.
      const dx = cut.x - p.pos.x, dz = cut.z - p.pos.z;
      const seconds = Math.max(.08, Math.hypot(dx, dz) / 1.42);
      const t = Math.min(1, (time - stage.updated) / seconds);
      p.pos.x += dx * t; p.pos.z += dz * t;
      p.vel.x = t < 1 ? dx / seconds : 0;
      p.vel.z = t < 1 ? dz / seconds : 0;
      p.doing = t < 1 ? 'walk' : 'stand';
      p.facing = t < 1 ? Math.atan2(dx, dz) : Math.PI;
      p.pose = t < 1 ? null : 'talk';
    } else if (p.idle && p.pos.x === gauge.x && !stage?.result) {
      at.pose = tap; at.inHands = mallet;
    } else if (p.idle && p.pos.x === cut.x) {
      at.pose = shave; at.inHands = blade;
    } else if ((p.vel.x > 0 && p.pos.x > cut.x) || (p.idle && p.pos.x === bin.x)) {
      at.pose = empty; at.inHands = pan;
    }
    return at;
  });
}

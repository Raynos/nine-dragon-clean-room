// The shapes of the way up to Engine Row, for a worker (src/zone/city/shapes.ts): planks and rope where the village ends, painted iron up the cliff, a fence over bare rock, and the public stair in worn concrete.
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { streetShapes } from '../../look/street/look';
import type { StreetPlan } from '../../look/street/plan';
import { painted } from '../../look/things/make';
import type { Shapes } from '../../zone/city/shapes';
import { yardLamp } from '../station-road/along';
import { lampOver } from '../station-road/road';
import { stair } from '../station-road/stair';
import { BOARDS, ENDS, FENCE, FLIGHTS, GAP, LANDINGS, NARROW, POSTS, RAILS, UNDER, solids, type Rim } from './plan';
import { settledBy } from '../../zone/city/district';
import states from './states.json';
import { lastStreet } from './open';
import { hung } from './ribbons';
import { BRIDGE, SHELF } from './where';

export const PLAN: StreetPlan = { id: 'last-stair', seed: 2304, bare: true, way: [{ at: [-196, SHELF, -162], free: 4 }, { at: [-210, SHELF, -178], free: 3 }], fronts: [] };
const wood = (k: number): Paint => ({ scan: 'wood-planks', tint: [1.35 * k, 1.08 * k, .82 * k], wet: .3, grime: .5 }), OLD: Paint = { scan: 'wood-dark', tint: [1.15, .9, .7], wet: .3, grime: .5 }, ROPE: Paint = { scan: 'plain', tint: [.46, .33, .17], wet: 0, grime: .5 }, IRON = painted([.3, .07, .045], { wet: .6, grime: 1 });
/** a number from 0 to 1 that stays the same */ const luck = (i: number): number => { const v = Math.sin(i * 127.1 + 23.4) * 43758.5453; return v - Math.floor(v); };
const along = ([ax, az, bx, bz, y0, y1]: Rim) => (t: number, up: number): V3 => [ax + (bx - ax) * t, y0 + (y1 - y0) * t + up, az + (bz - az) * t];
/** iron: posts, a hand rail and two bars. Wood: posts with a rail lashed to them and a rope below */
function iron(s: Shape, r: Rim): void { const at = along(r), n = Math.max(1, Math.round(Math.hypot(r[2] - r[0], r[3] - r[1]) / 1.2)); s.tube([at(0, 1), at(1, 1)], .026, IRON, 6); for (const up of [.4, .7]) s.tube([at(0, up), at(1, up)], .012, IRON, 5); for (let i = 0; i <= n; i++) s.tube([at(i / n, -.08), at(i / n, 1)], .018, IRON, 5); }
function lashed(s: Shape, r: Rim, k: number): void { const at = along(r), n = Math.max(1, Math.round(Math.hypot(r[2] - r[0], r[3] - r[1]) / 1.9)); s.tube([at(0, .98), at(1, .98)], .038, wood(.95), 6); s.tube([at(0, .53), at(.5, .48), at(1, .53)], .02, ROPE, 5); for (let i = 0; i <= n; i++) { s.tube([at(i / n, -.12), at(i / n, 1.03 + luck(k * 9 + i) * .08)], .042, OLD, 6); s.tube([at(i / n, .9), at(i / n, 1.01)], .06, ROPE, 6); } }

export const shapes: Shapes = () => {
  const climb = new Shape(); stair(climb, FLIGHTS); for (const [x, y, z, top] of LANDINGS) lampOver(climb, [x, y, z], top); for (const r of [...NARROW, ...ENDS]) if (r[4] === r[5]) iron(climb, r); /* (the flights' own rails are the city's) */
  for (const [x, y, z] of UNDER) { climb.tube([[x, y + .2, z], [x, y - .1, z]], .02, IRON, 5); climb.lamp({ at: [x, y - .16, z], colour: [1, .62, .32], power: 18, reach: 8, kind: 'lamp' }); }
  // the bridge: planks across two beams, some newer than others
  const [ax, az] = BRIDGE.from, [bx, bz] = BRIDGE.to, long = Math.hypot(bx - ax, bz - az), n = Math.round(long / .26), turn = Math.atan2(bx - ax, bz - az) * 180 / Math.PI;
  climb.at([ax, BRIDGE.y, az], turn, () => { for (const e of [-.5, .5]) climb.tube([[e, -.14, -.1], [e, -.14, long + .1]], .07, OLD, 6, true); for (let i = 0; i < n; i++) { const c = luck(i); climb.box([-BRIDGE.wide / 2 - c * .05, -.05, i * long / n + .008], [BRIDGE.wide / 2 + luck(i + 50) * .05, .015, (i + 1) * long / n - .008], wood(.75 + c * .5)); } });
  RAILS.forEach((r, k) => { lashed(climb, r, k); }); FENCE.forEach((r, k) => { lashed(climb, r, k + 5); });
  hung(climb);
  // the board wall: boards of all lengths on two beams, a strip of tin along its foot
  const open = lastStreet() || settledBy().includes(states.open), count = Math.round((BOARDS.x1 - BOARDS.x0) / .24); for (let i = 0; i < count; i++) { const c = luck(i + 200), x = BOARDS.x0 + i * .24; if (open && x > GAP.x0 - .01 && x + .24 < GAP.x1 + .01) continue; climb.box([x + .004, SHELF + .02, BOARDS.z - .02], [x + .236, SHELF + BOARDS.high - c * .22, BOARDS.z + .02 + luck(i + 300) * .015], { ...wood(.6 + c * .5), turn: true }); }
  for (const up of [.7, 2.7]) for (const [a, c] of open ? [[BOARDS.x0, GAP.x0], [GAP.x1, BOARDS.x1]] as const : [[BOARDS.x0, BOARDS.x1]] as const) climb.box([a, SHELF + up - .06, BOARDS.z + .03], [c, SHELF + up + .06, BOARDS.z + .09], OLD);
  const { look, solids: more, lamps, prints } = streetShapes(PLAN, ({ walls: s }) => { for (const [x, y, z, t] of POSTS) s.at([x, y, z], t, () => yardLamp(s)); });
  look.shapes['the last stair'] = climb;
  return { look, prints, solids: more, lamps: [...lamps, ...climb.lamps], ground: { solids: [...more.map((q) => ({ ...q, tone: 'wall' as const })), ...solids(open)] } };
};

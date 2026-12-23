// The shapes of the stair from Station Road down to Red Door, for a worker (src/zone/city/shapes.ts): worn concrete, tiles and iron with a lamp over every landing, a wall behind each
// landing at the rock, and the ledge at its foot: stained paving, a railing over the drop, six houses, brick walls, and the train line's pier.
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { streetShapes } from '../../look/street/look';
import { painted } from '../../look/things/make';
import type { Shapes } from '../../zone/city/shapes';
import { field, yardLamp } from '../station-road/along';
import { lampOver, shade } from '../station-road/road';
import { stair } from '../station-road/stair';
import { walls, wallSolids } from '../station-road/walls';
import { ARMS, BEHIND, EDGES, FLIGHTS, GROUND, HEAD, HEADPOST, LANDINGS, PAVE, PIER, PLAN, POSTS, ROAD, solids, TOP, WALL_TURN, WALLS, Y } from './plan';

/** the height at which ../station-road/walls.ts builds */ const THEIRS = 250.1, RAD = Math.PI / 180;
const CAST: Paint = { scan: 'concrete-stained', tint: [.72, .7, .66], wet: .8, grime: 1 }, FOOT: Paint = { scan: 'concrete-cast', tint: [.6, .58, .55], wet: .8, grime: 1 }, STONE: Paint = { scan: 'paving-granite', tint: [.66, .64, .62], wet: .8, grime: .8 };
const IRON = painted([.03, .07, .055], { wet: .6 }), RUST: Paint = { scan: 'metal-flaking', tint: [.8, .42, .28], wet: .7, grime: 1 };
/** a wall behind a landing: cast in boards, a drain down one side, a tide mark at its foot */
function behind(s: Shape): void {
  for (const { x, z, half, y0, y1 } of BEHIND) s.at([x, y0, z], WALL_TURN, () => {
    const high = y1 - y0; s.box([-half, 0, -.15], [half, high, .15], CAST, { skip: 'yYz' }); s.box([-half, .55, .15], [half, .85, .175], FOOT, { bevel: .01 });
    for (let h = 2.2; h < high - .4; h += 1.25) s.box([-half, h, .15], [half, h + .035, .162], FOOT); s.tube([[half - .45, .6, .22], [half - .45, high, .22]], .05, RUST, 7); for (let h = 1.4; h < high - .3; h += 1.7) s.box([half - .54, h, .15], [half - .36, h + .05, .28], IRON);
  });
}
/** the pier the train line stands on, up through the ledge: a stone foot, a column cast in rings, iron round it, and the ladder nobody climbs */
function pier(s: Shape): void {
  const { x, z, foot: f, leg: l, footTop, top } = PIER; s.at([x, 0, z], 0, () => {
    s.box([-f, Y - 2.3, -f], [f, footTop - .3, f], CAST, { skip: 'y', bevel: .04 }); s.box([-f - .06, footTop - .3, -f - .06], [f + .06, footTop, f + .06], FOOT, { bevel: .05 }); s.box([-l, footTop, -l], [l, top, l], CAST, { skip: 'yY', bevel: .09 });
    for (let i = 0, h = footTop + 2.4; h < top - .5; i++, h += 2.6) s.box([-l - .03, h, -l - .03], [l + .03, h + .16, l + .03], i === 2 ? RUST : FOOT, { bevel: .015 });
    for (const a of [-.25, .25]) s.tube([[-l - .16, footTop + 2.6, a], [-l - .16, top - .4, a]], .022, IRON, 5); for (let h = footTop + 2.8; h < top - .5; h += .42) s.tube([[-l - .16, h, -.25], [-l - .16, h, .25]], .014, IRON, 4);
  });
}
/** a lamp on an iron arm out of a wall that looks over the gorge */
const arm = (s: Shape, [x, y, z]: V3): void => { const t = WALL_TURN * RAD, at = (out: number, up: number): V3 => [x + Math.sin(t) * out, y + up, z + Math.cos(t) * out]; s.tube([at(-.05, .1), at(.45, .42), at(.85, .4), at(.95, .22)], .022, IRON, 6, true); shade(s, at(.95, -.08), 52, 10); };

export const shapes: Shapes = () => {
  const climb = new Shape(); stair(climb, FLIGHTS); behind(climb); for (const [x, y, z, top] of LANDINGS) lampOver(climb, [x, y, z], top); for (const at of ARMS) arm(climb, at);
  const { look, solids: more, lamps, prints } = streetShapes(PLAN, ({ walls: s }) => {
    EDGES.kerb(s); s.at([0, Y - THEIRS, 0], 0, () => walls(s, WALLS)); pier(s); for (const [x, z, turn] of POSTS) s.at([x, PAVE, z], turn, () => yardLamp(s)); s.at([HEADPOST[0], TOP, HEADPOST[1]], HEADPOST[2], () => yardLamp(s));
    // a step down from the road's terrace, in the gap of its railing
    s.at([ROAD.x, TOP, ROAD.z], ROAD.facing / RAD, () => { s.box([-ROAD.wide / 2 - .1, -.3, -.5], [ROAD.wide / 2 + .1, .1, .2], STONE, { bevel: .02 }); });
  });
  const floors = GROUND.flatMap((q) => field(look.wet, q.west, q.east, q.z0, q.z1, PAVE));
  // (counted round so that it faces up, as ../temple-stair/shapes.ts lays its paving)
  for (const q of HEAD) { const turns = q.reduce((n, [x, z], i) => { const [u, v] = q[(i + 1) % q.length]!; return n + x * v - u * z; }, 0), [a, b, c, d] = (turns > 0 ? [...q].reverse() : q).map(([x, z]): V3 => [x, TOP + .02, z]) as [V3, V3, V3, V3]; look.wet.quad(a, b, c, d, STONE, { normal: [0, 1, 0], uv: [a, b, c, d].map(([x, , z]) => [x, -z] as const) as never }); }
  look.shapes['the stair to Red Door'] = climb;
  return { look, prints, solids: more, lamps: [...lamps, ...climb.lamps], ground: { solids: [...floors, ...more.map((q) => ({ ...q, tone: 'wall' as const })), ...EDGES.solids(), ...wallSolids(WALLS).map((b) => ({ ...b, y: b.y + Y - THEIRS })), ...solids()] } };
};

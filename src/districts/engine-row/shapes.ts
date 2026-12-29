// Engine Row's shapes: all that is drawn and reckoned and stands still, so that a worker can do it (src/zone/city/shapes.ts). What turns is in moving.ts.
import type { Solid } from '../../core/place';
import { streetShapes } from '../../look/street/look';
import type { Shapes } from '../../zone/city/shapes';
import { lastStair } from '../last-stair/open';
import { ALLEYS, BARRELS, SAILS, byHand, paving } from './dressing';
import { guards } from './edge';
import { RAILS } from './engine';
import { FORGE, HARD } from './forge';
import { FIRE, ROOF, TABLE } from './head';
import { END, KEPT, STAND } from './keepers';
import { BARRELS_NORTH, HUT, JAR, POSTS, RACK, pavingNorth } from './north';
import { PLAN } from './plan';
import { deckSolids } from './six';
import { landingRails, stays } from './stays';
import { BACK, BRAKE, DECK, DRUM, FIVE, LIP, MOUTH, ROAD, SHELF, STAIR, STRING, TEA, by, type V2 } from './where';

export interface Flat { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }
const RAD = Math.PI / 180;
/** a wall from a to b, `high` m from `y` up */
const wall = (a: V2, b: V2, y: number, high: number, thick: number): Flat => ({ x: (a[0] + b[0]) / 2, y: y + high / 2, z: (a[1] + b[1]) / 2, hx: Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, hy: high / 2, hz: thick / 2, yaw: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) });
/** what of ours one bumps into or stands on. The houses, the shed and the engines' feet are the city's own */
export function solidsOf(): Flat[] {
  const out: Flat[] = stays(), at = (u: number, v: number): V2 => { const p = by(FIVE, u, v); return [p[0], p[2]]; };
  out.push(wall(...STRING, ROAD, 1.1, .1));
  for (const line of LIP) line.slice(1).forEach((b, i) => out.push(wall(line[i]!, b, ROAD, 1.1, .1)));
  for (const line of BACK) line.slice(1).forEach((b, i) => out.push(wall(line[i]!, b, SHELF, 1.3, .36)));
  out.push(wall([MOUTH.x, MOUTH.north], [MOUTH.x, MOUTH.south], ROAD, MOUTH.high, .1));
  // the north: the stair's gate, the hut, the posts and the rack of the students, and what stands before the grease shed
  if (!lastStair()) out.push(wall([STAIR.x, STAIR.north], [STAIR.x, STAIR.south], ROAD, STAIR.high, .12));
  out.push({ x: HUT.x, y: ROAD + 1.4, z: HUT.z, hx: HUT.half, hy: 1.4, hz: HUT.deep, yaw: HUT.turn * RAD }, { x: RACK.x, y: ROAD + .58, z: RACK.z, hx: .88, hy: .58, hz: .22, yaw: 0 }, { x: JAR.x, y: ROAD + .3, z: JAR.z, hx: .27, hy: .3, hz: .27, yaw: 0 }, { x: -229.9, y: ROAD + .25, z: -192.8, hx: .9, hy: .25, hz: .3, yaw: 0 });
  // the fire, the table under the engine, and the roof beyond the rail
  out.push({ x: FIRE.x, y: SHELF + .4, z: FIRE.z, hx: .24, hy: .4, hz: .24, yaw: 0 }, { x: TABLE.x, y: SHELF + .37, z: TABLE.z, hx: .5, hy: .37, hz: .5, yaw: 28 * RAD }, { x: (ROOF.x0 + ROOF.x1) / 2, y: ROOF.y - .1, z: (ROOF.z0 + ROOF.z1) / 2, hx: (ROOF.x1 - ROOF.x0) / 2, hy: .12, hz: (ROOF.z1 - ROOF.z0) / 2, yaw: 0 });
  out.push({ x: TEA.x, y: SHELF + .38, z: TEA.z, hx: .7, hy: .38, hz: .3, yaw: TEA.turn * RAD });
  for (const [x, z] of POSTS) out.push({ x, y: ROAD + .86, z, hx: .16, hy: .86, hz: .16, yaw: 0 }); for (const [x, z] of BARRELS_NORTH) out.push({ x, y: ROAD + .45, z, hx: .28, hy: .45, hz: .28, yaw: 0 });
  for (const a of ALLEYS) out.push(wall([a.x, a.z - a.half], [a.x, a.z + a.half], SHELF, 3.5, .3));
  /* (the bolted gate is solid until the story has ended: look.ts) */ out.push({ x: BRAKE.x, y: ROAD + .4, z: BRAKE.z, hx: .3, hy: .4, hz: .25, yaw: 0 });
  for (const [x, z] of BARRELS) out.push({ x, y: ROAD + .45, z, hx: .28, hy: .45, hz: .28, yaw: 0 }); for (const [x, z] of SAILS) out.push({ x, y: ROAD + 1, z, hx: .2, hy: 1, hz: 1, yaw: 0 });
  for (const z of [-156, -150.4, -136.4]) out.push({ x: -224, y: ROAD + .5, z, hx: .4, hy: .5, hz: 1.15, yaw: 0 });
  out.push({ x: DRUM.x, y: ROAD + .45, z: DRUM.z, hx: .28, hy: .45, hz: .28, yaw: 0 });
  out.push({ x: END.x, y: ROAD + END.high / 2, z: END.z, hx: END.half, hy: END.high / 2, hz: END.deep, yaw: 0 });
  for (const q of HARD) out.push({ x: FORGE.x + q.x, y: ROAD + q.high / 2, z: FORGE.z + q.z, hx: q.hx, hy: q.high / 2, hz: q.hz, yaw: 0 });
  for (const { x, z, turn, solid: q } of KEPT) if (q) out.push({ x, y: ROAD + q[1], z, hx: q[0], hy: q[1], hz: q[2], yaw: turn * RAD });
  const m = at((DECK.u0 + DECK.u1) / 2, (DECK.v0 + DECK.v1) / 2); out.push({ x: m[0], y: DECK.y - .1, z: m[1], hx: (DECK.u1 - DECK.u0) / 2, hy: .1, hz: (DECK.v1 - DECK.v0) / 2, yaw: FIVE.turn * RAD });
  for (const [a, b] of RAILS) out.push(wall(at(...a), at(...b), DECK.y, 1.1, .08)); return out;
}
const solid = ({ yaw, ...b }: Flat): Solid => ({ tone: 'wall', ...b, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } });
export const shapes: Shapes = () => {
  const { look, lamps, prints, solids } = streetShapes(PLAN, byHand), own = solidsOf(); paving(look.wet); pavingNorth(look.wet);
  // (the kit's shop lamps are made for a narrow street: under this open sky they burn the walls white)
  for (const l of lamps) if (l.kind !== 'lamp') l.power *= .25;
  // (and the dead shop's own cold ones, a hand's breadth over the tea stand's awning, only glow: the stand has two lanterns)
  for (const l of lamps) if (Math.abs(l.at[0] - STAND.x) < 1.6 && Math.abs(l.at[2] - STAND.z) < 1.8 && l.at[1] > ROAD + 2.4) { l.power *= .08; l.colour = [1, .46, .1]; }
  return { look, lamps, prints, solids: [...solids, ...own.filter((q) => q.hy > .5 && q.hx * q.hz > .2)], ground: { solids: [...own.map(solid), ...landingRails(), ...guards(), ...deckSolids()] } };
};

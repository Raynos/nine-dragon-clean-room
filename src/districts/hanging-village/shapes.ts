// The Hanging Village's shapes: all that is drawn and reckoned, without a picture, so that a worker can do it while he is still elsewhere
// (src/zone/city/shapes.ts). What people use there, what swings in the wind and the zone are in look.ts.
import type { Solid } from '../../core/place';
import { Block } from '../../look/kit/block';
import { Shape } from '../../look/parts/shape';
import type { Shapes } from '../../zone/city/shapes';
import { YARD, across, sheds, yardFloor, yards } from './across';
import { boards, hangingWalk } from './below';
import { deck, deckSolids } from './deck';
import { galleryRail, house, roofLid } from './houses';
import { washing } from './linen';
import { growth, handline, rock, rockSolids } from './rock';
import { SECOND, STAIR, secondRow, slotRails, terraceRails } from './second';
import { upper, upperSolids } from './upper';
import { kitchen, mender, stallLids, stallSolids } from './stall';
import { dropEdges, flightRails, greatRope, landingRails, path, plankRails, planks, ropeWork, stair, ties } from './way';
import { FLIGHTS, HOUSES, LANDINGS, LOW, ROPES, TURNS, ropeAt } from './where';

/** the ropes hang a step before the rail, and nobody jumps through them */
export const solids = (): Solid[] => ROPES.flatMap((_, i) => [0, 1, 2, 3].map((k): Solid => { const y = LOW + 3 + k * 6, [x, , z] = ropeAt(i, y); return { x, y, z, hx: .26, hy: 3, hz: .26, tone: 'wall' }; }));
/** meshes of their own, so that what lies behind him or over his head is not drawn. `far`: the houses across the gap, made for no nearer than 9 m */
export const shapes: Shapes = () => {
  const ropes = new Shape(), low = new Shape(), high = new Shape(), second = new Shape(), way = new Shape(), over = new Shape(), b = new Block({ plain: true, ground: YARD });
  // (the yards are seen from a step away: whole crates, not the thin ones of the far side, but leaves and cloth in the same meshes)
  const near = Object.assign(new Block({ ground: YARD }), { leaves: b.leaves, washing: b.washing, awnings: b.awnings, goods: b.goods }), yard = near.walls, rooms = across(b); yards(near, yard);
  for (const h of HOUSES) house(h.row ? high : low, h, h.row === 0);
  for (const h of SECOND) house(second, h, h.row < 3); secondRow(second); stair(second, STAIR); deck(over); upper(over);
  path(way); kitchen(high); mender(high); handline(low); planks(way); stair(way); ropeWork(low); hangingWalk(low); ties(high); ROPES.forEach((_, i) => greatRope(ropes, i, 354));
  const cloth = washing(high, b.washing), green = growth(b.leaves);
  return { look: { shapes: { 'village-ropes': ropes, 'village-low': low, 'village-high': high, 'village-second': second, 'village-way': way, 'village-deck': over, 'village-across': b.walls, 'village-yards': yard }, rock: rock(324, 366, -172, -88), cloth, green, awnings: b.awnings, goods: b.goods, lens: [...HOUSES.map(roofLid), ...SECOND.map(roofLid), ...stallLids()] },
    lamps: [...low.lamps, ...high.lamps, ...second.lamps, ...way.lamps, ...over.lamps, ...yard.lamps, ...b.walls.lamps], solids: [], ground: { solids: [...solids(), ...rockSolids(), ...landingRails({ landings: LANDINGS }), ...landingRails(STAIR), ...flightRails({ flights: FLIGHTS, turns: TURNS }, 1), ...flightRails(STAIR), ...HOUSES.map(galleryRail), ...SECOND.map(galleryRail), ...terraceRails(), ...slotRails(), ...deckSolids(), ...upperSolids(), ...plankRails(), ...dropEdges(STAIR), ...boards(), ...yardFloor(), ...sheds(), ...rooms, ...stallSolids()] }, prints: [] };
};

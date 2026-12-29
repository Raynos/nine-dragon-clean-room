import { court, cross, named, type Bay } from '../../zone/rooms/street/courts';
import { FLOOR, FRONT, FROM, EDGE, SPOOLS } from '../hum-street/where';

export const area = 'winding-rooms';
export const loft: Bay = {
  area, owner: 'hum-street', wing: 'line', at: [61.6, FLOOR + .04, -139.8], turn: 90,
  length: 21.4, depth: 6, walk: 2.78, rows: ['rfrr', 'frrf', 'rfrf', 'rrfr'], ports: [],
};
export const wings = [loft];
export const bridges = SPOOLS.map(({ centre, width, level }) =>
  cross(loft, level, loft.at[2] - (FROM + centre), width, FRONT - EDGE + .06 - loft.at[0], loft.owner, 1.45));
export const rooms = named(loft, [
  'battery bellows pickup wire', 'regulator shellac plug relay', 'rotor flywheel coil contact', 'glass ribbon dial signal',
]);
export const street = court(wings, bridges, rooms, 6, 'Hum Street', [4, 6], {});
export const { card, work } = street;

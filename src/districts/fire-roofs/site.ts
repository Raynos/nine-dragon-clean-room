// The upper machine hall has two sweeping rams and four traversing
// passenger plates. Those aisles must stay empty even between runs.
// The annex faces the wind instruments, with its old door and save ids.
import { block, type Lot } from '../../zone/rooms/street/block';
import { annex, area } from '../wind-shed/site';

const lots: Lot[] = annex.map(q => [q.id.slice(area.length + 1), q.purpose === 'trade' ? 'hardware' : q.purpose,
  q.purpose === 'route' ? 'court' : 'rim', area, [...q.foot, q.turn], q.wide, q.deep]);
export const street = block('fire-roofs', 'engine-row', 23, 'Engine Row', [19, 20], [
  ...lots,
  ['hot-bread', 'grocer', 'rim', 'last-stair', [-218.492, 438.889, -162, -90], 3.2, 3.1],
]);
export const { card, rooms, work } = street;

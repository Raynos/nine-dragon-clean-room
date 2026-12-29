import { court, cross, named, type Bay } from '../../zone/rooms/street/courts';
import { WIND } from '../engine-row/wind-gap';

export const area = 'wind-shed', owner = 'engine-row';
export const shed: Bay = {
  area, owner, wing: 'vanes', at: [-208, 450.05, -209.6], turn: -90, length: 26.7, depth: 5.84, walk: 2.72,
  rows: ['rftrss', 'rfshrs', 'rtshsr'], ports: [],
};
export const wings = [shed];
export const bridges = WIND.map(({ z, level, half, start, end }) =>
  cross(shed, level, z - shed.at[2], half * 2, [shed.at[0] - start[0], shed.at[0] - end[0]], owner, level ? 1.25 : .82));
// The engine hands moved out of the live machine hall. Their actions,
// people, old room ids and save history remain on Fire Roofs.
const slots = named(shed, [
  'workmen bellow graphite clinker bias yoke', 'ashes winding sails gust stoke stator', 'smudge porridge cords whistle bearing windline',
]);
const here = new Set(['bias', 'yoke', 'sails', 'stator', 'porridge', 'cords', 'bearing', 'windline'].map(id => area + '-' + id));
export const annex = slots.filter(q => !here.has(q.id));
export const rooms = slots.filter(q => here.has(q.id));
export const street = court(wings, bridges, rooms, 23, 'Engine Row', [19, 20], { porridge: 'noodles' });
export const { card, work } = street;

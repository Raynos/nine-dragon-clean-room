import { court, cross, link, named, on, type Bay } from '../../zone/rooms/street/courts';
import { MAIL } from '../radio-lane/mail';

export const area = 'letter-quay', owner = 'dragon-gate';
const floor = 250.14;
export const despatch: Bay = {
  area, owner, wing: 'despatch', at: [53, floor, 202.6], turn: -90, length: 17.5, depth: 5.75, walk: 2.76,
  rows: ['rhts', 'rrtt', 'rhss', 'trrh'], ports: [],
};
export const landing: Bay = {
  area, owner, wing: 'landing', at: [72.45, floor, 216.35], turn: 90, length: 26.9, depth: 5.75, walk: 2.76,
  rows: ['rtthsr', 'rtsrts'], ports: [],
};
export const wings = [despatch, landing];
// The return at the sea end crosses the long span, clear of both
// sorting bridges. The quay mouths open onto Radio Lane's terrace.
const ramp = (index: number) => {
  const { z, width, level } = MAIL[index]!;
  return cross(despatch, level, z - despatch.at[2], width, despatch.at[0] - 43, 'radio-lane');
};
const { z, width } = MAIL[2]!, middle = z - landing.at[2];
const back = { ...landing, ports: [], turn: -90, walk: landing.walk + landing.depth };
landing.ports.push({ side: 'rear', level: 0, centre: -middle, width });
const sea = cross(back, 0, middle, width, landing.at[0] - 43, 'radio-lane');
sea.arrival = on(landing, -middle, .05, -landing.depth - landing.walk / 2);
export const bridges = [ramp(0), ramp(1), sea,
  link(despatch, landing, 200.41, 0, 2.68), link(despatch, landing, 210.18, 1, 2.82)];
export const rooms = [
  ...named(despatch, ['pigeon auntie seal envelope', 'marble wires tea cutters', 'keys mother buttons ribbon', 'ink post slot father']),
  ...named(landing, ['boots stamps prints lantern lost red', 'fold window thread ticket supper page']),
];
export const street = court(wings, bridges, rooms, 1, 'Dragon Gate Square', [1, 3], {
  seal: 'hardware', tea: 'teahouse', cutters: 'tailor', ink: 'grocer', stamps: 'repair', prints: 'cakes', window: 'herbs', supper: 'noodles',
});
export const { card, work } = street;

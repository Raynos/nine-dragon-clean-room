// What the open rooms throw out on the paving, for whoever bakes the city's light: one lamp a room, as big as its opening. The same form as the lamps of the fronts (fronts/lamps.ts).
// Nothing is lit here. Room and paving have the room's own lamps close by; this is for the field that is still there from afar and on people.
import type { FrontLamp } from '../../../fronts/lamps';
import type { Made } from './room';

export interface Lies { made: Made; /** the middle of its threshold, in the city's metres */ foot: readonly [number, number, number]; /** degrees */ turn: number }
export const streetLight = (rooms: readonly Lies[]): FrontLamp[] => rooms.map(({ made, foot: [x, y, z], turn }) => {
  const { hole, id } = made.line, a = turn * Math.PI / 180, out = [Math.sin(a), 0, Math.cos(a)] as const, own = made.lamps.reduce((q, l) => l.power > q.power ? l : q);
  return { id: `room ${id}`, is: 'shop', at: [x - out[0] * 0.6, y + hole.high - 0.3, z - out[2] * 0.6], colour: [...own.colour] as FrontLamp['colour'], power: own.power, reach: 6.5, out: [...out], side: 'both', wide: hole.wide, high: hole.high, floor: true };
});

// The rooms of the Drowned Market one can go into (src/zone/rooms/kinds.ts): five homes on ring 1 with a door where the others have a shutter. The water has come up to here too, out of the
// Drum's old pipes: it stands on every floor (wet.ts), and whatever one of them hides lies under it.
import type { RoomCard } from '../../zone/rooms/card';
import { roomsOf, type Line } from '../../zone/rooms/kinds';
import { flood, leak, planks } from './wet';
import { HOMES, RING, facing, round, toCity } from './where';

/** the door in the wall of that home (its number in HOMES; ENTERED has it too): a little left of the middle, for its leaf opens to the right */
function door(i: number): Line['door'] {
  const deg = HOMES[i]![0], [hx, hz] = round(deg, RING.front - .02), p = toCity(hx, RING.y, hz), out = facing(deg + 180), aside = -.2; return { at: [p.x + Math.cos(out) * aside, p.y, p.z - Math.sin(out) * aside], out };
}
/** its floor under water, boards from the door to the middle, a pipe that drips. `line`: how high it once stood there; `corner`: which side of the door the pipe is on */
function drowned(c: RoomCard, line: number, corner: -1 | 1): RoomCard {
  const [w, d, h] = c.size;
  return { ...c, hum: { id: 'step_wet', every: 6 }, pieces: [...c.pieces.filter((p) => !(typeof p.it !== 'string' && p.it.name === 'rug')), { it: flood(w, d, line), at: [0, 0], thin: true }, { it: planks(1.25), at: [0, d / 2 - .85], thin: true }, { it: leak(h), at: [corner * (w / 2 - .2), d / 2 - .2], turn: 180, thin: true }],
    does: c.does.map((q) => (q.id === 'find' ? { ...q, word: 'Reach under the water' } : q)) };
}
const EEL = [.02, .34, .4] as const, CORAL = [.56, .2, .13] as const, KELP = [.3, .4, .03] as const, PEARL = [.4, .43, .42] as const, SQUID = [.34, .16, .42] as const;
const LAMP = [1, .68, .36] as const, TURQUOISE = [.5, .95, .9] as const, AMBER = [1, .58, .24] as const, MILK = [.88, .95, 1] as const;
const LINES: readonly (Line & { line: number; corner: -1 | 1 })[] = [
  { shut: true, kind: 'store', id: 'the-one-that-floats', name: 'The one that floats', only: 'She tests her weights by dropping them into the water on her floor. An honest one sinks.', door: door(20), who: 'Heavy Kwan', voice: 'shop', game: 'weighs', says: ['“Left the wet eel, right the dry money. Hold it still, if it lets you.”', '“I weigh wet and pay dry. Nobody has complained in writing.”'], cloth: EEL, light: LAMP, taste: 'trade', finish: 2, find: 'On the floor, under a hand of water: the change nobody bent down for.', line: .42, corner: 1 },
  { shut: true, kind: 'clinic', id: 'which-ear', name: 'Which ear?', only: 'Everybody who is mended here has been too deep. She asks each question twice, and writes the answer on a slate.', door: door(21), who: 'Sister Yim', voice: 'bun', game: 'drawers', says: ['“WHICH EAR? No. The other thing you call an ear.”', '“The drops are in a drawer. The dry ones are the upper drawers.”'], cloth: PEARL, light: MILK, mirror: true, find: 'Under the bed, under the water: a diver’s fee, in a jar with a good lid.', line: .3, corner: -1 },
  { shut: true, kind: 'den', id: 'paper-swells', name: 'Paper swells', only: 'They used to play cards here. Cards swell, so now it is tiles, and whoever drops one has to dive.', door: door(24), who: 'Drip Fung', voice: 'tiles', game: 'marked', says: ['“One tile has been under water longer than the rest. Look at its edge.”', '“You can put your feet up. Everybody does, look down.”'], cloth: SQUID, light: AMBER, find: 'A tile stands on its edge down there, and under it what somebody meant to fetch.', line: .55, corner: 1 },
  { shut: true, kind: 'noodles', id: 'no-spills', name: 'Nobody sees a spill', only: 'Guests sit with their trousers rolled up. Here, and nowhere else in the city, one may spill.', door: door(0), who: 'Auntie Mok', voice: 'granny', says: ['“Eel. This morning he still lived under your stool.”', '“If you spill it, say it was here before.”'], cloth: CORAL, light: AMBER, taste: 'old', finish: 1, find: 'A bowl has sunk by the wall. There are coins in it: somebody paid, and never told her.', line: .36, corner: -1 },
  { shut: true, kind: 'radio', id: 'one-end-in-the-water', name: 'One end in the water', only: 'He hangs a wire down through the floor into the hall. On a quiet evening one hears the pole of the boat on it.', door: door(2), who: 'Old Sou', voice: 'porter', says: ['“That is the boat. That is a pier. That, I would rather not know.”', '“Dry sets hear the city. Wet ones hear what is under it.”'], cloth: KELP, light: TURQUOISE, taste: 'trade', finish: 2, mirror: true, find: 'Where the wire goes down there is a loose tile, and a tin under it that rattles.', line: .48, corner: 1 },
];
export const indoors: readonly RoomCard[] = LINES.map(({ line, corner, ...l }) => drowned(roomsOf([l])[0]!, line, corner));

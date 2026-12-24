// The rooms of Coffin Row one can go into (src/zone/rooms/kinds.ts), where nobody else has a wall to put a door in: a boat hung up before the lower road, and a booth between two racks on the upper one (kept.ts).
import { roomsOf } from '../../zone/rooms/kinds';
import { doorOf } from './kept';

export const indoors = roomsOf([
  { shut: true, kind: 'flat', id: 'high-and-dry', name: 'High and dry', only: 'She had her boat hauled up here for one winter, eleven years ago, and it’s the only bed on the row one can turn over in.', door: doorOf('boat'), up: 3.3, who: 'Skipper Yau', voice: 'bun', says: ['“It rocks when somebody gets in. Down there I never noticed.”', '“They all ask about the ropes. I’ve stopped looking at them.”'], cloth: [.08, .3, .36], light: [1, .72, .4], taste: 'trade', finish: 0, find: 'Behind the picture a ferry ticket for the way back down, never used, and coins with it.' },
  { shut: true, kind: 'store', id: 'too-big-for-a-bed', name: 'Too big for a bed', only: 'Whatever doesn’t fit into a bed lies here: nine hundred people’s winter coats, two bicycles and a cello.', door: doorOf('booth'), up: 4.5, who: 'Ticket Wing', voice: 'shop', game: 'falses', says: ['“No ticket, no trunk. I know it’s yours. No ticket, no trunk.”', '“The cello’s been paid for till summer. Nobody has ever played it.”'], cloth: [.42, .24, .3], light: [1, .8, .5], taste: 'trade', finish: 1, find: 'In the cello’s case are a pair of slippers and coins, wrapped in a tune.' },
]);

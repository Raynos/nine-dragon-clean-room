// The rooms of the Kite Roofs' first street one can go into (src/zone/rooms/kinds.ts): in the houses along it, each through the house door beside its workshop. The toll stair is the gang's
// (zone.ts), so the house next to it has none.
import { roomsOf, type Line } from '../../zone/rooms/kinds';
import { STREET, houseOf } from './where';

/** 1.75 m from the house's southern corner, so that its open leaf ends before the corner and hides the painted house door (shapes.ts, `walls`), and the room's middle under that of the house */
const inHouse = (id: string): Pick<Line, 'door' | 'aside'> => { const h = houseOf(id); return { door: { at: [h.x - h.hx - .02, STREET, h.z + h.hz - 1.75], out: -Math.PI / 2 }, aside: 1.75 - h.hz }; };
const SKY = [.03, .3, .44] as const, SILK = [.42, .05, .05] as const, STRAW = [.42, .35, .03] as const, NOON = [1, .8, .52] as const, LAMP = [1, .62, .3] as const;

export const indoors = roomsOf([
  { kind: 'clinic', id: 'cut-by-string', name: 'Cut by string', only: 'Every patient has the same wound: a thin line across the fingers, from a string with glass on it.', ...inHouse('w1'), who: 'Doctor Yam', voice: 'bun', says: ['“Glass string. You held on. They all hold on.”', '“Ten days without a kite. Nobody has ever made it to four.”'], cloth: SKY, light: NOON, taste: 'old', finish: 1, find: 'A reel of red string in the bandage box, and coins wound into it.' },
  { kind: 'den', id: 'next-gust', name: 'The next gust', only: 'They bet on the wind, and throw dice only while there is none.', ...inHouse('w2'), up: 3, size: [4.2, 3.1, 2.45], who: 'Windy Bing', voice: 'tiles', says: ['“From the west, before the kettle boils. Who is against it?”', '“The dice are for when it is calm. It is never calm for long.”'], cloth: STRAW, light: LAMP, taste: 'trade', finish: 1, find: 'A weathercock with a hollow foot. It rattles.' },
  { kind: 'pigeons', id: 'after-dark', name: 'After dark', only: 'His pigeons fly only at night, when there is no string left in the sky to cut them.', ...inHouse('w5'), up: 3, who: 'Old Sook', voice: 'tiles', says: ['“By day the sky belongs to the kites. Mine have learned to wait.”', '“That one lost two toes to a string. She is the fastest now.”'], cloth: SILK, light: LAMP, taste: 'trade', finish: 1, find: 'Under the nest straw: rings from pigeons that belong to somebody else, and coins.' },
]);

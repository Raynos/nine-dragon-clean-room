import type { KindId } from '../../zone/rooms/open/kinds';
import type { BuiltRoom } from '../../zone/rooms/open/sites';
import { streetRooms, type Life } from '../../zone/rooms/street/rooms';
import type { StreetSite } from '../../zone/rooms/street/plan';
import { area, rooms } from './site';

// The tower pays for pressed linen, new cuffs and a shave on the west side.
// The offcuts from a supper go down the hatch on the east. These are staff
// rooms. Nothing for sale on Tower Road.
const meals: KindId[] = ['noodles', 'cakes', 'roast', 'teahouse', 'fish', 'grocer', 'herbs', 'mahjong'];
const cloth: KindId[] = ['tailor', 'repair', 'shrine', 'grocer', 'hardware', 'teahouse', 'barber', 'herbs'];
export const apron: Omit<Life, 'trade'> = { trim: [.38, .097, .048], cloth: [.81, .64, .38], warm: [1, .62, .325] };
export const linen: Omit<Life, 'trade'> = { trim: [.062, .264, .25], cloth: [.69, .79, .72], warm: [.8, .92, .84] };

let built: BuiltRoom[] | undefined;
export function houses(): BuiltRoom[] {
  if (built) return built;
  let kitchen = 0, press = 0;
  const life = (q: StreetSite): Life => {
    const food = q.id.startsWith(area + '-kitchens-');
    const trade = q.purpose !== 'trade' ? 'home' : food ? meals[kitchen++] : cloth[press++];
    if (!trade) throw new Error('Unassigned service hatch at ' + q.id);
    return { ...food ? apron : linen, trade };
  };
  built = streetRooms(area, rooms, life);
  return built;
}

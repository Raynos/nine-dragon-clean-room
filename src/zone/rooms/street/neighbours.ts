import type { Ground } from '../../grounds';
import type { People } from '../../people';
import type { Hands } from '../hands';
import type { BuiltRoom } from '../open/sites';
import { bath, crickets, drawers, knocks, pours, shadows, throws, weighs } from '../things-to-do';
import { activities, type Delivery, type StreetTask } from './actions';
import type { StreetBlock } from './block';

const hands: Record<Delivery, Hands> = {
  tea: pours, cake: knocks, scales: weighs, drawers, paper: shadows, song: crickets, dice: throws, plate: bath,
};
// Keys are the short local names on the card. Receipts are saved under
// the full area and room id, never under an index in this address book.
type Neighbours = Readonly<Record<string, readonly [
  use: 'home' | 'trade' | Delivery, name: string, word: string, first: string, second: string,
]>>;
export function neighbours(b: StreetBlock, rooms: BuiltRoom[], lives: Neighbours): Ground {
  const { id, name, spots } = b.card;
  const book: Record<string, StreetTask> = {};
  for (const [door, [purpose, who, word, first, second]] of Object.entries(lives)) {
    const words = { name: who, word, lines: [first, second] as const };
    book[id + '-' + door] = purpose === 'home' || purpose === 'trade' ? { ...words, purpose }
      : { ...words, purpose: 'secret', item: purpose, what: hands[purpose] };
  }
  const people: People = { stands: rooms.flatMap(q => q.people), rounds: [] };
  return { id, name, spots, fixed: true, levels: b.levels, people, inside: activities(rooms, book),
    camps: [], jobs: [], rares: [] };
}

import { CACHES, type CacheId } from './finds';

// What survived on the claim slips. Each address is a hint for the player
// holding the OTHER tag. Reading either end first has to make sense.
type Slip = { location: string; note: string; hint: string };
export const SLIPS: Record<CacheId, Slip> = {
  'square-bell-tin': {
    location: 'Temple roof',
    note: 'A list of divers, each with a time beside their name. The last row has two names and just one time. Both came up at 5.14.',
    hint: 'Climb above Clock Yard. Look for the low roof of the temple, six metres above the Square.',
  },
  'square-parts': {
    location: 'Underdeck',
    note: 'A brass coupling stamped for one air line. Someone cut a second inlet by hand. Two thin hoses run from it, each with a different name.',
    hint: 'Go down to the Underdeck. Search the east end, eight metres below the Square.',
  },
  'coach-lamp': {
    location: 'Tower Yard',
    note: 'The stations on the back of the tag are in a child’s hand. After the last stop the line continues all the way to the moon.',
    hint: 'Get on top of the old carriage in Tower Yard. Look along the roof near the dispatch switch.',
  },
  'shed-handle': {
    location: 'Car Shed',
    note: 'A mechanic’s order for a second brake, half size. In the box for the driver’s licence someone has written “age six and a half”.',
    hint: 'In the Car Shed, take the low grating instead of the bridge over the pit. Look in the northwest corner.',
  },
  'silk-cord': {
    location: 'Lantern Loft',
    note: 'Enough silk for twelve little tails. A round thumbprint in gold paint has dried over the price.',
    hint: 'Climb to the Lantern Loft in West Market. Check the high floor beside the racks.',
  },
  'carp-brass': {
    location: 'Goldfish Landing',
    note: 'Every sale went into the top drawer. The bottom one is full of folded paper fish. Each has two tiny holes punched through the tail.',
    hint: 'Go beneath the goldfish on Goldfish Landing. Follow the paving to the west wall.',
  },
  'herb-box': {
    location: 'Herbalists’ Court',
    note: 'The labels give doses for people and birds. One says to use a single drop on a scrap of bread. For a swallow, half.',
    hint: 'Look four metres above the floor of Herbalists’ Court. Walk the narrow wooden gallery along the west wall.',
  },
  'rain-catch': {
    location: 'Rain Drains',
    note: 'The string has caught a forked black feather. Inside the dry fold sits a crumb of bread, stained green in the middle.',
    hint: 'Head for the Rain Drains. Look on the tiles at the southeast end, below the pipe bridge.',
  },
  'shadow-film': {
    location: 'Over the Row',
    note: 'The patient’s name is scratched away. A small disc shows up over the heart. In pencil, the radiographer has traced a ferry token around it. An exact fit.',
    hint: 'Climb to Over the Row in the Ward. Look near the southwest corner, below the water tanks.',
  },
  'gate-wages': {
    location: 'Water Gate',
    note: 'A pay envelope for the last crossing. Of the thirty fares collected, twenty-nine went to the office. One is marked “returned to patient”.',
    hint: 'Follow the Water Gate bridge towards the Ward. Look on the east side near the far end.',
  },
  'draft-kit': {
    location: 'Gate bridge',
    note: 'A sweep drew a plan of the flue. At every bend there is a little kettle, each one drawn a bit bigger than the last.',
    hint: 'Leave the descending trunk for Gate bridge. Search the north end, a metre higher than Family Ledge.',
  },
  'family-ledge': {
    location: 'Family Ledge',
    note: 'A list of families is rolled inside the spout. Their contributions add up to the price of one long chimney brush.',
    hint: 'Cross to Family Ledge in the Vein. Search the paving below the bunks.',
  },
};

export type Found = typeof CACHES[number];

export function byDiscovery(flags: readonly string[]): Found[] {
  const index = new Map<string, Found>(CACHES.map(c => [c.id,c]));
  const found: Found[] = [];
  for (const key of flags) {
    const item = index.get(key);
    if (item) {
      found.unshift(item);
      index.delete(key);
    }
  }
  return found;
}

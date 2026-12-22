// On foot from one free place to the next, both ways: the night market's western passage leads out at the top of the stair street, beside the theatre,
// where nobody waits for him.
import { SPOTS } from '../../night/spots';
import type { Vec } from '../../core/hook';
import type { Part } from '../open';

interface Door { id: string; at: Vec; name: string; to: string; /** where he comes out there (Free.spot) */ spot?: string }
const DOORS: Readonly<Record<string, readonly Door[]>> = {
  'night-market': [{ id: 'to-stair-street', at: SPOTS.west.at, name: 'Stair street', to: 'stair-street', spot: 'red-door' }],
  'stair-street': [{ id: 'to-night-market', at: { x: -3.2, y: 0.05, z: 1.9 }, name: 'Night Market', to: 'night-market', spot: 'west' }],
};
export default {
  id: 'ways', places: Object.keys(DOORS),
  begin(o) {
    const doors = DOORS[o.place] ?? []; o.marks(doors.map(({ id, at, name }) => ({ id, kind: 'door' as const, at, name, rim: true })));
    o.offers(doors.map((d) => ({ id: d.id, at: d.at, reach: 1.8, word: `Go to ${d.name}`, press: () => o.goes(d.to, d.spot) })));
  },
} satisfies Part;

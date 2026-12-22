// On foot from one free place to the next. Where a place's ways out are and where they lead stands in its own Ground (`ways`), and the spots in both
// (`spots`): this walks over them and knows no place by name.
import type { Vec } from '../../core/hook';
import type { Part } from '../open';

export interface WayOut { id: string; /** where the door is: a spot of this place, or a point of it */ from: string | Vec; /** what stands over it, and on the button */ name: string; /** the place it leads to, and the spot where he comes out there (Free.spot) */ to: string; spot?: string }
export default {
  id: 'ways',
  begin(o) {
    const { ways = [], spots } = o.ground, doors = ways.flatMap((w) => { const at = typeof w.from === 'string' ? spots?.[w.from]?.at : w.from; if (!at) console.warn(`${o.place}: no spot for its way out ${w.id}`); return at ? [{ ...w, at }] : []; }); if (!doors.length) return;
    o.marks(doors.map(({ id, at, name }) => ({ id, kind: 'door' as const, at, name, rim: true })));
    o.offers(doors.map((d) => ({ id: d.id, at: d.at, reach: 1.5, word: `Go to ${d.name}`, press: () => o.goes(d.to, d.spot) })));
  },
} satisfies Part;

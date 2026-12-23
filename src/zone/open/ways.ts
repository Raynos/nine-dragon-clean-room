// On foot from one free place to the next. Where a place's ways out are and where they lead stands in its own Ground (`ways`), and the spots in both
// (`spots`): this walks over them and knows no place by name.
import type { Vec } from '../../core/hook';
import { CARDS, type Card } from '../city/district';
import type { Part } from '../open';
import { metAt } from '../reach';

export interface WayOut { id: string; /** where the door is: a spot of this place, or a point of it */ from: string | Vec; /** what stands over it, and on the button */ name: string; /** the people behind it keep this level (`fixed`): the button says at which he will meet them */ level?: number; /** the place it leads to, and the spot where he comes out there (Free.spot) */ to: string; spot?: string; /** it is there only once he has finished that mission */ after?: string;
  /** it leads to another spot of this same place, such as a stair up to a roof: he is set there in the dark, and nothing is opened anew */ within?: true }
/** Does it lead anywhere yet? A way to a spot '<district>/<name>' is there once that district's card says `open` */
export const leads = ({ spot }: Pick<WayOut, 'spot'>, cards: readonly Pick<Card, 'id' | 'open'>[] = CARDS): boolean => { const [id, name] = spot?.split('/') ?? []; return !name || !!cards.find((c) => c.id === id)?.open; };
export default {
  id: 'ways',
  begin(o) {
    const { ways = [], spots } = o.ground, told = (w: WayOut): boolean => !w.after || !!o.visit?.quests.done(w.after), doors = ways.filter((w) => leads(w) && told(w)).flatMap((w) => { const at = typeof w.from === 'string' ? spots?.[w.from]?.at : w.from; if (!at) console.warn(`${o.place}: no spot for its way out ${w.id}`); return at ? [{ ...w, at }] : []; }); if (!doors.length) return;
    const goes = ({ within, to, spot }: WayOut): void => { if (within && spot && o.covered) void o.covered(() => o.game.put?.(spot)).catch((e: unknown) => console.warn('the stair led nowhere:', e)); else o.goes(to, spot); };
    let his = -1; const signs = (): void => {
      if (his === o.haul.level) return; his = o.haul.level; const called = (d: WayOut): string => (d.level ? `${d.name}, level ${metAt(d.level, his)}` : d.name);
      o.marks(doors.map((d) => ({ id: d.id, kind: 'door' as const, at: d.at, name: called(d), rim: true })));
      o.offers(doors.map((d) => ({ id: d.id, at: d.at, reach: 1.5, word: `Go to ${called(d)}`, press: () => goes(d) })));
    };
    signs(); return { tick: signs };
  },
} satisfies Part;

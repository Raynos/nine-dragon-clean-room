// A move he has not learned yet, lent for as long as one beat lasts: Kang lies down only to whoever stands still with the blade in his way, and that is what Kang teaches him.
// It comes ON TOP of what he knows. (Whoever sets `fight.moves` only where nothing is set lends nothing in the city: there the school has always set it before. So nobody who came on foot could beat Kang.)
import type { Fight } from '../combat/fight';
import type { MoveLayer } from './layer';
import { Moves, type Knows } from './moves';

/** what whoever set these moves lets him do; a fence or the like round them is looked through */
const known = (layer: unknown): Knows | null => { for (let l = layer as { inner?: unknown; own?: unknown } | null | undefined; l; l = (l.inner ?? l.own) as typeof l) if (l instanceof Moves) return l.knows; return null; };
/** what lies under each that is lent now */ const under = new WeakMap<object, { was: MoveLayer | null }>();
/** He can do `id` from now on, beside all he knows. Gives back what takes it away again: to be called however the beat ends. What he has learned meanwhile stays learned */
export function lends(fight: Fight, id: string): () => void {
  if (known(fight.moves)?.does(id)) return () => {};
  const it: { was: MoveLayer | null } = { was: fight.moves }, mine = new Moves(fight, { does: (x) => x === id || !!known(it.was)?.does(x) }); under.set(mine, it); fight.moves = mine;
  return () => { if (fight.moves === mine) fight.moves = it.was; mine.end(); };
}
/** Sets what he knows for good, unless somebody has done it. Where the page opened in the middle of a beat something is lent already: then it goes under that. False: they were set before */
export function sets(fight: Fight, moves: () => Moves): boolean {
  const it = fight.moves && under.get(fight.moves); if (it ? it.was : fight.moves) return false; if (it) it.was = moves(); else fight.moves = moves(); return true;
}

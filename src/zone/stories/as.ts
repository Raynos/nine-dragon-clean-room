// The one game, as a part of a story sees it: a few things are its own (another set of named places, the rides of a line it has hung up, a frame that
// goes along with a car), and everything else is the game itself, also when it is written to. Nothing is copied.
import type { Game } from '../../../pages/one/types';

export function as<T extends object>(game: Game, own: T): Game {
  return new Proxy(game, {
    get(g, k) { const from = k in own ? own : g, v: unknown = Reflect.get(from, k, from); return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(from) : v; },
    set: (g, k, v) => { const to = k in own ? own : g; return Reflect.set(to, k, v, to); }, has: (g, k) => k in own || k in g,
  });
}

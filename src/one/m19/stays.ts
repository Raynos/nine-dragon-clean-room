// Who is made once for a place, and goes again when he has no part any more: a hidden body still stands in everything three goes through.
import type { Extra, Game } from '../../../pages/one/types';

export interface Stays<T> { /** them, made when they are first asked for */ (game: Game): T; /** they go, if they were there. Whoever asks for them again gets them made anew */ goes(game: Game): void; /** they are there */ has(game: Game): boolean }
export function stays<T extends { stop(): void }>(make: (game: Game) => T): Stays<T> {
  const all = new WeakMap<Game, T>();
  return Object.assign((game: Game): T => { let t = all.get(game); if (!t) all.set(game, (t = make(game))); return t; }, {
    has: (game: Game): boolean => all.has(game),
    goes(game: Game): void { const t = all.get(game); if (!t) return; all.delete(game); game.extras.delete(t as unknown as Extra); t.stop(); },
  });
}

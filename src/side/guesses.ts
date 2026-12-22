// The numbers of each kind of game, out of the data: [value, what it is]. A tester turns them there (story/games.json, "guesses").
import data from '../../story/games.json';

type All = typeof data.guesses.kinds;
export function guess<K extends keyof All>(kind: K): { readonly [N in keyof All[K]]: number } {
  return Object.fromEntries(Object.entries(data.guesses.kinds[kind]).map(([k, v]) => [k, (v as [number, string])[0]])) as { [N in keyof All[K]]: number };
}

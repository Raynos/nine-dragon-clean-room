// What the street says before a mission. Most missions begin in a street and have it said there (Mission.streets). For one that begins
// elsewhere, on a ledge or in a train, nobody would be there to say it: so the people of the open city do, from when the mission
// before it is done until it is done itself. Which ones those are stands in story/news.json, `before`.
import { before } from '../../story/news.json';

const nth = (id: string): number => Number(id.slice(1));
/** The scene whose turn it is, by its full name, or null. `here`: the missions that can be played. The one before a mission is the last one there is, so a gap in the row stops nothing */
export function turnOf(done: (mission: string) => boolean, here: readonly string[], list: readonly string[] = Object.keys(before)): string | null {
  const id = list.find((m) => here.includes(m) && !done(m) && here.some((x) => nth(x) < nth(m)) && done(here.filter((x) => nth(x) < nth(m)).reduce((a, b) => (nth(b) > nth(a) ? b : a))));
  return id ? `${id}/street-before` : null;
}

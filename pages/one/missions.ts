// The missions this page can play. Nobody has to write his in here: it is found by where its file is (types.ts, Mission).
import type { Mission } from './types';

const files: Record<string, () => Promise<unknown>> = { m1: () => import('./m1') };
for (const [path, get] of Object.entries(import.meta.glob(['../../src/one/m*-play.ts', '../../src/one/m*/index.ts']))) files[/\/(m\d+)(-play|\/index)\.ts$/.exec(path)![1]] = get;
const nth = (id: string): number => Number(id.slice(1));
export const HERE: readonly string[] = Object.keys(files).sort((a, b) => nth(a) - nth(b));
/** the missions the end of the one before leads into: those that have been played on this page from start to end. The others are there with ?m=N */
export const SEEN: readonly string[] = ['m1', 'm2', 'm3', 'm4'];
/** those whose look is finished too. Over every other one stands "Rough version. Not finished." */
export const FINISHED: readonly string[] = ['m1'];
/** as the story calls them. index.html has them once more: it shows the name before any script is there */
export const TITLES: Readonly<Record<string, string>> = { m1: 'One Hand', m2: 'The Rent', m3: 'The Door', m4: 'The Show', m5: 'Nine O’Clock', m6: 'One More Cut' };
/** whose place is his to walk once it is over (Mission.free), and what that is called */
export const FREE: Readonly<Record<string, string>> = { m3: 'Stair street' };
/** the one after it; null: there is none yet */
export const after = (id: string): string | null => HERE.find((x) => nth(x) === nth(id) + 1 && SEEN.includes(x)) ?? null;
export async function missionOf(id: string): Promise<Mission> {
  if (!files[id]) throw new Error(`there is no mission ${id} here yet: ${HERE.join(', ')}`);
  const { mission } = (await files[id]()) as { mission?: Mission }; if (mission?.id !== id) throw new Error(`the file of ${id} does not export its mission`); return mission;
}

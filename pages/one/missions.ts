// The missions this page can play. Nobody has to write his in here: it is found by where its file is (types.ts, Mission).
import type { Mission } from './types';

const files: Record<string, () => Promise<unknown>> = { m1: () => import('./m1') };
for (const [path, get] of Object.entries(import.meta.glob(['../../src/one/m*-play.ts', '../../src/one/m*/index.ts']))) files[/\/(m\d+)(-play|\/index)\.ts$/.exec(path)![1]] = get;
const nth = (id: string): number => Number(id.slice(1));
export const HERE: readonly string[] = Object.keys(files).sort((a, b) => nth(a) - nth(b));
/** the one after it; null: there is none yet */
export const after = (id: string): string | null => HERE.find((x) => nth(x) === nth(id) + 1) ?? null;
export async function missionOf(id: string): Promise<Mission> {
  if (!files[id]) throw new Error(`there is no mission ${id} here yet: ${HERE.join(', ')}`);
  const { mission } = (await files[id]()) as { mission?: Mission }; if (mission?.id !== id) throw new Error(`the file of ${id} does not export its mission`); return mission;
}

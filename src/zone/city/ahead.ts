// The way up to the city is long when he stands before the door. So its files are fetched while he is still somewhere else: they lie in the
// browser's own store then, and the city finds them there. The shapes of the district he comes into are drawn in a worker (shapes.ts). On the page itself nothing is unpacked or built, so nothing he plays is held up.
import now from '../../../pages/city/now.json';
import { cityAt } from '../../page/city-pack';
import { folder, landFile, waysFile } from './files';

let on: Promise<void> | null = null;
const fetches = async (url: string): Promise<void> => { const a = await fetch(url, { priority: 'low' }); if (!a.ok) throw new Error(`${a.status} for ${url}`); await a.arrayBuffer(); };
/** Asked twice it fetches once, and draws once more what was given back since; when something didn't come, the next one who asks tries again */
export async function ahead(): Promise<void> {
  try {
    await (on ??= (async () => { for (const url of [cityAt(now, folder()), waysFile(now.city), landFile(now.city)]) if (url) await fetches(url); await import('./open'); const { CARDS, codeOf } = await import('./district'); for (const c of CARDS) if (c.open) await codeOf(c.id); })());
    // (The page asks for this on a desktop only. Of one district and no more: where he was last, or else where everybody comes in. When it was all of them, 400 MB lay there before he had taken a step)
    const { whose } = await import('./district'), { drawnNow, hasShapes, shapesOf } = await import('./shapes'), { MARKS } = await import('./marks'), one = whose((MARKS.stood ?? MARKS.start!).at, null); if (one && !drawnNow().length && hasShapes(one.id)) await shapesOf(one.id, { phone: false });
  } catch (e) { on = null; console.warn('the city was not fetched ahead:', e); }
}

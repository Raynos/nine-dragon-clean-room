// The city's file asked for as soon as the page knows that he goes to the city, and not only when the graphics chip and the surfaces are there: it is fetched,
// unpacked and made into pieces while the page waits for those, and openCity (open.ts) takes it from here. Asked for once, taken once: nobody else keeps it.
import now from '../../../pages/city/now.json';
import places from '../../../pages/city/places.json';
import { builtCity, fetchCity, type Packed } from '../../page/city-file';
import { folder, landFile, waysFile } from './files';
import { undress } from './undress';

export interface Begun { file: Packed; built: ReturnType<typeof builtCity> }
const rest = (): Promise<void> => new Promise((r) => setTimeout(r));
let on: Promise<Begun> | null = null, /** how much of the file is here, for whoever is asked meanwhile */ far = 0;
const begins = async (): Promise<Begun> => {
  const file = await fetchCity(now, folder(), (k) => { far = k; }); undress(file); await rest(); const built = builtCity(file, places); return { file, built };
};
/** Once the cards are settled (district.ts): what the districts do without is taken out of it */
export function early(): void {
  if (on) return; far = 0; on = begins(); on.catch(() => { on = null; }); void import('./open').catch(() => undefined);
  // (its floors and its land lie in the browser's own store when they are asked for)
  for (const url of [waysFile(now.city), landFile(now.city)]) if (url) void fetch(url).then((a) => a.arrayBuffer()).catch(() => undefined);
}
/** `says`: what he reads while he waits for it */
export async function takes(says: (k: number) => void): Promise<Begun> {
  const is = on ?? begins(); on = null; const tells = setInterval(() => says(far), 100); try { return await is; } catch { /* (the network, mostly: once more, and then whoever asked hears of it) */ return await begins(); } finally { clearInterval(tells); }
}

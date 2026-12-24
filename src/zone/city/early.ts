// The city's file asked for as soon as the page knows that he goes to the city, and not only when the graphics chip and the surfaces are there: it is fetched,
// unpacked and made into pieces while the page waits for those, and openCity (open.ts) takes it from here. Asked for once, taken once: nobody else keeps it.
import now from '../../../pages/city/now.json';
import places from '../../../pages/city/places.json';
import { builtCity, fetchCity, type Packed } from '../../page/city-file';
import { FIRST, away, begins, CARDS, codeOf, EVERY, hidden, whose } from './district';
import { landAhead } from './land';
import { folder, landFile, raisedIn, waysFile } from './files';
import { firstAt, MARKS } from './marks';
import { roofsOf, standing, thingsOf, type RoofRow } from './roofs';
import { hasShapes, shapesOf } from './shapes';
import { undress } from './undress';

export interface Begun { file: Packed; built: ReturnType<typeof builtCity>; /** what stands on its roofs: in `built` as plain boxes, and roof-near.ts draws it for whoever is near */ roofs: readonly RoofRow[] }
const rest = (): Promise<void> => new Promise((r) => setTimeout(r));
let on: Promise<Begun> | null = null;
const /** how much of the file is on the page, 0 to 1. The browser lists it only once all of it is here: the loading screen (pages/one/loading.ts) counts these bytes meanwhile */ tells = (k: number): void => { (globalThis as { coming?: number }).coming = k < 1 ? k * now.bytes : 0; };
const fetches = async (): Promise<Begun> => {
  const roofs = roofsOf(now.city), file = await fetchCity(now, folder(), tells); undress(file); file.raised = raisedIn(now.city) ?? undefined; await rest(); const built = builtCity(file, places); /* (after its starting places are found, and no floor for enemies: those are felt without them) */ /* (`?roofs=0` on a development server: without them, to measure what they cost) */ const none = import.meta.env.DEV && new URLSearchParams(globalThis.location?.search).get('roofs') === '0', on = none ? [] : standing(await roofs, EVERY); for (const s of thingsOf(on, file.palette)) built.geo.solids.push(s); return { file, built, roofs: on };
};
/** What stands round him when he comes in: his own district first, then whoever else is waited for (dress.ts). Their shapes are drawn in a worker, which needs no graphics
 *  chip, and it was what he waited for longest: 3.3 of 9 s */
function draws(told: Coming): void {
  const at = firstAt('start', told) ?? MARKS.start?.at; if (!at) return; const own = whose(at, null), all = CARDS.filter((c) => c.open && (c === own || (away(at, c.box) < FIRST && !hidden(c, at)))).sort((a, b) => Number(b === own) - Number(a === own) || away(at, a.box) - away(at, b.box));
  for (const { id } of all) { void codeOf(id).catch(() => undefined); if (hasShapes(id)) void shapesOf(id, { phone: told.phone }).catch(() => undefined); /* (whoever needs them asks again, and hears of it) */ }
}
/** What needs no graphics chip either, one after the other: his own head, the things of the district he comes into, the city's cells. On a first visit the page had nothing to do for 1.4 s, while the pictures of the walls
 *  came in, and began all this only then (24 December 2026). Whoever needs it asks again, and hears of what went wrong. Once the city is being opened (`takes`) that does the
 *  rest itself, and nothing is made twice */
async function lays({ phone, done, ...told }: Coming, city: Promise<Begun>): Promise<void> {
  const at = firstAt('start', told) ?? MARKS.start?.at, { built } = await city, late = async (): Promise<boolean> => { await rest(); return on !== city; }; if (await late()) return;
  /* (its files side by side with all that follows) */ const face = import('../../faces/worn'); void face.then((m) => m.Worn.files('ren-tao', { close: true })).catch(() => undefined);
  const [{ cellsAhead }, { hollows }, land] = await Promise.all([import('./stream'), import('./bodies'), landAhead(now.city)]); if (await late()) return;
  hollows(built.geo.solids); await cellsAhead(built, land); if (await late()) return; if (at) begins(at, { phone, done }); if (await late()) return;
  const [{ heroParts }, { Worn }] = await Promise.all([import('../../yard/parts'), face]); if (await late()) return; void heroParts(); await Worn.ahead('ren-tao', { close: true });
}
export type Coming = Parameters<typeof firstAt>[1] & { phone: boolean; done?(mission: string): boolean };
/** Once the cards are settled (district.ts): what the districts do without is taken out of it. `told`: by what name he comes, or where he stood */
export function early(told?: Coming): void {
  if (on) return; on = fetches(); on.catch(() => { on = null; }); if (told) { draws(told); lays(told, on).catch(() => undefined); } void import('./open').catch(() => undefined);
  // (its floors and its land lie in the browser's own store when they are asked for)
  for (const url of [waysFile(now.city), landFile(now.city)]) if (url) void fetch(url).then((a) => a.arrayBuffer()).catch(() => undefined);
}
export async function takes(): Promise<Begun> {
  const is = on ?? fetches(); on = null; try { return await is; } catch { /* (the network, mostly: once more, and then whoever asked hears of it) */ return await fetches(); }
}

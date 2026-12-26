// The city's file asked for as soon as the page knows that he goes to the city, and not only when the graphics chip and the surfaces are there: it is fetched,
// unpacked and made into pieces while the page waits for those, and openCity (open.ts) takes it from here. Asked for once, taken once: nobody else keeps it.
import now from '../../../pages/city/now.json';
import places from '../../../pages/city/places.json';
import { builtCity, fetchCity, type Packed } from '../../page/city-file';
import { awaited, begins, codeOf, EVERY } from './district';
import { hollows } from './bodies';
import { cutRooms } from './cut';
import { roomsOf } from './cuts';
import { landAhead } from './land';
import { folder, landFile, raisedIn } from './files';
import { firstAt, MARKS } from './marks';
import { roofsOf, standing, thingsOf, type RoofRow } from './roofs';
import { hasShapes, shapesOf } from './shapes';
import { undress } from './undress';

export interface Begun { file: Packed; built: ReturnType<typeof builtCity>; /** what stands on its roofs: in `built` as plain boxes, and roof-near.ts draws it for whoever is near */ roofs: readonly RoofRow[] }
const rest = (): Promise<void> => new Promise((r) => setTimeout(r));
let on: Promise<Begun> | null = null;
/** Resolved when the first districts have their files. What the street is not built of (the surfaces' pictures, the walking floors: 6.5 MB) is asked for only then: on a slow line it shared the line with what the street waits for (24 December 2026. The city's own file before the districts' was tried too: 0.7 s sooner at 20 Mbit on a quiet Mac, no sooner at 50, and 2 s later on a busy one) */ let full = (): void => undefined; export const districtsIn = new Promise<void>((r) => { full = r; }); export const districtsHere = (): void => { full(); };
const /** how much of the file is on the page, 0 to 1. The browser lists it only once all of it is here: the loading screen (pages/one/loading.ts) counts these bytes meanwhile */ tells = (k: number): void => { (globalThis as { coming?: number }).coming = k < 1 ? k * now.bytes : 0; };
const fetches = async (): Promise<Begun> => {
  const roofs = roofsOf(now.city), rooms = roomsOf(now.city), file = await fetchCity(now, folder(), tells); undress(file); file.raised = raisedIn(now.city) ?? undefined; await rest(); const built = builtCity(file, places); /* (which pieces nobody sees has to be known before they are cut) */ hollows(built.geo.solids); const told = cutRooms(built.geo.solids, await rooms); if (told.left.length) console.warn(`${told.left.length} blocks of the city could not be cut for a room: node tools/zone/cuts.mjs`, told.left.slice(0, 5)); /* (after its starting places are found, and no floor for enemies: those are felt without them) */ /* (`?roofs=0` on a development server: without them, to measure what they cost) */ const none = import.meta.env.DEV && new URLSearchParams(globalThis.location?.search).get('roofs') === '0', on = none ? [] : standing(await roofs, EVERY); for (const s of thingsOf(on, file.palette)) built.geo.solids.push(s); return { file, built, roofs: on };
};
/** What stands round him when he comes in: his own district first, then whoever else is waited for (dress.ts). Their shapes are drawn in a worker, which needs no graphics
 *  chip, and it was what he waited for longest: 3.3 of 9 s */
function draws(told: Coming, city: Promise<unknown>): void {
  const at = firstAt('start', told) ?? MARKS.start?.at; if (!at) return; 
  for (const { id } of awaited(at).filter((c) => c.open)) { void codeOf(id).catch(() => undefined); const shapes = (): unknown => shapesOf(id, { phone: told.phone }).catch(() => undefined); /* (on a phone the city is unpacked first: both at once were the first of its two peaks, 25 December 2026) */ if (hasShapes(id)) void (told.phone ? city.then(shapes, shapes) : shapes()); /* (whoever needs them asks again, and hears of it) */ }
}
/** What needs no graphics chip either, one after the other: his own head, the things of the district he comes into, the city's cells. On a first visit the page had nothing to do for 1.4 s, while the pictures of the walls
 *  came in, and began all this only then (24 December 2026). Whoever needs it asks again, and hears of what went wrong. Once the city is being opened (`takes`) that does the
 *  rest itself, and nothing is made twice */
async function lays({ phone, done, ...told }: Coming, city: Promise<Begun>): Promise<void> {
  const at = firstAt('start', told) ?? MARKS.start?.at, { built } = await city, late = async (): Promise<boolean> => { await rest(); return on !== city; }; if (await late()) return;
  const [{ cellsAhead }, { hollows }, land] = await Promise.all([import('./stream'), import('./bodies'), landAhead(now.city)]); if (await late()) return;
  hollows(built.geo.solids); await cellsAhead(built, land); if (await late()) return; if (at) begins(at, { phone, done }); if (await late()) return;
  const [{ heroParts }, { Worn }] = await Promise.all([import('../../yard/parts'), import('../../faces/worn')]); if (await late()) return; void heroParts(); await Worn.ahead('ren-tao');
}
/** Small ones, but each was asked for only when all the rest stood, and the street waited for them one after the other: 1.5 s at 20 Mbit (24 December 2026). His own head (1.1 MB), and the letters of the painted signs */
function small(): void {
  void import('../../faces/worn').then((m) => m.Worn.files('ren-tao')).catch(() => undefined);
  void import('../../look/letters/signs.css').then(() => document.fonts.load('700 176px "Nine Dragon Kai"', '龍')).catch(() => undefined);
}
export type Coming = Parameters<typeof firstAt>[1] & { phone: boolean; done?(mission: string): boolean };
/** Once the cards are settled (district.ts): what the districts do without is taken out of it. `told`: by what name he comes, or where he stood. Ends when the first districts have their files */
export function early(told?: Coming): Promise<void> {
  if (on) return districtsIn; on = fetches(); on.catch(() => { on = null; }); if (told) { draws(told, on); small(); lays(told, on).catch(() => undefined); } void import('./open').catch(() => undefined);
  // (it lies in the browser's own store when it is asked for. The walking floors come later: open.ts)
  const land = landFile(now.city); if (land) void fetch(land).then((a) => a.arrayBuffer()).catch(() => undefined);
  return districtsIn;
}
export async function takes(): Promise<Begun> {
  const is = on ?? fetches(); on = null; try { return await is; } catch { /* (the network, mostly: once more, and then whoever asked hears of it) */ return await fetches(); }
}

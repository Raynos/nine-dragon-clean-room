// The rising air of the Kite Roofs. The wind from the valley is squeezed between the cliff and the towers before it and comes up over the lip; and it
// falls into the lanes and comes up out of those. Whoever opens his umbrella in such a column is carried up and let go near its top. Every column
// has its kite over it and cloth and dust in it (blown.ts), so that one sees it before one jumps. Data only.
import type { Updraft } from '../../core/place';
import { HALF, NET, STREET, middle } from './where';

export interface Gust extends Updraft { id: string; /** what he sees standing in it, and its kite */ colour: number }
/** `keeps`: it holds him till so far under its top, and then he flies on by himself */
const gust = (id: string, x: number, z: number, r: number, y0: number, y1: number, colour: number): Gust => ({ id, x, z, r, y0, y1, lift: 7.5, keeps: 3, colour });
/** in the order of the crossing: from the street to the roof of the engine house without touching the ground */
export const GUSTS: readonly Gust[] = [
  gust('lip', 164.8, -158, 4.6, NET, 417, 0xc8321e),
  gust('court', 190.2, -145.3, 4.3, STREET, 425, 0xe0a126),
  gust('lane', 188, -110.2, 3.8, STREET, 425, 0x2f7f86),
  gust('bend', 167.6, -116.6, 4.6, NET, 431, 0xd9d2bd),
  gust('engine', 165.4, -172.4, 4.6, NET, 432, 0xc8321e),
];
export const gustOf = (id: string): Gust => { const g = GUSTS.find((q) => q.id === id); if (!g) throw new Error(`no gust ${id}`); return g; };
/** how many masts stand round a column, and how high they are, m */
const MASTS = 7; export const MAST = 1.9;
/** the masts round a column, where there is something to stand on */
export function mastsOf(g: Gust): { x: number; y: number; z: number; turn: number }[] {
  return Array.from({ length: MASTS }, (_, i) => { const a = (i + .5) / MASTS * Math.PI * 2, x = g.x + Math.cos(a) * (g.r + .25), z = g.z + Math.sin(a) * (g.r + .25); return { x, y: x < middle(z) + HALF ? STREET : 395, z, turn: a }; }).filter((m) => m.x > middle(m.z) - HALF + .1);
}
/** what takes the columns in (core/place.ts), and out again */
export interface Takes { setDraft(id: string, air: Updraft | null): void }
export function blows(place: Takes): () => void { for (const g of GUSTS) place.setDraft(`kite-roofs/${g.id}`, g); return () => { for (const g of GUSTS) place.setDraft(`kite-roofs/${g.id}`, null); }; }

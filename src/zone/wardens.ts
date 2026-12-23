// The head of each district that has one of its own, as data: src/districts/<id>/warden.ts exports `warden`. By it he stands on the maps from the first step
// into the district on (src/zone/open/wardens.ts), and the district's last contract is about him (src/zone/grounds.ts). No file, no word: a head who
// is still shut has none.
import crews from '../../story/crews.json';
import type { Vec } from '../core/hook';
import type { Job } from './grounds';
import { Way, type Corner } from './stories/way';

export interface Warden {
  /** his spot, his talks and his name in the save */ id: string; /** as it stands over him */ name: string; levels: readonly [low: number, high: number]; /** he is so many levels over whoever comes, between those two */ above?: number;
  /** what stands beside his name and over the contract, when he is no enemy ("Teacher"). Without it: Warden */ title?: string;
  /** The ways to him, corner by corner, each in sight of the last, all ending where he stands: the mark goes along the one that is nearest. One that ran straight would end at a railing */ ways: readonly (readonly Corner[])[];
}
export interface Known extends Warden { district: string }
const files = import.meta.glob<Warden>('../districts/*/warden.ts', { eager: true, import: 'warden' });
export const WARDENS: readonly Known[] = Object.entries(files).map(([path, w]) => ({ ...w, district: path.split('/').at(-2)! }));
/** The story may let one of them come only after a mission (story/crews.json, `after`): until then no map, no board and no word knows of him */
export const comes = ({ id }: Pick<Warden, 'id'>, done: (mission: string) => boolean): boolean => { const { after } = (crews as Record<string, { after?: string }>)[id] ?? {}; return !after || done(after); };
export const wardenOf = (district: string): Known | null => WARDENS.find((w) => w.district === district) ?? null;

/** m: a contract that is still too much for him is so many levels over his */
export const FITS = 2;
/** contracts of the district that are behind him when its last one hangs there, however weak he is */
export const ENOUGH = 2;
/** m: nearer than this to one of them no other contract is cried out */
export const AWAITED = 30;
/** the level he meets him at */
export const levelOf = ({ levels: [low, high], above = 0 }: Warden, his: number): number => Math.min(high, Math.max(low, his + above));
export const fits = (w: Warden, his: number): boolean => levelOf(w, his) <= his + FITS;
export const standsAt = (w: Warden): Vec => w.ways[0]!.at(-1)!;
/** he stands on the maps by this file, so his own part puts no mark there */
export const onMaps = (id: string): boolean => WARDENS.some((w) => w.id === id);
/** what is told when he is beaten, for the contract that waits for it */
export const deedOf = (id: string): string => `head ${id}`;

const gap = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, 3 * (a.y - b.y), a.z - b.z), made = new Map<string, readonly Way[]>();
/** where he has to go next to get to him */
export function towards(w: Warden, p: Vec): Vec {
  let all = made.get(w.id); if (!all) made.set(w.id, (all = w.ways.map((c) => new Way(c)))); const near = (way: Way): number => Math.min(...way.corners.map((c) => gap(c, p)));
  return all.reduce((best, way) => (near(way) < near(best) ? way : best)).next(p);
}
/** The district's last contract. Its name says the level he would meet him at now */
export function wardenJob(w: Known, his: () => number): Job {
  return { id: `${w.district}.warden`, get name() { return `The ${(w.title ?? 'Warden').toLowerCase()}: ${w.name}, level ${levelOf(w, his())}`; }, text: `${w.title ? 'Practise with' : 'Beat'} ${w.name}`, of: 1, deed: deedOf(w.id), counts: () => false, at: standsAt(w), warden: w, pays: 3 };
}

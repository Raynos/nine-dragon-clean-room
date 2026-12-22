// A district's own look on the city's floors. Two files in a folder of its own, found by folder; adding them edits nothing else:
//
//   src/districts/<id>/card.ts    export const card: Card = { id, number: 3, name, box, covers, spots };     always there: data, no kits
//   src/districts/<id>/look.ts    export const load = async (o: Asked): Promise<Looks> => ({ look, lamps, solids });    only when he comes near
//
// Everything is in the city's own metres (the start square's floor is y 250), or about `at` if the parts have a zero of their own.
// The city keeps the ground: what he walks on and bumps into is the city's, and what a district adds to it is in `ground`.
import type * as THREE from 'three/webgpu';
import type { Mark, PlaceParts } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';

export interface Box { min: Vec; max: Vec }
export interface Card {
  /** its folder */ id: string; /** the plan's: 1 for D1 */ number: number; name: string;
  /** all that it dresses. It is fetched when he is within `NEAR` of this */ box: Box;
  /** The city's plain pieces that lie wholly inside one of these are not drawn while the district is; they stay solid. Boxes and not
   *  numbers of pieces: every new city numbers them anew */ covers?: readonly Box[];
  /** places by name, for camps, givers, shops, finds, travel: `game.marks['<id>/<name>']` */ spots: Readonly<Record<string, Mark>>;
}
export interface Asked { readonly phone: boolean }
/** what a mission's place is made of (pages/one/types.ts), as streetLook and nightMarket give it */
export interface Looks extends Pick<PlaceParts, 'look' | 'things' | 'solids' | 'lamps'> {
  /** where its zero lies in the city; left out: 0, 0, 0 */ at?: Vec;
  /** solid things of its own, such as stalls */ ground?: Pick<PlaceParts['ground'], 'solids'>;
  /** once a picture, while he is near */ draw?(dt: number, eye: THREE.Vector3): void;
  /** before its things go */ end?(): void;
}
/** m from a district's box: nearer than NEAR it comes, further than FAR it goes */
export const NEAR = 90, FAR = 130;
export const inside = (b: { x: number; y: number; z: number; hx: number; hy: number; hz: number }, { min, max }: Box): boolean => b.x - b.hx >= min.x && b.x + b.hx <= max.x && b.y - b.hy >= min.y && b.y + b.hy <= max.y && b.z - b.hz >= min.z && b.z + b.hz <= max.z;
export const away = (p: Vec, { min, max }: Box): number => Math.hypot(Math.max(min.x - p.x, 0, p.x - max.x), Math.max(min.y - p.y, 0, p.y - max.y), Math.max(min.z - p.z, 0, p.z - max.z));

const cards = import.meta.glob<Card>('../../districts/*/card.ts', { eager: true, import: 'card' }), looks = import.meta.glob<(o: Asked) => Promise<Looks>>('../../districts/*/look.ts', { import: 'load' });
export const CARDS: readonly Card[] = Object.values(cards);
export const looksOf = async (id: string, o: Asked): Promise<Looks> => { const get = looks[`../../districts/${id}/look.ts`]; if (!get) throw new Error(`src/districts/${id} has no look.ts`); return (await get())(o); };
/** every spot of every district, by '<id>/<name>' */
export const SPOTS: Readonly<Record<string, Mark>> = Object.fromEntries(CARDS.flatMap((c) => Object.entries(c.spots).map(([k, m]) => [`${c.id}/${k}`, m])));

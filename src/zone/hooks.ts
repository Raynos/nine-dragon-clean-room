// Where his line holds in the big city, whose own file has no such points at all. Most are found by a rule (src/zone/city/hooks-bake.ts, written to
// src/zone/city/hooks/<city>.json by tools/zone/hooks.mjs). A district adds its own in src/districts/<id>/hooks.ts (`hooks`), or takes some of the
// rule's away (`without`: no iron whose ring is in one of these boxes). src/zone/open/hooks.ts draws them and lets his line take them.
import type { Anchor } from '../core/hook';
import type { Box } from './city/district';
import { comes } from './comes';

/** the ring, the way he is carried on over it (degrees, 0 to +z, 90 to +x), and the floor he lands on */
export interface Hook { id: string; at: readonly [x: number, y: number, z: number]; turn: number; floor: number; /** m from the ring to where he stands */ in?: number; /** and which way he looks there (degrees, as `turn`); left out: as he came */ faces?: number; /** m his feet pass over that floor: for a railing at its edge */ clears?: number; /** it hangs on a chain from what is over it (a rib, a bridge, a beam), and is not bolted to an edge: how long the chain is (m), `true`: 1.6 */ hangs?: number | true; /** what it hangs on falls in this mission (`after` on the district's card): whoever has done it finds none */ until?: string }
export interface OwnHooks { hooks?: readonly Hook[]; without?: readonly Box[] }
/** as the rule's file has them */
export type Row = readonly [x: number, y: number, z: number, turn: number, floor: number, into: number];
export const rowOf = (h: Hook): Row => [...h.at, h.turn, h.floor, h.in ?? 1.05], /** (its name is where it stands: as a number in a row it was another iron as soon as a new district had some of its own, and four climbs lost theirs) */ hookOf = ([x, y, z, turn, floor, into]: Row): Hook => ({ id: `${x}_${y}_${z}`, at: [x, y, z], turn, floor, in: into });
const HANGS = new WeakMap<Anchor, number>();
/** the length of its chain; 0: it is bolted to an edge */
export const hangs = (a: Anchor): number => HANGS.get(a) ?? 0;
export const anchorOf = ({ id, at: [x, y, z], turn, floor, in: far = 1.05, hangs: chain, faces, clears }: Hook, place: string): Anchor => { const a = turn * Math.PI / 180, is = { id: `${place}/${id}`, x, y, z, land: { x: x + Math.sin(a) * far, y: floor, z: z + Math.cos(a) * far }, ...(faces === undefined ? {} : { faces: faces * Math.PI / 180 }), ...(clears ? { clears } : {}) }; if (chain) HANGS.set(is, chain === true ? 1.6 : chain); return is; };
/** The districts' own, by their files, each file and each iron by itself: one that fails is left out and named in the console, and the others hold */
export async function ownHooks(files: Readonly<Record<string, () => Promise<OwnHooks>>>): Promise<(readonly [string, OwnHooks])[]> {
  const without = (what: string, e: unknown): void => console.warn(`the city goes on without the ${what}:`, e);
  return (await Promise.all(Object.entries(files).map(async ([path, get]) => {
    const id = path.split('/').at(-2)!; try {
      const { hooks = [], without: off } = await comes(get); return [[id, { ...(off ? { without: off } : {}), hooks: hooks.filter((h) => { try { const { x, y, z, land } = anchorOf(h, id); if (![x, y, z, land.x, land.y, land.z].every(Number.isFinite)) throw new Error('its place is no number'); return true; } catch (e) { without(`iron ${h?.id} of ${id}`, e); return false; } }) }] as const];
    } catch (e) { without(`irons of ${id}`, e); return []; }
  }))).flat();
}
const inBox = ([x, y, z]: Hook['at'], { min, max }: Box): boolean => x >= min.x && x <= max.x && y >= min.y && y <= max.y && z >= min.z && z <= max.z;
/** near enough to be the same for a player: he would only be asked to choose between two that lead to one place */
export const APART = 9, beside = (a: Hook['at'], b: Hook['at']): boolean => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 2.2, a[2] - b[2]) < APART;
/** the districts' own, and of the rule's those that no district has taken away or has better */
export function allHooks(rows: readonly Row[], own: readonly (readonly [string, OwnHooks])[], done: (mission: string) => boolean = () => false): Anchor[] {
  const has = (o: OwnHooks): Hook[] => (o.hooks ?? []).filter((h) => !h.until || !done(h.until)), /* (the rule's beside one that has fallen hung on the same thing) */ mine = own.flatMap(([, o]) => o.hooks ?? []), off = own.flatMap(([, o]) => o.without ?? []);
  return [...own.flatMap(([id, o]) => has(o).map((h) => anchorOf(h, id))), ...rows.map(hookOf).filter((h) => !off.some((b) => inBox(h.at, b)) && !mine.some((m) => beside(m.at, h.at))).map((h) => anchorOf(h, 'city'))];
}

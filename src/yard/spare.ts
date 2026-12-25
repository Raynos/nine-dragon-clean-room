// The bodies of enemies who have gone wait here for the next man of their kind who looks the same: a new one stops the page for 50 to 200 ms. In the open city
// almost nobody of the same kind comes again, and everybody's body stayed: 198 of them on one way through the city, 1.5 GB and more, until the page was gone
// (24 December 2026). So only so many wait, and the one who has waited longest goes first.
import type { Vec } from '../core/hook';
import type { Foe } from '../foes/foe';
import type { FoeBody } from './bodies';
import { lookIn } from './bodies';

/** so many of one kind and look, and so many of all */
export const EACH = 4, MOST = 24, MOST_PHONE = 10;

/** Somebody has been in a fight with it */
const had = new WeakSet<FoeBody>();
export const worn = (b: FoeBody): void => { had.add(b); };
/** Who has waited longest and is one too many, taken out of `spare`; or nobody. Whoever was made for a fight still to come (nobody has worn him) stays, however long it takes */
export function oneTooMany(spare: FoeBody[], most: number): FoeBody | undefined {
  const all = spare.filter((b) => had.has(b)), like = (b: FoeBody): string => `${b.foe.kind.id} ${lookIn(b.foe) ?? ''}`, many = new Map<string, number>(); for (const b of all) many.set(like(b), (many.get(like(b)) ?? 0) + 1);
  const goes = all.find((b) => many.get(like(b))! > EACH) ?? (all.length > most ? all[0] : undefined); if (goes) spare.splice(spare.indexOf(goes), 1); return goes;
}

/** So many enemies have a body at once, and fewer on a phone. In a walk through the city there were never more than 12; 369 were a fault (src/zone/stories/band.ts) */
export const STAND = 40, STAND_PHONE = 24;
let said = false;
/** Whom one sees of all who are in the fight: everybody, or, if they are too many, those who live and are nearest. The log says it once, so that it never comes back unseen */
export function whoStands(foes: readonly Foe[], him: Vec, most: number): readonly Foe[] {
  if (foes.length <= most) return foes;
  if (!said) { said = true; const by: Record<string, number> = {}; for (const { den, kind } of foes) { const k = `${den || 'no gang'}, ${kind.id}`; by[k] = (by[k] ?? 0) + 1; } console.error(`too many enemies at once: ${foes.length}, and only the nearest ${most} are drawn. The most of them: ${Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${n} of ${k}`).join('; ')}`); }
  const far = (f: Foe): number => Math.hypot(f.pos.x - him.x, f.pos.y - him.y, f.pos.z - him.z) + (f.alive ? 0 : 1e6); return [...foes].sort((a, b) => far(a) - far(b)).slice(0, most);
}
/** m from him: so far off a man may be missing for a moment; and so far where he flies */ export const FAR_OFF = 25, FLOWN = 10;
/** May he be missing for a moment, until his body is made in pieces? Made whole it stops the picture for 50 to 190 ms. Whoever strikes or was struck is seen at once, however far off.
 *  In the free city a man who hasn't noticed him and whom he can't see may wait as well: over a border a gang came to stand 22 m under him, near on the map, and was made in one picture */
export function mayWait(f: Pick<Foe, 'pos' | 'act' | 'struck' | 'awake'>, him: Vec, he: { readonly roams?: boolean; readonly flies?: boolean }, sees: (p: Vec) => boolean): boolean {
  if (f.act || f.struck) return false; const far = Math.hypot(f.pos.x - him.x, f.pos.y - him.y, f.pos.z - him.z);
  return far > (he.roams && he.flies ? FLOWN : FAR_OFF) || (!!he.roams && !f.awake && !sees(f.pos));
}

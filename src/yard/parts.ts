// A body's head and its painted face are three quarters of what making the body costs: 150 of 200 ms for a guard, over a second
// for the hero. Here workers make them (town/tailoring.ts), so that a picture only has to put the rest together:
//
//   new FoeBody(foe, 'npc', role, await partsOf(role, 'npc'))
//
// Parts are for one body: create() goes on working on the head it is given.
import { turn as free } from '../core/breath';
import { did } from '../core/works';
import { complexion } from '../crowd/complexion';
import * as THREE from 'three/webgpu';
import { COURIER_OUTFIT } from '../hero/garments';
import type { GangRole } from '../hero/gang';
import type { HeadWorn } from '../hero/head';
import { HIM } from '../hero/him';
import type { Tier } from '../hero/params';
import { Few } from '../faces/few';
import { LEAST, TURNS } from '../faces/own';
import { headOf } from '../town/shared';
import type { Made, Order } from '../town/tailor';
import { Tailoring, tailoring } from '../town/tailoring';
import { HANDS } from '../core/hands';

export type Whose = Pick<GangRole, 'params' | 'seed' | 'outfit'>;
/** as create() takes them */
export interface Parts { head: HeadWorn; face: THREE.Texture }

/** what the worker is asked for. `covered`: he gets a finished head (src/faces) over this one, so its face is only painted in case that never comes */
export function orderOf({ params, seed, outfit }: Whose, tier: Tier, covered = false): Order {
  const { boots, hair } = outfit, near = tier === 'hero' || tier === 'heroPhone';
  // (of his clothes a head needs the soles it stands on and the hair)
  const tile = !covered && outfit.guard && params.age != null && params.sex != null ? complexion(params.age, params.sex, seed) : -1;
  const o = { params, seed, tier, outfit: { boots, hair }, courier: near && outfit === COURIER_OUTFIT, covered, ...(tile >= 0 ? { complexion: tile } : {}) } as unknown as Omit<Order, 'key'>;
  return { ...o, key: JSON.stringify(o) };
}

let hands: Tailoring[] | null = null, turn = 0;
/** (his moves are held as what they are, some points that go somewhere: whole tables of every point were 46 MB of the page round West Market, and each man had a copy of his own besides, 24 December 2026) */
interface Kept { /** its head's lists are `few` bytes here: see `small` */ m: Made; face: THREE.Texture; morphs: Few[]; normals: Few[] | null }
/** A head as it waits for the next man of its role: four bytes a number, which is what it has on the chip. As a list out of a worker each took 16, some 15 MB at the square (25 December 2026) */
export const small = <T extends object>(g: T): T => Object.fromEntries(Object.entries(g).map(([k, v]) => [k, (v as number[]).every((n) => Number.isInteger(n) && Math.abs(n) < 2 ** 31) ? Int32Array.from(v as number[]) : Float32Array.from(v as number[])])) as T;
/** Each wearer has his own lists. We know their full sizes already.
 * Expanding these through the typed array iterator cost a whole picture
 * over a handful of guards. */
export const large = <T extends object>(g: T): T => Object.fromEntries(Object.entries(g).map(([k, v]) => {
  const part = v as ArrayLike<number>, values = new Array<number>(part.length);
  for (let i = 0; i < part.length; i++) values[i] = part[i]!;
  return [k, values];
})) as T;
const made = new Map<string, Promise<Kept | undefined>>();
/** Undefined: there is no worker here, or it could not. create() then makes them itself, as it always has */
export async function partsOf(who: Whose, tier: Tier = 'npc', covered = false): Promise<Parts | undefined> {
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return undefined;
  const o = orderOf(who, tier, covered); let had = made.get(o.key);
  if (!had) {
    hands ??= HANDS.phone ? [tailoring()] : Array.from({ length: (navigator.hardwareConcurrency || 4) > 6 ? 3 : 2 }, () => new Tailoring());
    made.set(o.key, had = hands[turn++ % hands.length].make(o).then((m) => {
      did('people');
      if (!m.face) return undefined;
      const face = new THREE.Texture(m.face as unknown as HTMLImageElement); face.colorSpace = THREE.SRGBColorSpace; face.anisotropy = 4; face.generateMipmaps = true; face.needsUpdate = true;
      const few = (all: readonly Float32Array[], least: number): Few[] => all.map((x) => new Few(x, least)), { head } = m, morphs = few(head.morphs, LEAST), normals = head.normals ? few(head.normals, TURNS) : null; head.morphs = []; head.normals = null; head.geo = small(head.geo); if (head.shade) head.shade = small(head.shade);
      return { m, face, morphs, normals };
    }).catch((e: unknown) => { console.warn('a head is made on the page, not in a worker:', e); return undefined; }));
  }
  const all = await had; if (!all) return undefined; /* (his body is made of them next, in one go: 15 to 40 ms) */ await free();
  // (two men of one role share the painted face, and each has his own head)
  const { m: { head }, morphs, normals } = all;
  return { face: all.face, head: { ...headOf({ ...all.m, head: { ...head, geo: large(head.geo), shade: head.shade && large(head.shade), marks: { ...head.marks } } }), /* (nobody changes these) */ morphs, morphNormals: normals } };
}
/** the hero's own. `covered`: he gets his finished head afterwards */
export const heroParts = (tier: Tier = 'hero', covered = true): Promise<Parts | undefined> => partsOf(HIM, tier, covered);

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
import type { Wardrobe } from '../hero/garments';
import type { HeadWorn } from '../hero/head';
import { HIM } from '../hero/him';
import type { Tier } from '../hero/params';
import { Few } from '../faces/few';
import { headOf } from '../town/shared';
import type { Order } from '../town/tailor';
import { large, wearUniform, type Packed } from '../town/packed';
export { small, large } from '../town/packed';
import { Tailoring, tailoring } from '../town/tailoring';
import { HANDS } from '../core/hands';

export type Whose = Pick<GangRole, 'params' | 'seed' | 'outfit'>;
/** as create() takes them */
export interface Parts { head: HeadWorn; face: THREE.Texture; uniform?: (w: Wardrobe) => (() => void) | undefined }

/** what the worker is asked for. `covered`: he gets a finished head (src/faces) over this one, so its face is only painted in case that never comes */
export function orderOf({ params, seed, outfit }: Whose, tier: Tier, covered = false): Order {
  const { boots, hair } = outfit, near = tier === 'hero' || tier === 'heroPhone';
  // For most heads the soles and hair suffice. The guards can also
  // have their jacket cut with their face. Their hand props come later.
  const cut = tier === 'npc' && outfit.guard && !outfit.sword && !outfit.stripped;
  const tile = !covered && outfit.guard && params.age != null && params.sex != null ? complexion(params.age, params.sex, seed) : -1;
  const o = { params, seed, tier, outfit: cut ? { ...outfit, held: null } : { boots, hair }, courier: near && outfit === COURIER_OUTFIT, covered, ...(tile >= 0 ? { complexion: tile } : {}) } as unknown as Omit<Order, 'key'>;
  return { ...o, key: JSON.stringify(o) };
}

let hands: Tailoring[] | null = null, turn = 0;
/** (his moves are held as what they are, some points that go somewhere: whole tables of every point were 46 MB of the page round West Market, and each man had a copy of his own besides, 24 December 2026) */
interface Kept { m: Packed; face: THREE.Texture; morphs: Few[]; normals: Few[] | null }
const made = new Map<string, Promise<Kept | undefined>>();
function order(o: Order): Promise<Kept | undefined> {
  let had = made.get(o.key);
  if (!had) {
    hands ??= HANDS.phone ? [tailoring()] : Array.from({ length: (navigator.hardwareConcurrency || 4) > 6 ? 3 : 2 }, (_, i) => i ? new Tailoring() : tailoring());
    made.set(o.key, had = hands[turn++ % hands.length].make(o, true).then((m) => {
      did('people');
      if (!m.face) return undefined;
      // The door guards reappear on the roof and again as relief.
      // Release their working arrays when that first rush has passed,
      // even on a cancelled mission. Their painted heads stay cached.
      if (m.uniform) setTimeout(() => { m.uniform = undefined; }, 15_000);
      const face = new THREE.Texture(m.face as unknown as HTMLImageElement); face.colorSpace = THREE.SRGBColorSpace; face.anisotropy = 4; face.generateMipmaps = true; face.needsUpdate = true;
      const { head } = m, morphs = head.morphs.map(a => new Few(a)), normals = head.normals?.map(a => new Few(a)) ?? null;
      head.morphs = []; head.normals = null;
      return { m, face, morphs, normals };
    }).catch((e: unknown) => { console.warn('a head is made on the page, not in a worker:', e); return undefined; }));
  }
  return had;
}

/** Start the tailor without unpacking a second, unused body. */
export function readyParts(who: Whose): void {
  if (typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined') void order(orderOf(who, 'npc'));
}

/** Undefined: there is no worker here, or it could not. create() then makes them itself, as it always has */
export async function partsOf(who: Whose, tier: Tier = 'npc', covered = false): Promise<Parts | undefined> {
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return undefined;
  const o = orderOf(who, tier, covered);
  const all = await order(o); if (!all) return undefined; /* (his body is made of them next, in one go: 15 to 40 ms) */ await free();
  // (two men of one role share the painted face, and each has his own head)
  const { m: { head }, morphs, normals } = all;
  const own = headOf({ ...all.m, head: { ...head, geo: large(head.geo), shade: head.shade && large(head.shade), marks: { ...head.marks }, morphs: [], normals: null } });
  const { m } = all;
  return {
    face: all.face, head: { ...own, morphs, morphNormals: normals },
    uniform: m.uniform ? w => wearUniform(w, m, o.outfit) : undefined,
  };
}
/** the hero's own. `covered`: he gets his finished head afterwards */
export const heroParts = (tier: Tier = 'hero', covered = true): Promise<Parts | undefined> => partsOf(HIM, tier, covered);

// How the New Tower's foot looks (src/zone/city/district.ts): fetched when he is within 90 m of it.
import type * as THREE from 'three/webgpu';
import { Shape } from '../../look/parts/shape';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { leaves, solids, walks } from './foot';
import { BEHIND, LEAVES, leaf, leafTurn, lidSolid, makSolids, turned } from './mak';
import { Shadows } from './shadows';

/** the mission that opens the gate: the card says which */
const OPENS = card.ways?.find((w) => w.until)?.until;
/** The gate is shut from the start of the game, and folded back once that mission is done */
export const load = async ({ done, phone = false }: Partial<Asked> = {}): Promise<Looks> => {
  const { look, lamps } = await shapesOf(card.id, { phone }), shut = !(OPENS && done?.(OPENS)), own = new Shape(); leaves(own, shut);
  const movers = LEAVES.map((l, i) => ({ shape: leaf(l.wide, l.side, BEHIND[i]), at: (_: number, m: THREE.Matrix4): void => { m.makeRotationY(leafTurn(l, turned[i]!) * Math.PI / 180).setPosition(...l.hinge); } }));
  const shadows = typeof document === 'undefined' ? null : new Shadows();
  // (with an `end` it is built anew at each coming, so the leaves are never the ones of before the mission)
  return { look: { ...look, shapes: { ...look.shapes, 'new-tower-gate': own }, movers }, lamps: [...lamps ?? [], ...own.lamps], solids: [], ground: { solids: [...solids(shut, walks()), ...makSolids(), lidSolid()] }, ...(shadows ? { things: [shadows.group], draw: (dt: number, eye: THREE.Vector3): void => shadows.see(dt, eye) } : {}), end: () => {} };
};

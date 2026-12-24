// How the New Tower's foot looks (src/zone/city/district.ts): fetched when he is within 90 m of it.
import type * as THREE from 'three/webgpu';
import { Shape } from '../../look/parts/shape';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { ROUND, black, isLit, leaves, oneFloor, solids, storeyOf, walks } from './foot';
import { FLOORS, STOREY } from './plan';
import { BEHIND, LEAVES, leaf, leafTurn, lidSolid, makSolids, turned } from './mak';
import { Shadows } from './shadows';
import { glass } from './glass';

/** the mission that opens the gate: the card says which */
const OPENS = card.ways?.find((w) => w.until)?.until;
/** The gate is shut from the start of the game, and folded back once that mission is done */
export const load = async ({ done, phone = false }: Partial<Asked> = {}): Promise<Looks> => {
  const { look, lamps } = await shapesOf(card.id, { phone }), shut = !(OPENS && done?.(OPENS)), own = new Shape(); leaves(own, shut);
  const movers = LEAVES.map((l, i) => ({ shape: leaf(l.wide, l.side, BEHIND[i]), at: (_: number, m: THREE.Matrix4): void => { m.makeRotationY(leafTurn(l, turned[i]!) * Math.PI / 180).setPosition(...l.hinge); } }));
  // (a mission turns the lights out, foot.ts: what isn't wanted is drawn as small as nothing)
  const night = new Shape(); black(night);
  movers.push({ shape: night, at: (_, m) => { m.makeScale(1, 1, 1); if (isLit() === undefined) m.makeScale(0, 0, 0); } });
  for (const own of [8, ...Array.from({ length: FLOORS - ROUND }, (_, i) => ROUND + i)]) { const shape = new Shape(); oneFloor(shape, own); movers.push({ shape, at: (_, m) => { const f = isLit(), k = f == null ? -1 : storeyOf(f); if (k < 0 || (own < ROUND ? k >= ROUND : k !== own)) m.makeScale(0, 0, 0); else m.makeTranslation(0, (k - own) * STOREY, 0); } }); }
  const shadows = typeof document === 'undefined' ? null : new Shadows(), windows = typeof document === 'undefined' ? null : glass();
  // (with an `end` it is built anew at each coming, so the leaves are never the ones of before the mission)
  return { look: { ...look, shapes: { ...look.shapes, 'new-tower-gate': own }, movers }, lamps: [...lamps ?? [], ...own.lamps], solids: [], ground: { solids: [...solids(shut, walks()), ...makSolids(), lidSolid()] }, ...(shadows && windows ? { things: [shadows.group, windows.mesh], draw: (dt: number, eye: THREE.Vector3): void => { shadows.see(dt, eye); windows.goes(dt); } } : {}), end: () => {} };
};

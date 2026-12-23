// How the New Tower's foot looks (src/zone/city/district.ts): fetched when he is within 90 m of it.
import type * as THREE from 'three/webgpu';
import { Shape } from '../../look/parts/shape';
import { CARDS, type Asked, type Looks } from '../../zone/city/district';
import { card } from './card';
import { bays, bridge, front, gate, leaves, solids } from './foot';
import { BEHIND, LEAVES, leaf, leafTurn, lidSolid, makSolids, room, turned } from './mak';
import { Shadows } from './shadows';

/** the mission that opens the gate: the card says which */
const OPENS = card.ways?.find((w) => w.until)?.until;
/** may he out on to the ledge round the foot? As soon as that walk is open */
const walks = (): boolean => CARDS.some((c) => c.id === 'tower-walk' && !!c.open);
/** The gate is shut from the start of the game, and folded back once that mission is done */
export const load = async ({ done }: Partial<Asked> = {}): Promise<Looks> => {
  const s = new Shape(), wet = new Shape(), mak = new Shape(), shut = !(OPENS && done?.(OPENS)), walk = walks(); bridge(s, wet, shut, walk); gate(s, wet); leaves(s, shut); bays(s); front(s); room(mak);
  const movers = LEAVES.map((l, i) => ({ shape: leaf(l.wide, l.side, BEHIND[i]), at: (_: number, m: THREE.Matrix4): void => { m.makeRotationY(leafTurn(l, turned[i]!) * Math.PI / 180).setPosition(...l.hinge); } }));
  const shadows = typeof document === 'undefined' ? null : new Shadows();
  // (with an `end` it is built anew at each coming, so the leaves are never the ones of before the mission)
  return { look: { shapes: { 'new-tower': s, 'mak-room': mak }, wet, movers }, lamps: [...s.lamps, ...mak.lamps], solids: [], ground: { solids: [...solids(shut, walk), ...makSolids(), lidSolid()] }, ...(shadows ? { things: [shadows.group], draw: (dt: number, eye: THREE.Vector3): void => shadows.see(dt, eye) } : {}), end: () => {} };
};

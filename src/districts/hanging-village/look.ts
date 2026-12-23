// How the Hanging Village looks (src/zone/city/district.ts): fetched when he is within 90 m of it. What is drawn and what is solid is in shapes.ts.
import * as THREE from 'three/webgpu';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { swings, type Hung } from './houses';
import { SECOND } from './second';
import { things } from './things';
import { HOUSES } from './where';
import { zone } from './zone';

/** The wind on what hangs: gusts that run along the row, a slow swing, the long lines slowest of all */
const turn = new THREE.Euler(), swing = ({ at: [x, y, z], turn: t, long }: Hung) => (s: number, m: THREE.Matrix4): void => {
  const gust = .5 + .5 * Math.sin(s * .37 + z * .11) * Math.sin(s * .23 + 1.3), beat = Math.sqrt(9.81 / long), wide = .13 / Math.sqrt(long); m.makeRotationFromEuler(turn.set(wide * gust * Math.sin(s * beat + z * 1.7), t * Math.PI / 180, wide * (.3 + gust) * Math.sin(s * beat * .93 + z), 'YXZ')).setPosition(x, y, z);
};
export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [{ look, lamps, solids, ground }, art] = await Promise.all([shapesOf(card.id, { phone }), typeof document === 'undefined' ? null : things()]), hung = [...HOUSES.flatMap((h) => swings(h, h.row === 0)), ...SECOND.flatMap((h) => swings(h, h.row < 3))];
  return { look: { ...look, movers: hung.map((h) => ({ shape: h.shape, at: swing(h) })) }, lamps, solids, ...(art ? { things: art.things, draw: (_: number, eye: THREE.Vector3): void => art.see(eye) } : {}), ground, zone };
};

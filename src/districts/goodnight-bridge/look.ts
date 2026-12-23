// Goodnight Bridge as the city calls it when he comes near (src/zone/city/district.ts). What is drawn and what is solid is in shapes.ts; here is what needs
// pictures or moves: the giant screen that hangs under the edge, the art pieces, and the cloth in the wind.
import * as THREE from 'three/webgpu';
import deskUrl from '../../screens/art/desk.webp?url';
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { blown } from './blown';
import { card } from './card';
import { cloths } from './cloths';
import { curtains } from './covered';
import { furniture } from './furniture';
import { hands } from './hands';
import { HIS, homeThings, inRoom } from './home';
import { PLAN } from './plan';
import { softsOf } from './shapes';
import { SCREEN } from './where';
import { zone } from './zone';

/** Shing at his desk, 38 by 23 m, on the side of the square. One picture for now: the show itself runs on it later */
async function giant(): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return [];
  const [{ Screens, glassPictures }, picture] = await Promise.all([import('../../screens/screens'), new THREE.TextureLoader().loadAsync(deskUrl)]); picture.colorSpace = THREE.SRGBColorSpace;
  const { mesh } = new Screens(picture, [{ id: 'giant', kind: 'lamps', at: [SCREEN.x, SCREEN.y, SCREEN.z], turn: 0, wide: SCREEN.wide, tall: SCREEN.tall, whole: true, bright: .5, dirt: .2 }], await glassPictures()); mesh.updateMatrixWorld(); return [mesh];
}
export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> {
  const { prints, ...drawn } = await shapesOf(card.id, { phone }), set = furniture(), [screen, put, show, red, rooms] = await Promise.all([giant(), hands(), cloths(), set.things(), homeThings()]);
  const over = inRoom(HIS.at[0], HIS.at[2], HIS.at[1]), his = drawn.lamps?.findIndex(({ at: [x, y, z] }) => Math.hypot(x - over.x, y - over.y, z - over.z) < .2) ?? -1;
  return { ...drawn, carries(h) { if (his >= 0) h.level(his, HIS.lit ? 1 : 0, true); }, look: { ...drawn.look, movers: [...blown(), ...curtains()] }, ground: { ...drawn.ground, solids: drawn.ground?.solids ?? [], softs: softsOf() }, things: [...streetThings(PLAN, prints), ...screen, ...put, ...show, ...red, ...rooms], zone, draw: (dt) => set.draw(dt), begin: (game) => set.begin(game) };
}

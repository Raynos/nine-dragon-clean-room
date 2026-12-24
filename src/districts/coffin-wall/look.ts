// What the coffin makers' street looks like: out of its plan (../quarter.ts), with their coffins, benches, wreaths and paper things in one more draw.
import { openMourning, type MourningName } from '../../look/catalogue/mourning';
import { Green } from '../../look/green/green';
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { crow } from './hall';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { ARCHES, MADE, Y, face, rim } from './where';
import { zone } from './zone';

const street = lookOf(card.id, QUARTER, edge, zone);
export const load = async (o: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [all, made, high] = await Promise.all([street(o), openMourning(), crow.railing()]), g = new Green(), put = (name: MourningName, x: number, y: number, z: number, turn: number): void => g.at([x, y, z], turn, () => made.put(g, name));
  for (const [name, x, z, turn, up = 0] of MADE) put(name, x, Y + up + .012, z, turn);
  for (const z of ARCHES) for (const k of [.22, .78]) put('paper-lantern-white', face(z) + (rim(z) - face(z)) * k, Y + 4.38, z + .3, 0);
  return { ...all, things: [...all.things!, ...high.things, made.mesh(g)], draw: (dt, eye) => { all.draw?.(dt, eye); high.draw(eye); } };
};

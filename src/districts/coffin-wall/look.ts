// What the coffin makers' street looks like: out of its plan (../quarter.ts), with their coffins, benches, wreaths and paper things in one more draw.
import { openMourning, type MourningName } from '../../look/catalogue/mourning';
import { Green } from '../../look/green/green';
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { Funeral, Moves } from './funeral';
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
  // the coffin that is carried past every door (funeral.ts), with a white lantern at each end and flowers on it, and its light
  const goes = new Moves(), c = new Green(), lamps = [...all.lamps ?? []], light = lamps.length; for (const [name, x, y, z, turn] of [['coffin', 0, 0, 0, 90], ['chrysanthemums', 0, .74, -.3, 0], ['chrysanthemums', .06, .74, .15, 80], ['paper-lantern-white', 0, .82, 1.35, 0], ['paper-lantern-white', 0, .82, -1.35, 0]] as const) c.at([x, y, z], turn, () => made.put(c, name));
  goes.group.add(made.mesh(c)); goes.group.traverse((o) => { o.frustumCulled = false; }); lamps.push({ at: [goes.light.x, goes.light.y, goes.light.z], colour: [1, .8, .58], power: 16, reach: 7, kind: 'lamp' });
  return { ...all, lamps, look: { ...all.look!, movers: [...all.look?.movers ?? [], ...goes.movers] }, carries(hands) { all.carries?.(hands); hands.carry(light, goes.light.x, goes.light.y, goes.light.z); }, begin: (game) => new Funeral(game, goes), things: [...all.things!, ...high.things, made.mesh(g), goes.group], draw: (dt, eye) => { all.draw?.(dt, eye); high.draw(eye); } };
};

// The look of a part that is made out of a list (quarter.ts): what the worker drew, the rail at the drop, and the benches and porters' things in one draw.
import { openWestMarket, type WestMarketName } from '../look/catalogue/west-market';
import { Green } from '../look/green/green';
import { streetThings } from '../look/street/look';
import type { Asked, Looks } from '../zone/city/district';
import { shapesOf } from '../zone/city/shapes';
import type { Ground } from '../zone/grounds';
import type { Quarter } from './quarter';
import { each } from '../core/breath';
import type { Drop } from './station-road/drop';

export const lookOf = (id: string, { plan, y, benches, things }: Quarter, edge: Drop, zone: Ground) => async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  // The hoist and several other bare platforms had a market mesh with no indices, drawn each time the camera turned through it.
  const [{ prints, ...drawn }, rail, market] = await Promise.all([shapesOf(id, { phone }), edge.railing(), benches.length || things.length ? openWestMarket() : null]);
  const here = [...streetThings(plan, prints), ...rail.things];
  if (market) {
    const g = new Green(), put = (name: WestMarketName, x: number, z: number, turn: number): void => g.at([x, y + .012, z], turn, () => market.put(g, name));
    for (const [x, z, turn] of benches) put('market-bench', x, z, turn + 180); await each(things, (t) => { put(...t); });
    here.push(market.mesh(g));
  }
  return { ...drawn, things: here, zone, draw: (_, eye) => { rail.draw(eye); } };
};

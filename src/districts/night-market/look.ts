// The market's hall for the city (src/zone/city/district.ts): the same as the free place's (src/night), moved to where it lies under the square. What is
// drawn is in shapes.ts, for a worker; here is what needs pictures, and what moves.
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { HALL, LIES } from '../../kit/wreck-hall';
import { lines } from '../../look/light/lines';
import type { Print, PrintName } from '../../look/market/prints';
import { laid } from '../../night/dress';
import { GROUND } from '../../night/ground';
import { standsAs } from '../../night/hall';
import { people } from '../../night/people';
import { card } from './card';
import { shines } from './colours';
import { Steam } from './steam';

/** as the hall hangs them; the one half of the great sign that still burns is lit again here, for the worker sends names and places only */
const painted = (all: readonly { name: string; at: Print['at'] }[]): Print[] => all.map(({ name, at }) => ({ name: name as PrintName, at, ...(name === 'market' ? { burns: 1 } : {}) }));

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  // (the art and the signs are fetched while the worker draws)
  const drawn = shapesOf(card.id, { phone }), [{ look, lamps, solids, ground }, { things, feet, shade, kept }] = await Promise.all([drawn, laid(drawn.then((d) => painted(d.prints)))]), steam = new Steam(LIES);
  // (what lies on a stall is there only if that stall stands so)
  for (const i of HALL.stalls.keys()) for (const how of ['whole', 'broken']) kept.show(`stall ${i + 1}: ${how}`, how === standsAs(i + 1));
  return {
    look: { ...look, damp: lines(shines(lamps, LIES)) }, things: [...things, steam.mesh], solids: [...solids, ...shade], lamps, at: LIES, ground: { solids: [...ground.solids, ...feet] },
    draw: (dt, eye) => { steam.draw(dt, eye); }, end: () => { steam.dispose(); }, zone: { ...GROUND, spots: card.spots }, begin: (game) => people(game, LIES),
  };
};

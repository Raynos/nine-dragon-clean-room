// The market's hall for the city (src/zone/city/district.ts): the same as the free place's (src/night), moved to where it lies under the square.
import { CARDS, type Looks } from '../../zone/city/district';
import { LIES } from '../../kit/wreck-hall';
import { dressed } from '../../night/dress';
import { GROUND } from '../../night/ground';
import { lines } from '../../look/light/lines';
import { people } from '../../night/people';
import { card } from './card';
import { colours, hanging, shines } from './colours';
import { Steam } from './steam';

export const load = async (): Promise<Looks> => {
  // (the way on down into The Well is there once that has its own flights and the gate at their head)
  const m = await dressed(true, CARDS.some((c) => c.id === 'the-well' && !!c.spots['stair-head']));
  colours((m.look.shapes as Record<string, Parameters<typeof colours>[0]>).peace!, m.lamps);
  if (m.look.green) hanging(m.look.green);
  const steam = new Steam(LIES);
  return {
    look: Object.assign(m.look, { lens: m.lens, damp: lines(shines(m.lamps, LIES)) }), things: [...m.things, steam.mesh], solids: m.solids, lamps: m.lamps, at: LIES, ground: { solids: m.ground.solids },
    draw: (dt, eye) => { m.draw(dt, {}); steam.draw(dt, eye); }, end: () => { steam.dispose(); }, zone: { ...GROUND, spots: card.spots }, begin: (game) => people(game, LIES),
  };
};

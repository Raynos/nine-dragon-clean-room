// The market's hall for the city (src/zone/city/district.ts): the same as the free place's (src/night), moved to where it lies under the square.
import { CARDS, type Looks } from '../../zone/city/district';
import { LIES } from '../../kit/wreck-hall';
import { dressed } from '../../night/dress';
import { GROUND } from '../../night/ground';
import { people } from '../../night/people';
import { card } from './card';

export const load = async (): Promise<Looks> => {
  // (the way on down into The Well is there once that has its own flights and the gate at their head)
  const m = await dressed(true, CARDS.some((c) => c.id === 'the-well' && !!c.spots['stair-head']));
  return {
    look: Object.assign(m.look, { lens: m.lens }), things: m.things, solids: m.solids, lamps: m.lamps, at: LIES, ground: { solids: m.ground.solids },
    draw: (dt) => m.draw(dt, {}), zone: { ...GROUND, spots: card.spots }, begin: (game) => people(game, LIES),
  };
};

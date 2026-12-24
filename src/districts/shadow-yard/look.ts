// What the shadow players' yards look like: out of their plan (../quarter.ts, ../quarter-look.ts), the two glowing sheets (sheet.ts), the puppets that are moved before the one (puppets.ts), and his
// own shadow on the other.
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { QUARTER } from './plan';
import { bird, puppets } from './puppets';
import { edge } from './shapes';
import { OwnShadow, sheets } from './sheet';
import { LAMP, SELF } from './where';
import { zone } from './zone';

const yards = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> {
  const made = await yards(o), cloths = typeof document === 'undefined' ? [] : sheets();
  return {
    ...made, ...(made.look && { look: { ...made.look, movers: [...made.look.movers ?? [], ...puppets(), ...bird()] } }), things: [...made.things ?? [], ...cloths],
    begin(game) {
      const own = new OwnShadow(() => game.him.group);
      return { draw() { const { x, z } = game.hero.pos; own.draw(Math.abs(x - LAMP.x) < SELF.half + 4 && z > SELF.z - 1 && z < LAMP.z + .5 && Math.abs(game.hero.pos.y - 64) < 6); }, stop() { own.end(); } };
    },
  };
}

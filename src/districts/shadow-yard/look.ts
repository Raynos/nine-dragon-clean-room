// What the shadow players' yards look like: out of their plan (../quarter.ts, ../quarter-look.ts), the two glowing sheets (sheet.ts), the puppets that are moved before the one (puppets.ts), and his
// own shadow on the other.
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { QUARTER } from './plan';
import { Clock, bird, puppets } from './puppets';
import { edge } from './shapes';
import { OwnShadow, sheets } from './sheet';
import { LAMP, SELF, STAGE } from './where';
import { zone } from './zone';

const yards = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> {
  const made = await yards(o), clock = new Clock(), cloths = typeof document === 'undefined' ? [] : sheets();
  return {
    ...made, ...(made.look && { look: { ...made.look, movers: [...made.look.movers ?? [], ...puppets(clock), ...bird()] } }), things: [...made.things ?? [], ...cloths],
    begin(game) {
      const own = new OwnShadow(() => game.him.group);
      return { draw(dt: number) { const { x, z } = game.hero.pos; clock.tick(dt, !!game.fight.fighter.act && Math.hypot(x - STAGE.x, z - STAGE.wall) < 18); own.draw(Math.abs(x - LAMP.x) < SELF.half + 4 && z > SELF.z - 1 && z < LAMP.z + .5 && Math.abs(game.hero.pos.y - 64) < 6); }, stop() { own.end(); } };
    },
  };
}

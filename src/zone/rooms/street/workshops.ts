import type { Shapes } from '../../city/shapes';
import type { BuiltRoom } from '../open/sites';
import type { StreetBlock } from './block';
import { StreetFrame, type Frame } from './build';
import { streetRooms } from './rooms';
import { finishes, shopfront, type Finish } from './shopfront';
import type { StreetSite } from './plan';

export function workshops(b: StreetBlock, style: keyof typeof finishes) {
  return fitted(b, finishes[style], shopfront);
}

// Furniture is built with the district, never when a city card is read.
export function fitted<T extends Omit<Finish, 'pattern'>>(b: StreetBlock, skin: T,
  decorate: (f: Frame, room: BuiltRoom, site: StreetSite, style: T) => void) {
  const { card, rooms, trades } = b;
  let made: BuiltRoom[] | undefined;
  function houses(): BuiltRoom[] {
    if (!made) made = streetRooms(card.id, rooms, q => ({
      trade: trades[q.id] ?? 'home', cloth: skin.cloth, trim: skin.colour, warm: skin.warm,
      setDown: skin.setDown, footway: skin.footway, sideBench: skin.sideBench,
    }));
    return made;
  }
  const shapes: Shapes = ({ phone }) => {
    const street = new StreetFrame(phone);
    houses().forEach((room, i) => {
      const site = rooms[i];
      street.house(room);
      street.local(site.foot, site.turn, f => decorate(f, room, site, skin));
    });
    const levels = [...new Set(rooms.map(q => q.foot[1]))].sort((a, b) => a - b);
    return street.finish(card.id, levels);
  };
  return { shapes, houses };
}

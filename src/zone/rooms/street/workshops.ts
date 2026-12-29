import type { Shapes } from '../../city/shapes';
import type { BuiltRoom } from '../open/sites';
import type { StreetBlock } from './block';
import { StreetFrame } from './build';
import { streetRooms } from './rooms';
import { finishes, shopfront } from './shopfront';

// Furniture is built with the district, never when a city card is read.
export function workshops(b: StreetBlock, style: keyof typeof finishes) {
  const skin = finishes[style], { card, rooms, trades } = b;
  let made: BuiltRoom[] | undefined;
  function houses(): BuiltRoom[] {
    if (!made) made = streetRooms(card.id, rooms, q => ({
      trade: trades[q.id] ?? 'home', cloth: skin.cloth, trim: skin.colour, warm: skin.warm,
    }));
    return made;
  }
  const shapes: Shapes = ({ phone }) => {
    const street = new StreetFrame(phone);
    houses().forEach((room, i) => {
      const site = rooms[i];
      street.house(room);
      street.local(site.foot, site.turn, f => shopfront(f, room, site, skin));
    });
    const levels = [...new Set(rooms.map(q => q.foot[1]))].sort((a, b) => a - b);
    return street.finish(card.id, levels);
  };
  return { shapes, houses };
}

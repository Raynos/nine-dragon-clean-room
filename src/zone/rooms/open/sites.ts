// A district imports just its own records. The offline survey can use the
// type alone, without linking room furniture or a city's other districts.
import type { Shape, V3 } from '../../../look/parts/shape';
import { BODY_C, M } from '../../../metrics';
import { overlap, type Room } from '../../city/cut';
import type { Stands } from '../../people';
import { insideOf, peopleIn, type InsideAt } from './inside';
import type { KindId } from './kinds';
import { drawRoom, inCity, makeRoom, shadeIn, solidIn, STEP, type Made, type RoomLine } from './room';

export interface RoomSite {
  id: string;
  /** The district that counts this room, and the loaded ground that builds it. */
  owner: string;
  area: string;
  purpose: 'route' | 'fight' | 'trade' | 'home' | 'secret';
  /** Outside lower middle of the opening in city metres. Positive local z
   *  faces the street, along [sin(turn), 0, cos(turn)] with turn in degrees. */
  foot: V3;
  turn: number;
  hole: RoomLine['hole'];
  /** Clear dimensions. The centre lies aside metres along local x. */
  wide: number;
  deep: number;
  high: number;
  aside?: number;
}

export type RoomRecord = RoomSite & (
  { kind: KindId; seed: number; flip?: boolean; outside?: RoomLine['outside'] } |
  { make(site: RoomSite): Made }
) & {
  /** Runs inside the room's own local frame. Through and fight builders can
   *  supply a different shell matching the solids and shade from make(). */
  draw?(shape: Shape, made: Made, phone: boolean, near?: Shape): void;
  /** Authored interactions and residents use city positions. A through lane
   *  with neither uses nor stands needs no counter and no fabricated keeper. */
  play?(made: Made, site: RoomSite): InsideAt | undefined;
  people?(made: Made, site: RoomSite): readonly Stands[];
};

export interface BuiltRoom {
  site: RoomSite;
  made: Made;
  foot: V3;
  turn: number;
  cut: Room;
  inside?: InsideAt;
  people: readonly Stands[];
  solids: ReturnType<typeof solidIn>;
  shade: ReturnType<typeof shadeIn>;
  draw(shape: Shape, phone: boolean, near?: Shape): void;
}

/** Draw, shadow and collide in the district's frame. Keep the portal, light
 *  field, people and play in the city even for offset districts like The Well. */
export function assembleRooms(area: string, records: readonly RoomRecord[], origin: V3 = [0, 0, 0]): BuiltRoom[] {
  const rooms: BuiltRoom[] = [];
  for (const site of records) {
    const { id, owner, foot, turn, wide, deep, high, hole, aside = 0 } = site;
    if (site.area !== area || !owner || !id) throw Error(`Unknown room or area for ${id} in ${area}`);
    if (rooms.some(r => r.site.id === id)) throw Error(`duplicate room ${id}`);
    if (![...foot, turn, wide, deep, high, aside, hole.high, hole.wide].every(Number.isFinite) ||
        deep <= 0 || hole.high > high || hole.high - STEP <= 2 * (BODY_C + M.bodySkin) ||
        hole.wide <= 2 * (M.bodyRadius + M.bodySkin) || hole.wide + 2 * Math.abs(aside) > wide + .001)
      throw Error(`Invalid opening for ${id}`);
    const made = 'make' in site ? site.make(site) : makeRoom({
      id, wide, deep, high, hole, aside, kind: site.kind, seed: site.seed, flip: site.flip, outside: site.outside,
    });
    const { line } = made;
    if (line.id !== id || line.wide !== wide || line.deep !== deep || made.high !== high || (line.aside ?? 0) !== aside ||
        line.hole.wide !== hole.wide || line.hole.high !== hole.high)
      throw Error(`Builder changed the identity or dimensions of ${id}`);
    if (made.front === 'counter') throw Error(`${id} serves the street and is not a walk-in`);
    const cut: Room = { id, group: area, box: inCity([made.cut], foot, turn)[0]! };
    const other = rooms.find(r => overlap(cut.box, r.cut.box));
    if (other) throw Error(`Rooms overlap, ${id} and ${other.site.id}`);
    const local: V3 = [foot[0] - origin[0], foot[1] - origin[1], foot[2] - origin[2]];
    const inside = site.play ? site.play(made, site) : made.uses.length ? insideOf(made, foot, turn) : undefined;
    rooms.push({
      site, made, foot, turn, cut, inside,
      people: site.people ? site.people(made, site) : peopleIn(made, foot, turn, id),
      solids: solidIn(made, local, turn), shade: shadeIn(made, local, turn),
      draw(shape, phone, near) {
        shape.at(local, turn, () => {
          if (site.draw) site.draw(shape, made, phone, near);
          else drawRoom(shape, made, phone, near);
        });
      },
    });
  }
  return rooms;
}

import { BRASS, DARK, STEEL } from '../../../look/things/make';
import type { Frame, Finishes } from './build';
import { buildWalk, StreetFrame } from './build';
import { gallery, endOf, heightOf, STOREY } from './gallery';
import { type Bridge, type Bay } from './courts';
import type { StreetSite } from './plan';
import type { Skin } from './walls';
import type { Life } from './rooms';
import type { BuiltRoom } from '../open/sites';
import type { StreetBlock } from './block';
import type { Shapes } from '../../city/shapes';
import { streetRooms } from './rooms';
import { clad } from './walls';
import { crossway } from './span';

export type Wear = Finishes & Skin & Pick<Life, 'cloth' | 'warm'> & { paint: Life['trim'] };
export interface CourtStyle {
  finish: Wear;
  landing(f: Frame, leg: Bridge): void;
  roof(f: Frame, wing: Bay, top: number): void;
  floor(f: Frame, wing: Bay, level: number): void;
  room(f: Frame, house: BuiltRoom, q: StreetSite, i: number): void;
}

function joists(f: Frame, plan: Bay, style: Wear): number {
  const { depth, length, walk } = plan, edge = length / 2, limit = endOf(plan);
  // Longitudinal members tie into every crossbeam. On the windward
  // face of the deck the rivet strips also seal the exposed plank ends.
  for (const z of [-depth - walk + .18, -depth, 0, walk - .18])
    f.block([-limit, -.52, z - .105], [limit, -.223, z + .105], style.trim);
  const bays = Math.ceil(2 * limit / 3.46);
  for (let j = 0; j <= bays; j++) {
    const x = -limit + .18 + (limit * 2 - .36) * j / bays;
    f.block([x - .086, -.69, -depth - walk], [x + .086, -.505, walk], style.body);
    if (!f.phone) for (const z of [-depth, 0])
      f.s.box([x - .12, -.68, z - .167], [x + .122, -.48, z + .168], STEEL);
  }
  for (let i = 0; i < plan.rows.length; i++) {
    const y = i * STOREY;
    // At the two sides the housings stand next to the stairwells.
    for (const z of [-depth - walk, walk]) {
      f.s.box([-limit, y - .189, z - .041], [limit, y - .033, z + .041], style.trim);
      if (f.phone) continue;
      for (let j = -limit + .67; j < limit; j += 1.53)
        f.s.box([j - .04, y - .15, z - .047], [j + .04, y - .062, z + .047], BRASS);
    }
    // The underside of the stairs has a channel for the wiring.
    for (const side of [-1, 1]) {
      const x = side * (edge + 3.72);
      for (const z of [-depth + .14, -.14]) {
        f.block([x - .079, y - .24, z - .074], [x + .079, y + (i + 1 < plan.rows.length ? STOREY - .2 : 1.36), z + .074], style.rim);
        f.s.box([x - .108, y + .195, z - .099], [x + .108, y + .263, z + .099], BRASS);
      }
    }
  }
  const roof = heightOf(plan) - .28, top = roof + .165;
  f.block([-edge - .13, roof, -depth - .24], [edge + .13, top, .24], style.trim, true, true, style.roof);
  for (const x of [-edge, edge])
    f.rail([x - .057, top, -depth - .18], [x + .057, top + 1.11, .18], style.rim, x < 0 ? 'x' : 'X');
  for (const z of [-depth - .18, .18])
    f.rail([-edge, top, z - .057], [edge, top + 1.11, z + .057], style.rim, z < 0 ? 'z' : 'Z');
  return top;
}

function rest(f: Frame, { from, span }: Bridge, style: Wear): void {
  const { ends: [a, b], start, bottom } = span;
  if (!a || !b) return;
  for (const p of [a, b]) {
    const x = p.x === a.x ? p.x + .14 : p.x - .14;
    const end = p.z + .16;
    const land = span.steps > 0 ? start + span.run : start;
    // The bottom chord holds the apron. The upper stair rises away
    // from it. Both straight members bolt into the supporting wall.
    if (span.steps === 0) {
      const rear = from.depth + from.walk;
      const reach = start === from.walk ? -rear : start;
      const y = bottom - (reach < 0 ? 1.53 : .658);
      f.block([x - .138, y, reach], [x + .138, y + .202, end], style.body);
      f.block([x - .112, bottom - .43, reach], [x + .112, bottom - .212, end], style.rim);
      if (reach < 0) {
        const n = Math.ceil((end - reach) / 2.34);
        for (let i = 0; i <= n; i++) {
          const z = reach + .08 + (end - reach - .16) * i / n;
          f.block([x - .081, y + .14, z - .082], [x + .081, bottom - .41, z + .081], STEEL);
        }
      }
    } else if (end > land)
      f.block([x - .117, bottom - .39, land], [x + .117, bottom - .19, end], style.rim);
    if (!f.phone) f.s.box([x - .126, bottom - .41, end - .16], [x + .126, bottom - .156, end], DARK);
  }
}

export function housesOf(b: StreetBlock, style: Wear): () => BuiltRoom[] {
  let made: BuiltRoom[] | undefined;
  return () => made ??= streetRooms(b.card.id, b.rooms, q => ({ trade: b.trades[q.id] ?? 'home',
    trim: style.paint, cloth: style.cloth, warm: style.warm, footway: true }));
}
export function drawCourt(street: StreetBlock, wings: Bay[], bridges: Bridge[], style: CourtStyle) {
  const houses = housesOf(street, style.finish);
  const shapes: Shapes = ({ phone }) => {
    const into = new StreetFrame(phone), levels = new Set<number>();
    for (const wing of wings) {
      const g = gallery(wing);
      into.local(wing.at, wing.turn, f => {
        buildWalk(f, g, style.finish);
        const top = joists(f, wing, style.finish);
        style.roof(f, wing, top);
        for (let i = 0; i < wing.rows.length; i++) {
          levels.add(wing.at[1] + i * STOREY);
          style.floor(f, wing, i);
        }
      });
    }
    for (const b of bridges) into.local(b.from.at, b.turn, f => {
      crossway(f, b.span, style.finish);
      rest(f, b, style.finish);
      style.landing(f, b);
    });
    for (const [i, house] of houses().entries()) {
      const q = street.rooms[i]!;
      into.house(house);
      into.local(q.foot, q.turn, f => {
        clad(f, house, q, style.finish);
        style.room(f, house, q, i);
      });
    }
    return into.finish(street.card.id, [...levels].sort((a, b) => a - b));
  };
  return { houses, shapes };
}

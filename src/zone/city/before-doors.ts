// What hangs before the open rooms, for the lens. He stands inside, and the lens behind him is out over the street: a stall's cloth there, or the awning over the next shop, came between them and
// hid him. The street kit tells the lens of what hangs over a street's own way and 1.6 m beside it (over-way.ts); a door may look at a stall from its far side. So the same is
// read from what is drawn before every door that is cut out of the city (cut.ts), whoever drew it. Reckoned with the shapes, in their worker.
import { overWay } from '../../look/street/over-way';
import type { Room } from './cut';
import type { Drawn } from './shapes';

/** m from the front: from where, and as far as a lens may stand out there; and how wide it swings */
const NEAR = 0.3, FAR = 5.5, WIDE = 10;
/** m over the floor: what begins higher up is over the lens; and m2: what is smaller hides nobody */
const HIGH = 3.6, HIDES = 0.03;

/** (a row of shops says it by hand, `veiled`: read door by door, the 51 of The Well's rings gave 2,600 boxes, each neighbour's awning three times, and the whole drawing was gone through for every one) */
export function beforeDoors(is: Drawn, rooms: readonly Room[], id: string): Drawn {
  const mine = rooms.filter((r) => r.group === id && !is.veiled?.includes(r.id)); if (!mine.length) return is;
  const { look, at } = is, drawn = [...Object.values(look.shapes), ...(look.awnings ? [look.awnings] : [])] as unknown as Parameters<typeof overWay>[0], o = at ?? { x: 0, y: 0, z: 0 };
  const hangs = mine.flatMap(({ box: b }) => {
    const yaw = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, s = Math.sin(yaw), c = Math.cos(yaw), y = b.y - b.hy - o.y;
    return overWay(drawn, (is.solids ?? []) as Parameters<typeof overWay>[1], [NEAR, FAR].map((d) => ({ at: [b.x - o.x + s * (b.hz + d), y, b.z - o.z + c * (b.hz + d)] as const, free: WIDE })), 0).filter((q) => { const d = (q.x + o.x - b.x) * s + (q.z + o.z - b.z) * c - b.hz; /* (the front itself, and what is behind it, is the room's own) */ return d > NEAR && q.y - q.hy - y < HIGH && 4 * Math.max(q.hx * q.hy, q.hx * q.hz, q.hy * q.hz) > HIDES; });
  });
  return hangs.length ? { ...is, look: { ...look, lens: [...(look.lens ?? []), ...hangs] } as Drawn['look'] } : is;
}

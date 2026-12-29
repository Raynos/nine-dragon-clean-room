// The chalk window pierces the plaster next to the second upper door.
// The sill looks through to the same schoolroom from both sides.
import type { Box } from '../../zone/rooms/open/room';
import { assembleRooms, type BuiltRoom, type RoomRecord } from '../../zone/rooms/open/sites';
import { roomRecord } from '../../zone/rooms/street/rooms';
import { REVEAL, type StreetSite } from '../../zone/rooms/street/plan';
import { area, rooms, window } from './site';

function pierced(solids: readonly Box[]): Box[] {
  const pane = solids.find(({ at: [x, , z] }) => x > .5 && Math.abs(z + REVEAL / 2) < .001);
  if (!pane) throw new Error('Bell window has no jamb');
  const [x, y, z] = pane.at, [a, b, c] = pane.half;
  const { low, high } = window, l = window.x - window.half, r = window.x + window.half;
  if (l <= x - a || r >= x + a || high > y + b || low <= y - b) throw new Error('Bell window outside the wall');
  const part = (x0: number, x1: number, y0: number, y1: number): Box => ({
    at: [(x0 + x1) / 2, (y0 + y1) / 2, z], half: [(x1 - x0) / 2, (y1 - y0) / 2, c],
  });
  return [...solids.filter(b => b !== pane), part(x - a, x + a, y - b, low), part(x - a, x + a, high, y + b),
    part(x - a, l, low, high), part(r, x + a, low, high)];
}
function school(q: StreetSite, i: number): RoomRecord {
  const base = roomRecord(q, { trade: 'home', footway: true, trim: i < 5 ? [.13, .33, .36] : [.56, .28, .072],
    cloth: [.82, .75, .54], warm: i % 3 ? [1, .74, .39] : [.71, .88, .82] });
  if (q.id !== window.id || !('make' in base)) return base;
  return { ...base, make(site) {
    const made = base.make(site);
    return { ...made, solids: pierced(made.solids), shade: pierced(made.shade) };
  } };
}
let built: BuiltRoom[] | undefined;
export function houses(): BuiltRoom[] { return built ??= assembleRooms(area, rooms.map(school)); }

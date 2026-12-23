// The room over the theatre without its loose things: walls, beds and kitchen from its plan, and what of all that stops him, the lens and the light.
import type { Solid } from '../core/place';
import { Shape } from '../look/parts/shape';
import { dressRoom } from '../look/things/room';
import type { Sheet } from '../plan/rooms/sheet';
import { DOOR, ROOM, SHELF, TABLE, WINDOW } from './spots';

const { wide: W, deep: D, high: H } = ROOM;
const SHEET: Sheet = {
  id: 'rooms over the theatre', in: 'block', storey: 0, bays: [0, 0, 1, 1], /* (a home would hang its washing right before the lens) */ job: 'route', plan: [Array.from({ length: D }, () => 'R'.repeat(W)).join('\n')], doors: [{ at: `R z${D} ${DOOR.from}-${DOOR.to}`, to: 'street:stair' }],
  who: 'Players who live where they work', things: 'bunk .5 1.35 e; bunk .5 3.5 e; wardrobe .34 5.3 e; stove 3.4 5.66; sink 4.6 5.7; cabinet 5.55 5.72; altar 1.9 .26; bed 7.9 .68',
  one: 'One table and five chairs', gives: 'rest: his bed', enter: 'Nobody is in', outside: 'A lit window over the terrace',
};
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Solid => ({ tone: 'wall', x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });

export function solidsOf(s = new Shape()): { d: ReturnType<typeof dressRoom>; solids: Solid[]; light: Solid[]; lens: Solid[] } {
  const d = dressRoom(s, SHEET, { high: H, taste: 'old', finish: { lamp: 'bulb', light: [1, 0.7, 0.42] }, stacked: false, windows: [`R z0 ${WINDOW.from}-${WINDOW.to}`], view: 'open', seed: 3 });
  const walls = d.solids.map(([a, b]) => box(a[0], b[0], a[1], b[1], a[2], b[2])), T = 0.3, shut = [box(WINDOW.from, WINDOW.to, 0, H, -T, 0), box(DOOR.from, DOOR.to, 0, H, D, D + T)], over = [box(-T, W + T, H, H + T, -T, D + T), box(-T, W + T, -T, 0, -T, D + T)];
  const stands = [...d.placed.map(({ thing: q }) => box(q.x - q.hx, q.x + q.hx, 0, q.high, q.z - q.hz, q.z + q.hz)), box(SHELF.x - SHELF.deep / 2, W, 0, 2.75, SHELF.z0, SHELF.z1), box(TABLE.x - 0.5, TABLE.x + 0.5, 0, 0.8, TABLE.z - 0.5, TABLE.z + 0.5), box(6.62, 6.82, 0, 1.93, 0.26, 1.46)];
  return { d, solids: [...walls, ...shut, ...over, ...stands], light: [...walls, ...over, box(DOOR.from, DOOR.to, 0, H, D, D + T)], lens: d.over.map(([a, b]) => box(a[0], b[0], a[1], b[1], a[2], b[2])) };
}

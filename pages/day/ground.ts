// A piece of street to live a day in: plain grey, and no part of the city. Homes behind the left wall and up on the gallery, stalls
// under it, a kitchen with stools, mahjong tables at the far end, a store and a works. Metres; up the street is -z.
import type { Place, Spot } from '../../src/residents/day';
import type { Net, Point } from '../../src/residents/ways';

export interface Box { x: number; y: number; z: number; w: number; h: number; d: number; turn?: number; tone: number }
export const LONG = 84, HALF = 5, UP = 3.2;
const boxes: Box[] = [], points: Record<string, Point> = {}, links: [string, string][] = [], places: Place[] = [];
const box = (x: number, y: number, z: number, w: number, h: number, d: number, tone = 0x8f8f8c): void => { boxes.push({ x, y: y + h / 2, z, w, h, d, tone }); };
const DARK = 0x24262a, WOOD = 0x7d6a55, PALE = 0xa6a49d;

box(0, -0.3, -LONG / 2, 70, 0.3, LONG + 44, 0x77777a);
// the street itself, a point every six metres
const S = Array.from({ length: LONG / 6 + 1 }, (_, i) => `street ${i}`);
S.forEach((id, i) => { points[id] = [0, 0, -i * 6, 3]; if (i) links.push([S[i - 1], id]); });

/** a wall along z with doors in it, and a dark room behind each */
function wall(x: number, side: 1 | -1, y: number, high: number, from: number, to: number, doors: readonly number[]): void {
  let z = from;
  for (const d of [...doors, NaN]) { const end = Number.isNaN(d) ? to : d + 0.6; if (z - end > 0.01) box(x + side * 0.15, y, (z + end) / 2, 0.3, high, z - end, PALE); if (!Number.isNaN(d)) { box(x + side * 0.15, y + 2.15, d, 0.3, high - 2.15, 1.2, PALE); z = d - 0.6; } }
  for (const d of doors) { box(x + side * 2.9, y, d, 0.2, 2.4, 3, DARK); for (const s of [-1, 1]) box(x + side * 1.6, y, d + s * 1.4, 2.6, 2.4, 0.2, DARK); box(x + side * 1.6, y + 2.3, d, 2.8, 0.15, 3, DARK); box(x + side * 1.6, y, d, 2.8, 0.02, 3, DARK); }
}
const nearest = (z: number): string => S[Math.round(-z / 6)];
/** a door: a point before it, one behind it out of sight */
function door(id: string, x: number, side: 1 | -1, y: number, z: number, from: string, tags: readonly string[]): void {
  points[`before ${id}`] = [x - side * 0.8, y, z, 0]; points[id] = [x + side * 2.2, y, z + 0.7, 0]; points[`in ${id}`] = [x + side * 1.1, y, z, 0];
  links.push([from, `before ${id}`], [`before ${id}`, `in ${id}`], [`in ${id}`, id]); places.push({ id, tags, inside: true });
}
const LEFT = Array.from({ length: 12 }, (_, i) => -4 - i * 6);
wall(-HALF, -1, 0, 6.5, 4, -LONG, LEFT);
LEFT.forEach((z, i) => door(i === 10 ? 'store' : i === 3 || i === 7 ? `works ${i}` : `home ${i}`, -HALF, -1, 0, z, nearest(z), i === 10 ? ['store'] : i === 3 || i === 7 ? ['works'] : ['home']));

// the stair and the gallery: homes above, stalls below
const G = Array.from({ length: 9 }, (_, i) => -30 - i * 6);
points['stair foot'] = [6.2, 0, -16, 0]; points['stair head'] = [6.2, UP, -24, 0]; links.push([nearest(-16), 'stair foot'], ['stair foot', 'stair head']);
for (let i = 0; i < 16; i++) box(6.2, 0, -16.25 - i * 0.5, 1.6, (i + 1) * (UP / 16) - 0.05, 0.5, 0x86847e);
box(6.2, UP - 0.2, -51.5, 2.4, 0.2, 55, 0x86847e); box(5.05, UP, -51.5, 0.08, 0.9, 55, WOOD);
for (let z = -26; z > -79; z -= 6) box(5.1, 0, z, 0.2, UP - 0.2, 0.2, WOOD);
wall(7.4, 1, UP, 3.3, -24, -79, G); wall(7.4, 1, 0, UP, 4, -79, []);
G.forEach((z, i) => { const id = `up ${i}`; points[id] = [6.2, UP, z, 0.35]; links.push([i ? `up ${i - 1}` : 'stair head', id]); door(`upstairs ${i}`, 7.4, 1, UP, z, id, ['home']); });

const spot = (x: number, z: number, face: number, seat?: number, y = 0): Spot => ({ at: [x, y, z], face, ...(seat && { seat }) });
const R = Math.PI / 2;
/** open to the street: a point beside it, and where people stand or sit */
function open(id: string, x: number, z: number, tags: readonly string[], spots: readonly Spot[], round?: readonly string[]): void { points[id] = [x, 0, z, 0]; links.push([nearest(z), id]); places.push({ id, tags, spots, ...(round && { round }) }); }
for (let i = 0; i < 7; i++) { const z = -31 - i * 6; box(5.2, 0, z, 0.8, 0.85, 2.4, WOOD); open(`stall ${i}`, 4.2, z + 1.8, ['stall'], [spot(6.2, z + 0.4, -R), spot(6.2, z - 0.7, -R)]); }
// the kitchen: a counter, the stove behind it, stools in front
box(3.2, 0, -8, 0.7, 0.95, 5, WOOD); box(5.8, 0, -8, 0.8, 0.8, 4, DARK); points['kitchen side'] = [4.6, 0, -4.6, 0];
open('kitchen', 4.6, -5.6, ['kitchen'], [spot(4.9, -7.4, R), spot(4.4, -8.8, -R)]);
links.splice(links.findIndex(([, b]) => b === 'kitchen'), 1); links.push([nearest(-4.6), 'kitchen side'], ['kitchen side', 'kitchen']);
open('stools', 1.6, -8, ['food'], Array.from({ length: 5 }, (_, i) => spot(2.45, -6 - i, R, 0.46)));
for (let i = 0; i < 5; i++) box(2.45, 0, -6 - i, 0.34, 0.45, 0.34, WOOD);
const table = (id: string, x: number, z: number, tags: readonly string[]): void => {
  box(x, 0, z, 0.9, 0.74, 0.9, WOOD); const seats = [spot(x - 0.8, z, R, 0.46), spot(x + 0.8, z, -R, 0.46), spot(x, z - 0.8, 0, 0.46), spot(x, z + 0.8, Math.PI, 0.46)];
  for (const s of seats) box(s.at[0], 0, s.at[2], 0.34, 0.45, 0.34, WOOD); points[id] = [x - 1.3, 0, z + 1.3, 0]; links.push([S[S.length - 1], id]); places.push({ id, tags, spots: seats });
};
for (let i = 0; i < 4; i++) table(`table ${i}`, -6 + i * 4, -90, ['mahjong']);
for (let i = 0; i < 4; i++) table(`eating ${i}`, -6 + i * 4, -95, ['food']);
// corners to talk at: two and two, face to face
for (let i = 0; i < 5; i++) { const z = -13 - i * 14; open(`corner ${i}`, -2.4, z, ['corner'], [spot(-3.6, z + 0.5, Math.PI), spot(-3.6, z - 0.5, 0), spot(-3, z, -R), spot(-4.3, z + 0.3, 2.4), spot(-4.3, z - 0.3, 0.7)]); }
// whoever works along the street: from one of its points to two others, and back
for (let i = 1; i < 13; i++) places.push({ id: S[i], tags: ['street'], spots: [{ at: [i % 2 ? 1.8 : -1.8, 0, -i * 6], face: i % 2 ? R : -R }], round: [S[Math.min(13, i + 3)], S[Math.max(1, i - 2)]] });
{ const p = places.find((x) => x.id === 'store')!; (p as { round?: readonly string[] }).round = ['stall 0', 'stall 4']; }

export const NET: Net = { points, links };
export const PLACES: readonly Place[] = places;
export const BOXES: readonly Box[] = boxes;

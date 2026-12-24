// Where the places of mission 6 lie in the city. Each is told in its own metres, as it always was (AtDoor, m3/where.ts); the fight, and whoever is in it, are the city's. Whoever needs
// both (she stands on the roof, and is a foe) asks `seat`: the city's game, and the doorway through which a point or a direction goes from the one to the other.
import type { Game, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { RED_DOOR } from '../../districts/red-door/doorway';
import type { Box } from '../../zone/city/district';
import { Doorway } from '../m3/where';

/** The theatre's roof: 24 by 14 m, 50 m over the terrace, both as the story has them. Its zero is the sill of the brick doorway he stands in, which looks out over the terrace */
export const ROOF_AT = new Doorway(RED_DOOR.to(-5.34, 49.3, -8), RED_DOOR.out);
/** What the plain city has in the middle of that roof: a stair house that opens the other way, and a tank. Out while the story has its own there (tests/one/one-more-cut.test.ts: these seven pieces and no other) */
export const CLEARED: readonly Box[] = [{ min: { x: 168.18, y: 241.95, z: 34.35 }, max: { x: 177.16, y: 244.93, z: 43.37 } }, { min: { x: 167.63, y: 241.95, z: 31.02 }, max: { x: 171.13, y: 245.45, z: 33.72 } }];
/** The house as it falls, and after it the theatre's aisle: two closed places in the open air 66 m from the theatre, where nothing of the city is. Neither is there unless he is in it */
export const FALL_AT: Vec = { x: 106, y: 200, z: 36 }; export const AISLE_AT = new Doorway({ x: 106, y: 205, z: 52 }, 0);

/** The terrace once the theatre lies on it, in the heap's own metres (districts/red-door/fallen.ts): x along the wall that was, z out from it to the rail. Told at the wide place by the heap's south end, and on the way they cleared along the rail */
export const HEAP_AT = new Doorway(RED_DOOR.to(-5.34, -0.7, -7.01), RED_DOOR.out);
const mark = (x: number, y: number, z: number, facing: number): Mark => ({ at: { x, y: y + 0.05, z }, facing }), PI = Math.PI;
/** on the terrace in front of the theatre and on its roof, in the roof's metres, as the beats call them */
export const ROOF_MARKS: Readonly<Record<string, Mark>> = { foot: mark(-1.5, -50, 13.5, PI), table: mark(3.4, -50, 13.2, PI), yun: mark(2.6, -50, 13.6, PI), edge: mark(0.6, 0, 6.8, PI), hoist: mark(-8.6, 0.12, 5.6, PI), doorway: mark(0, 0, 0, 0), roof: mark(1, 0, 4, PI) };
export const HEAP_MARKS: Readonly<Record<string, Mark>> = { start: mark(9, 0, 15.8, PI / 2), zhen: mark(18, 0, 15.2, 2.6), 'zhen-eye': mark(19.35, 0, 13.95, 0) };

export interface Seat { readonly city: Game; readonly door: Doorway }
const seats = new WeakMap<Game, Seat>(), HERE = new Doorway();
export const sits = (game: Game, city: Game, door: Doorway): Game => { seats.set(game, { city, door }); return game; };
/** (with nothing said, a place's metres are the game's own) */
export const seat = (game: Game): Seat => seats.get(game) ?? { city: game, door: HERE };
/** a mark of that place, in the city */
export const inCity = (door: Doorway, m: Mark): Mark => ({ ...m, at: door.to(m.at.x, m.at.y, m.at.z), facing: m.facing + door.out });
/** he is there, and looks that way: both in the place's own metres */
export function puts(game: Game, at: Vec, facing = game.hero.facing): void { const { city, door } = seat(game); city.hero.teleport(door.to(at.x, at.y, at.z), facing + door.out); }

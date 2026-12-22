// The kit's test rooms (pages/kit): one grey room for each thing the missions need. A room is found by folder: a file in
// rooms/ that exports `rooms`. Its game is plain numbers with no renderer, so the tests, a bot and the page all play the
// same one; its view draws it.
//
// Cost of the ward and the theatre (K4b), measured as in bout.ts: a whole frame with its tick 1.4 and 1.8 ms in the middle, 2.4 and
// 3.0 one in twenty, 35 to 37 draws.
import type { ThumbKit } from '../ui/touch';
import type { Look } from '../actors/mover';
import type { Action } from '../core/input';
import type { Vec } from '../core/hook';
import { Physics } from '../core/physics';
import { Place } from '../core/place';
import { M } from '../metrics';
import type { Built } from '../page/ground';
import type { Page } from '../page/engine';
import { Carrier } from './carry';
import { KitPad, type Buttons } from './pad';

/** a button offered now, in as few words as will do */
export interface Offer { press: Action; text: string; /** hold it this long (s), and how far it is, 0 to 1 */ hold?: number; far?: number }
export interface Shot { tilt: number; boom: number; rise: number; side: number }
export interface Game {
  /** what he is to do, as the mission says it */
  readonly goal: string;
  readonly ended: 'done' | 'failed' | null;
  /** once a tick, after he has moved */
  tick(c: Buttons, look: Look): void;
  readonly offer?: Offer | null;
  /** the discs under a thumb, where the usual three are not what he needs */
  readonly thumbs?: ThumbKit;
  /** what was said or happened, newest last; the page shows each for a while, and the tests read them */
  readonly said: string[];
  /** what the camera does for it, on top of where the player points it (actors/camera.ts, shot) */
  readonly shot?: Partial<Shot>;
  /** where the camera comes round to look from (its yaw) when the player leaves it alone for a moment */
  readonly lookFrom?: number;
  /** the way a thing goes that he is part of (rad): the camera turns as it turns, by as much */
  readonly heading?: number;
  /** a number the player watches: seconds, people */
  readonly count?: string;
}
export interface Bot { readonly pad: KitPad; think(look: Look): void }
export interface View { draw(dt: number, feet: Vec): void }
export interface Room {
  id: string; name: string; row: string;
  /** another body than Ren Tao's does the walking */
  legs?: string;
  /** what to press in here */
  keys: string;
  built(): Built;
  begin(place: Place, hero: Carrier): Game;
  /** `how`: 'well' finishes it; any other way he plays is one that must fail */
  bot(game: Game, hero: Carrier, how: string): Bot;
  view(game: Game, hero: Carrier, page: Page): View;
}

const files = import.meta.glob<{ rooms: Room[] }>('./rooms/*.ts');
export async function allRooms(): Promise<Room[]> { return (await Promise.all(Object.keys(files).sort().map((k) => files[k]()))).flatMap((f) => f.rooms); }

/** Plays a room with nobody looking. For the tests. */
export async function play(room: Room, o: { how?: string; secs?: number; yaw?: number; each?: (hero: Carrier, game: Game, t: number) => void } = {}): Promise<{ hero: Carrier; game: Game; t: number; place: Place }> {
  const built = room.built(), place = new Place(await Physics.create(), built.geo), start = built.stations[0];
  const hero = new Carrier(place, start.at, start.facing, built.catches), game = room.begin(place, hero), bot = room.bot(game, hero, o.how ?? 'well');
  const look = { yaw: o.yaw ?? start.facing + Math.PI, pitch: -0.08 };
  let t = 0;
  for (; t < (o.secs ?? 120) && !game.ended; t += M.tick) {
    bot.pad.now += M.tick; bot.think(look);
    hero.tick(bot.pad, look); game.tick(bot.pad, look); place.phys.step();
    o.each?.(hero, game, t);
  }
  return { hero, game, t, place };
}

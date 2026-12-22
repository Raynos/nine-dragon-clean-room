// The kit's rooms with a fight in them (pages/bout): as src/kit/room.ts, but the ground is a yard, whoever is there can be
// fought, and blows and the place itself can put him down. A room is found by folder: a file in bouts/ that exports `bouts`.
import type * as THREE from 'three/webgpu';
import type { Look } from '../actors/mover';
import { Fight } from '../combat/fight';
import type { FightControls } from '../combat/fighter';
import type { Anchor, Vec } from '../core/hook';
import { Physics } from '../core/physics';
import { Place, type Solid } from '../core/place';
import type { Foe } from '../foes/foe';
import { GridNav } from '../foes/nav';
import type { Hero } from '../hero/hero';
import { M } from '../metrics';
import type { CatchGeo } from '../move/catches';
import { Carrier } from './carry';
import type { Game } from './room';

export interface Yard { solids: Solid[]; spawn: Vec; facing: number; catches?: CatchGeo; /** what his hook takes hold of */ anchors?: Anchor[]; labels?: { text: string; x: number; y: number; z: number }[] }
export interface Scene { readonly fight: Fight; readonly hero: Carrier; readonly place: Place }
/** a hand on the buttons and a look: a bot of ours, or combat/bot.ts */
export interface Player { hand: FightControls & { now: number }; look: Look; think(): void }
export interface Bout<G extends Game = Game> {
  id: string; name: string; row: string; keys: string; level: number;
  yard(): Yard;
  begin(s: Scene): G;
  /** `how`: 'well' finishes it; any other way he plays is one that must fail */
  bot(game: G, s: Scene, how: string): Player;
  /** what the room draws and makes heard, besides the ground and everybody in it */
  view?(game: G, s: Scene, scene: THREE.Scene): { draw(dt: number, feet: Vec, eye: THREE.Camera): void; /** a body is there now: his (null), or a foe's */ wears?(foe: Foe | null, body: Hero): void };
}

const files = import.meta.glob<{ bouts: Bout[] }>('./bouts/*.ts');
export async function allBouts(): Promise<Bout[]> { return (await Promise.all(Object.keys(files).sort().map((k) => files[k]()))).flatMap((f) => f.bouts); }

/** the ground, him, and the fight on it */
export async function open(bout: Bout, seed: number | string = 1): Promise<Scene & { yard: Yard }> {
  const yard = bout.yard(), phys = await Physics.create(), at = { ...yard.spawn, y: yard.spawn.y + M.bodySkin }, place = new Place(phys, { solids: yard.solids, anchors: yard.anchors ?? [], updrafts: [], labels: yard.labels ?? [], spawn: at });
  const hero = new Carrier(place, at, yard.facing, yard.catches), x = yard.solids.flatMap((s) => [s.x - s.hx, s.x + s.hx]), z = yard.solids.flatMap((s) => [s.z - s.hz, s.z + s.hz]);
  const nav = new GridNav(phys, { min: { x: Math.min(...x), y: yard.spawn.y - 4, z: Math.min(...z) }, max: { x: Math.max(...x), y: yard.spawn.y + 5, z: Math.max(...z) } });
  const fight = new Fight({ place, hero, nav, level: bout.level, seed });
  hero.vital = { get hp() { return fight.fighter.hp; }, set hp(v: number) { fight.fighter.hp = v; }, get max() { return fight.fighter.maxHp; } } as Carrier['vital'];
  return { fight, hero, place, yard };
}

/** Plays a room with nobody looking. For the tests. */
export async function play<G extends Game>(bout: Bout<G>, o: { how?: string; secs?: number; seed?: number; each?: (s: Scene, game: G, t: number) => void } = {}): Promise<Scene & { game: G; t: number }> {
  const s = await open(bout as unknown as Bout, o.seed ?? 1), game = bout.begin(s), bot = bout.bot(game, s, o.how ?? 'well');
  let t = 0;
  for (; t < (o.secs ?? 120) && !game.ended; t += M.tick) {
    bot.think(); s.fight.tick(bot.hand, bot.look); game.tick(bot.hand, bot.look);
    o.each?.(s, game, t);
  }
  return { ...s, game, t };
}

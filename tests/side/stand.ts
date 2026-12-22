// A game of a side story on bare ground, for the tests: somebody plays it, or nobody does.
import { Mover } from '../../src/actors/mover';
import { Fight } from '../../src/combat/fight';
import { Rng } from '../../src/core/rng';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { GridNav } from '../../src/foes/nav';
import { M } from '../../src/metrics';
import { SideBot } from '../../src/side/bot';
import type { Game } from '../../src/side/game';
import { Playing } from '../../src/side/playing';

export interface Told { cues: string[]; sounds: string[] }
export async function stand(game: Game, level = 5, seed = 3, chose: Readonly<Record<string, string>> = {}): Promise<{ playing: Playing; fight: Fight; bot: SideBot; told: Told; falls: number; run(secs: number, wise?: boolean): number }> {
  const phys = await Physics.create(), floor = { tone: 'floor' as const, x: 0, y: -0.5, z: -20, hx: 45, hy: 0.5, hz: 60 };
  const place = new Place(phys, { solids: [floor, ...game.solids], anchors: [], updrafts: [], labels: [], spawn: game.start });
  const fight = new Fight({ place, hero: new Mover(place, { ...game.start }), level, seed, nav: new GridNav(phys, { min: { x: -14, y: -1, z: -16 }, max: { x: 14, y: 5, z: 14 } }) });
  const told: Told = { cues: [], sounds: [] }, playing = new Playing(game, fight, { cue: (n) => told.cues.push(n), sound: (n) => told.sounds.push(n), chose: (m) => chose[m] ?? null }), look = { yaw: 0, pitch: 0 }, bot = new SideBot(playing, look, seed);
  const idle = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
  const out = {
    playing, fight, bot, told, falls: 0,
    /** how long it took (s). It stops when he falls: a game is not won by somebody who had to get up again */
    run(secs: number, wise = true): number {
      let t = 0;
      for (; t < secs && !playing.over; t += M.tick) {
        if (wise) bot.think();
        playing.tick(wise ? bot.hands : { held: () => false, hit: () => false });
        fight.tick(playing.controls(wise ? bot.hand : idle), bot.eyes);
        if (fight.fighter.down) { out.falls++; return t; }
      }
      return t;
    },
  };
  return out;
}
export const rng = (seed: number | string = 1): Rng => new Rng(seed);

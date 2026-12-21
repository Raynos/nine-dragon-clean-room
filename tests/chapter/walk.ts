import { Mover } from '../../src/actors/mover';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { Game } from '../../src/game/game';
import { Stranger } from '../../src/game/stranger';
import { standOn } from '../../src/game/where';
import type { GameSave } from '../../src/game/state';
import { StackCity } from '../../src/ground/stack';
import { archiveLift } from '../../src/places/stack/archive';
import { rackRide } from '../../src/places/stack/rack';
import { switchLift } from '../../src/places/stack/switch-house';
import { stackRail } from '../../src/ground/stack-rail';
import { bakeGround } from '../../src/ground/bake';
import { FlatNav, pack, unpack } from '../../src/ground/flat-nav';
import { Hand } from '../../src/combat/bot';

const city = new StackCity();
let bake: Promise<FlatNav> | undefined;
export async function walk(seed = 'chapter', save?: GameSave) {
  standOn(city);
  const nav = await (bake ??= bakeGround(city).then((data) => new FlatNav(unpack(pack(data)))));
  const phys = await Physics.create(), place = new Place(phys, city.geo), rides = new Rides(phys, [stackRail(), switchLift(), rackRide(), archiveLift()]);
  const start = save?.spot.at ?? city.geo.spawn;
  const hero = new Mover(place, { ...start, y: start.y + .1 });
  const game = new Game({ place, hero, rides, cols: nav, seed, save });
  const hand = new Hand(), look = { yaw: -Math.PI / 2, pitch: -.08 };
  const tick = (n = 1) => { for (let i = 0; i < n; i++) { hand.now += 1 / 60; game.tick(hand, look); } };
  const run = (seconds: number, stop: () => boolean) => {
    const bot = new Stranger(game, rides, seed);
    bot.look.yaw = look.yaw;
    const trail: string[] = [];
    for (let i = 0; i < seconds * 60 && !stop(); i++) {
      bot.think();
      game.tick(bot.hand, bot.look);
      const text = game.log.tracked()?.step.text ?? 'end';
      if (text !== trail.at(-1)) trail.push(text);
    }
    return { trail, lost: bot.lost, at: { ...hero.pos }, down: game.downs, target: game.target(), saying: game.box?.now?.text, prompt: game.prompt?.text };
  };
  const put = (id: string) => { const p = game.at(id); hero.teleport({ ...p, y: p.y + .12 }); tick(20); };
  return { game, city, nav, phys, hero, rides, place, hand, look, tick, run, put };
}

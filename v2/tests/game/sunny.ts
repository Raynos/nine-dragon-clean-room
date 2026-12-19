// The game on the hand-built city, for a test to play: the same ground, way-finder and story as the page has, without
// its pictures. Who plays is game/stranger.ts, through the camera the page has.
import { Mover } from '../../src/actors/mover';
import { SpringCamera } from '../../src/actors/camera';
import { Framing } from '../../src/combat/framing';
import { TalkCam } from '../../src/game/talk-cam';
import { tallOf } from '../../src/town/game';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { Game } from '../../src/game/game';
import type { GameSave } from '../../src/game/state';
import { START } from '../../src/game/state';
import { Stranger } from '../../src/game/stranger';
import { groundOf, standOn } from '../../src/game/where';
import { bakeGround } from '../../src/ground/bake';
import { HandCity } from '../../src/ground/city';
import { FlatNav, type FlatData } from '../../src/ground/flat-nav';
import { SUNNY } from '../../src/ground/sunny';
import { M } from '../../src/metrics';
import { openRides } from '../../src/world/open-rides';

let made: Promise<{ city: HandCity; data: FlatData }> | null = null;
const ground = () => (made ??= (async () => { const city = new HandCity(SUNNY); return { city, data: await bakeGround(city) }; })());

export class Sunny {
  readonly cam: SpringCamera;
  readonly framing: Framing;
  readonly talk: TalkCam;
  readonly bot: Stranger;
  private n = 0;
  constructor(readonly city: HandCity, readonly game: Game, readonly hero: Mover, readonly rides: Rides, place: Place, seed: string | number, readonly aspect: number) {
    this.cam = new SpringCamera(place.phys);
    this.framing = new Framing(this.cam, game.fight); this.talk = new TalkCam(this.cam, place.phys);
    this.bot = new Stranger(game, rides, seed).holds(this.cam);
    this.cam.yaw = this.bot.look.yaw = Math.PI / 2;
  }
  /** one tick of play as the page has it, with a picture every second one; true when a picture was made */
  tick(): boolean {
    const { cam, bot, game, hero } = this;
    bot.look.yaw = cam.yaw; bot.look.pitch = cam.pitch;
    bot.think(); game.tick(bot.hand, bot.look);
    cam.yaw = bot.look.yaw; cam.pitch = bot.look.pitch;
    if (this.n++ % 2) return false;
    const dt = 2 * M.tick, fighting = game.fight.fighting;
    cam.yaw += game.turned; cam.riding = this.rides.carrying !== null; cam.outlook = this.rides.carrying?.outlook ?? null;
    const who = game.box?.who ?? game.shop?.who;
    this.framing.busy = !!who || game.framed; this.framing.update(dt, hero.pos, this.aspect);
    this.talk.update(dt, who, who ? game.folk.of(who).pos : null, hero.pos, this.aspect, who ? tallOf(who) : undefined);
    cam.update(dt, hero.pos, this.aspect, fighting ? undefined : { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) });
    return true;
  }
}
export async function beginSunny(seed: string | number = 1, o: { /** or what makes one, once the city stands: a fresh save says where the hero is in it */ save?: GameSave | (() => GameSave); aspect?: number } = {}): Promise<Sunny> {
  const { city, data } = await ground();
  standOn(city);
  const save = typeof o.save === 'function' ? o.save() : o.save;
  const phys = await Physics.create(), place = new Place(phys, city.geo), rides = new Rides(phys, openRides(city.places)), nav = new FlatNav(data), p = save ? save.spot.at : groundOf(START, nav);
  const hero = new Mover(place, { x: p.x, y: p.y + 0.1, z: p.z }), game = new Game({ place, hero, rides, cols: nav, save, seed });
  return new Sunny(city, game, hero, rides, place, seed, o.aspect ?? 402 / 874);
}

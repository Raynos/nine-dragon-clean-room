// A fight to test with: a bare 60 m floor (or the arena), a hero at a level, and the events written down.
import { SpringCamera } from '../../src/actors/camera';
import { Mover } from '../../src/actors/mover';
import { buildArena, type Arena } from '../../src/combat/arena';
import { Bot, Hand, type Skill } from '../../src/combat/bot';
import type { FightEvent } from '../../src/combat/events';
import { Fight, type FightSetup } from '../../src/combat/fight';
import type { Vec } from '../../src/core/hook';
import { Physics, type BoxCol } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import type { KindId } from '../../src/foes/data';
import { GridNav } from '../../src/foes/nav';
import { M } from '../../src/metrics';
import { rig } from '../bot';

export class Ring {
  readonly log: (FightEvent & { t: number })[] = [];
  readonly hand = new Hand();
  readonly look = { yaw: 0, pitch: 0 };
  bot: Bot | null = null;
  constructor(readonly fight: Fight) { fight.on((e) => this.log.push({ ...e, t: fight.time })); }
  get hero() { return this.fight.hero; }
  get fighter() { return this.fight.fighter; }

  tick(): void {
    if (this.bot) { this.bot.think(); this.fight.tick(this.bot.hand, this.bot.look); }
    else { this.hand.now += M.tick; this.fight.tick(this.hand, this.look); }
  }
  /** run on for `secs` of the player's clock, or until `stop` says so; true when it did */
  run(secs: number, stop?: () => boolean): boolean {
    for (let i = Math.round(secs / M.tick); i > 0; i--) { this.tick(); if (stop?.()) return true; }
    return false;
  }
  /** the bot plays through a real camera; `view` is called once a frame of `fps`, after the camera has moved */
  film(aspect: number, fps: number, view: (cam: SpringCamera) => void, before?: (cam: SpringCamera, dt: number) => void): void {
    const cam = new SpringCamera(this.fight.phys), skip = Math.round(1 / M.tick / fps), bot = this.bot!;
    cam.yaw = bot.look.yaw; bot.holds(cam);
    let n = 0;
    const tick = this.tick.bind(this);
    this.tick = () => {
      tick();
      if (++n % skip) return;
      before?.(cam, M.tick * skip);
      cam.update(M.tick * skip, this.hero.pos, aspect);
      if (this.fighter.fp === 0) view(cam);
    };
  }
  play(skill?: Skill, seed: number | string = 1, use?: Bot['use']): Bot { return (this.bot = new Bot(this.fight, skill, seed, use)); }
  /** awake foes of a kind, `d` metres out, evenly round the hero starting straight ahead (-z) */
  face(kinds: KindId[], d: number, level = this.fighter.level) {
    return kinds.map((k, i) => {
      const a = (i - (kinds.length - 1) / 2) * 0.7, p = this.hero.pos;
      const f = this.fight.spawn(k, level, { x: p.x - Math.sin(a) * d, y: p.y, z: p.z - Math.cos(a) * d });
      f.wake();
      return f;
    });
  }
  of<T extends FightEvent['type']>(type: T) { return this.log.filter((e): e is Extract<FightEvent, { type: T }> & { t: number } => e.type === type); }
}

/** the hero in the middle of a bare floor at y 50, looking north (-z) */
export async function ring(o: Partial<FightSetup> & { boxes?: BoxCol[]; at?: Vec } = {}): Promise<Ring> {
  const place = await rig(o.boxes ?? []), at = o.at ?? { x: 0, y: 50, z: 0 };
  const nav = o.nav ?? new GridNav(place.phys, { min: { x: -29, y: 48, z: -29 }, max: { x: 29, y: 66, z: 29 } });
  const r = new Ring(new Fight({ level: 1, seed: 7, ...o, place, hero: new Mover(place, at), nav }));
  r.run(0.1);
  return r;
}

export async function arenaRing(level: number, o: Partial<FightSetup> & { at?: Vec } = {}): Promise<Ring & { arena: Arena }> {
  const arena = buildArena(level), phys = await Physics.create(), place = new Place(phys, arena.geo);
  const nav = new GridNav(phys, arena.bounds);
  const r = new Ring(new Fight({ level, seed: 7, dens: arena.dens, wet: arena.wetAt, ...o, place, hero: new Mover(place, o.at ?? arena.geo.spawn), nav }));
  return Object.assign(r, { arena });
}

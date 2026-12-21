import type { Vec } from '../core/hook';
import type { Ride } from '../core/rides';
import type { Game } from '../game/game';
import { floorNear, point, world } from '../ground/atlas';
import { vec } from '../ground/city';
import { M } from '../metrics';
import type { P3 } from '../places/build';
import { RACK } from '../places/stack/rack';
import type { Offer } from './chapter';
import { CHALLENGES } from './challenges';

export const LAUNDRY_LIMIT = CHALLENGES.square.limit;
export const LAUNDRY_FLAGS = ['ladder', 'laundry-won'] as const;
const at = (p: P3): Vec => vec(world(p));
const timed = at(RACK.timed);
const practice = at(RACK.practice);
const crank = at(RACK.crank), landing = at(RACK.landing), radio = at(RACK.radio);
const roofFloor = point('radio').floor;
const stairhead = at([-87.5, 14, -39.5]);
const ladder = at(RACK.ladder), foot = at(RACK.foot);
const shaft = { x: ladder.x, z: -38.6 };
const bell = at([2, 5, -44]);
const near = (p: Vec, q: Vec, r: number, height = 1.5): boolean => Math.hypot(p.x - q.x, p.z - q.z) <= r && Math.abs(p.y - q.y) < height;

type Status = 'idle' | 'practice' | 'running' | 'finished' | 'expired';
export interface LaundryRace {
  status: Status;
  next: string | null;
  checkpoint: Vec | null;
  time: number;
  best: number | null;
}

export function readLaundryBest(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= LAUNDRY_LIMIT ? value : undefined;
}

/** The rack and ladder are public routes, including after the clock stops. */
export class Laundry {
  private readonly rack?: Ride;
  private status: Status = 'idle';
  private stage = 0;
  private ticks = 0;
  private rodeUp = false;
  private rackHint = false;
  private ladderHint = false;
  private climb?: { points: Vec[]; jumps: number };

  constructor(private readonly g: Game) { this.rack = g.rides.get(RACK.id); }

  private get active(): boolean { return this.status === 'practice' || this.status === 'running'; }

  get race(): LaundryRace {
    const { active, stage, rack, status } = this;
    const car = rack?.cars[0].pose;
    let next = 'Ring the temple bell', checkpoint = bell;
    if (stage === 0) {
      if (status === 'practice') { next = 'Reach Pigeon Roofs'; checkpoint = stairhead; }
      else if ((rack && rack.aboard !== null) || this.rodeUp) { next = 'Ride to Pigeon Roofs'; checkpoint = landing; }
      else if (rack?.at === 1) { next = 'Call the rack from the crank'; checkpoint = crank; }
      else { next = 'Board the laundry rack'; checkpoint = car ?? crank; }
    } else if (stage === 1) { next = 'Pass Mei’s rooftop radio'; checkpoint = radio; }
    return { status, next: active ? next : null, checkpoint: active ? checkpoint : null,
      time: this.ticks * M.tick, best: this.g.chapter?.challenges.best('square') ?? this.g.save.laundryBest ?? null };
  }

  tick(): void {
    const { g, rack } = this, { hero } = g;
    if (!rack) return;
    if (this.climb) this.moveOnLadder();
    if (!this.rackHint && near(hero.pos, crank, 4) && !g.fight.fighting) {
      this.rackHint = true;
      g.bark('mei.rack');
    }
    if (!this.ladderHint && !g.log.flag('ladder') && near(hero.pos, ladder, 4)) {
      this.ladderHint = true;
      g.bark('mei.ladder');
    }
    if (!this.active) return;
    if (g.fight.fighter.down) { this.expire('Laundry run ended'); return; }
    if (this.status === 'running' && ++this.ticks * M.tick >= LAUNDRY_LIMIT) {
      this.expire('Time is up · Practice or try again in the Goods Yard');
      return;
    }
    if (this.stage === 0) {
      if (rack.aboard !== null && rack.to === 1 && rack.cars[0].pose.y >= landing.y - 3) this.rodeUp = true;
      const reached = (rack.at === 1 && rack.aboard !== null) || (hero.grounded && near(hero.pos, landing, 2.1));
      const practising = this.status === 'practice';
      const onRoof = practising && hero.grounded && (near(hero.pos, stairhead, 2.1) ||
        (Math.abs(hero.pos.y - radio.y) < .8 && floorNear(hero.pos, .8)?.id === roofFloor));
      if (onRoof || (reached && (this.rodeUp || practising))) this.stage = 1;
    }
    if (this.stage === 1 && near(hero.pos, radio, 2.65)) {
      this.stage = 2;
      g.say('Temple bell · Take Covered Road to the Red Stair', 5);
    }
  }

  offer(add: Offer): void {
    const { g, rack } = this, { hero } = g;
    if (!rack || this.climb || (g.riding && g.rides.carrying !== rack)) return;
    if (rack.aboard !== null) {
      if (rack.at === 0) add(hero.pos, 1, 'Ride to Pigeon Roofs', () => rack.send(RACK.stops[1]));
      if (rack.at === 1) add(hero.pos, 1, 'Ride to the Goods Yard', () => rack.send(RACK.stops[0]));
      return;
    }
    if (rack.at === 0) add(crank, 1.75, 'Raise the laundry rack', () => {
      if (rack.send(RACK.stops[1])) g.say('Rack rising · Aim at the green ring and hook aboard.', 4);
    });
    if (rack.at === 1) add(crank, 1.75, 'Call the laundry rack', () => rack.send(RACK.stops[0]));
    if (rack.at === 0) add(landing, 1.65, 'Call the laundry rack', () => rack.send(RACK.stops[1]));
    if (g.log.flag('ladder')) {
      add(ladder, 1.45, 'Climb down the laundry ladder', () => this.startClimb(false));
      add(foot, 1.45, 'Climb up the laundry ladder', () => this.startClimb(true));
    } else add(ladder, 1.45, 'Kick down the laundry ladder', () => {
      g.log.raise('ladder');
      g.say('Laundry ladder · Shortcut to the Goods Yard');
    });
    add(bell, 2, 'Ring the temple bell', () => {
      g.ringBell(bell);
      if (this.active && this.stage === 2) this.finish();
    });
    if (this.active) add(this.status === 'practice' ? practice : timed, 1.65, 'End the laundry run', () => this.expire('Laundry run ended'));
    else {
      this.g.chapter!.challenges.offer(add, 'square',
        [timed, 1.65, 'Start the laundry time trial'],
        [practice, 1.65, 'Practice the laundry route'],
        mode => this.start(mode === 'timed' ? 'running' : 'practice'));
    }
  }

  private start(status: 'practice' | 'running'): void {
    this.status = status;
    this.stage = this.ticks = 0;
    this.rodeUp = false;
    this.rack?.send(RACK.stops[0]);
    this.g.bark(status === 'practice' ? 'mei.practice' : 'mei.lap');
    this.g.say(status === 'practice' ? 'Practice · Reach Pigeon Roofs, pass Mei’s radio, then ring the temple bell.' :
      'Laundry time trial · 90 seconds · Catch the rack, then pass the radio.', 4);
  }

  private expire(message: string): void {
    this.status = 'expired';
    this.g.say(message, 5);
  }

  private finish(): void {
    const { g, status } = this;
    this.status = 'finished';
    g.bark('tenant.bell');
    if (status === 'practice') { g.say('Laundry practice complete', 5); return; }
    const time = this.ticks * M.tick;
    const result = g.chapter!.challenges.complete('square', time);
    if (!result) return;
    if (result.best) { g.save.laundryBest = time; g.bark(result.first ? 'mei.lap-first' : 'mei.record'); }
    if (!g.log.flag('laundry-won')) g.log.raise('laundry-won');
    g.say(result.text, 6);
  }

  private startClimb(up: boolean): void {
    const from = up ? foot : ladder, to = up ? ladder : foot;
    const points = [from, { ...shaft, y: from.y }, { ...shaft, y: to.y }, to].map((p) => ({ ...p, y: p.y + .08 }));
    this.climb = { points, jumps: this.g.hero.jumps };
  }

  private moveOnLadder(): void {
    const { hero, fight } = this.g, { points, jumps } = this.climb!;
    const to = points[0], p = hero.pos;
    const dx = to.x - p.x, dy = to.y - p.y, dz = to.z - p.z, d = Math.hypot(dx, dy, dz);
    if (fight.fighter.down || hero.jumps !== jumps || hero.st !== 'move' || d > 15) { this.climb = undefined; return; }
    if (d < .07) {
      points.shift();
      if (points.length === 0) this.climb = undefined;
      return;
    }
    const k = Math.min(1, 4.6 * M.tick / d), moved = { x: 0, y: 0, z: 0 };
    this.g.fight.phys.move(hero.cap, dx * k, dy * k, dz * k, moved);
    if (Math.hypot(dx - moved.x, dy - moved.y, dz - moved.z) > d - .01) {
      this.climb = undefined;
      this.g.say('The laundry ladder is blocked');
      return;
    }
    hero.carry({ x: p.x + moved.x, y: p.y + moved.y, z: p.z + moved.z }, 0);
    Object.assign(hero.vel, { x: 0, y: 0, z: 0 });
  }
}

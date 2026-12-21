import type { FightEvent } from '../combat/events';
import type { Vec } from '../core/hook';
import { fromCar, toCar } from '../core/rides';
import { BENCH, CAB, CARS, seats, type Seat } from '../course/car-plan';
import { TrainNav } from '../foes/train-nav';
import type { Game } from '../game/game';
import type { District } from '../ground/atlas';
import { PLATFORMS } from '../ground/stack-rail';
import { M } from '../metrics';
import { LINE_ID } from '../world/open-rides';
import type { Offer } from './chapter';
import type { ChapterLine } from './dialogue';

const PRICE = 'price-on-your-arm';
export const PRICE_TRAIN = 'price-940';
export const PRICE_WAVES = ['price-wave-one', 'price-wave-two'] as const;
const FRONT = 0, MIDDLE = 1, REAR = 2;
const STATION = PLATFORMS.findIndex((p) => p.district === 'station');
const SQUARE = PLATFORMS.findIndex((p) => p.district === 'square');
const MARKET = PLATFORMS.findIndex((p) => p.district === 'market');
const PA: Partial<Record<District, ChapterLine>> = {
  square: 'pang.square', station: 'pang.station', market: 'pang.whistle', steps: 'pang.steps',
};
const CAB_DESK = { x: 0, y: 0, z: CAB.from - M.bodyRadius - 0.22 };
const ORIGIN = { x: 0, y: 0, z: 0 };
const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** Seat coordinates and facing in the car's own frame. The playable capsule stays by the bench in the aisle. */
export interface CarriageSeat extends Seat { car: number; index: number }

const BENCHES = CARS.map(({ cab }, car) => seats(cab).map((seat, index) => ({ ...seat, car, index })));
/** Two regulars per car. In the last car they face each other towards
 * the gangway. Leave Shan's window seat and the inspection hatch empty,
 * including during ordinary play before and after the broadcast. */
export const PASSENGER_SEATS: readonly (readonly CarriageSeat[])[] = BENCHES.map((options,car) => {
  if (car === REAR) return options.filter(s => (s.bench === 0 || s.bench === 2) && s.at.z === BENCH.first + BENCH.pitch * 2);
  return options.filter((s,i) => (s.bench === 1 || s.bench === 2) && options[i-1]?.bench !== s.bench);
});
const PLAYER_SEATS = BENCHES.map((options, car) => options.filter((seat) => !PASSENGER_SEATS[car].includes(seat)));

export class Carriage {
  private readonly rail;
  private readonly nav;
  private sitting: CarriageSeat | null = null;
  private announced = -1;
  private called940 = false;
  private stationEntry = false;
  private armedWave: 0 | 1 | 2 = 0;

  constructor(private readonly g: Game) {
    this.rail = g.rides.get(LINE_ID);
    this.nav = new TrainNav(this.rail, false);
    g.fight.on((e) => this.fought(e));
  }

  private get step() { return this.g.log.step(PRICE); }
  private get phase(): 'board' | 'inspection' | 'fight' | 'cab' | null {
    const goal = this.step?.goal;
    if (goal?.do === 'carriage') return goal.at;
    return goal?.do === 'scene' && goal.id === 'carriage-three' ? 'inspection' : null;
  }
  private get inside(): number | null { return this.rail.onTop ? null : this.rail.aboard; }
  private get completed(): 0 | 1 | 2 {
    const { log } = this.g;
    return log.flag(PRICE_WAVES[1]) ? 2 : log.flag(PRICE_WAVES[0]) ? 1 : 0;
  }
  get seat(): CarriageSeat | null { return this.sitting; }
  get readyForInspection(): boolean {
    if (this.inside !== REAR || !this.stationEntry || !this.g.hero.grounded) return false;
    const p = toCar(this.rail.cars[REAR].pose, this.g.hero.pos);
    return Math.abs(p.x) < 0.7 && Math.abs(p.z) < 0.8 && Math.abs(p.y) < 0.25;
  }

  rearWaitAt(i: number): Vec {
    const platform = PLATFORMS[i], { sideX, sideZ, door, wait: [x, y, z] } = platform;
    const pitch = (door === 0 ? 1 : -1) * this.rail.spec.pitch!;
    return { x: x + sideZ * pitch, y, z: z - sideX * pitch };
  }
  private doorAt(i: number): boolean { return this.rail.at === i && this.rail.doorOpen[REAR][PLATFORMS[i].door]; }
  private inLine(i: number, wait: Vec): boolean {
    const h = this.g.hero.pos, { sideX, sideZ } = PLATFORMS[i];
    return Math.abs((h.x - wait.x) * sideZ - (h.z - wait.z) * sideX) < 0.58;
  }
  rearBoardAt(i: number): Vec {
    const wait = this.rearWaitAt(i);
    return this.doorAt(i) && this.inLine(i, wait) && distance(this.g.hero.pos, wait) < 3.6 ? this.nav.point(REAR, 0) : wait;
  }
  // The inspection needs the original stop. Once it is over, both
  // platforms on the working section of the line can resume the mission.
  private returnStop(): number {
    const h = this.g.hero.pos;
    return distance(h, this.rearWaitAt(SQUARE)) < distance(h, this.rearWaitAt(STATION)) ? SQUARE : STATION;
  }
  private atPlatform(i: number): boolean {
    const { x, y, z } = this.g.hero.pos, p = PLATFORMS[i];
    const [a, b, c, d] = p.floor.floor;
    return Math.abs(y - p.wait[1]) < 1.8 && x >= a - .6 && x <= b + .6 && z >= c - .6 && z <= d + .6;
  }

  get boarding() {
    const phase = this.phase;
    if (!phase || this.g.riding ||
        this.rail.aboard !== null || this.g.log.tracked()?.quest.id !== PRICE) return null;
    const resume = phase === 'fight' || phase === 'cab';
    const stop = resume ? this.returnStop() : STATION;
    const wait = this.rearWaitAt(stop), h = this.g.hero.pos, d = distance(h,wait);
    if ((d >= 14 && !(resume && this.atPlatform(stop))) || Math.abs(h.y-wait.y) > 1.8) return null;
    const eta = this.rail.eta(stop);
    if (!Number.isFinite(eta)) return null;
    const open = this.doorAt(stop), aligned = this.inLine(stop,wait);
    const crossing = open && aligned && d < 3.6;
    const onMark = d < 1.3;
    const text = crossing ? (resume ? 'Return to carriage three' : 'Walk into carriage three')
      : !onMark ? (resume ? 'Return to the rear door' : null)
      : !aligned ? 'Line up with the rear door'
      : 'Wait here for the 9:40';
    return { eta, text, onMark, waiting: onMark && aligned && !open };
  }
  private toward(car: number, at: Vec): Vec {
    const to = fromCar(this.rail.cars[car].pose, at);
    return this.nav.path(this.g.hero.pos, to)?.[0] ?? to;
  }

  get aim(): Vec | null {
    const phase = this.phase, { hero, fight } = this.g, car = this.inside;
    if (!phase) return null;
    if (car === null) {
      const stop = phase === 'board' || phase === 'inspection' ? STATION : this.returnStop();
      return this.rearBoardAt(stop);
    }
    if (phase === 'cab') return this.toward(FRONT, CAB_DESK);
    if (phase === 'fight') {
      const foe = fight.foes.filter((f) => f.alive && f.den === PRICE_TRAIN).sort((a, b) => distance(a.pos, hero.pos) - distance(b.pos, hero.pos))[0];
      if (foe) {
        const target = this.nav.car(foe.pos);
        return this.toward(target, toCar(this.rail.cars[target].pose, foe.pos));
      }
      return this.toward(this.completed === 0 ? REAR : MIDDLE, ORIGIN);
    }
    return this.toward(REAR, ORIGIN);
  }

  tick(): void {
    const { g, rail } = this, { fight, hero } = g, car = this.inside, phase = this.phase;
    if (this.sitting && (car !== this.sitting.car || !hero.grounded || hero.st !== 'move' || fight.fighting || fight.fighter.down ||
        fight.fighter.act || g.framed || Math.hypot(hero.push.x, hero.push.z) > 0.05)) this.sitting = null;

    if (car === null || fight.fighter.down) this.stationEntry = false;
    else if (this.doorAt(STATION) && hero.grounded) this.stationEntry = true;
    this.announce(phase === 'board' || phase === 'inspection');

    if (fight.fighter.down) return;
    // Keep the doors open for a courier who stepped out. The timetable
    // resumes as soon as they board or leave the platform to explore.
    if ((phase === 'fight' || phase === 'cab') && rail.at !== null && rail.aboard === null &&
        this.atPlatform(rail.at)) rail.dwell({ least: 3 });
    if (phase === 'board' && this.readyForInspection && !fight.fighting) this.finish();
    if (phase !== 'fight') {
      if (this.armedWave) { fight.train.disarm(); this.armedWave = 0; }
      return;
    }

    const completed = this.completed;
    if (this.armedWave && (this.armedWave <= completed || rail.onTop)) {
      fight.train.disarm();
      this.armedWave = 0;
    }
    if (completed === 2) { this.finish(); return; }
    if (!this.armedWave && car === (completed === 0 ? REAR : MIDDLE) && hero.grounded && !g.framed) {
      this.armedWave = completed === 0 ? 1 : 2;
      this.sitting = null;
      fight.train.arm(rail, { id: PRICE_TRAIN, level: 2, completed });
    }
  }

  private announce(inspecting: boolean): void {
    const { rail, g } = this, at = rail.at;
    if (at === null) {
      if (this.called940 && this.inside === null && inspecting && distance(g.hero.pos, this.rearWaitAt(STATION)) < 14) g.bark('pang.left');
      this.called940 = false;
      this.announced = -1;
      return;
    }
    if (!this.doorAt(at)) return;
    const platform = PLATFORMS[at];
    if (!this.called940 && at === STATION && inspecting && this.inside === null && distance(g.hero.pos, this.rearWaitAt(STATION)) < 9) {
      this.called940 = true;
      g.bark('pang.board');
    }
    if (this.announced === at) return;
    this.announced = at;
    const stop = rail.spec.stops[at].at;
    if (this.inside === null && (Math.abs(g.hero.pos.y - stop.y) > 2 || distance(g.hero.pos, stop) > 19)) return;
    const line = PA[platform.district];
    if (line) g.bark(line);
  }

  private fought(e: FightEvent): void {
    if (e.type !== 'train_wave' || e.id !== PRICE_TRAIN || e.wave !== this.armedWave || this.phase !== 'fight' || e.roof) return;
    if (e.done) {
      this.g.log.raise(PRICE_WAVES[e.wave - 1]);
      if (e.wave === 2) this.g.bark('pang.safe');
    } else this.g.bark(e.wave === 1 ? 'pang.rear' : 'pang.ahead');
  }
  private finish(): void {
    const { log } = this.g, step = this.step;
    if (step?.goal.do === 'carriage') log.carriage(log.get(PRICE), step);
  }

  offer(add: Offer): void {
    const { g, rail } = this, car = this.inside;
    if (car === null || g.fight.fighting || g.fight.fighter.act || g.fight.fighter.down) return;
    const pose = rail.cars[car].pose;
    if (this.sitting) {
      add(g.hero.pos, 0.7, 'Stand up', () => { this.sitting = null; });
      return;
    }
    if (this.phase === 'cab' && car === FRONT) {
      add(fromCar(pose, CAB_DESK), 1.05, 'Ask Pang to open West Market', () => {
        this.finish();
        if (g.log.flag('market-open')) {
          g.connections?.sync(g.log.save.flags);
          rail.send(rail.spec.stops[MARKET].id);
        }
      });
    }
    if (this.phase === 'fight' || this.phase === 'inspection') return;
    const p = toCar(pose, g.hero.pos);
    if (Math.abs(p.x) > BENCH.in || Math.abs(p.z) < BENCH.from - 0.18 || Math.abs(p.y) > 0.23) return;
    const seat = PLAYER_SEATS[car].reduce((a, b) => distance(p, a.at) <= distance(p, b.at) ? a : b);
    const aisle = fromCar(pose, { x: Math.sign(seat.at.x) * (BENCH.in - M.bodyRadius - 0.1), y: 0, z: seat.at.z });
    add(aisle, 0.68, 'Sit down', () => { this.sitting = seat; }, { small: true });
  }
}

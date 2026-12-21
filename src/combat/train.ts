import type { Vec } from '../core/hook';
import { fromCar, toCar, type Ride } from '../core/rides';
import { angDiff, clamp } from '../core/rng';
import type { KindId } from '../foes/data';
import type { Foe } from '../foes/foe';
import { TrainNav } from '../foes/train-nav';
import type { VariantId } from '../foes/variants';
import { M } from '../metrics';
import type { Fight } from './fight';

export interface Boarding { id: string; level: number; completed?: number }
type Phase = 'waiting' | 'boarding' | 'fighting' | 'between' | 'cleared';
interface Boarder { kind: KindId; variant?: VariantId; hp?: number; foe?: Foe }
const waves: readonly (readonly Boarder[])[] = [
  [{ kind: 'cleaver_boy', variant: 'collector' }, { kind: 'cleaver_boy' }],
  [{ kind: 'visor_blade' }, { kind: 'toll_shooter' }],
];

/** An encounter travels with one actual ride. After leaving, only survivors
 * of the current wave return. A completed wave is safe to save immediately. */
export class TrainFight {
  private ride: Ride | null = null;
  private mission: Boarding | null = null;
  private deck: TrainNav | null = null;
  private crew: Boarder[] = [];
  private timer = 0;
  state: Phase = 'waiting';
  completed = 0;
  get active(): boolean { return !!this.ride && this.completed < waves.length; }
  get aboard(): boolean { return this.active && this.ride!.aboard !== null; }
  constructor(private fight: Fight) {}

  arm(ride: Ride, mission: Boarding): void {
    if (this.ride === ride && this.mission?.id === mission.id) return;
    this.disarm();
    this.ride = ride;
    this.mission = { ...mission };
    this.completed = mission.completed === 2 ? 2 : mission.completed === 1 ? 1 : 0;
    if (!this.active) this.state = 'cleared';
  }
  disarm(): void {
    this.suspend();
    this.mission = this.ride = null; this.crew = []; this.completed = 0; this.state = 'waiting';
  }
  suspend(): void {
    if (!this.deck) return;
    for (const b of this.crew) {
      if (!b.foe) continue;
      const f = b.foe;
      b.hp = f.alive ? f.hp : 0; b.foe = undefined;
      this.fight.shots.discard(f);
      this.fight.remove(f);
    }
    this.deck = null;
    if (this.active) this.state = 'waiting';
  }

  /** A committed dodge, strike or knockback slides along a roof edge.
   * Walking, jumping and grappling off the train remain possible. */
  guardRoof(wasForced: boolean): void {
    const { hero, fighter } = this.fight, deck = this.deck;
    if (!this.active || !deck?.roof || !hero.grounded || !this.crew.length) return;
    if (!wasForced && !fighter.act && hero.st !== 'dodge' && hero.st !== 'stun') return;
    const { ride } = deck, i = deck.car(hero.pos), pose = ride.cars[i].pose;
    const p = toCar(pose, hero.pos), margin = M.bodyRadius + M.bodySkin;
    const side = ride.spec.car.hx - margin, end = ride.spec.car.hz - margin;
    const x = clamp(p.x, -side, side);
    const z = clamp(p.z, i === ride.cars.length - 1 ? -end : -Infinity, i === 0 ? end : Infinity);
    if (x === p.x && z === p.z) return;
    const v = toCar(pose, { x: pose.x + hero.vel.x, y: pose.y, z: pose.z + hero.vel.z });
    if ((p.x - x) * v.x > 0) v.x = 0;
    if ((p.z - z) * v.z > 0) v.z = 0;
    const world = fromCar(pose, v);
    hero.vel.x = world.x - pose.x; hero.vel.z = world.z - pose.z;
    hero.carry(fromCar(pose, { x, y: p.y, z }), 0);
  }

  /** Called immediately after Rides.tick, while prev and pose are still this tick's pair. */
  moved(): void {
    const r = this.ride, mission = this.mission;
    if (!r || !mission || !this.active) return;
    if (r.aboard === null || this.fight.fighter.down) return this.suspend();
    if (this.deck && this.deck.roof !== r.onTop) this.suspend();
    if (!this.deck) {
      this.deck = new TrainNav(r, r.onTop);
      this.state = 'boarding';
      this.timer = 0.8;
    }
    const deck = this.deck;
    this.carry(deck);
    if (this.state === 'fighting') {
      // The dead still travel with us through a paired finish and the fall.
      // Otherwise the pursuing half of the pair is pulled off a moving roof.
      if (this.crew.some((b) => b.foe && !b.foe.gone)) return;
      this.crew = [];
      this.completed++;
      this.state = this.active ? 'between' : 'cleared';
      this.timer = 1.75;
      this.fight.emit({ type: 'train_wave', id: mission.id, wave: this.completed === 1 ? 1 : 2, done: true, roof: deck.roof });
      return;
    }
    // Let the doors close and the car get underway before the first boarding.
    if (this.state === 'boarding' && !this.crew.length && (r.at !== null || r.v < 1)) return;
    if ((this.timer -= M.tick) > 0) return;
    const number = this.completed === 0 ? 1 : 2;
    if (!this.crew.length) this.crew = waves[this.completed].map((b) => ({ ...b }));
    const h = this.fight.hero.pos, car = r.aboard;
    // Approach through the next doorway. Reverse when the player has already
    // crossed the train, so nobody appears inside them or in a driver's cab.
    const side = car === 0 ? 1 : car === r.cars.length - 1 ? -1 : number === 1 ? 1 : -1;
    const next = r.cars.length === 1 ? car : car + side;
    for (const [i, b] of this.crew.entries()) {
      if (b.hp === 0) continue;
      const end = next !== car ? side : -Math.sign(toCar(r.cars[car].pose, h).z || 1);
      const p = deck.point(next, end * (i === 0 ? 2.35 : next === car ? 0.75 : -1.6));
      const foe = this.fight.spawn(b.kind, mission.level, p, {
        variant: b.variant, nav: deck, den: mission.id, facing: Math.atan2(h.x - p.x, h.z - p.z),
      });
      if (b.hp !== undefined) foe.hp = b.hp;
      b.foe = foe;
      foe.wake();
    }
    this.state = 'fighting';
    this.fight.emit({ type: 'train_wave', id: mission.id, wave: number, done: false, roof: deck.roof });
  }

  private carry(deck: TrainNav): void {
    const { ride } = deck, { heroGround, hero, fighter, shots } = this.fight;
    const car = ride.cars[ride.aboard!];
    const move = (p: Vec) => {
      const c = ride.cars[deck.car(p, true)];
      return fromCar(c.pose, toCar(c.prev, p));
    };
    if (!hero.grounded) Object.assign(heroGround, move(heroGround));
    if (fighter.act) fighter.act.yaw += angDiff(car.prev.yaw, car.pose.yaw);
    for (const b of this.crew) {
      const f = b.foe;
      if (!f || f.gone) continue;
      const c = ride.cars[deck.car(f.pos, true)], local = toCar(c.prev, f.pos);
      if (local.y < deck.height - 0.65 || Math.abs(local.x) > ride.spec.car.hx + 0.65) {
        f.overboard();
        continue;
      }
      if (c.prev !== c.pose) f.carry((p) => fromCar(c.pose, toCar(c.prev, p)), angDiff(c.prev.yaw, c.pose.yaw));
    }
    for (const s of shots.live) {
      if (s.by !== 'hero' && s.by.nav !== deck) continue;
      const c = ride.cars[deck.car(s.p, true)], local = toCar(c.prev, s.p);
      if (Math.abs(local.x) > ride.spec.car.hx + 0.4 || Math.abs(local.z) > deck.end + 0.4) continue;
      const tip = fromCar(c.pose, toCar(c.prev, { x: s.p.x + s.d.x, y: s.p.y + s.d.y, z: s.p.z + s.d.z }));
      s.p = fromCar(c.pose, local);
      s.d = { x: tip.x - s.p.x, y: tip.y - s.p.y, z: tip.z - s.p.z };
    }
  }
}

import type { FightControls } from '../combat/fighter';
import type { Vec } from '../core/hook';
import { angDiff, clamp, damp } from '../core/rng';
import { isOpenGround } from '../core/safe-ground';
import type { Foe } from '../foes/foe';
import type { Game } from '../game/game';
import { M } from '../metrics';
import { DELIVERY_RINGS, TROLLEY, TROLLEY_HOOKS, TrolleyBody, trolleyPose, type TrolleyBranch, type TrolleyPose } from '../places/stack/trolley';
import type { Offer } from './chapter';
import { CHALLENGES, type RunMode } from './challenges';

export const TROLLEY_DEN = 'eighteen-steps:shield-wall';
export const TROLLEY_FLAGS = ['trolley-breach', 'goods-brake'] as const;
type Mode = 'parked' | 'riding' | 'loose' | 'returning' | 'stopped' | 'crashed';
type End = 'head' | 'foot';
type Trial = { mode: RunMode; next: number; rings: number; time: number };
export interface TrolleySave { parked: End; best: number | null }
export function readTrolley(value: unknown): TrolleySave {
  if (!value || typeof value !== 'object') return { parked: 'head', best: null };
  const raw = value as Partial<TrolleySave>;
  return { parked: raw.parked === 'foot' ? 'foot' : 'head',
    best: typeof raw.best === 'number' && Number.isFinite(raw.best) && raw.best >= 5 && raw.best <= 120 ? raw.best : null };
}

const QUIET: FightControls = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
const gap = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const MAX = 14, RETURN = 7.2;
const start = trolleyPose(TROLLEY.start, 'low');
const finish = trolleyPose(TROLLEY.finish, 'low');
const RING_RADIUS = .54;

export class Trolley {
  private readonly save: TrolleySave;
  private readonly body: TrolleyBody;
  private readonly affected = new WeakSet<Foe>();
  private mode: Mode = 'parked';
  private pose: TrolleyPose;
  private speed = 0;
  private side = 0;
  private input = 0;
  private brake = false;
  private heldBrake = false;
  private branch: TrolleyBranch = 'low';
  private switched = false;
  private trial: Trial | null = null;
  private result: { rings: number; time: number } | null = null;

  constructor(private readonly g: Game) {
    this.save = g.save.trolley = readTrolley(g.save.trolley);
    this.pose = this.save.parked === 'head' || !g.log.flag('goods-brake') ? start : finish;
    this.body = new TrolleyBody(g.fight.phys);
    this.body.place(this.pose);
    g.hero.place.anchors.add(TROLLEY_HOOKS);
  }

  get available(): boolean { return !!this.g.connections?.isOpen('steps'); }
  get riding(): boolean { return this.mode === 'riding' || this.mode === 'returning'; }
  get repaired(): boolean { return this.g.log.flag('goods-brake'); }
  get breached(): boolean { return this.g.log.flag('trolley-breach'); }
  private get active(): boolean { return this.riding || this.mode === 'loose'; }
  private get trialRing(): Vec | null {
    const r = this.trial && DELIVERY_RINGS[this.trial.next];
    if (!r) return null;
    const p = trolleyPose(r.x, this.branch, r.offset);
    return { x: p.x, y: p.y + TROLLEY.deck + 1.2, z: p.z };
  }
  get state() {
    return { pose: { ...this.pose }, mode: this.mode, speed: this.speed, riding: this.riding,
      brake: this.brake || this.heldBrake, branch: this.branch, repaired: this.repaired, breached: this.breached,
      trial: this.trial && { ...this.trial, total: DELIVERY_RINGS.length, target: this.trialRing, remaining: Math.max(0, CHALLENGES.steps.limit - this.trial.time) },
      result: this.result, best: this.g.chapter?.challenges.best('steps') ?? this.save.best };
  }
  get objective(): { at: Vec; text: string } | null {
    if (!this.available) return null;
    if (this.trial && this.trialRing) return { at: this.trialRing, text: `Delivery rings · ${this.trial.rings}/${DELIVERY_RINGS.length}` };
    if (this.riding) return { at: this.mode === 'returning' ? start : finish, text: this.mode === 'returning' ? 'Ride back to the head' : 'Steer the freight trolley down the stairs' };
    return null;
  }

  repair(): boolean {
    if (!this.available || this.repaired) return false;
    this.g.log.raise('goods-brake');
    this.g.bark('fei.repair');
    return true;
  }
  controls(c: FightControls): FightControls {
    if (!this.riding) return c;
    const { hero } = this.g;
    this.input = clamp(c.move.x, -1, 1);
    this.heldBrake = c.move.y < -.28 || c.isHeld('dodge');
    if (c.consume('jump', .16)) {
      this.dismount();
      hero.toss(M.jumpSpeed * .76);
      return c;
    }
    const hook = hero.hook;
    if (hook && c.consume('grapple', .16)) {
      this.dismount();
      hero.hookTo(hook);
      return c;
    }
    return QUIET;
  }

  /** Between the mover and foes, using the same world and physics tick as trains. */
  moved(): number {
    if (!this.active || this.g.framed) return 0;
    if (this.riding && this.g.fight.fighter.down) this.dismount();
    if (!this.active) return 0;
    const forward = this.mode === 'returning' ? -1 : 1, before = this.pose, was = before.x;
    if (this.riding) {
      if (!this.switched && was >= TROLLEY.switch[0] - 4 && was < TROLLEY.switch[0] && Math.abs(this.input) > .3) {
        this.branch = this.input < 0 ? 'low' : 'high';
      }
      if (was >= TROLLEY.switch[0]) this.switched = true;
      const room = was > -32 && was < -23 ? .83 : 1.15;
      this.side = damp(this.side, this.input * room, 6.5, M.tick);
    } else this.side = damp(this.side, 0, 3.2, M.tick);
    const cap = forward < 0 ? RETURN : MAX, braking = this.riding && (this.brake || this.heldBrake);
    const slope = Math.min(.32, Math.abs(Math.sin(before.pitch)));
    this.speed = clamp(this.speed + (braking ? -10 : 2.8 + slope * 18) * M.tick, 0, cap);
    if (this.trial) {
      this.trial.time += M.tick;
      if (this.trial.mode === 'timed' && this.trial.time > CHALLENGES.steps.limit) this.endTrial(false, true);
    }
    const x = clamp(was + forward * this.speed * M.tick, TROLLEY.start, TROLLEY.finish);
    const next = trolleyPose(x, this.branch, this.side);
    const ram = forward > 0 && was < TROLLEY.shield - .85 && x >= TROLLEY.shield - .85 && this.speed >= 6.2 &&
      Math.abs(next.z - 69) < 1.7 && !this.trial && !!this.g.log.step('eighteen-down');
    if (ram) this.impact();
    if (this.body.blocked(before, next, this.riding)) {
      this.stop(ram ? 'stopped' : 'crashed');
      return 0;
    }
    this.pose = next;
    this.body.place(next);
    const turned = this.riding ? angDiff(before.yaw, next.yaw) : 0;
    if (this.riding) {
      this.g.hero.carry(this.deck(), turned);
      this.g.hero.grounded = true;
    }
    this.crossRing(was, next);
    if (x === (forward < 0 ? TROLLEY.start : TROLLEY.finish)) {
      this.save.parked = forward < 0 ? 'head' : 'foot';
      this.stop('stopped');
    }
    return turned;
  }

  tick(): void {
    if (this.breached) this.hurtShield();
  }
  private deck(): Vec { return { x: this.pose.x, y: this.pose.y + TROLLEY.deck + M.bodySkin, z: this.pose.z }; }
  private impact(): void {
    if (this.breached) return;
    this.g.log.raise('trolley-breach');
    this.g.fight.dens.engage(TROLLEY_DEN);
    this.hurtShield();
    this.g.say('The freight trolley broke the shield line', 4);
  }
  private hurtShield(): void {
    for (const f of this.g.fight.dens.of(TROLLEY_DEN)) {
      if (!f.open || this.affected.has(f)) continue;
      this.affected.add(f);
      f.hit({ amount: Math.ceil(f.maxHp * .32), poise: 1, heavy: true, knock: 0, dx: 1, dz: 0 });
      f.breakGuard();
    }
  }
  private crossRing(was: number, p: TrolleyPose): void {
    const t = this.trial, ring = this.trialRing;
    if (!t || !ring || !(was < ring.x && p.x >= ring.x)) return;
    if (Math.abs(p.z - ring.z) < RING_RADIUS) t.rings++;
    t.next++;
  }
  private dismount(): void {
    const { hero } = this.g;
    const returning = this.mode === 'returning';
    this.mode = 'loose';
    this.brake = this.heldBrake = false;
    if (returning) { this.speed = 0; this.mode = 'crashed'; }
    hero.vel.x = Math.sin(this.pose.yaw) * this.speed * .65;
    hero.vel.z = Math.cos(this.pose.yaw) * this.speed * .65;
    if (this.trial) this.endTrial(false);
  }
  private endTrial(finished: boolean, expired = false): void {
    if (!this.trial) return;
    const { rings, time, mode } = this.trial;
    this.trial = null;
    this.result = { rings, time };
    const full = finished && rings === DELIVERY_RINGS.length;
    const result = full && mode === 'timed' ? this.g.chapter!.challenges.complete('steps', time) : null;
    if (full) {
      if (result?.best) this.save.best = time;
      this.g.bark(result?.first ? 'fei.lap-first' : 'fei.finish');
    }
    this.g.say(result?.text ?? (expired ? 'Delivery clock ended · The trolley keeps going' : `${mode === 'practice' ? 'Ring practice' : 'Delivery rings'} · ${rings}/${DELIVERY_RINGS.length}`), 5);
  }
  private stop(mode: 'stopped' | 'crashed'): void {
    const riding = this.riding, { hero, nav } = this.g;
    this.mode = mode;
    this.speed = 0;
    this.brake = this.heldBrake = false;
    this.endTrial(mode === 'stopped' && this.pose.x === TROLLEY.finish);
    if (!riding) return;
    const exit = this.pose.x >= TROLLEY.finish - .6 ? TROLLEY.safeFoot : this.pose.x <= TROLLEY.start + .6
      ? TROLLEY.safeHead : { x: this.pose.x - .4, y: this.pose.y, z: this.pose.z + 1.45 };
    const p = nav.nearest(exit, 1.8);
    if (p && isOpenGround(this.g.fight.phys, p.x, p.y, p.z)) hero.carry({ ...p, y: p.y + M.bodySkin }, 0);
    if (mode === 'crashed') { hero.stumble(); this.g.say('Trolley stopped · Return to the head to try again', 4); }
  }
  private begin(mode: 'riding' | 'loose' | 'returning', trial?: RunMode): void {
    if (this.active) return;
    const { hero } = this.g, at = mode === 'returning' ? finish : start;
    if (mode !== 'loose' && (!hero.grounded || gap(hero.pos, at) > 4.2)) return;
    this.mode = mode;
    this.speed = mode === 'returning' ? 0 : 2.6;
    this.side = this.input = 0;
    this.branch = 'low'; this.switched = false;
    this.brake = this.heldBrake = false;
    this.pose = at;
    this.body.place(at);
    this.trial = trial ? { mode: trial, next: 0, rings: 0, time: 0 } : null;
    this.result = null;
    if (this.riding) {
      hero.carry(this.deck(), angDiff(hero.facing, at.yaw));
      hero.vel.x = hero.vel.y = hero.vel.z = 0;
      this.g.bark(trial ? 'fei.ring' : 'fei.trolley');
    } else this.g.bark('fei.loose');
  }
  offer(add: Offer): void {
    const { g } = this;
    if (!this.available || g.fight.fighter.down || g.framed) return;
    if (this.riding) {
      add(g.hero.pos, .55, this.brake ? 'Release the trolley brake' : 'Apply the trolley brake', () => { this.brake = !this.brake; });
      return;
    }
    if (this.active || g.riding) return;
    add(start, 1.85, 'Ride the freight trolley', () => this.begin('riding'));
    add(TROLLEY.release, 1.5, 'Turn the trolley loose', () => this.begin('loose'));
    if (!g.fight.fighting && g.log.isDone('eighteen-down')) {
      this.g.chapter!.challenges.offer(add, 'steps',
        [TROLLEY.trial, 1.55, 'Start the delivery-ring trial'],
        [TROLLEY.practice, 1.55, 'Practice the delivery rings'],
        mode => this.begin('riding', mode));
    }
    if (this.repaired) add(TROLLEY.brake, 1.75, 'Ride the freight trolley back up', () => this.begin('returning'));
  }
}

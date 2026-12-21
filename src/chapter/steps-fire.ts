import type { Vec } from '../core/hook';
import type { Game } from '../game/game';
import { world } from '../ground/atlas';
import { vec } from '../ground/city';
import type { Offer } from './chapter';

const NEXT = 190, NOTICE = 43, WORK = 62;
const gap = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
export const STEPS_FIRE = {
  bucket: vec(world([-48, -4.5, 75.9])),
  refill: vec(world([-18, -10, 73])),
  sites: [vec(world([-12, -10, 64.8])), vec(world([-7.8, -10, 73.7]))],
  launch: vec(world([-7.4, -2, 73.8])),
  landing: vec(world([1.66, -10, 75.3])),
  refuge: vec(world([-2.6, -10, 75.6])),
};
export const STEPS_FIRE_FLAGS = ['steps-fire-bucket', 'steps-fire-glide'] as const;
type Route = 'bucket' | 'glide';
type Outcome = Route | 'missed';
type Run =
  | { phase: 'warning'; until: number }
  | { phase: 'bucket'; until: number; carrying: boolean; watered: 0 | 1 }
  | { phase: 'glide'; until: number; crossed: boolean };
export interface StepsFireSave { next: number; last?: Outcome; run?: Run }
const initial = (): StepsFireSave => ({ next: 120 });
const finite = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
export function readStepsFire(value: unknown, seconds: number): StepsFireSave {
  const s = initial();
  if (!value || typeof value !== 'object') return s;
  const raw = value as Partial<StepsFireSave>;
  if (finite(raw.next)) s.next = Math.max(0, Math.min(raw.next, seconds + NEXT));
  if (raw.last === 'bucket' || raw.last === 'glide' || raw.last === 'missed') s.last = raw.last;
  const r = raw.run;
  if (!r || !finite(r.until) || (r.phase !== 'warning' && r.phase !== 'bucket' && r.phase !== 'glide')) return s;
  if (r.until <= seconds) {
    s.last = 'missed';
    s.next = Math.min(r.until + NEXT, seconds + NEXT);
    return s;
  }
  const until = Math.min(r.until, seconds + (r.phase === 'warning' ? NOTICE : WORK));
  s.run = r.phase === 'warning' ? { phase: 'warning', until } : r.phase === 'bucket'
    ? { phase: 'bucket', until, carrying: r.carrying === true, watered: r.watered === 1 ? 1 : 0 }
    : { phase: 'glide', until, crossed: r.crossed === true };
  return s;
}

export class StepsFire {
  private readonly save: StepsFireSave;
  constructor(private readonly g: Game) { this.save = g.save.stepsFire = readStepsFire(g.save.stepsFire, g.save.seconds); }
  private get now(): number { return this.g.save.seconds; }
  private get quiet(): boolean {
    const { g } = this;
    return !g.box && !g.shop && !g.framed && !g.riding && !g.fight.fighter.down && !g.fight.fighting && !g.fight.boss.holds;
  }
  private get local(): boolean { return gap(this.g.hero.pos, STEPS_FIRE.refill) < 45; }
  get state() {
    const r = this.save.run;
    const route = r?.phase === 'bucket' || r?.phase === 'glide' ? r.phase : null;
    const fires = r ? STEPS_FIRE.sites.filter((_, i) => r.phase !== 'bucket' || i >= r.watered) : [];
    return { phase: r?.phase ?? 'idle', seconds: r ? Math.max(0, r.until - this.now) : 0,
      route, helped: r?.phase === 'bucket' ? r.watered : r?.phase === 'glide' && r.crossed ? 1 : 0,
      carrying: r?.phase === 'bucket' && r.carrying, last: this.save.last ?? null, local: this.local,
      fires, target: this.objective?.at ?? null };
  }
  get resident(): Vec | null {
    return this.save.run?.phase === 'glide' && this.save.run.crossed ? STEPS_FIRE.refuge :
      this.save.run ? STEPS_FIRE.landing : null;
  }
  get objective(): { at: Vec; text: string } | null {
    const r = this.save.run;
    if (!r || !this.local) return null;
    if (r.phase === 'warning') {
      return gap(this.g.hero.pos, STEPS_FIRE.bucket) < gap(this.g.hero.pos, STEPS_FIRE.launch)
        ? { at: STEPS_FIRE.bucket, text: 'Stairwell fire · Join the bucket line or glide to the trapped tenant' }
        : { at: STEPS_FIRE.launch, text: 'Stairwell fire · Glide to the trapped tenant or join the bucket line' };
    }
    if (r.phase === 'bucket') return r.carrying ? { at: STEPS_FIRE.sites[r.watered], text: 'Douse the burning landing' }
      : { at: STEPS_FIRE.refill, text: 'Refill the bucket at the hand pump' };
    return r.crossed ? { at: STEPS_FIRE.refuge, text: 'Lead the tenant off the burning stairs' }
      : { at: STEPS_FIRE.landing, text: 'Open the umbrella above the lower landing' };
  }
  tick(): void {
    const { g } = this, r = this.save.run, h = g.hero;
    if (r && (this.now >= r.until || g.fight.fighter.down)) { this.finish('missed'); return; }
    if (r?.phase === 'glide' && !r.crossed && h.st === 'glide' &&
        Math.hypot(h.pos.x - STEPS_FIRE.landing.x, h.pos.z - STEPS_FIRE.landing.z) < 4.6 &&
        h.pos.x > -2 && h.pos.y > STEPS_FIRE.landing.y + .55 && h.pos.y < STEPS_FIRE.launch.y + 5) {
      r.crossed = true;
      g.say('You reached the tenant’s landing · Guide them to safety', 4);
    }
    if (!r && this.local && this.quiet && this.now >= this.save.next &&
        g.connections?.isOpen('steps') && g.log.isDone('eighteen-down')) {
      this.save.run = { phase: 'warning', until: this.now + NOTICE };
      g.ringBell(STEPS_FIRE.refill);
      g.bark('fei.fire');
    }
  }
  offer(add: Offer): void {
    const r = this.save.run;
    if (!r || !this.quiet) return;
    if (r.phase === 'warning') {
      add(STEPS_FIRE.bucket, 2.1, 'Join the bucket line', () => {
        this.save.run = { phase: 'bucket', until: this.now + WORK, carrying: true, watered: 0 };
        this.g.bark('fei.bucket');
      });
      add(STEPS_FIRE.launch, 1.9, 'Take the umbrella rescue route', () => {
        this.save.run = { phase: 'glide', until: this.now + WORK, crossed: false };
        this.g.bark('fei.glide');
      });
    } else if (r.phase === 'bucket') {
      if (r.carrying) add(STEPS_FIRE.sites[r.watered], 1.9, 'Douse the landing', () => {
        if (r.watered === 1) this.finish('bucket');
        else { r.watered = 1; r.carrying = false; }
      }, { hold: .58 });
      else add(STEPS_FIRE.refill, 1.9, 'Refill the bucket', () => { r.carrying = true; });
    } else if (r.crossed) add(STEPS_FIRE.refuge, 2.15, 'Guide the tenant to safety', () => this.finish('glide'));
  }
  private finish(outcome: Outcome): void {
    const { g } = this;
    this.save.last = outcome;
    this.save.run = undefined;
    this.save.next = this.now + NEXT;
    if (outcome === 'missed') {
      if (this.local) g.bark('fei.miss');
      return;
    }
    g.log.raise(`steps-fire-${outcome}`);
    g.earn(12);
    g.bark('fei.safe');
  }
}

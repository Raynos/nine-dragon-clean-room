import type { FightEvent } from '../combat/events';
import type { Vec } from '../core/hook';
import type { Foe } from '../foes/foe';
import type { Game } from '../game/game';
import { world } from '../ground/atlas';
import { vec } from '../ground/city';
import type { P3 } from '../places/build';
import type { Offer } from './chapter';

export const SURGERY_DEN = 'taiping-ward:mask';
const QUEST = 'the-surgeon';
const at = (p: P3): Vec => vec(world(p));
const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const lanes = [
  { name: 'west', reset: at([31.5, -30, -64]), flank: at([34, -30, -72]), from: at([33, -26, -66]), flag: 'surgery-lamp-west' },
  { name: 'east', reset: at([52.5, -30, -64]), flank: at([50, -30, -72]), from: at([51, -26, -66]), flag: 'surgery-lamp-east' },
  { name: 'rear', reset: at([43, -30, -76]), flank: at([42, -30, -74]), from: at([42, -26, -76]), flag: 'surgery-lamp-rear' },
] as const;
export const SURGERY = {
  clinic: at([41.64, -30, -57.84]),
  mask: at([42, -30, -70]),
  reveal: [at([42, -30, -68]), at([44, -30, -74])],
  lanes,
};
export const SURGERY_FLAGS: readonly string[] = [...lanes.map((l) => l.flag), 'surgery-blackout', 'mask-cracked', 'surgery-mask-beaten'];
type Phase = 'idle' | 'emergency' | 'blackout' | 'revealed' | 'cleared';
const EMERGENCY = 3.1, SWEEP = 3.25;

export interface MaskStep { at: Vec; lane: number; sequence: number; time: number }

export class Surgery {
  private fighter: Foe | null = null;
  private entered = 0;
  private nextRoute = 0;
  private lane: number | null = null;
  private cue: MaskStep | null = null;
  private spokenStep = false;
  private pendingCrack: Foe | null = null;

  constructor(private readonly g: Game) { g.fight.on((e) => this.fought(e)); }

  private get current(): boolean {
    const goal = this.g.log.step(QUEST)?.goal;
    return goal?.do === 'fight' && goal.den === SURGERY_DEN;
  }
  private get now(): number { return this.g.fight.time; }
  private get elapsed(): number { return Math.max(0, this.now - this.entered); }
  private get sweep(): number { return Math.floor(this.elapsed / SWEEP) % lanes.length; }
  private lampLit(i: number): boolean { return this.g.log.flag(lanes[i].flag); }
  private routeDark(i: number): boolean { return !this.lampLit(i) && this.sweep !== i; }
  get phase(): Phase {
    if (this.g.log.flag('surgery-mask-beaten')) return 'cleared';
    if (!this.fighter?.awake || !this.fighter.alive || !this.current) return 'idle';
    if (this.g.log.flag('mask-cracked')) return 'revealed';
    return this.elapsed < EMERGENCY ? 'emergency' : 'blackout';
  }
  get state() {
    const phase = this.phase, elapsed = this.elapsed, sweep = this.sweep;
    const lamps = lanes.map((l, i) => ({ name: l.name, at: l.reset, lit: this.lampLit(i) }));
    const blackout = (phase === 'blackout' || phase === 'revealed') && lamps.some((l) => !l.lit);
    const beams = lanes.map((l, i) => {
      const focus = { ...l.flank, x: l.flank.x + 2.15 * Math.sin(elapsed * 1.95) };
      const fixed = lamps[i].lit;
      return { from: l.from, to: fixed ? l.flank : focus, fixed, on: phase !== 'idle' && phase !== 'cleared' && (fixed || sweep === i) };
    });
    return { phase, blackout, lamps, beams,
      mask: this.fighter ? { at: { ...this.fighter.pos }, facing: this.fighter.facing, cracked: this.fighter.maskCracked,
        routing: this.fighter.routing, lit: !blackout || this.fighter.maskCracked || this.lane === null } : null,
      route: this.lane, step: this.cue,
      needsParry: !!this.fighter && !this.fighter.maskCracked && this.fighter.hp / this.fighter.maxHp <= .56 };
  }
  get objective(): { at: Vec; text: string } | null {
    if (!this.current) return null;
    const f = this.fighter, { pos } = this.g.hero;
    if (f && !f.maskCracked && f.hp / f.maxHp <= .56) return { at: f.pos, text: 'Parry just as the pole strikes to crack the mask' };
    const lamp = lanes.filter((_, i) => !this.lampLit(i)).sort((a, b) => distance(a.reset, pos) - distance(b.reset, pos))[0];
    if (f && !f.maskCracked && lamp && this.phase === 'blackout') return { at: lamp.reset, text: 'Reconnect a surgery lamp or parry the mask precisely' };
    return { at: f?.pos ?? SURGERY.mask, text: f?.maskCracked ? 'Face Red Mask in the light' : 'Find Red Mask in the emergency lights' };
  }

  tick(): void {
    const { g } = this, { fight } = g, f = fight.dens.of(SURGERY_DEN).find((x) => x.alive && x.awake);
    if (!this.current || !f || fight.fighter.down) {
      this.fighter?.cancelRoute();
      this.fighter = null; this.lane = null; this.cue = null;
      return;
    }
    if (f !== this.fighter) {
      this.fighter = f; this.entered = this.now;
      this.lane = null; this.cue = null;
      this.nextRoute = this.now + EMERGENCY + .2;
    }
    if (g.log.flag('mask-cracked') && !f.maskCracked) {
      const liveCrack = this.pendingCrack === f;
      if (!fight.boss.exposeMask(f, !liveCrack)) return;
      if (liveCrack) this.reveal(f);
      this.pendingCrack = null;
    }
    if (g.framed || f.maskCracked || this.elapsed < EMERGENCY) return;
    if (!g.log.flag('surgery-blackout')) { g.log.raise('surgery-blackout'); g.bark('fong.blackout'); }
    if (this.lane !== null && (!f.routing || !this.routeDark(this.lane))) {
      if (f.routing) f.cancelRoute();
      this.lane = null;
    }
    if (this.lane !== null && f.routing) this.footstep(f, this.lane);
    if (!f.routing && f.grounded && f.st === 'fight' && !f.act && this.now >= this.nextRoute) this.ambush(f);
  }

  private ambush(f: Foe): void {
    const { g } = this, { hero, nav } = g;
    this.nextRoute = this.now + 4.65;
    const options = lanes.map(({ flank }, i) => ({ i, p: nav.nearest(flank, .7) })).filter(({ i, p }) =>
      this.routeDark(i) && !!p && distance(p, f.pos) >= 2.1 && distance(p, hero.pos) >= 3 && distance(p, hero.pos) <= 14);
    options.sort((a, b) => distance(b.p!, hero.pos) - distance(a.p!, hero.pos));
    for (const { i, p } of options) {
      if (!p || !nav.path(f.pos, p, 1600) || !f.routeTo(p, true)) continue;
      this.lane = i;
      return;
    }
  }
  private footstep(f: Foe, lane: number): void {
    const p = { ...f.pos };
    if (Math.hypot(f.vel.x, f.vel.z) < 1.2 ||
        (this.cue && (this.now - this.cue.time < .32 || distance(this.cue.at, p) < .68))) return;
    this.cue = { at: p, lane, sequence: (this.cue?.sequence ?? 0) + 1, time: this.now };
    this.g.fight.emit({ type: 'mask_step', at: p, lane, foe: f });
    if (!this.spokenStep) { this.spokenStep = true; this.g.bark('mask.step'); }
  }
  private reveal(f: Foe): void {
    const { g } = this;
    this.lane = null;
    this.cue = null;
    const spots = [...SURGERY.reveal].sort((a, b) => distance(f.pos, b) - distance(f.pos, a));
    const to = spots.find((p) => distance(p, g.hero.pos) > 2 && g.nav.path(f.pos, p, 1800));
    if (to) f.routeTo(to, false);
    g.fight.emit({ type: 'mask_crack', foe: f, at: f.chest });
    g.bark('mask.cracked');
  }
  private fought(e: FightEvent): void {
    if (e.type === 'kill' && e.foe.den === SURGERY_DEN) {
      this.g.log.raise('surgery-mask-beaten');
    }
    if (e.type !== 'parry' || !e.precise || !e.near || e.tell.foe.den !== SURGERY_DEN || !this.current ||
        this.g.log.flag('mask-cracked')) return;
    this.pendingCrack = e.tell.foe;
    this.g.log.raise('mask-cracked');
  }
  offer(add: Offer): void {
    const { g } = this, phase = this.phase;
    if (phase === 'idle' || (!this.current && phase !== 'cleared') || g.fight.fighter.down) return;
    for (const [i, l] of lanes.entries()) if (!this.lampLit(i)) add(l.reset, 1.75, `Reconnect the ${l.name} lamp`, () => {
      g.log.raise(l.flag);
      if (this.lane === i) { this.fighter?.cancelRoute(); this.lane = null; }
      g.bark('fong.lamp');
    }, { hold: .58 });
  }
}

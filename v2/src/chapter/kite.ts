import type { Look } from '../actors/mover';
import type { Vec } from '../core/hook';
import { G_WORLD } from '../core/physics';
import type { Game } from '../game/game';
import { KiteCanopy, KITE } from '../places/stack/kite';
import { LINE_ID } from '../world/open-rides';
import type { Offer } from './chapter';
import { CHALLENGES, type RunMode } from './challenges';

export const KITE_FLAGS = ['kite-canopy', 'kite-photo', 'kite-spool'] as const;
type Phase = 'idle' | 'balance' | 'climb' | 'photo' | 'return' | 'done';
type Position = 'rack' | 'left' | 'right';
type Trim = 0 | 1 | 2;
const phases: readonly Phase[] = ['idle', 'balance', 'climb', 'photo', 'return', 'done'];
const masses = [1, 2, 3, 6] as const;
const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const initial = (phase: Phase = 'idle'): KiteSave => ({
  phase, weights: ['rack', 'rack', 'rack', 'rack'], held: null, trim: 0, touchedDown: false, photos: 0,
});
export interface KiteSave {
  phase: Phase;
  weights: [Position, Position, Position, Position];
  held: number | null;
  trim: Trim;
  touchedDown: boolean;
  photos: number;
}
export interface KitePhoto { from: Vec; subject: Vec; yaw: number; pitch: number; time: number; car: number }

export function readKite(value: unknown): KiteSave {
  if (!value || typeof value !== 'object') return initial();
  const raw = value as Partial<KiteSave>, s = initial(raw.phase && phases.includes(raw.phase) ? raw.phase : 'idle');
  const w = raw.weights;
  if (Array.isArray(w) && w.length === 4 && w.every((p) => p === 'rack' || p === 'left' || p === 'right')) s.weights = [w[0], w[1], w[2], w[3]];
  if (s.phase === 'balance' && typeof raw.held === 'number' && Number.isInteger(raw.held) && raw.held >= 0 && raw.held < 4) s.held = raw.held;
  s.trim = raw.trim === 1 || raw.trim === 2 ? raw.trim : 0;
  s.touchedDown = raw.touchedDown === true;
  s.photos = typeof raw.photos === 'number' && Number.isFinite(raw.photos) ? Math.max(0, Math.min(999, Math.floor(raw.photos))) : 0;
  return s;
}

// Preserve enough track on either side of the bend in portrait.
export const printFov=(aspect:number)=>Math.min(89,Math.max(43,48/aspect));
const padRange = 2.15;
const trimNames = ['Slack', 'Set', 'Taut'] as const;
/** Damp mornings call for taut line. As a gust rises, ease it one stop at a time. */
const windAt = (seconds: number): Trim => {
  const s = (seconds + 6) % 21;
  return s < 7 ? 2 : s < 14 ? 1 : 0;
};
export class Kite {
  private save: KiteSave;
  private readonly rig: KiteCanopy;
  private readonly rail;
  private run: { mode: RunMode; began: number } | null = null;
  /** Last developed print. The save owns the count, not the image bytes. */
  print: string | null = null;
  armed = false;
  onPhoto?: (photo: KitePhoto) => void;
  onAim?: (look: Look) => void;

  constructor(private readonly g: Game) {
    this.save = g.save.kite = readKite(g.save.kite);
    if (this.completed && this.save.phase === 'idle') this.save.phase = 'done';
    this.rig = new KiteCanopy(g.hero.place, this.raised, this.returning);
    this.rail = g.rides.get(LINE_ID);
    const canHook = g.hero.canHook;
    g.hero.canHook = (a) => (!canHook || canHook(a)) && (a.id !== KITE.hook || this.raised);
  }
  private get open(): boolean { return !!this.g.connections?.isOpen('market'); }
  private get quiet(): boolean {
    const { g } = this;
    return this.open && !g.framed && !g.shop && !g.box && !g.riding && !g.fight.fighting && !g.fight.fighter.down;
  }
  private get raised(): boolean { return this.save.phase !== 'idle' && this.save.phase !== 'balance'; }
  private get returning(): boolean { return this.save.phase === 'return' && !this.save.touchedDown; }
  private get atRoof(): boolean { return Math.abs(this.g.hero.pos.y - KITE.roof.y) < 1.2 && distance(this.g.hero.pos, KITE.roof) < 16; }
  get phase(): Phase { return this.save.phase; }
  get completed(): boolean { return this.g.log.flag('kite-spool'); }
  get lap() {
    const run = this.run, next = run && this.objective;
    return run && next ? { ...next, mode: run.mode, remaining: Math.max(0, CHALLENGES.market.limit - (this.g.save.seconds - run.began)) } : null;
  }
  get state() {
    const { weights, held, trim, photos } = this.save;
    const load = (pan: Position) => masses.reduce<number>((sum, m, i) => sum + (weights[i] === pan && held !== i ? m : 0), 0);
    const left = 2 * (4 + load('left')), right = 4 * (2 + load('right'));
    const balanced = held === null && weights.every((w) => w !== 'rack') && left === right;
    const wind = windAt(this.g.save.seconds);
    return { phase: this.phase, weights: weights.map((pan, i) => ({ pan, at: this.weightAt(i), mass: masses[i], held: held === i })),
      pans: { left, right, balanced }, tilt: Math.max(-1, Math.min(1, (right - left) / 20)),
      canopy: this.rig.amount, trim, wind, held, photos, spool: this.completed };
  }
  get objective(): { at: Vec; text: string } | null {
    if (!this.open) return null;
    const s = this.save, { pos } = this.g.hero;
    switch (s.phase) {
      case 'balance': {
        const { left, right, balanced } = this.state.pans;
        return { at: s.held === null && s.weights.includes('rack') ? KITE.rack : KITE.latch,
          text: balanced ? 'Even at ' + left + ' · Latch the balance' :
            (s.held !== null ? 'Carrying ' + masses[s.held] + ' · ' : '') + 'Short arm ' + left + ' · Long arm ' + right };
      }
      case 'climb': return distance(pos, KITE.canopy) < 8 || pos.y < KITE.canopy.y + 1
        ? { at: KITE.canopy, text: 'Find the raised canopy and open your umbrella in the draft' }
        : { at: KITE.land, text: 'Ride the draft or climb the scaffold to Siu’s Roof' };
      case 'photo': {
        if (this.armed) return { at: KITE.roof, text: 'Shutter armed · Keep the line steady on the roof' };
        const desired = windAt(this.g.save.seconds);
        return s.trim !== desired ? { at: KITE.line, text: 'Wind wants ' + trimNames[desired] + ' · Line is ' + trimNames[s.trim] }
          : { at: KITE.roof, text: this.photoTarget ? 'Frame the train and release the shutter' : 'Hold the line · Wait for a moving train' };
      }
      case 'return': return s.touchedDown ? { at: KITE.ho, text: this.completed ? 'Show the new photograph' : 'Return to Mr. Ho for the spool' }
        : { at: pos.y > KITE.roof.y - 4 ? KITE.returnLip : KITE.canopy, text: 'Glide back to the canopy or take the scaffold down' };
      default: return null;
    }
  }
  get photoTarget(): Vec | null { return this.picture()?.subject ?? null; }
  get photoFocus(): Vec { return this.photoTarget ?? KITE.frame; }
  get photoLook(): Look {
    const from = this.photoOrigin, to = this.photoFocus;
    const x = to.x - from.x, y = to.y - from.y, z = to.z - from.z;
    return { yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, Math.hypot(x, z)) };
  }

  /** A fixed bellows camera rides Ho's second kite. Looking down the line
   * on the painted pad shows that camera's view. The trim handle, a turn
   * away or a step off the mark always restores the shoulder camera. */
  finder(aspect:number) {
    const g=this.g;
    if(this.phase!=='photo'||!this.quiet||!g.hero.grounded||distance(g.hero.pos,KITE.roof)>padRange||
      distance(g.hero.pos,KITE.line)<=1.35||
      this.facing(this.photoOrigin,KITE.frame,g.fight.look)<Math.cos(Math.PI/9))return null;
    const eye=KITE.sky, to=KITE.frame;
    const x=to.x-eye.x, y=to.y-eye.y, z=to.z-eye.z;
    const wind=windAt(g.save.seconds), trim=this.save.trim;
    const status=this.armed?'armed':trim!==wind?'trim':this.photoTarget?'ready':'wait';
    return { status, wind:trimNames[wind], line:trimNames[trim],
      lens:{ eye, look:{ yaw:Math.atan2(-x,-z), pitch:Math.atan2(y,Math.hypot(x,z)) },
        roll:0, fov:printFov(aspect),heroShown:false } };
  }

  start(): boolean {
    if (!this.open || this.phase !== 'idle' || this.completed) return false;
    this.reset();
    return true;
  }
  private reset(): void {
    this.save = this.g.save.kite = { ...initial('balance'), photos: this.save.photos };
    this.g.bark('ho.balance');
  }
  private startLap(mode: RunMode): void {
    this.run = { mode, began: this.g.save.seconds };
    this.save.phase = 'climb';
    this.save.touchedDown = false;
    this.armed = false;
    this.g.say(mode === 'timed' ? `Wind print lap · ${CHALLENGES.market.limit} seconds · Photograph the train and land on the canopy`
      : 'Wind print practice · Photograph the train and glide back to the canopy', 5);
  }
  tick(): void {
    this.rig.tick(this.raised, this.returning);
    const h = this.g.hero, s = this.save;
    if (this.run && Math.hypot(h.pos.x - KITE.canopy.x, h.pos.z - KITE.canopy.z) > 23) this.run = null;
    const run = this.run;
    if (run?.mode === 'timed' && (this.g.save.seconds - run.began > CHALLENGES.market.limit || this.g.fight.fighter.down || this.g.fight.fighting)) {
      run.mode = 'practice';
      this.g.say('Wind print clock ended · You can still take a photograph', 4);
    }
    if (this.armed) {
      if (!this.atRoof || this.phase !== 'photo' || this.g.fight.fighter.down) this.armed = false;
      else {
        const shot = this.picture();
        if (shot && shot.car === 1 && shot.subject.x > 4 && shot.subject.x < 8) this.develop(shot);
        else if (this.rail.at !== null && this.rail.to === null && this.rail.aboard === null) {
          this.rail.send(this.rail.spec.stops[this.rail.at === 0 ? 1 : 0].id);
        }
      }
    }
    if (s.phase === 'climb' && h.grounded && this.atRoof) {
      s.phase = 'photo';
      this.g.bark('ho.wind');
    }
    if (s.phase === 'return' && h.grounded) {
      const atCanopy = Math.abs(h.pos.y - KITE.canopy.y) < 1.25 && distance(h.pos, KITE.canopy) < (run ? 3.2 : 7);
      const atHo = distance(h.pos, KITE.ho) < 5;
      if (atCanopy || atHo) s.touchedDown = true;
      if (run && atCanopy) {
        const result = run.mode === 'timed' ? this.g.chapter!.challenges.complete('market', this.g.save.seconds - run.began) : null;
        s.phase = 'done'; this.run = null;
        if (result?.first) this.g.bark('ho.lap-first');
        this.g.say(result?.text ?? 'Wind print practice complete', 5);
      } else if (atHo) this.run = null;
    }
  }

  private weightAt(i: number): Vec {
    const position = this.save.weights[i], p = KITE[position];
    return position === 'rack'
      ? { ...p, x: p.x + (i % 2) * .84, z: p.z + (i < 2 ? -.9 : .9) }
      : { ...p, x: p.x + (i % 2 ? .51 : -.51), z: p.z + (i < 2 ? -.66 : .66) };
  }
  /** The lens is on the kite line above the operator, clear of the parapet. */
  get photoOrigin(): Vec {
    const p = this.g.hero.pos;
    return { ...p, y: p.y + 2.65 };
  }
  private facing(from: Vec, to: Vec, { yaw, pitch }: Look): number {
    const x = to.x - from.x, y = to.y - from.y, z = to.z - from.z;
    return (-x * Math.sin(yaw) * Math.cos(pitch) + y * Math.sin(pitch) - z * Math.cos(yaw) * Math.cos(pitch)) / Math.hypot(x, y, z);
  }
  private picture(): KitePhoto | null {
    if (this.phase !== 'photo' || !this.atRoof || this.rail.at !== null || this.rail.v < 1.3) return null;
    const { fight } = this.g, from = KITE.sky, { yaw, pitch } = fight.look;
    let best: KitePhoto | null = null, score = -Infinity;
    for (const [car, { pose }] of this.rail.cars.entries()) {
      if (pose.x < -6 || pose.x > 16 || Math.abs(pose.z - 5) > 11) continue;
      const subject = { x: pose.x, y: pose.y + 2.98, z: pose.z }, d = distance(subject, from);
      const x = (subject.x - from.x) / d, y = (subject.y - from.y) / d, z = (subject.z - from.z) / d;
      const dot = -Math.abs(subject.x - 6);
      if (dot <= score || fight.phys.cast(from.x, from.y, from.z, x, y, z, d - 1.4, G_WORLD)) continue;
      best = { from, subject, yaw, pitch, time: this.g.save.seconds, car }; score = dot;
    }
    return best;
  }
  private takePhoto(): void {
    const { g } = this, s = this.save, photo = this.picture();
    if (s.trim !== windAt(g.save.seconds)) { g.say('Steady the wind line before taking the photo', 3); return; }
    if (this.facing(this.photoOrigin, photo?.subject ?? KITE.frame, g.fight.look) < Math.cos(Math.PI / 9)) {
      g.say('Look down toward the passing train', 3); return;
    }
    if (!photo) {
      this.armed = true;
      g.say('Shutter armed · Ho’s second kite will catch the train at the bend', 4);
      return;
    }
    this.develop(photo);
  }
  private develop(photo: KitePhoto) {
    const { g } = this, s = this.save;
    this.armed = false;
    s.photos = Math.min(999, s.photos + 1);
    s.phase = 'return'; s.touchedDown = false;
    g.log.raise('kite-photo');
    g.bark('ho.photo');
    try { this.onPhoto?.(photo); } catch { g.say('The trial recorded the photograph, but the image could not be saved', 4); }
  }

  offer(add: Offer): void {
    const { g } = this, s = this.save;
    if (!this.quiet) return;
    if (s.phase === 'balance') {
      if (s.held === null) for (const [i, mass] of masses.entries()) {
        add(this.weightAt(i), 0.8, `Lift the ${mass}-unit weight`, () => { s.held = i; });
      } else {
        const i = s.held;
        const put = (p: Position) => { s.weights[i] = p; s.held = null; };
        add(KITE.left, 1.05, `Place ${masses[i]} on the short arm`, () => put('left'));
        add(KITE.right, 1.05, `Place ${masses[i]} on the long arm`, () => put('right'));
        add(KITE.rack, 1.1, 'Return the weight to the rack', () => put('rack'));
      }
      add(KITE.latch, 1.35, 'Latch the balance', () => {
        const { left, right, balanced } = this.state.pans;
        if (!balanced) { g.say(`Short arm ${left} · Long arm ${right} · Load all four weights and even the beams`, 4); return; }
        s.phase = 'climb';
        g.log.raise('kite-canopy');
        g.say('Canopy raised · Follow the draft at the kite scaffold', 4);
      });
    } else if (s.phase === 'photo') {
      if (this.armed) {
        add(KITE.roof, padRange, 'Disarm the shutter', () => { this.armed = false; });
        return;
      }
      add(KITE.line, 1.35, `Adjust the wind line · ${trimNames[s.trim]}`, () => {
        s.trim = ((s.trim + 1) % 3) as Trim;
        const trim = trimNames[s.trim], desired = trimNames[windAt(g.save.seconds)];
        g.say(`Wind line ${trim} · Wind calls for ${desired.toLowerCase()} line`, 3);
      });
      const align = this.onAim && this.facing(this.photoOrigin, this.photoFocus, g.fight.look) < Math.cos(Math.PI / 10);
      if (align) add(KITE.roof, padRange, 'Frame the train', () => this.onAim?.(this.photoLook));
      else add(KITE.roof, padRange, 'Photograph the train', () => this.takePhoto());
    } else if (s.phase === 'return' && s.touchedDown) {
      add(KITE.ho, 2.2, this.completed ? 'Show the new photograph' : 'Show the photograph and collect the kite spool', () => {
        s.phase = 'done';
        if (!this.completed) {
          g.log.raise('kite-spool');
          g.earn(12);
          g.bark('ho.spool');
        } else g.bark('ho.again');
      });
    } else if (s.phase === 'done') {
      add(KITE.latch, 2.1, 'Reset the wind trial', () => this.reset());
      if (this.completed && g.chapter?.escape.state.phase === 'idle') {
        this.g.chapter!.challenges.offer(add, 'market',
          [KITE.timed, 1.5, 'Start the wind print lap'],
          [KITE.practice, 1.5, 'Practice the wind print lap'],
          mode => this.startLap(mode));
      }
    }
  }
}

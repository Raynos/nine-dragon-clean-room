// Without a sound (K4b: the ward in M14, the front door and floor thirty-one in M18). Plain numbers and no renderer.
//
//   const hush = new Hush(hero, watches, { breath });   hush.tick(c) once a tick, after he has moved
//
// What he does makes a noise that carries so far, and whoever stands within it turns round and looks:
//   - creeping carries as far as his own arm, a walk across a bed or two, a run through the ward; a jump down, as far as it was high;
//   - forty machines breathe together: in, *click,* out. What is done on the click is not heard at all;
//   - whoever stands with his back to him can be taken: on the click it is silent. Then he has a man in his arms, and he has to
//     be let down, on the next click. Held for longer he slips, and that is the loudest thing in here.
//   - on broken glass every step rings through the ward, however soft: step on it on the click;
//   - under a bed he goes on his heels, and no lamp finds him there.
// Seen is something else: a watch has a lamp, and what it finds in its light, it has found (`sure` seconds of it).
// Cost: one ray for each watch that has him in its light.
import type { Vec } from '../core/hook';
import type { Place } from '../core/place';
import { angDiff, clamp } from '../core/rng';
import { M } from '../metrics';
import type { Carrier } from './carry';
import type { Buttons } from './pad';
import type { Offer } from './room';

export const HUSH = {
  /** how far a step is heard: creeping, walking, running (m), and slower than what they are (m/s) */
  creep: 0.6, walk: 4.2, run: 9, creeps: 2.3, walks: 4.6,
  /** one step to the next (m) */
  stride: 1.1,
  /** a landing: for each metre he fell; a step on broken glass */
  falls: 3.2, glass: 10,
  /** the machines: from one click to the next, and how long a click covers what is done on it, before and after (s) */
  every: 2.4, before: 0.16, after: 0.3,
  /** taking a man from behind: this near (m), this far round from behind him (rad); heard so far when it was not on the click */
  reach: 1.25, behind: 1, taken: 15,
  /** he can hold him so long (s): two clicks and a bit; and what it sounds like when he slips, and when he is put down off the click */
  holds: 5.4, slips: 24, down: 15,
  /** a watch looks where the noise was for so long (s), turns so fast (rad/s), and walks so fast (m/s) */
  looks: 2.6, turns: 3.4, pace: 0.85,
  /** ... and goes there first, along the way it walks, at this pace, until it is this near (m) */
  goes: 2, nears: 2.5,
  /** its light: so far (m), so wide to either side (rad), and he is found after so long in it (s) */
  lamp: 7.5, half: 0.4, sure: 0.55,
} as const;

export interface Round { /** where it walks, one after the other and back again */ way: readonly Vec[]; /** and how long it stands at each (s) */ stands?: number }
/** a bed to go under, or a strip of broken glass: middle, and half its width each way */
export interface Patch { x: number; z: number; hx: number; hz: number }
const on = (l: readonly Patch[], p: Vec): boolean => l.some((b) => Math.abs(p.x - b.x) < b.hx && Math.abs(p.z - b.z) < b.hz);
export type HushEvent =
  | { type: 'click' } | { type: 'noise'; at: Vec; far: number; covered: boolean; what: 'step' | 'glass' | 'land' | 'taken' | 'down' | 'slips' }
  | { type: 'turns' | 'taken' | 'laid' | 'slipped' | 'found'; watch: Watch };

export class Watch {
  readonly pos: Vec; facing: number;
  st: 'walks' | 'looks' | 'held' | 'down' = 'walks';
  /** how sure it is of him, 0 to 1 */
  sure = 0;
  /** where it heard something, and for how long it still looks there */
  to: Vec | null = null; t = 0;
  speed = 0;
  private i = 0; private step = 1;
  constructor(readonly id: string, readonly round: Round, facing = 0) { this.pos = { ...round.way[0] }; this.facing = facing; this.t = round.stands ?? 0; }
  get up(): boolean { return this.st === 'walks' || this.st === 'looks'; }
  hears(at: Vec): void { if (this.up) { this.st = 'looks'; this.to = { ...at }; this.t = HUSH.looks; } }
  tick(): void {
    const DT = M.tick, turn = (yaw: number, rate: number): number => { const d = angDiff(this.facing, yaw); this.facing += clamp(d, -rate * DT, rate * DT); return Math.abs(d); };
    this.speed = 0;
    if (this.st === 'looks') {
      const off = turn(Math.atan2(this.to!.x - this.pos.x, this.to!.z - this.pos.z), HUSH.turns);
      // along its own way, as near as that comes to it
      const [a, b] = [this.round.way[0], this.round.way.at(-1)!], l = Math.hypot(b.x - a.x, b.z - a.z);
      if (off < 0.6 && l > 0.1) {
        const ux = (b.x - a.x) / l, uz = (b.z - a.z) / l, d = (this.to!.x - this.pos.x) * ux + (this.to!.z - this.pos.z) * uz;
        if (Math.abs(d) > HUSH.nears) { const go = Math.sign(d) * HUSH.goes * DT; this.pos.x += ux * go; this.pos.z += uz * go; this.speed = HUSH.goes; return; }
      }
      if (off < 0.2 && (this.t -= DT) <= 0) { this.st = 'walks'; this.to = null; }
      return;
    }
    if (this.st !== 'walks' || this.round.way.length < 2) return;
    const a = this.round.way[this.i], d = Math.hypot(a.x - this.pos.x, a.z - this.pos.z);
    if (d < 0.05) {
      if ((this.t -= DT) > 0) return;
      this.t = this.round.stands ?? 0;
      if (this.i + this.step < 0 || this.i + this.step >= this.round.way.length) this.step = -this.step;
      this.i += this.step; return;
    }
    if (turn(Math.atan2(a.x - this.pos.x, a.z - this.pos.z), HUSH.turns * 0.6) > 0.5) return;
    const go = Math.min(d, HUSH.pace * DT); this.speed = HUSH.pace;
    this.pos.x += ((a.x - this.pos.x) / d) * go; this.pos.z += ((a.z - this.pos.z) / d) * go;
  }
}

export class Hush {
  /** seconds since the last click */
  t: number = HUSH.every / 2;
  /** he whom he has by the collar, and for how long already */
  held: Watch | null = null; heldT = 0;
  found: Watch | null = null;
  /** noises that were heard by nobody, for the click was over them; and those somebody heard */
  covered = 0; heard = 0;
  private readonly ears: ((e: HushEvent) => void)[] = [];
  readonly beds: Patch[] = []; readonly glass: Patch[] = [];
  under = false;
  private way = 0; private top: number; private air = false; private onGlass = false;
  constructor(readonly hero: Carrier, readonly place: Place, readonly watches: readonly Watch[], /** no machines here: nothing covers him */ readonly breath = true) { this.top = hero.pos.y; }
  onEvent(f: (e: HushEvent) => void): void { this.ears.push(f); }
  private emit(e: HushEvent): void { for (const f of this.ears) f(e); }
  /** is it on the click, now? */
  get click(): boolean { return this.breath && (this.t < HUSH.after || this.t > HUSH.every - HUSH.before); }
  /** 0 to 1 round the breath: 0 and 1 are the click. For the picture, and for whoever times himself by it */
  get at(): number { return this.t / HUSH.every; }

  noise(at: Vec, far: number, what: Extract<HushEvent, { type: 'noise' }>['what']): void {
    const covered = this.click, who = covered ? [] : this.watches.filter((w) => w.up && Math.hypot(w.pos.x - at.x, w.pos.z - at.z) < far && Math.abs(w.pos.y - at.y) < 4);
    if (covered && far > HUSH.walk - 0.1) this.covered++;
    if (who.length) this.heard++;
    this.emit({ type: 'noise', at: { ...at }, far, covered, what });
    for (const w of who) { w.hears(at); this.emit({ type: 'turns', watch: w }); }
  }
  /** the one he could take now: near, and with his back to him */
  get near(): Watch | null {
    const h = this.hero.pos;
    return this.held || this.under ? null : this.watches.find((w) => w.up && Math.hypot(w.pos.x - h.x, w.pos.z - h.z) < HUSH.reach && Math.abs(w.pos.y - h.y) < 0.8 && Math.abs(angDiff(w.facing + Math.PI, Math.atan2(h.x - w.pos.x, h.z - w.pos.z))) < HUSH.behind) ?? null;
  }
  get offer(): Offer | null { return this.held ? { press: 'interact', text: 'Lower him' } : this.near ? { press: 'interact', text: 'Take him' } : null; }

  tick(c: Buttons): void {
    const DT = M.tick, { hero: h } = this, pace = Math.hypot(h.vel.x, h.vel.z);
    if (this.breath && (this.t += DT) >= HUSH.every) { this.t -= HUSH.every; this.emit({ type: 'click' }); }
    // ---- his feet
    this.under = on(this.beds, h.pos); h.soft = this.under ? 'under' : 'soft'; h.rooted = this.held !== null;
    if (h.grounded) {
      if (this.air) { const fell = this.top - h.pos.y; if (fell > 0.25) this.noise(h.pos, fell * HUSH.falls, 'land'); this.way = 0; }
      const glass = on(this.glass, h.pos), first = glass && !this.onGlass; this.onGlass = glass;
      if ((this.way += pace * DT) > HUSH.stride || first) { this.way = 0; if (glass) this.noise(h.pos, HUSH.glass, 'glass'); else this.noise(h.pos, pace < HUSH.creeps ? HUSH.creep : pace < HUSH.walks ? HUSH.walk : HUSH.run, 'step'); }
      this.top = h.pos.y;
    } else this.top = Math.max(this.top, h.pos.y);
    this.air = !h.grounded;
    // ---- his hands
    if (this.held) {
      const w = this.held, s = Math.sin(h.facing), k = Math.cos(h.facing);
      this.heldT += DT; w.pos.x = h.pos.x + s * 0.42; w.pos.y = h.pos.y; w.pos.z = h.pos.z + k * 0.42; w.facing = h.facing;
      const lets = c.consume('interact');
      if (lets || this.heldT > HUSH.holds) {
        this.held = null; w.st = 'down';
        this.noise(w.pos, lets ? HUSH.down : HUSH.slips, lets ? 'down' : 'slips');
        this.emit({ type: lets ? 'laid' : 'slipped', watch: w });
      }
    } else {
      const w = this.near;
      if (w && c.consume('interact')) {
        this.held = w; this.heldT = 0; w.st = 'held'; w.sure = 0;
        h.facing = Math.atan2(w.pos.x - h.pos.x, w.pos.z - h.pos.z);
        this.noise(w.pos, HUSH.taken, 'taken'); this.emit({ type: 'taken', watch: w });
      }
    }
    // ---- their lamps
    for (const w of this.watches) {
      w.tick();
      if (!w.up) continue;
      w.sure = this.sees(w) ? Math.min(1, w.sure + DT / HUSH.sure) : Math.max(0, w.sure - DT);
      if (w.sure >= 1 && !this.found) { this.found = w; this.emit({ type: 'found', watch: w }); }
    }
  }
  private sees(w: Watch): boolean {
    if (this.under) return false;
    const h = this.hero.pos, dx = h.x - w.pos.x, dy = h.y + 0.9 - (w.pos.y + 1.3), dz = h.z - w.pos.z, d = Math.hypot(dx, dy, dz);
    if (d > HUSH.lamp || Math.abs(angDiff(w.facing, Math.atan2(dx, dz))) > HUSH.half) return false;
    return !this.place.phys.cast(w.pos.x, w.pos.y + 1.3, w.pos.z, dx / d, dy / d, dz / d, d - 0.4);
  }
}

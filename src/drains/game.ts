// The drains as they are played on the test ground (row K14): the lamp in his hand, his breath, four rings to tie, and the
// people who come down once the fourth rope is on. No renderer: the page, the bot and the tests all play this one.
import type { Vec } from '../core/hook';
import type { Controls, MoveAction } from '../actors/mover';
import type { Climber } from '../move/climber';
import { Asking, type Hands } from '../play/ask';
import { AIR, Air, Breath, Lamp } from './air';
import { Descent } from './down';
import { FORK, DRAIN_AIR, GRATE, LADDER, RINGS, RUNGS, SHAFT, TOP } from './ground';

/** where he holds the lamp, over his feet; and his mouth (m) */
const LAMP = 1.3, MOUTH = 1.55;
/** near enough to a ring to tie, and seconds it takes */
const REACH = 1.5, TIE = 1.4;
/** seconds he holds the lamp to the grating */
const HOLDS = 1.1;
export type Cue = 'blue' | 'out' | 'lit' | 'tied' | 'come' | 'fell' | 'through' | 'cough' | 'air' | 'blows';

/** his own pad, with less in it when he has less breath */
class Short implements Controls {
  readonly move = { x: 0, y: 0 }; private pad!: Controls; private pace = 1;
  of(pad: Controls, pace: number): Controls { if (pace > 0.99) return pad; this.pad = pad; this.pace = pace; this.move.x = pad.move.x * pace; this.move.y = pad.move.y * pace; return this; }
  isHeld(a: MoveAction): boolean { return !(a === 'sprint' && this.pace < 0.9) && this.pad.isHeld(a); }
  heldFor(a: MoveAction): number { return this.pad.heldFor(a); }
  consume(a: MoveAction, buffer?: number): boolean { return this.pad.consume(a, buffer); }
}

export class DrainGame {
  readonly air = new Air(DRAIN_AIR); readonly lamp = new Lamp(); readonly breath = new Breath(); readonly people = new Descent();
  readonly tied = new Set<number>();
  /** he has held the lamp to the grating, and seen what air does to it */
  knows = false;
  /** he has felt at the first fork where it blows from */
  private felt = false;
  /** the press that is offered now */
  asking: Asking | null = null; private asks = '';
  /** no foe is near him */
  quiet = true;
  readonly cues: Cue[] = [];
  /** he has gone down for want of air: 0 to 1 and back, black over the picture */
  faint = 0;
  private readonly short = new Short();
  /** what the mover is to be given in place of his pad: a man who coughs does not run */
  hands(pad: Controls): Controls { return this.short.of(pad, this.breath.pace); }
  private wasBlue = false; private was = 0;
  /** the last place with good air under his own feet */
  private readonly good: { at: Vec; facing: number };
  constructor(readonly hero: Climber, private readonly place: (at: Vec, facing: number) => void) { this.good = { at: { ...hero.pos }, facing: hero.facing }; }

  get goal(): string {
    const { hero, people } = this, n = this.tied.size;
    if (people.through === people.people.length) return 'Twenty-eight are down. The rest will follow.';
    if (people.running) return 'Stand and watch them come.';
    return hero.pos.x > SHAFT.x0 - 6 || hero.pos.y < TOP - 4 ? `Tie a rope at each of the four rings: ${n} of 4.` : !this.knows && hero.pos.z < 0 ? 'Hold your lamp to the grating.' : 'Walk into the wind.';
  }

  /** once a tick, after he has moved */
  tick(dt: number, hands: Hands): void {
    const { hero, lamp, breath, people } = this, p = hero.pos, at = this.air.at({ x: p.x, y: p.y + LAMP, z: p.z });
    const lit = lamp.lit; lamp.tick(dt, at); if (lit && !lamp.lit) this.cues.push('out');
    const blue = lamp.lit && lamp.blue > 0.5; if (blue && !this.wasBlue) this.cues.push('blue'); this.wasBlue = blue;
    const mouth = this.air.at({ x: p.x, y: p.y + MOUTH, z: p.z }).bad;
    this.faint = Math.max(0, this.faint - dt * 1.2);
    if (!hero.dead) breath.tick(dt, mouth); if (breath.coughs) this.cues.push('cough');
    if (breath.gone) {
      this.cues.push('fell'); this.faint = 1; breath.full();
      this.place(this.good.at, this.good.facing); lamp.light(); return;
    }
    if (hero.grounded && !hero.dead && mouth < AIR.shrinks) { Object.assign(this.good.at, p); this.good.facing = hero.facing; }
    if (!this.felt && hero.grounded && Math.hypot(p.x - FORK.x, p.z - FORK.z) < 1.6 && Math.abs(p.y - TOP) < 0.5) { this.felt = true; this.cues.push('blows'); }
    this.offer(at, hands, dt);
    if (this.tied.size === RINGS.length && !people.running) { people.start(); this.cues.push('come'); }
    people.tick(dt); if (people.through > this.was) { this.was = people.through; this.cues.push('through'); }
  }
  /** the ring that is next, from the top; -1 when all are tied */
  get next(): number { return RINGS.findIndex((_, i) => !this.tied.has(i)); }
  /** the ring he can reach and has not tied */
  get ring(): number { const { hero } = this, p = hero.pos; return hero.grounded ? RINGS.findIndex((r, i) => !this.tied.has(i) && Math.abs(p.y - r.stand.y) < 0.6 && Math.hypot(p.x - r.stand.x, p.z - r.stand.z) < REACH) : -1; }
  /** he stands before the grating */
  get grate(): boolean { const { hero } = this, p = hero.pos; return hero.grounded && !this.knows && Math.abs(p.y - TOP) < 0.5 && Math.hypot(p.x - GRATE.stand.x, p.z - GRATE.stand.z) < 1.1; }
  /** he stands over the rungs, and can turn round and go down them */
  get over(): boolean { const { hero } = this, p = hero.pos; return hero.grounded && hero.st === 'move' && Math.abs(p.y - TOP) < 0.5 && p.x > SHAFT.x0 - 1.4 && Math.abs(p.z - RUNGS.z) < RUNGS.half + 0.4; }
  private offer(here: ReturnType<Air['at']>, hands: Hands, dt: number): void {
    const ring = this.ring, want = ring >= 0 ? `tie ${ring}` : this.grate && this.lamp.lit ? 'grate' : this.over ? 'down' : this.lamp.canLight(here, this.quiet) ? 'light' : '';
    if (want !== this.asks) { this.asks = want; this.asking?.stop(); this.asking = want ? new Asking(want === 'down' ? { button: 'interact', say: 'Climb down' } : { button: 'interact', how: 'hold', say: ring >= 0 ? 'Tie' : want === 'grate' ? 'Hold the lamp to it' : 'Strike a match', secs: ring >= 0 ? TIE : want === 'grate' ? HOLDS : 0.8 }).start() : null; }
    if (!this.asking) return; void dt;
    if (this.asking.tick(hands) !== 'done') return;
    if (want === 'grate') { this.knows = true; this.cues.push('air'); } else if (want === 'down') { this.asks = ''; this.hero.climbDown(LADDER); } else if (ring >= 0) { this.tied.add(ring); this.cues.push('tied'); } else { this.lamp.light(); this.cues.push('lit'); }
  }
}

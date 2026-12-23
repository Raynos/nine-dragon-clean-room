// Keep them off a door until something behind it is over; or, at any moment, open it. The answer is in what he does. Nobody asks.
import { at, off, show, wall, type GameKind, type Show, type Wise, type World, Game } from '../game';
import { guess } from '../guesses';
import type { Ask } from '../../play/ask';

interface Data { say: string; /** what is heard through the door, and when (s). The last one ends it */ through: readonly { at: number; cue: string }[]; waves: readonly { at: number; foes: readonly { kind: string; at: readonly [number, number] }[] }[]; opened: string; kept: string }
/** so long (s) after the last man of a wave is down the next one comes, if its own time isn't sooner: a breath, and not a hole */
export const REST = 2.5;
class Hold extends Game {
  override readonly fights = true;
  private t = 0; private readonly ask: Ask; private open = 0;
  constructor(private readonly d: Data) { super(); this.start = at(0, -1); this.ask = { button: 'interact', how: 'hold', secs: guess('hold').opens, say: d.say }; this.solids.push(wall(-2.2, -3, 1.5, 0.2), wall(2.2, -3, 1.5, 0.2), wall(-3.8, 1.5, 0.2, 4.7), wall(3.8, 1.5, 0.2, 4.7), wall(0, -3.25, 0.8, 0.1)); }
  tick(w: World): void {
    if (this.over) return;
    if (this.answer) { if ((this.open += w.dt) > 1.2) this.over = true; return; }
    const was = this.t = this.sooner(w); this.t += w.dt;
    for (const x of this.d.waves) if (was <= x.at && this.t > x.at) w.send(x.foes.map((f) => ({ kind: f.kind, at: at(f.at[0], f.at[1]) })));
    for (const x of this.d.through) if (was < x.at && this.t >= x.at) w.cue(x.cue);
    if (this.t >= this.d.through[this.d.through.length - 1].at) { this.answer = this.d.kept; this.dark(); return; }
    if (off(w.him, at(0, -2.9)) > 1.3) return this.dark();
    this.light(this.ask);
    if (this.heard(w) === 'done') { this.answer = this.d.opened; this.dark(); w.sound('door'); }
  }
  /** The clock goes on to shortly before the next ones, or before the end, once all of them are down. It passes over nothing that is still to be heard */
  private sooner(w: World): number {
    const { waves, through } = this.d, { t } = this, came = waves.filter((x) => x.at < t); if (!came.length || w.left()) return t;
    const next = waves.find((x) => x.at >= t)?.at ?? through[through.length - 1].at, heard = through.find((x) => x.at >= t)?.at ?? Infinity; return Math.max(t, Math.min(next - REST, heard - 0.05));
  }
  show(): Show { const ajar = this.answer ? Math.min(1, this.open * 1.5) : 0; return show({ things: [...this.solids.slice(0, 4).map((s) => ({ at: { x: s.x, y: s.y, z: s.z }, size: [s.hx * 2, s.hy * 2, s.hz * 2] as const, hue: 0x7d7a70 })), { at: at(-0.7 * ajar, -3.1 + ajar * 0.6, 1.1), size: [1.4 - ajar * 1.2, 2.2, 0.1 + ajar], hue: 0xb02a22 }, { at: at(0, -4, 1.4), size: [1.6, 0.4, 0.2], hue: 0xffc070, glow: ajar > 0 }], light: 0.6 }); }
  wise(him: { x: number; y: number; z: number }): Wise { return off(him, at(0, 0)) > 9 ? { to: at(0, 0) } : { fight: true }; }
}
export default { kind: 'hold', make: (d) => new Hold(d), faults: (d) => (d.through?.length && d.waves?.length ? [] : ['something has to be heard through the door, and somebody has to come']) } satisfies GameKind<Data>;

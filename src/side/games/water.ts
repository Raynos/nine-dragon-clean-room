// A fight waist deep in black water. Nobody in it is quick, he no more than they; and it is too dark to see a man before he is there,
// but whoever moves makes a wave, and the wave is seen.
import { at, fighting, off, seen, show, wall, type GameKind, type Line, type Show, type Wise, type World, Game } from '../game';
import { guess } from '../guesses';
import type { Vec } from '../../core/hook';

interface Data { foes: readonly { kind: string; at: readonly [number, number] }[]; room: number; cue: string }
const N = guess('water');
class Water extends Game {
  override readonly fights = true;
  private t = 0; private sent = false; private men: ReturnType<World['foes']> = []; private readonly was = new Map<number, Vec>(); private readonly due = new Map<number, number>(); private waves: { at: Vec; t: number; his: boolean }[] = [];
  constructor(private readonly d: Data) { super(); const r = d.room; this.start = at(0, r * 0.4); this.solids.push(wall(0, -r, r, 0.3, 2.4), wall(0, r, r, 0.3, 2.4), wall(-r, 0, 0.3, r, 2.4), wall(r, 0, 0.3, r, 2.4)); }
  private wave(id: number, p: Vec, dt: number, his: boolean): void {
    const was = this.was.get(id) ?? p, fast = off(was, p) / dt, due = (this.due.get(id) ?? 0) - dt; this.was.set(id, { ...p });
    if (fast > 0.6 && due <= 0) { this.waves.push({ at: at(p.x, p.z), t: 0, his }); this.due.set(id, N.every); } else this.due.set(id, due);
  }
  tick(w: World): void {
    if (this.over) return;
    this.t += w.dt; w.drag(N.slow);
    if (!this.sent) { if (this.t < 0.8) return; this.sent = true; this.t = 0; w.cue(this.d.cue); w.sound('splash'); w.send(this.d.foes.map((f) => ({ kind: f.kind, at: at(f.at[0], f.at[1]) }))); return; }
    this.men = w.foes();
    for (const m of this.men) this.wave(m.id, m.at, w.dt, false);
    this.wave(-1, w.him, w.dt, true);
    for (const v of this.waves) v.t += w.dt; this.waves = this.waves.filter((v) => v.t < N.lasts);
    if (this.t > 0.5 && !this.men.length) this.over = true;
  }
  show(): Show {
    const lines: Line[] = this.waves.flatMap((v) => { const r = 0.3 + v.t * N.spreads, seg = 18; return Array.from({ length: seg }, (_, i) => { const a = i / seg * Math.PI * 2, b = (i + 1) / seg * Math.PI * 2; return { from: at(v.at.x + Math.cos(a) * r, v.at.z + Math.sin(a) * r, 0.06), to: at(v.at.x + Math.cos(b) * r, v.at.z + Math.sin(b) * r, 0.06), hue: v.his ? 0x33505c : 0x9fd0de, thick: 0.05 * (1 - v.t / N.lasts) }; }); });
    return show({ light: N.light, lines, things: [...this.solids.map((s) => seen(s, 0x5a4032)), { at: at(0, 0, 0.01), size: [this.d.room * 2, 0.02, this.d.room * 2], hue: 0x0d1a20 }] });
  }
  wise(him: Vec): Wise { return fighting(this.men, him, null); }
}
export default { kind: 'water', make: (d) => new Water(d), faults: (d) => (d.foes?.length ? [] : ['nobody comes']) } satisfies GameKind<Data>;

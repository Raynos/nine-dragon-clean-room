// People at home, and each needs one thing. Nobody says what; one knocks, and sees. Some of it has to be fetched.
import { at, off, show, type GameKind, type Show, type Wise, type World, Game } from '../game';
import type { Vec } from '../../core/hook';
import type { Ask } from '../../play/ask';

/** one thing done for somebody: a press there, or standing there so long. `takes`: he must have it in his hands */
interface Task { at: readonly [number, number]; ask?: Ask; stay?: number; gives?: string; takes?: string; cue?: string; thing?: 'box' | 'lamp' | 'chair' | 'stall' }
interface Data { doors: readonly { id: string; dress: string; at: readonly [number, number]; /** said as the door opens */ opens?: string; tasks: readonly Task[] }[] }
const KNOCK: Ask = { button: 'interact', how: 'knock' };
class Errands extends Game {
  private readonly at: number[]; private carry: string | null = null; private stood = 0; private him: Vec; private lit: number | null = null; private readonly done = new Set<number>();
  constructor(private readonly d: Data) { super(); this.start = at(0, 3); this.him = this.start; this.at = d.doors.map(() => -1); }
  private point(i: number): Vec { const x = this.d.doors[i], n = this.at[i], [px, pz] = n < 0 ? x.at : x.tasks[n].at; return at(px, pz); }
  private can(i: number): boolean { const t = this.d.doors[i].tasks[this.at[i]]; return !this.done.has(i) && (this.at[i] < 0 || (t.takes ? this.carry === t.takes : !t.gives || !this.carry)); }
  tick(w: World): void {
    if (this.over) return;
    this.him = { ...w.him };
    const i = this.d.doors.findIndex((_, n) => this.can(n) && off(w.him, this.point(n)) < 1.25);
    if (i !== this.lit) { this.lit = i; this.stood = 0; this.dark(); }
    if (i < 0) return;
    const door = this.d.doors[i], n = this.at[i], task = n < 0 ? null : door.tasks[n];
    if (task?.stay) { this.stood = w.speed < 0.3 ? this.stood + w.dt : 0; if (this.stood < task.stay) return; } else { this.light(task?.ask ?? KNOCK); const h = this.heard(w); if (h === 'count' && !task) w.sound('knock', this.point(i)); if (h !== 'done') return; }
    this.dark(); this.lit = null;
    if (!task) { w.sound('door', this.point(i)); this.at[i] = 0; if (door.opens) w.cue(door.opens); return; }
    if (task.takes) this.carry = null; if (task.gives) this.carry = task.gives;
    if (task.cue) w.cue(task.cue); w.sound('pick');
    if (++this.at[i] === door.tasks.length) { this.done.add(i); w.sound('yes'); if (this.done.size === this.d.doors.length) this.over = true; }
  }
  show(): Show {
    const { d } = this, men: Show['men'] = [], things: Show['things'] = [];
    d.doors.forEach((x, i) => {
      const [px, pz] = x.at, open = this.at[i] >= 0, fin = this.done.has(i);
      things.push({ at: at(px + (open ? 0.55 : 0), pz - 1.1 + (open ? 0.5 : 0), 1.05), size: open ? [0.08, 2.1, 1] : [1.05, 2.1, 0.08], hue: 0x6a4a34 }, { at: at(px, pz - 1.15, 2.6), size: [2.6, 1, 0.2], hue: 0x7d7a70 }, { at: at(px - 0.95, pz - 1.15, 1.05), size: [0.7, 2.1, 0.2], hue: 0x7d7a70 }, { at: at(px + 0.95, pz - 1.15, 1.05), size: [0.7, 2.1, 0.2], hue: 0x7d7a70 }, { at: at(px, pz - 2.2, 2.3), size: [0.16, 0.16, 0.16], hue: fin ? 0xffe2a0 : 0x33302c, glow: fin });
      if (open) men.push({ id: x.id, at: at(px + 0.75, pz - 1.9), facing: 0, dress: x.dress });
      x.tasks.forEach((t, n) => { if (open && !fin && n === this.at[i] || t.thing === 'stall') things.push({ at: at(t.at[0], t.at[1] - 0.45, t.thing === 'chair' ? 0.25 : t.thing === 'stall' ? 0.5 : 1.3), size: t.thing === 'chair' ? [0.45, 0.5, 0.45] : t.thing === 'stall' ? [1.6, 1, 0.6] : [0.26, 0.3, 0.16], hue: t.thing === 'lamp' ? 0x55524a : 0x9a8a5a, glow: this.can(i) && n === this.at[i] && t.thing !== 'stall' }); });
    });
    if (this.carry) things.push({ at: { ...this.him, y: this.him.y + 1.05, z: this.him.z - 0.35 }, size: [0.22, 0.24, 0.2], hue: 0xffe2a0 });
    return show({ men, things, light: 0.7 });
  }
  wise(him: Vec): Wise { const i = this.d.doors.findIndex((_, n) => this.can(n)); if (i < 0) return {}; const p = this.point(i), t = this.at[i] < 0 ? null : this.d.doors[i].tasks[this.at[i]]; return off(him, p) > 0.7 ? { to: p } : t?.stay ? {} : { press: true }; }
}
export default { kind: 'errands', make: (d) => new Errands(d), faults(d) {
  return d.doors.flatMap((x) => { const has = new Set<string>(); return x.tasks.flatMap((t, i) => { const bad = t.takes && !has.has(t.takes) ? [`${x.id}: nothing gives "${t.takes}" before task ${i + 1}`] : []; if (t.gives) has.add(t.gives); return [...bad, ...(t.ask || t.stay ? [] : [`${x.id}: task ${i + 1} is neither a press nor a wait`])]; }); });
} } satisfies GameKind<Data>;

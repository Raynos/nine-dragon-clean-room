// A stair whose lamp goes out by itself. There is a button on some of the landings, and its orange light is all there is to see in
// the dark. Somebody is on the stair above: he stops while it is lit, and goes on when it is not.
import { at, off, show, WALK, type GameKind, type Show, type Wise, type World, Game } from '../game';
import { guess } from '../guesses';
import type { Ask } from '../../play/ask';

interface Data { floors: number; /** the landings with a button; the last one ends it */ buttons: readonly number[]; /** buttons that do nothing any more */ dead?: readonly number[]; /** how long the lamp burns (s) */ secs: number; say?: string; end: { id: string; dress: string } }
const RUN = 4.8, RISE = 3, FLAT = guess('dark').landing, STEPS = 10, EACH = RUN + FLAT;
class Dark extends Game {
  private lit = 0; private step = 0; private above = 1.5; private moved = 0; private readonly ask: Ask;
  constructor(private readonly d: Data) {
    super();
    this.ask = { button: 'interact', ...(d.say && { say: d.say }) }; this.pace = WALK; this.start = at(0, 1.4); this.lit = d.secs;
    for (let f = 0; f < d.floors; f++) for (let n = 0; n < STEPS; n++) { const top = f * RISE + (n + 1) * RISE / STEPS; this.solids.push({ tone: 'wall', x: 0, y: top - 0.75, z: -(f * EACH + (n + 0.5) * RUN / STEPS), hx: 1.6, hy: 0.75, hz: RUN / STEPS / 2 }); }
    for (let f = 1; f <= d.floors; f++) this.solids.push({ tone: 'wall', x: 0, y: f * RISE - 0.75, z: -(f * EACH - FLAT / 2), hx: 1.6, hy: 0.75, hz: FLAT / 2 });
    const mid = -(d.floors * EACH) / 2 + 1, long = (d.floors * EACH) / 2 + 2, high = d.floors * RISE + 4;
    for (const s of [-1, 1]) this.solids.push({ tone: 'wall', x: s * 1.8, y: high / 2, z: mid, hx: 0.2, hy: high / 2, hz: long });
    this.solids.push({ tone: 'wall', x: 0, y: high / 2, z: -(d.floors * EACH) - 0.2, hx: 2, hy: high / 2, hz: 0.2 });
  }
  private button(f: number) { return f === 0 ? at(1.45, 1, 1.25) : at(1.45, -(f * EACH - FLAT / 2), f * RISE + 1.25); }
  private floor(him: { y: number }): number { return Math.round(him.y / RISE); }
  tick(w: World): void {
    if (this.over) return;
    const was = this.lit; this.lit = Math.max(0, this.lit - w.dt);
    if (was > 0 && !this.lit) w.sound('click', undefined, 0.6);
    this.moved = w.speed > 0.4 ? 1 : Math.max(0, this.moved - w.dt);
    // the one above: silent in the light. When he stops in the dark, so does the other, one step late
    if (!this.lit && this.moved > 0 && (this.step += w.dt) > this.above) { this.step = 0; this.above = this.above === 1.5 ? 0.55 : 1.5; w.sound(this.above === 1.5 ? 'drag' : 'step', at(0, w.him.z - 6, w.him.y + 4), 0.9); }
    const f = this.d.buttons.find((b) => b === this.floor(w.him) && off(w.him, this.button(b)) < 1.5);
    if (f === undefined) { this.dark(); return; }
    this.light(this.ask);
    if (this.heard(w) !== 'done') return;
    this.dark(); w.sound('click');
    if (f === this.d.floors) { this.lit = this.d.secs; this.over = true; } else if (!this.d.dead?.includes(f)) this.lit = this.d.secs;
  }
  show(): Show {
    const { d } = this, things = [...this.solids.map((s) => ({ at: { x: s.x, y: s.y, z: s.z }, size: [s.hx * 2, s.hy * 2, s.hz * 2] as const, hue: Math.abs(s.x) > 1 ? 0x6d6a60 : 0x8a8578 })), ...d.buttons.map((f) => ({ at: this.button(f), size: [0.05, 0.12, 0.12] as const, hue: d.dead?.includes(f) ? 0x33302c : 0xff8a2a, glow: !d.dead?.includes(f) }))];
    const last = at(-0.4, -(d.floors * EACH - 0.7), d.floors * RISE);
    return show({ things, men: this.over ? [{ id: d.end.id, at: last, facing: 0, dress: d.end.dress }] : [], light: this.lit ? 0.75 : 0.035 });
  }
  wise(him: { x: number; y: number; z: number }): Wise {
    const f = this.d.buttons.find((b) => b > him.y / RISE - 0.1 && !(b === 0 && this.lit > 0) && !this.d.dead?.includes(b) && (b === this.d.floors || !(this.floor(him) === b && this.lit > 1))) ?? this.d.floors, b = this.button(f);
    return off(him, b) < 1.3 && Math.abs(him.y - (b.y - 1.25)) < 0.7 ? { press: true } : { to: at(Math.abs(him.y - (b.y - 1.25)) < 0.5 ? 0.9 : 0, b.z, b.y - 1.25) };
  }
}
export default { kind: 'dark', make: (d) => new Dark(d), faults: (d) => (d.buttons?.includes(d.floors) ? [] : ['the last landing needs a button: it ends there']) } satisfies GameKind<Data>;

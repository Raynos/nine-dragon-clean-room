// Up a stair, against men who hold other people's front doors in front of them. A blade only sticks in a door. Kicked low it tips,
// and there he is. When one goes down his door is left standing against the wall, and hands come and take it home.
import { at, fighting, off, seen, show, wall, type GameKind, type Show, type Wise, type World, Game } from '../game';
import { guess } from '../guesses';
import type { Vec } from '../../core/hook';
import type { Ask } from '../../play/ask';

interface Data { foe: string; /** how many come together, one group after another */ groups: readonly number[]; say: string; cues: { heavy: string; end: string } }
const N = guess('doors'), STEPS = 10, DEEP = 0.9, WIDE = 2.6;
class Doors extends Game {
  override readonly fights = true;
  private n = 0; private t = 0; private wound = 0; private screamed = false; private near: number | null = null; private readonly again = new Map<number, number>(); private readonly left: { at: Vec; t: number }[] = []; private men: World['foes'] extends () => infer R ? R : never = []; private readonly ask: Ask;
  constructor(private readonly d: Data) {
    super(); this.start = at(0, 3); this.ask = { button: 'interact', say: d.say };
    for (let i = 0; i < STEPS; i++) this.solids.push({ tone: 'wall', x: 0, y: this.high(i) / 2, z: -i * DEEP - DEEP / 2, hx: WIDE, hy: this.high(i) / 2, hz: DEEP / 2 });
    const top = this.high(STEPS - 1), end = -STEPS * DEEP; this.solids.push({ tone: 'wall', x: 0, y: top / 2, z: end - 2, hx: WIDE, hy: top / 2, hz: 2 });
    for (const s of [-1, 1]) this.solids.push(wall(s * (WIDE + 0.15), end / 2 - 0.2, 0.15, -end / 2 + 4.4, top + 1)); this.solids.push(wall(0, end - 4.15, WIDE, 0.15, top + 1), wall(0, 4.4, WIDE, 0.15, 1));
  }
  private high(i: number): number { return (i + 1) * N.rise; }
  private get top(): Vec { return at(0, -STEPS * DEEP - 1.6, this.high(STEPS - 1)); }
  tick(w: World): void {
    if (this.over) return;
    this.t += w.dt;
    const was = this.men; this.men = w.foes();
    for (const m of was) if (!this.men.some((x) => x.id === m.id)) { this.left.push({ at: at(Math.sign(m.at.x || 1) * (WIDE - 0.15), m.at.z, m.at.y), t: 0 }); w.sound('door', m.at); }
    for (const l of this.left) l.t += w.dt;
    if (!this.men.length && this.t > 0.5) {
      if (this.n === this.d.groups.length) { this.over = true; this.dark(); w.cue(this.d.cues.end); return; }
      const many = this.d.groups[this.n++]; this.t = 0;
      w.send(Array.from({ length: many }, (_, i) => ({ kind: this.d.foe, at: at((i - (many - 1) / 2) * 1.3, this.top.z, this.top.y) })));
      return;
    }
    // (whose door it is, is screamed from below the first time he winds up to split one)
    this.wound = w.hands.held('attack') ? this.wound + w.dt : 0;
    if (!this.screamed && this.wound > 0.35 && this.men.length) { this.screamed = true; w.cue(this.d.cues.heavy); }
    for (const [id, s] of this.again) this.again.set(id, s - w.dt);
    const m = this.men.filter((x) => !x.open && off(x.at, w.him) < N.reach && Math.abs(x.at.y - w.him.y) < 1 && (this.again.get(x.id) ?? 0) <= 0).sort((a, b) => off(a.at, w.him) - off(b.at, w.him))[0];
    this.near = m?.id ?? null;
    if (!m) return this.dark();
    this.light(this.ask);
    if (this.heard(w) === 'done') { this.dark(); w.reel(m.id, N.tips); this.again.set(m.id, N.tips + N.again); w.sound('bang', m.at); }
  }
  show(): Show {
    const door = (p: Vec, facing: number, low: boolean): Show['things'][number] => ({ at: { x: p.x + Math.sin(facing) * 0.5, y: p.y + (low ? 0.35 : 1), z: p.z + Math.cos(facing) * 0.5 }, size: [0.85, low ? 0.6 : 1.9, 0.07], hue: 0x7b4a2c, turn: facing });
    return show({ light: 0.75, mark: this.men.length ? null : this.top, things: [...this.solids.map((s) => seen(s, s.hx < 1 ? 0x6b675e : 0x8d887c)), ...this.men.map((m) => door(m.at, m.facing, m.open)), ...this.left.filter((l) => l.t < N.stands).map((l) => ({ at: { ...l.at, y: l.at.y + 1 }, size: [0.07, 1.9, 0.85] as const, hue: 0x7b4a2c }))] });
  }
  wise(him: Vec): Wise { return this.near !== null ? { press: true, fight: true } : fighting(this.men, him, this.top); }
}
export default { kind: 'doors', make: (d) => new Doors(d), faults: (d) => (d.groups?.length && d.groups.every((n) => n > 0) ? [] : ['somebody has to stand on the stair']) } satisfies GameKind<Data>;

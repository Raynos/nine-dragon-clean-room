// Things on a table, or on a shelf, and nothing written on them. Each round asks for the right one, or the right few together.
// Wrong, and everything is back where it was.
import { at, show, type GameKind, type Show, type Spot, type Wise, type World, Game } from '../game';

/** `right`: what has to be taken, in any order. `peek`: something that opens when it is touched, and shows another picture */
interface Round { back: string; spots: readonly Spot[]; right: readonly string[]; peek?: { spot: string; draw: string }; cue?: string; wrong?: string }
interface Data { rounds: readonly Round[] }
class Laid extends Game {
  private n = 0; private had: string[] = []; private peeked = false; private wait = 0; private said: string[] = []; private noise: string[] = [];
  constructor(private readonly d: Data) { super(); this.start = at(0, 1); this.pinned = this.start; this.lay(); }
  private get now(): Round { return this.d.rounds[this.n]; }
  private lay(): void { const r = this.now; this.table = { back: r.back, spots: r.spots.map((s) => (this.peeked && r.peek?.spot === s.id ? { ...s, draw: r.peek.draw } : s)), taken: [...this.had], wrong: this.tries }; }
  override pick(id: string): void {
    const r = this.now;
    if (this.over || this.wait > 0 || !r.spots.some((s) => s.id === id)) return;
    if (id === r.peek?.spot) { this.peeked = !this.peeked; this.noise.push('lid'); return this.lay(); }
    // (what he has taken he may put back)
    if (this.had.includes(id)) { this.had = this.had.filter((x) => x !== id); this.noise.push('lid'); return this.lay(); }
    this.had.push(id); this.noise.push('pick');
    if (this.had.length >= r.right.length) this.wait = 0.7;
    this.lay();
  }
  tick(w: World): void {
    for (const c of this.said.splice(0)) w.cue(c);
    for (const s of this.noise.splice(0)) w.sound(s);
    if (this.over || this.wait <= 0 || (this.wait -= w.dt) > 0) return;
    const r = this.now, right = r.right.every((x) => this.had.includes(x));
    this.had = [];
    if (!right) { this.tries++; if (r.wrong) w.cue(r.wrong); w.sound('no'); return this.lay(); }
    if (r.cue) w.cue(r.cue); w.sound('yes'); this.peeked = false;
    if (++this.n === this.d.rounds.length) { this.over = true; this.table = null; } else this.lay();
  }
  show(): Show { return show({ things: [{ at: at(0, 0, 0.4), size: [2, 0.8, 0.9], hue: 0x5b3226 }], light: 0.7 }); }
  wise(): Wise { return this.over || this.wait > 0 ? {} : { pick: this.now.right.find((x) => !this.had.includes(x)) }; }
}
export default { kind: 'table', make: (d) => new Laid(d), faults: (d) => d.rounds.flatMap((r, i) => [...r.right.filter((x) => !r.spots.some((s) => s.id === x)).map((x) => `round ${i + 1}: there is no "${x}" to take`), ...(r.spots.length - (r.peek ? 1 : 0) > r.right.length ? [] : [`round ${i + 1}: nothing wrong can be taken`]), ...(new Set(r.spots.map((s) => s.id)).size === r.spots.length ? [] : [`round ${i + 1}: two things have one name`])]) } satisfies GameKind<Data>;

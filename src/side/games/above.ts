// From above, on beams over a dark street: a line of men with lamps goes by underneath. He takes the last one first. Then the next
// one turns round and looks, up as well, and whoever moves over him just then is seen. The last but one stand back to back; the last
// one puts down his lamp and goes home.
import { angDiff } from '../../core/rng';
import { at, off, seen, show, type GameKind, type Show, type Wise, type World, Game } from '../game';
import { guess } from '../guesses';
import type { Vec } from '../../core/hook';
import type { Ask } from '../../play/ask';

interface Data { men: number; dress: string; /** along the street: from, to (z) */ street: readonly [number, number]; /** the beams run along it at these x */ beams: readonly number[]; high: number; say: string; cue: string; light: number }
interface Man { s: number; down: number; looks: number; sure: number; facing: number }
const N = guess('above');
class Above extends Game {
  private readonly men: Man[]; private way = 1; private lead = 0; private him: Vec; private safe: Vec; private told = false; private home = -1; private turn = 0; private over_: Man | null = null; private readonly ask: Ask;
  constructor(private readonly d: Data) {
    super(); this.pace = N.creeps; const [a, b] = d.street; this.start = at(d.beams[0], a, d.high); this.him = this.safe = this.start; this.ask = { button: 'interact', say: d.say };
    for (const x of d.beams) this.solids.push({ tone: 'wall', x, y: d.high - 0.15, z: (a + b) / 2, hx: 0.45, hy: 0.15, hz: Math.abs(b - a) / 2 + 2 });
    for (let z = Math.min(a, b); z <= Math.max(a, b); z += 6) this.solids.push({ tone: 'wall', x: (d.beams[0] + d.beams[d.beams.length - 1]) / 2, y: d.high - 0.15, z, hx: Math.abs(d.beams[d.beams.length - 1] - d.beams[0]) / 2 + 0.4, hy: 0.15, hz: 0.45 });
    for (const s of [-1, 1]) this.solids.push({ tone: 'wall', x: s * 5, y: 2.6, z: (a + b) / 2, hx: 0.3, hy: 2.6, hz: Math.abs(b - a) / 2 + 3 });
    this.men = Array.from({ length: d.men }, (_, i) => ({ s: -i * N.apart, down: 0, looks: 0, sure: 0, facing: b < a ? Math.PI : 0 })); this.lead = N.apart * (d.men - 1) + 5;
  }
  private get long(): number { return Math.abs(this.d.street[1] - this.d.street[0]); }
  private get up(): Man[] { return this.men.filter((m) => !m.down); }
  /** the street is walked to its end and back: a place on that way */
  private place(m: Man): Vec { const [a, b] = this.d.street, l = this.long, u = Math.max(0, Math.min(l, m.s + this.lead)); return at(0, a + (b - a) * (u / l)); }
  private last(): Man | null { const u = this.up; return u.length ? (this.way > 0 ? u[u.length - 1] : u[0]) : null; }
  private pair(): boolean { return this.up.length === 2; }
  tick(w: World): void {
    if (this.over) return;
    this.him = { ...w.him };
    if (w.him.y < this.d.high - 0.8) { this.tries++; w.put(this.safe); return; }
    const up = this.up;
    if (this.home >= 0) { if ((this.home += w.dt) > N.leaves) this.over = true; return; }
    if (up.length === 1) { this.home = 0; this.dark(); w.sound('lid', this.place(up[0])); return; }
    const still = this.pair() || up.some((m) => m.looks > 0);
    if (!still) { this.lead += this.way * N.pace * w.dt; const head = this.way > 0 ? up[0].s + this.lead : up[up.length - 1].s + this.lead; if (this.way > 0 ? head >= this.long : head <= 0) this.way = -this.way; }
    this.turn += w.dt * N.turns;
    const [a, b] = this.d.street, ahead = (b < a ? Math.PI : 0) + (this.way > 0 ? 0 : Math.PI);
    up.forEach((m, i) => {
      const p = this.place(m), d = off(p, w.him);
      m.facing = m.looks > 0 ? Math.atan2(w.him.x - p.x, w.him.z - p.z) : this.pair() ? this.turn + i * Math.PI : ahead;
      // (he looks up only when something was heard; the two at the end look at everything that comes round)
      const sees = m.looks > 0 ? d < N.sees && w.speed > 0.35 : this.pair() && d < N.sees && Math.abs(angDiff(m.facing, Math.atan2(w.him.x - p.x, w.him.z - p.z))) < N.wide;
      m.sure = Math.max(0, Math.min(1, m.sure + (sees ? w.dt / N.sure : -w.dt))); m.looks = Math.max(0, m.looks - w.dt);
      if (m.sure >= 1) { this.tries++; w.sound('whistle', p); for (const x of up) x.sure = x.looks = 0; this.dark(); w.put(this.safe); }
    });
    const m = this.pair() ? up.find((x) => off(this.place(x), w.him) < N.reach) ?? null : this.last(), p = m && this.place(m);
    this.over_ = m && p && off(p, w.him) < N.reach && !(m.looks > 0) ? m : null;
    if (!this.over_) return this.dark();
    this.light(this.ask);
    if (this.heard(w) !== 'done') return;
    this.dark(); this.over_.down = 1; this.over_ = null; this.safe = { ...w.him, y: this.d.high }; w.sound('thud', p!, 0.5); w.sound('click', p!, 0.6);
    if (!this.told) { this.told = true; w.cue(this.d.cue); }
    const next = this.last(); if (next && this.up.length > 2) next.looks = N.looks;
  }
  show(): Show {
    const men: Show['men'] = this.men.map((m, i) => { const p = this.place(m), lone = this.home >= 0 && !m.down; return { id: `lamp ${i}`, at: lone ? at(0, p.z + this.home * 2.4) : p, facing: lone ? 0 : m.facing, dress: this.d.dress, ahead: lone ? 2.4 : m.down || m.looks > 0 || this.pair() ? 0 : N.pace, lie: m.down, ...(!m.down && !lone && { lamp: { far: N.sees, wide: N.wide, sure: m.sure } }) }; });
    return show({ men, light: this.d.light, things: [...this.solids.map((s) => seen(s, s.y > 2.7 ? 0x5a4a38 : 0x47443e)), ...(this.home >= 0 ? this.up.map((m) => ({ at: { ...this.place(m), y: 0.15 }, size: [0.18, 0.3, 0.18] as const, hue: 0xffd27a, glow: true })) : [])] });
  }
  /** over the last one and not a step while anybody looks; to the two at the end when neither looks this way */
  wise(him: Vec): Wise {
    if (this.over_) return { press: true };
    const up = this.up, m = this.last(); if (!m || this.home >= 0) return {};
    if (up.some((x) => x.looks > 0)) return {};
    const p = this.place(m), x = this.d.beams.reduce((b, v) => (Math.abs(v - him.x) < Math.abs(b - him.x) ? v : b)), to = at(x, p.z + (this.pair() ? 0 : 0), this.d.high);
    if (this.pair()) { const danger = up.some((g) => { const q = this.place(g), a = Math.atan2(him.x - q.x, him.z - q.z); return off(q, him) < N.sees + 0.6 && Math.abs(angDiff(g.facing, a)) < N.wide + 0.5; }); if (danger && off(p, him) > N.reach) return { to: at(x, him.z + Math.sign(him.z - p.z || 1) * 2, this.d.high) }; }
    return { to };
  }
}
export default { kind: 'above', make: (d) => new Above(d), faults: (d) => [...(d.men >= 3 ? [] : ['three men or more: the last two stand back to back']), ...(d.high >= 2.8 ? [] : ['the beams have to be over their heads'])] } satisfies GameKind<Data>;

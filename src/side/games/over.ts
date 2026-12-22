// Over the roofs with somebody on his back, against a man who takes the stairs. A flat after a flat: he must be at each before the
// other one knocks. No jump is wider than one that is safe with her, and a fall costs only time.
import { at, off, show, towards, type GameKind, type Show, type Wise, type World, Game } from '../game';
import { guess } from '../guesses';

interface Data { /** roofs in order: x, z, half their size, how high */ roofs: readonly (readonly [number, number, number, number, number])[]; /** which of them are the flats, and what is said there */ flats: readonly { roof: number; cue?: string }[]; /** when the other one knocks at each (s) */ rival: readonly number[]; who: { id: string; dress: string }; load: { id: string; dress: string }; cue?: string }
const LOW = 3;
class Over extends Game {
  private t = 0; private next = 0; private him = at(0, 0); private rest = 0; private on = 0;
  constructor(private readonly d: Data) {
    super(); this.full = true;
    const [x, z, , , y] = d.roofs[0]; this.start = at(x, z, y);
    for (const [rx, rz, hx, hz, high] of d.roofs) this.solids.push({ tone: 'wall', x: rx, y: high / 2, z: rz, hx, hy: high / 2, hz });
  }
  private flat(n: number) { const [x, z, , , y] = this.d.roofs[this.d.flats[n].roof]; return at(x, z, y); }
  tick(w: World): void {
    if (this.over) return;
    if (this.t === 0 && this.d.cue) w.cue(this.d.cue);
    this.him = { ...w.him };
    if (w.him.y < LOW) { w.put(this.next ? this.flat(this.next - 1) : this.start); return; }
    if (this.rest > 0) { this.rest -= w.dt; if (this.rest <= 0) this.pinned = null; return; }
    this.t += w.dt;
    const to = this.flat(this.next);
    if (off(w.him, to) < 1.8 && Math.abs(w.him.y - to.y) < 1) {
      const c = this.d.flats[this.next].cue; if (c) w.cue(c);
      w.sound('door', to); if (++this.next === this.d.flats.length) { this.over = true; return; }
      // (he gets his breath at the window while she is somebody's grandmother)
      this.rest = guess('over').breath; this.pinned = { ...w.him }; return;
    }
    if (this.t > this.d.rival[this.next]) { this.tries++; this.t = 0; this.next = 0; w.sound('door'); w.put(this.start); }
  }
  private stairs() { const n = this.next, a = n ? this.flat(n - 1) : at(this.start.x, this.start.z + 4, this.start.y), t0 = n ? this.d.rival[n - 1] : 0, b = this.flat(n); return towards(at(a.x + 3, a.z, 0), at(b.x + 3, b.z, 0), Math.max(0, (this.t - t0) / (this.d.rival[n] - t0)) * off(a, b)); }
  show(): Show {
    const n = Math.min(this.next, this.d.flats.length - 1), to = this.flat(n);
    return show({
      men: [{ id: this.d.who.id, at: this.over ? at(to.x + 1, to.z, to.y) : this.stairs(), facing: Math.PI, dress: this.d.who.dress, ahead: 2.4, stance: 'run' }, { id: this.d.load.id, at: { x: this.him.x, y: this.him.y + 0.55, z: this.him.z + 0.32 }, facing: Math.PI, dress: this.d.load.dress, stance: 'sit' }],
      things: [...this.solids.map((s) => ({ at: { x: s.x, y: s.y, z: s.z }, size: [s.hx * 2, s.hy * 2, s.hz * 2] as const, hue: 0x97968f })), ...this.d.flats.map((_, i) => ({ at: { ...this.flat(i), y: this.flat(i).y + 0.02 }, size: [2.4, 0.04, 2.4] as const, hue: i < this.next ? 0x4d5a52 : 0xffb03b, glow: i === this.next }))], mark: to,
    });
  }
  wise(him: { x: number; y: number; z: number }): Wise {
    if (this.pinned) return {};
    // (in the air he is still on his way from the last one)
    const { roofs } = this.d, here = roofs.findIndex(([x, z, hx, hz, y]) => Math.abs(him.x - x) <= hx + 0.4 && Math.abs(him.z - z) <= hz + 0.4 && Math.abs(him.y - y) < 0.25), goal = this.d.flats[this.next].roof;
    if (here >= 0) this.on = here;
    const on = this.on;
    if (on === goal) return { to: this.flat(this.next) };
    const [x, z, , , y] = roofs[on + Math.sign(goal - on)], [ox, oz, hx, hz] = roofs[on], alongX = Math.abs(x - ox) > Math.abs(z - oz);
    // (first in line with the next roof, then straight at it, and off the edge)
    const line = alongX ? Math.abs(him.z - z) < 0.8 : Math.abs(him.x - x) < 0.8, edge = alongX ? hx - Math.abs(him.x - ox) : hz - Math.abs(him.z - oz), ahead = alongX ? (him.x - ox) * (x - ox) > 0 : (him.z - oz) * (z - oz) > 0;
    return line ? { to: at(x, z, y), ...(here >= 0 && ahead && edge < 0.7 && { button: 'jump', press: true }) } : { to: alongX ? at(ox, z, y) : at(x, oz, y) };
  }
}
export default { kind: 'over', make: (d) => new Over(d), faults(d) {
  const out: string[] = [], gap = ([ax, az, ahx, ahz]: Data['roofs'][number], [bx, bz, bhx, bhz]: Data['roofs'][number]): number => Math.hypot(Math.max(0, Math.abs(ax - bx) - ahx - bhx), Math.max(0, Math.abs(az - bz) - ahz - bhz));
  d.roofs.slice(1).forEach((r, i) => { const g = gap(d.roofs[i], r); if (g > 4.5) out.push(`roof ${i + 2} is ${g.toFixed(1)} m off, and 4.5 is the most with somebody on his back`); });
  if (d.rival.length !== d.flats.length) out.push('the other one needs a time for each flat');
  return out;
} } satisfies GameKind<Data>;

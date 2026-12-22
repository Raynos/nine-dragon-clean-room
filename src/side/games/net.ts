// On a net over a drop, with somebody hurt in the middle of it. They come two at a time; whoever loses his feet beside a gap goes
// through it. In the end one of them stops fighting and goes from corner to corner with a knife. When the fourth is cut it is over.
import { at, fighting, off, show, wall, type GameKind, type Line, type Show, type Wise, type World, Game } from '../game';
import { guess } from '../guesses';
import type { Vec } from '../../core/hook';
import type { Ask } from '../../play/ask';

interface Data {
  waves: readonly (readonly string[])[];
  /** he comes with the last of them, and cuts */
  cutter: string;
  gaps: readonly (readonly [number, number])[];
  room: number; hurt: { id: string; dress: string }; /** heard on the way up: they do not wait until the talking is done */ alarm?: { mark: string; option: string }; say: string; cues: { begins: readonly string[]; corner: string };
}
const N = guess('net');
class Net extends Game {
  override readonly fights = true;
  private n = 0; private t = 0; private said = 0; private men: ReturnType<World['foes']> = []; private cut = 0; private busy = 0; private he: Vec; private out = false; private cutting = false; private slid = 0; private readonly ask: Ask;
  constructor(private readonly d: Data) { super(); const r = d.room; this.start = at(0, 2.2); this.he = at(r - 0.6, -r + 0.6); this.ask = { button: 'interact', say: d.say }; this.solids.push(wall(0, -r - 0.3, r, 0.3, 1), wall(0, r + 0.3, r, 0.3, 1), wall(-r - 0.3, 0, 0.3, r, 1), wall(r + 0.3, 0, 0.3, r, 1)); }
  private corner(i: number): Vec { const r = this.d.room - 0.7; return at(i === 0 || i === 3 ? r : -r, i < 2 ? -r : r); }
  tick(w: World): void {
    if (this.over) return;
    this.t += w.dt; this.men = w.foes();
    const { begins } = this.d.cues; if (this.said < begins.length && this.t > this.said * 2.5) w.cue(begins[this.said++]);
    for (const m of this.men) if (m.open && this.d.gaps.some(([x, z]) => off(m.at, at(x, z)) < N.gap)) { w.drop(m.id); w.sound('snap', m.at); }
    const a = this.d.alarm, first = a && w.chose(a.mark) !== a.option ? N.gathers : 0.8;
    if (this.n < this.d.waves.length && !this.men.length && this.t > (this.n ? 0.8 : first)) {
      const r = this.d.room - 1.2; w.send(this.d.waves[this.n].map((kind, i) => ({ kind, at: at(i % 2 ? r : -r, -r) }))); this.n++; this.t = Math.max(this.t, 1); this.cutting = this.n === this.d.waves.length; this.t = this.cutting ? 0 : this.t;
      return;
    }
    this.slid += (this.cut * N.slides - this.slid) * Math.min(1, w.dt * 3);
    if (!this.cutting) return;
    if (this.out) { if (!this.men.length) this.over = true; return; }
    const to = this.corner(this.cut);
    if (off(this.he, to) > 0.1) { this.he = towardsCorner(this.he, to, N.walks * w.dt); this.busy = 0; } else if ((this.busy += w.dt) >= N.cuts) {
      this.busy = 0; this.cut++; w.sound('snap', to); w.cue(this.d.cues.corner);
      if (this.cut === 4) { this.tries++; this.cut = 0; w.put(this.start); return; }
    }
    if (off(this.he, w.him) > N.reach) return this.dark();
    this.light(this.ask);
    if (this.heard(w) === 'done') { this.dark(); this.out = true; w.sound('thud', this.he); }
  }
  show(): Show {
    const r = this.d.room, lines: Line[] = [];
    for (let i = -r; i <= r; i += 0.8) for (const [ax, az] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const c = [[1, -1], [-1, -1], [-1, 1], [1, 1]].findIndex(([x, z]) => x === ax && z === az), low = c < this.cut ? -0.35 : 0.03;
      if (i * ax >= 0) lines.push({ from: at(i, 0, 0.03), to: at(i, az * r, low), hue: 0x8f9296, thick: 0.03 }); if (i * az >= 0) lines.push({ from: at(0, i, 0.03), to: at(ax * r, i, low), hue: 0x8f9296, thick: 0.03 });
    }
    const men: Show['men'] = [{ id: this.d.hurt.id, at: at(this.slid, -this.slid * 0.6), facing: 0, dress: this.d.hurt.dress, lie: 1 }];
    if (this.cutting && !this.out) men.push({ id: 'cutter', at: this.he, facing: Math.atan2(this.corner(this.cut).x, this.corner(this.cut).z), dress: this.d.cutter, ahead: off(this.he, this.corner(this.cut)) > 0.1 ? N.walks : 0 });
    return show({ men, lines, light: 0.55, things: [...this.solids.map((s) => ({ at: { x: s.x, y: s.y, z: s.z }, size: [s.hx * 2, s.hy * 2, s.hz * 2] as const, hue: 0x5d5148 })), ...this.d.gaps.map(([x, z]) => ({ at: at(x, z, 0.015), size: [1.3, 0.02, 1.3] as const, hue: 0x050608 })), { at: at(this.slid + 0.7, -this.slid * 0.6 + 0.3, 0.12), size: [0.35, 0.22, 0.25], hue: 0xc02a20 }] });
  }
  wise(him: Vec): Wise { return this.cutting && !this.out && (this.cut > 0 || this.busy > 0 || !this.men.length) ? off(this.he, him) < N.reach - 0.3 ? { press: true } : { to: this.he } : fighting(this.men, him, null); }
}
const towardsCorner = (a: Vec, b: Vec, by: number): Vec => { const d = off(a, b), k = d < 1e-6 ? 1 : Math.min(1, by / d); return at(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k); };
export default { kind: 'net', make: (d) => new Net(d), faults: (d) => (d.waves?.length > 1 ? [] : ['two waves or more: the last brings the knife']) } satisfies GameKind<Data>;

// Somebody goes ahead who knows every short way there is, and does not stop. Keep up with him; or, when he has something that is
// not his, catch him. Left too far behind, one begins again from the last place he passed.
import { at, face, off, show, towards, wall, type GameKind, type Show, type Wise, type World, Game } from '../game';
import { guess } from '../guesses';
import { M } from '../../metrics';

interface Data { who: { id: string; dress: string }; /** where he goes, x and z */ path: readonly (readonly [number, number])[]; /** m/s */ pace: number; /** farther behind than this, and he is lost (m) */ lost: number; /** the points of the path where he does something, and for how long (s) */ stops?: readonly { point: number; secs: number; cue?: string }[]; /** he has to be caught. At that point he drops something, and turns back for it */ drops?: number; cue?: string; crates?: readonly (readonly [number, number, number, number])[]; light?: number }
class Follow extends Game {
  private who; private n = 1; private rest = 0; private safe = 0; private facing = Math.PI; private him = at(0, 0); private fallen: { x: number; y: number; z: number } | null = null; private back = false; private gone = 0; private step = 0; private begun = false;
  constructor(private readonly d: Data) { super(); if (d.drops !== undefined) this.pace = M.runSpeed; this.who = this.point(0); this.start = at(d.path[0][0], d.path[0][1] + (d.drops === undefined ? 3 : 7)); this.solids.push(...(d.crates ?? []).map(([x, z, hx, hz]) => wall(x, z, hx, hz, 1.6))); }
  private point(n: number) { const [x, z] = this.d.path[n]; return at(x, z); }
  tick(w: World): void {
    if (this.over) return;
    const { d } = this; this.him = { ...w.him };
    if (!this.begun) { this.begun = true; if (d.cue) w.cue(d.cue); }
    const far = off(this.who, w.him);
    if (d.drops !== undefined && far < guess('follow').caught) { this.over = true; w.sound('slap', this.who); return; }
    if ((this.gone = far > d.lost ? this.gone + w.dt : 0) > guess('follow').gone) return this.again(w);
    if (this.rest > 0) { this.rest -= w.dt; return; }
    const to = this.back ? this.fallen! : this.point(this.n); this.facing = face(this.who, to); this.who = towards(this.who, to, d.pace * w.dt);
    if ((this.step += w.dt) > 1.9 / d.pace) { this.step = 0; w.sound('step', this.who, 0.7); }
    if (off(this.who, to) > 0.05) return;
    if (this.back) { this.back = false; this.fallen = null; this.rest = 1.2; return; }
    const stop = d.stops?.find((s) => s.point === this.n);
    if (stop) { this.rest = stop.secs; this.safe = this.n; if (stop.cue) w.cue(stop.cue); w.sound('flap', this.who); }
    if (this.n === d.path.length - 1) { if (d.drops === undefined) { if (far < 6) this.over = true; } else this.again(w); return; }
    this.n++;
    // (it falls out of his sack as he goes on; he hears it, and it is worth going back for)
    if (d.drops === this.n - 1) { this.fallen = towards(this.who, this.point(this.n - 2), 3); this.back = true; this.rest = 0.7; w.sound('clang', this.fallen); }
  }
  private again(w: World): void { this.tries++; this.gone = 0; this.who = this.point(this.safe); this.n = Math.min(this.safe + 1, this.d.path.length - 1); this.rest = 1.2; this.back = false; this.fallen = null; w.put(this.safe ? at(this.who.x, this.who.z + 2.5) : this.start); }
  show(): Show {
    const { d } = this;
    return show({
      men: [{ id: d.who.id, at: this.who, facing: this.facing, dress: d.who.dress, ahead: this.rest > 0 || this.over ? 0 : d.pace, stance: this.rest > 0 || this.over ? 'ready' : 'run' }],
      things: [...this.solids.map((s) => ({ at: { x: s.x, y: s.y, z: s.z }, size: [s.hx * 2, s.hy * 2, s.hz * 2] as const, hue: 0x7c7466 })), ...(d.stops ?? []).map((s) => ({ at: at(d.path[s.point][0] + 0.8, d.path[s.point][1], 0.6), size: [0.35, 1.2, 0.35] as const, hue: s.point <= this.safe ? 0x4d5a52 : 0xb03a2a })), ...(this.fallen ? [{ at: { ...this.fallen, y: 0.15 }, size: [0.3, 0.3, 0.12] as const, hue: 0xffd27a, glow: true }] : [])],
      light: d.light ?? 0.9,
    });
  }
  wise(him: { x: number; y: number; z: number }): Wise {
    // (behind him by the way he went, and never through a crate)
    const d = off(him, this.who), keep = this.d.drops === undefined ? 2.5 : 0;
    if (d <= keep) return {};
    const { path } = this.d, seg = Math.max(0, this.n - 1), a = path[seg], here = at(a[0], a[1]), behind = off(him, here) > 1.2 && off(here, this.who) < off(him, this.who) && !this.back;
    return { to: behind && this.solids.length ? here : this.who };
  }
}
export default { kind: 'follow', make: (d) => new Follow(d), faults: (d) => [...(d.path?.length >= 4 ? [] : ['four places to go or more']), ...(d.pace < M.runSpeed ? [] : ['he is faster than somebody who runs'])] } satisfies GameKind<Data>;

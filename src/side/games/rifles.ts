// Over open roofs, with two rifles on him. One shoots where he is going to be, every few seconds. The other shoots beside him on
// purpose; when hers lands, the first one stops to wipe his glasses, and that is the time to run.
import { at, off, show, towards, wall, hides, type GameKind, type Show, type Wise, type World, Game } from '../game';
import { guess } from '../guesses';
import type { Vec } from '../../core/hook';

interface Data { shooter: { id: string; dress: string; at: readonly [number, number, number] }; friend: { id: string; dress: string; at: readonly [number, number, number] }; /** chimneys: x, z, half their size */ cover: readonly (readonly [number, number, number, number])[]; start: readonly [number, number]; to: readonly [number, number]; /** from one shot to the next (s) */ every: number; /** hers comes after so many of his */ after: number; /** how long he wipes them (s) */ wipes: number; cue: string }
const AIM = 1.5, HIT = guess('rifles').hit, SET = guess('rifles').set;
class Rifles extends Game {
  private t = 0; private n = 0; private aim: Vec; private him: Vec; private was: Vec; private safe: Vec; private calm = 0; private marks: { at: Vec; hers: boolean; t: number }[] = []; private told = false; private flash = 0;
  constructor(private readonly d: Data) { super(); this.start = at(d.start[0], d.start[1]); this.aim = this.him = this.was = this.safe = this.start; this.solids.push(...d.cover.map(([x, z, hx, hz]) => wall(x, z, hx, hz, 2.2))); }
  private covered(p: Vec): boolean { const [x, , z] = this.d.shooter.at; return this.d.cover.some(([bx, bz, hx, hz]) => hides({ x: bx, z: bz, hx, hz }, p, at(x, z)) && off(p, at(bx, bz)) < Math.max(hx, hz) + 2.4); }
  tick(w: World): void {
    if (this.over) return;
    const v = { x: (w.him.x - this.was.x) / w.dt, z: (w.him.z - this.was.z) / w.dt }; this.was = this.him = { ...w.him }; this.flash -= w.dt;
    for (const m of this.marks) m.t += w.dt; this.marks = this.marks.filter((m) => m.t < 2.5);
    if (off(w.him, at(this.d.to[0], this.d.to[1])) < 1.6) { this.over = true; return; }
    const cover = this.covered(w.him); if (cover && off(w.him, at(this.d.to[0], this.d.to[1])) < off(this.safe, at(this.d.to[0], this.d.to[1])) - 1) this.safe = { ...w.him };
    if (this.calm > 0) { this.calm -= w.dt; return; }
    this.t += w.dt;
    const left = this.d.every - this.t;
    // (he follows until the last moment; then the shot is on its way, to where he was going)
    if (left > SET) { const speed = Math.min(1, 9 / (Math.hypot(v.x, v.z) || 1)); this.aim = towards(this.aim, at(w.him.x + v.x * speed * SET * 1.6, w.him.z + v.z * speed * SET * 1.6), w.dt * 14); return; }
    if (left > 0) return;
    this.t = 0; this.n++; this.flash = 0.12; w.sound('shot', at(this.d.shooter.at[0], this.d.shooter.at[2], this.d.shooter.at[1])); this.marks.push({ at: this.aim, hers: false, t: 0 });
    if (!cover && off(w.him, this.aim) < HIT) { this.tries++; w.hurt(0.12); w.put(this.safe); this.aim = this.safe; }
    if (this.n % this.d.after) return;
    this.calm = this.d.wipes; w.sound('ping', w.him); this.marks.push({ at: at(w.him.x + 1.3, w.him.z - 0.8), hers: true, t: 0 }); if (!this.told) { this.told = true; w.cue(this.d.cue); }
  }
  show(): Show {
    const { d } = this, [x, y, z] = d.shooter.at, [fx, fy, fz] = d.friend.at, hot = this.calm <= 0 && this.d.every - this.t < AIM;
    return show({
      men: [{ id: d.shooter.id, at: at(x, z, y), facing: 0, dress: d.shooter.dress, stance: this.calm > 0 ? 'ready' : 'gun' }, { id: d.friend.id, at: at(fx, fz, fy), facing: 0, dress: d.friend.dress, stance: 'gun' }],
      things: [...this.solids.map((s) => ({ at: { x: s.x, y: s.y, z: s.z }, size: [s.hx * 2, s.hy * 2, s.hz * 2] as const, hue: 0x8b6a55 })), { at: at(x, z, y - 0.3), size: [2.4, 0.5, 2.4], hue: 0x6d6c67 }, { at: at(fx, fz, fy - 0.3), size: [2.4, 0.5, 2.4], hue: 0x6d6c67 }, { at: at(d.to[0], d.to[1], 0.08), size: [1.8, 0.12, 1.2], hue: 0x9aa0a4 }, ...this.marks.map((m) => ({ at: { ...m.at, y: 0.03 }, size: [0.4, 0.04, 0.4] as const, hue: m.hers ? 0x9fe8ff : 0xff5a3c, glow: m.t < 0.6 })), ...(this.calm > 0 ? [{ at: at(x + 0.2, z + 0.35, y + 1.45), size: [0.24, 0.1, 0.05] as const, hue: 0xffffff, glow: true }] : [])],
      lines: this.calm > 0 ? [] : [{ from: at(x, z, y + 1.4), to: { ...this.aim, y: 0.9 }, hue: this.flash > 0 ? 0xffffff : 0xff2a1c, thick: this.flash > 0 ? 0.06 : hot ? 0.025 : 0.01 }], light: 0.85, mark: at(d.to[0], d.to[1]),
    });
  }
  wise(him: Vec): Wise {
    const to = at(this.d.to[0], this.d.to[1]), spots = this.d.cover.map(([x, z, hx, hz]) => at(x, z + hz + 0.7 + hx * 0)).filter((p) => this.covered(p)), ahead = [...spots.filter((p) => off(p, to) < off(him, to) - 1.5), to].sort((a, b) => off(a, him) - off(b, him))[0];
    const here = spots.find((p) => off(p, him) < 0.6), run = this.calm > 0.6 || (this.t < 0.3 && this.d.every - off(him, ahead) / 6.3 > 0.6);
    const round = (p: Vec): Vec => { const b = this.d.cover.find(([x, z, hx, hz]) => hides({ x, z, hx: hx + 0.45, hz: hz + 0.1 }, him, p)); if (!b) return p; const [x, z, hx, hz] = b, side = Math.abs(him.x - (x - hx)) < Math.abs(him.x - (x + hx)) ? -1 : 1, corner = at(x + side * (hx + 0.8), z + hz + 0.5); return off(him, corner) < 0.5 || him.z < z + hz ? at(x + side * (hx + 0.8), z - hz - 0.6) : corner; };
    return here && !run ? {} : { to: round(ahead) };
  }
}
export default { kind: 'rifles', make: (d) => new Rifles(d), faults(d) {
  const at0 = [at(d.start[0], d.start[1]), ...d.cover.map(([x, z]) => at(x, z)), at(d.to[0], d.to[1])], far = Math.max(...at0.slice(1).map((p, i) => off(p, at0[i])));
  return far > 12 ? [`${far.toFixed(0)} m from one chimney to the next, and 12 is the most`] : [];
} } satisfies GameKind<Data>;

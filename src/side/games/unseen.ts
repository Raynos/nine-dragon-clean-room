// Among men with lamps. Outside their light, or behind something, he is not there. One that is taken from behind while no other one is
// looking is out of it. Seen for too long, and a whistle goes: he begins again from the last place where he was safe.
import { at, face, hides, off, show, towards, wall, type GameKind, type Show, type Wise, type World, Game } from '../game';
import { guess } from '../guesses';
import type { Vec } from '../../core/hook';
import type { Ask } from '../../play/ask';

interface Data {
  men: readonly { dress: string; walk: readonly (readonly [number, number])[]; /** he stands this long at each end (s) */ stands: number }[];
  /** walls and drawers: x, z, half their size, how high */
  boxes: readonly (readonly [number, number, number, number, number])[];
  /** cars that roll by themselves, one after another: where the track is, how long a car is, how fast, and how far apart; `half`: from the middle to where
   *  they come in and go out (m), if the ground isn't 24 m long each way */
  cars?: { x: readonly number[]; long: number; pace: number; apart: number; half?: number };
  start: readonly [number, number];
  /** where he has to get to; without it, all of them have to be out of it */
  to?: readonly [number, number];
  say?: string; cue?: string; /** when the first of them is out of it */ first?: string; light?: number;
  /** m, s: sure of him, a man takes his whistle to his mouth, and from so near a hook takes it off him before he blows */ hook?: { reach: number; secs: number; say: string };
  /** whoever is out of it stays standing where he is, without his lamp: he sees nothing any more */ stays?: true;
}
interface Guard { d: Data['men'][number]; at: Vec; facing: number; n: number; rest: number; sure: number; down: boolean; dress: string; /** s since his whistle is at his mouth */ mouth: number }
const N = guess('unseen'), FAR = N.far, WIDE = N.wide, PACE = N.pace, SURE = N.sure, REACH = N.reach, HALF = 24;
export class Unseen extends Game {
  private readonly men: Guard[]; private t = 0; private safe: Vec; private begun = false; private readonly ask: Ask; private readonly hooks: Ask; private taking: Guard | null = null; private hooking: Guard | null = null;
  /** s since it began: whoever draws the cars goes by it */ get secs(): number { return this.t; }
  constructor(private readonly d: Data) {
    super();
    this.ask = { button: 'interact', ...(d.say && { say: d.say }) }; this.hooks = { button: 'interact', ...(d.hook && { say: d.hook.say }) }; this.start = at(d.start[0], d.start[1]); this.safe = this.start;
    this.men = d.men.map((m) => ({ d: m, at: at(m.walk[0][0], m.walk[0][1]), facing: face(at(m.walk[0][0], m.walk[0][1]), at(m.walk[1][0], m.walk[1][1])), n: 1, rest: 0, sure: 0, down: false, dress: m.dress, mouth: 0 }));
    this.solids.push(...d.boxes.map(([x, z, hx, hz, high]) => wall(x, z, hx, hz, high)));
  }
  private cars(): { x: number; z: number; hx: number; hz: number }[] {
    const c = this.d.cars;
    return c ? c.x.flatMap((x, i) => { const loop = (c.half ?? HALF) * 2 + c.long, n = Math.floor(loop / c.apart), way = i % 2 ? 1 : -1; return Array.from({ length: n }, (_, k) => { const u = (((k * c.apart + this.t * c.pace + i * 5) % loop) + loop) % loop - loop / 2; return { x, z: u * way, hx: 1.1, hz: c.long / 2 }; }); }) : [];
  }
  private sees(g: Guard, p: Vec, high: readonly { x: number; z: number; hx: number; hz: number }[]): boolean {
    const d = off(g.at, p);
    if (g.down || d > FAR) return false;
    const a = Math.abs(((face(g.at, p) - g.facing + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    return (a < WIDE || d < 1) && !high.some((b) => hides(b, g.at, p));
  }
  tick(w: World): void {
    if (this.over) return;
    this.t += w.dt;
    if (!this.begun) { this.begun = true; if (this.d.cue) w.cue(this.d.cue); }
    const cars = this.cars(), high = [...this.d.boxes.filter((b) => b[4] > 1.2).map(([x, z, hx, hz]) => ({ x, z, hx, hz })), ...cars];
    for (const g of this.men) {
      if (g.down) continue; if (g.mouth > 0) { g.facing = face(g.at, w.him); continue; }
      if (g.rest > 0) { g.rest -= w.dt; if (g.rest <= 0) { g.n = (g.n + 1) % g.d.walk.length; } continue; }
      const to = at(g.d.walk[g.n][0], g.d.walk[g.n][1]); g.facing = face(g.at, to); g.at = towards(g.at, to, PACE * w.dt);
      if (off(g.at, to) < 0.05) g.rest = Math.max(0.01, g.d.stands);
    }
    // (a car that comes along pushes him off its track)
    for (const c of cars) if (Math.abs(w.him.x - c.x) < c.hx + 0.3 && Math.abs(w.him.z - c.z) < c.hz + 0.2 && w.him.y < 1.5) { w.put(at(c.x + Math.sign(w.him.x - c.x || 1) * (c.hx + 0.45), w.him.z)); break; }
    for (const g of this.men) if (this.struck.delete(g) && !g.down) this.outs(g, w);
    let seen = false; const { hook } = this.d;
    for (const g of this.men) {
      const him = this.sees(g, w.him, high);
      if (g.mouth > 0 && !g.down) g.sure = 1; else if (!g.down) g.sure = Math.max(0, Math.min(1, g.sure + (him ? w.dt / SURE * (off(g.at, w.him) < 4 ? 1.6 : 1) : -w.dt * 0.8)));
      seen ||= g.sure > 0;
      if (g.sure >= 1 && !(hook && (g.mouth += w.dt) < hook.secs)) { w.sound('whistle', g.at); return this.again(w); }
    }
    // (his whistle is on its way to his mouth: that comes before all else)
    const blows = hook && this.men.find((g) => !g.down && g.mouth > 0 && off(g.at, w.him) < hook.reach);
    if (blows) { this.taking = null; if (this.hooking !== blows) { this.hooking = blows; this.dark(); } this.light(this.hooks); if (this.heard(w) === 'done') { this.hooking = null; this.dark(); this.outs(blows, w); w.sound('clang', blows.at, 0.6); } return this.ends(w); } if (this.hooking) { this.hooking = null; this.dark(); }
    const near = this.men.find((g) => !g.down && off(g.at, w.him) < REACH && Math.cos(face(g.at, w.him) - g.facing) < 0.2);
    if (near) { this.taking = near; this.light(this.ask); if (this.heard(w) === 'done') { this.taking = null; this.dark(); this.outs(near, w); w.sound('thud', near.at, 0.5); this.safe = { ...w.him, y: 0 }; } } else { this.taking = null; this.dark(); }
    if (!seen && !cars.length && this.d.to && off(w.him, this.start) > off(this.safe, this.start) + 5) this.safe = { ...w.him, y: 0 };
    this.ends(w);
  }
  private ends(w: World): void { if (this.d.to ? off(w.him, at(this.d.to[0], this.d.to[1])) < 1.5 : this.men.every((g) => g.down)) { this.over = true; this.dark(); } }
  private readonly struck = new Set<Guard>();
  /** That man (by his id in `show`) is out of it with the next tick, as if his lamp had been taken: something else has put it out */
  blind(id: string): void { const g = this.men[Number(/^guard (\d+)$/.exec(id)?.[1] ?? -1)]; if (g) this.struck.add(g); }
  private outs(g: Guard, w: World): void { if (this.d.first && !this.men.some((q) => q.down)) w.cue(this.d.first); g.down = true; g.sure = g.mouth = 0; }
  private again(w: World): void { this.tries++; for (const g of this.men) if (!g.down) { g.sure = g.mouth = 0; g.at = at(g.d.walk[0][0], g.d.walk[0][1]); g.n = 1; g.rest = 0; } this.dark(); w.put(this.safe); }
  show(): Show {
    return show({
      men: this.men.map((g, i) => ({ id: `guard ${i}`, at: g.at, facing: g.facing, dress: g.dress, ahead: g.down || g.rest > 0 || g.mouth > 0 ? 0 : PACE, ...(g.mouth > 0 && { bears: 'calls' as const }), lie: g.down && !this.d.stays ? 1 : 0, ...(!g.down && { lamp: { far: FAR, wide: WIDE, sure: g.sure } }) })),
      things: [...this.solids.map((s) => ({ at: { x: s.x, y: s.y, z: s.z }, size: [s.hx * 2, s.hy * 2, s.hz * 2] as const, hue: 0x5f564a })), ...this.cars().map((c) => ({ at: at(c.x, c.z, 1.5), size: [c.hx * 2, 2.4, c.hz * 2] as const, hue: 0x3f4a55 }))],
      light: this.d.light ?? 0.35, mark: this.d.to ? at(this.d.to[0], this.d.to[1]) : null,
    });
  }
  wise(him: Vec): Wise {
    if (this.taking || this.hooking) return { press: true };
    const cars = this.cars(), high = [...this.d.boxes.filter((b) => b[4] > 1.2).map(([x, z, hx, hz]) => ({ x, z, hx, hz })), ...cars];
    const eyes = this.men.filter((g) => !g.down);
    // a step that nobody sees, on the way to whoever is nearest, from behind
    const g = [...eyes].sort((a, b) => off(a.at, him) - off(b.at, him))[0], goal = this.d.to && !g ? at(this.d.to[0], this.d.to[1]) : g ? at(g.at.x - Math.sin(g.facing) * 1.2, g.at.z - Math.cos(g.facing) * 1.2) : him;
    const danger = (p: Vec): number => Math.max(0, ...eyes.map((e) => (off(e.at, p) < FAR + 1.5 && !high.some((b) => hides(b, e.at, p)) ? Math.max(0, Math.cos(face(e.at, p) - e.facing) - 0.35) * (FAR + 2 - off(e.at, p)) : 0)));
    let best = him, cost = Infinity;
    for (let i = 0; i <= 16; i++) { const r = i === 16 ? 0 : 1.6, a = i / 16 * Math.PI * 2, p = at(him.x + Math.cos(a) * r, him.z + Math.sin(a) * r); if (high.some((b) => Math.abs(p.x - b.x) < b.hx + 0.45 && Math.abs(p.z - b.z) < b.hz + 0.45)) continue; const c = off(p, goal) + danger(p) * 6; if (c < cost) { cost = c; best = p; } }
    return best === him || off(best, him) < 0.1 ? {} : { to: best };
  }
}
export default { kind: 'unseen', make: (d) => new Unseen(d), faults: (d) => d.men.flatMap((m, i) => (m.walk.length > 1 ? [] : [`man ${i + 1} walks between two places or more`])) } satisfies GameKind<Data>;

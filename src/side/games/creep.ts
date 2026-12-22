// Past people who are at home, over a floor that is not quiet. Nobody is looking: they listen. A walk is heard as far as the next room,
// a run by everybody, and some boards are worse. Standing still is always safe.
import { at, off, show, wall, WALK, type GameKind, type Show, type Wise, type World, Game } from '../game';
import { guess } from '../guesses';
import type { Vec } from '../../core/hook';
import type { Ask } from '../../play/ask';

interface Data { /** they do not send him back: so many he may make, and what the story keeps when he has made them all */ noises?: { most: number; cue: string; then: { id: string; option: string } }; ears: readonly { id: string; at: readonly [number, number]; dress: string; stance?: string; facing: number }[]; /** boards that creak: x, z, half their size */ boards: readonly (readonly [number, number, number, number])[]; walls: readonly (readonly [number, number, number, number])[]; start: readonly [number, number]; to: readonly [number, number]; say?: string; cue?: string }
/** a step sounds this many metres far for each m/s; on a bad board so many times as far */
const N = guess('creep'), LOUD = N.loud, BAD = N.bad, CALM = N.calm;
class Creep extends Game {
  private noise = 0; private woken = 0; private quiet = 0; private begun = false; private step = 0; private him: Vec; private readonly ask: Ask;
  constructor(private readonly d: Data) { super(); this.pace = WALK; this.ask = { button: 'interact', ...(d.say && { say: d.say }) }; this.start = at(d.start[0], d.start[1]); this.him = this.start; this.solids.push(...d.walls.map(([x, z, hx, hz]) => wall(x, z, hx, hz, 2.6))); }
  private bad(p: Vec): boolean { return this.d.boards.some(([x, z, hx, hz]) => Math.abs(p.x - x) < hx && Math.abs(p.z - z) < hz); }
  tick(w: World): void {
    if (this.over) return;
    if (!this.begun) { this.begun = true; if (this.d.cue) w.cue(this.d.cue); }
    // (he goes softly by himself; whoever wants to run, may)
    this.him = { ...w.him }; this.pace = w.hands.held('sprint') ? Infinity : WALK;
    const bad = this.bad(w.him), far = w.speed * LOUD * (bad ? BAD : 1);
    this.noise += (far - this.noise) * Math.min(1, w.dt * 9);
    if (w.speed > 0.3 && (this.step += w.dt * w.speed) > 1.1) { this.step = 0; w.sound(bad ? 'creak' : 'step', w.him, Math.min(1, this.noise / 8)); }
    const near = Math.min(...this.d.ears.map((e) => off(w.him, at(e.at[0], e.at[1]))));
    this.quiet -= w.dt; this.woken = Math.max(0, Math.min(1, this.woken + (this.noise > near && this.quiet <= 0 ? w.dt / 0.6 : -w.dt * CALM)));
    if (this.woken >= 1 && this.d.noises) {
      // (nothing happens but that they look up. After the last one they know)
      const n = this.d.noises; this.woken = this.noise = 0; this.quiet = 1.5; this.tries++; w.sound('gasp', at(this.d.ears[0].at[0], this.d.ears[0].at[1]));
      if (this.tries === 1) w.cue(n.cue); if (this.tries >= n.most) { this.mark = n.then; this.over = true; this.dark(); return; }
    }
    if (this.woken >= 1) { this.tries++; this.woken = this.noise = 0; w.sound('gasp', at(this.d.ears[0].at[0], this.d.ears[0].at[1])); this.dark(); w.put(this.start); return; }
    if (off(w.him, at(this.d.to[0], this.d.to[1])) > 1.4) { this.dark(); return; }
    this.light(this.ask);
    if (this.heard(w) === 'done') { this.over = true; this.dark(); w.sound('lock'); }
  }
  show(): Show {
    const { d } = this, r = this.noise, ring = Array.from({ length: 28 }, (_, i) => { const a = i / 28 * Math.PI * 2, b = (i + 1) / 28 * Math.PI * 2; return { from: at(this.him.x + Math.cos(a) * r, this.him.z + Math.sin(a) * r, 0.05), to: at(this.him.x + Math.cos(b) * r, this.him.z + Math.sin(b) * r, 0.05), hue: this.woken > 0 ? 0xff5a3c : 0xbfd4dc, thick: 0.03 }; });
    return show({
      men: d.ears.map((e) => ({ id: e.id, at: at(e.at[0], e.at[1], e.stance === 'sit' ? 0.1 : 0), facing: e.facing + (this.woken > 0.35 ? (this.woken - 0.35) * 2.2 : 0), dress: e.dress, stance: e.stance ?? 'ready' })),
      things: [...this.solids.map((s) => ({ at: { x: s.x, y: s.y, z: s.z }, size: [s.hx * 2, s.hy * 2, s.hz * 2] as const, hue: 0x8c8172 })), ...d.boards.map(([x, z, hx, hz]) => ({ at: at(x, z, 0.012), size: [hx * 2, 0.02, hz * 2] as const, hue: 0x4a2f1e })), { at: at(d.to[0], d.to[1] - 0.5, 1), size: [0.9, 2, 0.08], hue: 0xc9b48a }],
      lines: r > 0.4 ? ring : [], light: 0.5, mark: at(d.to[0], d.to[1]),
    });
  }
  /** round the bad boards */
  wise(him: Vec): Wise {
    const to = at(this.d.to[0], this.d.to[1]), solid = [...this.d.boards, ...this.d.walls];
    if (off(him, to) < 1.2) return { press: true };
    // (over the grid, breadth first)
    const G = 0.5, key = (x: number, z: number): string => `${x},${z}`, sx = Math.round(him.x / G), sz = Math.round(him.z / G), ex = Math.round(to.x / G), ez = Math.round(to.z / G), from = new Map<string, [number, number] | null>([[key(sx, sz), null]]), todo: [number, number][] = [[sx, sz]];
    const shut = (x: number, z: number): boolean => Math.abs(x * G) > 20 || Math.abs(z * G) > 20 || solid.some(([bx, bz, hx, hz]) => Math.abs(x * G - bx) < hx + 0.3 && Math.abs(z * G - bz) < hz + 0.3);
    for (let c = todo.shift(); c; c = todo.shift()) {
      if (Math.abs(c[0] - ex) + Math.abs(c[1] - ez) <= 1) { let p = c; for (let q = from.get(key(...p)); q && (q[0] !== sx || q[1] !== sz); q = from.get(key(...p))) p = q; return { to: at(p[0] * G, p[1] * G) }; }
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n: [number, number] = [c[0] + dx, c[1] + dz]; if (!from.has(key(...n)) && !shut(...n)) { from.set(key(...n), c); todo.push(n); } }
    }
    return { to };
  }
}
export default { kind: 'creep', make: (d) => new Creep(d), faults: (d) => (d.ears?.length ? [] : ['somebody has to be at home']) } satisfies GameKind<Data>;

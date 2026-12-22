// One man, and a room that is on his side. He pushes a screen across and is gone behind it, sends a trolley down the aisle, and moves
// a chair with his foot to where somebody will step back. The fight is a real one; the room is this file's.
import { at, fighting, off, seen, show, towards, wall, type GameKind, type Show, type Wise, type World, Game } from '../game';
import { guess } from '../guesses';
import type { Vec } from '../../core/hook';

interface Data { foe: string; room: readonly [number, number]; /** the aisles, x */ aisles: readonly number[]; chairs: readonly (readonly [number, number])[]; cues: { opens: string; end: string } }
const N = guess('duel');
class Duel extends Game {
  override readonly fights = true;
  private t = 0; private sent = false; private said = false; private men: ReturnType<World['foes']> = []; private roll = 0; private lane = 0; private struck = false; private screen: { at: Vec; turn: number; t: number } | null = null; private toScreen = N.screenEvery * 0.6; private chair: Vec | null = null; private toChair = N.chairEvery; private him: Vec; private breaths = 0; private braced = false;
  constructor(private readonly d: Data) { super(); const [x, z] = d.room; this.start = at(0, z * 0.5); this.him = this.start; this.solids.push(wall(0, -z, x, 0.3, 2.6), wall(0, z, x, 0.3, 1), wall(-x, 0, 0.3, z, 2.6), wall(x, 0, 0.3, z, 1)); }
  /** where the trolley is on its way down the aisle. Below 0 it is only heard */
  private get trolley(): Vec { const z = this.d.room[1]; return at(this.d.aisles[this.lane], -z + 1 + Math.max(0, this.roll) * N.trolleyPace); }
  tick(w: World): void {
    if (this.over) return;
    this.t += w.dt; this.him = { ...w.him };
    if (!this.said) { this.said = true; w.cue(this.d.cues.opens); }
    if (!this.sent) { if (this.t < 1) return; this.sent = true; this.t = 0; w.send([{ kind: this.d.foe, at: at(0, -this.d.room[1] * 0.4) }]); return; }
    this.men = w.foes(); const he = this.men[0];
    if (!he) { if (this.t > 0.5) { this.over = true; w.cue(this.d.cues.end); } return; }
    // (beaten so far, he is gone behind a screen, and comes back a little slower; the last time there is no screen)
    if (!this.braced) { this.braced = true; w.brace(he.id, 1, N.breaths > 0 ? N.under : 0, 1); }
    if (this.breaths < N.breaths && he.health <= N.under + 0.02) { this.breaths++; w.brace(he.id, 1, this.breaths < N.breaths ? N.under : 0, 1 - N.tires * this.breaths); this.toScreen = 0; this.screen = null; if (this.roll === 0) this.t = N.trolleyEvery + 1; }
    // the trolley: it rattles first, and it goes down the aisle he is nearest to
    if (this.t > N.trolleyEvery && this.roll === 0) { this.roll = -N.warn; this.struck = false; this.lane = this.d.aisles.reduce((b, x, i) => (Math.abs(x - w.him.x) < Math.abs(this.d.aisles[b] - w.him.x) ? i : b), 0); w.sound('rattle', this.trolley); }
    if (this.roll !== 0) {
      this.roll += w.dt; if (this.roll === 0) this.roll = 1e-6;
      if (!this.struck && this.roll > 0 && Math.abs(w.him.x - this.trolley.x) < 0.75 && Math.abs(w.him.z - this.trolley.z) < 0.7 && w.him.y < 0.8) { this.struck = true; w.hurt(N.trolleyHurts); w.sound('bang', w.him); w.put(at(w.him.x + (w.him.x >= this.trolley.x ? 1.1 : -1.1), w.him.z)); }
      if (this.roll > 0 && this.trolley.z > this.d.room[1] - 1) { this.roll = 0; this.t = 0.5; }
    }
    // the screen: across between the two of them, for a moment
    if (this.screen) { if ((this.screen.t += w.dt) > N.screenStands) this.screen = null; } else if ((this.toScreen -= w.dt) <= 0 && off(he.at, w.him) > 2) { this.toScreen = N.screenEvery; const a = Math.atan2(w.him.x - he.at.x, w.him.z - he.at.z); this.screen = { at: towards({ ...he.at, y: 0 }, { ...w.him, y: 0 }, 1.1), turn: a, t: 0 }; w.sound('drag', he.at); }
    // the chair: behind him, a hand's width at a time
    if (this.chair) { if (off(this.chair, w.him) < 0.5) { w.hurt(N.chairHurts); w.sound('stick', this.chair); this.chair = null; this.toChair = N.chairEvery; } } else if ((this.toChair -= w.dt) <= 0 && off(he.at, w.him) < 3) { const back = Math.atan2(w.him.x - he.at.x, w.him.z - he.at.z); this.chair = at(w.him.x + Math.sin(back) * 1.7, w.him.z + Math.cos(back) * 1.7); w.sound('drag', this.chair, 0.6); }
  }
  show(): Show {
    const chair = (p: Vec): Show['things'] => [{ at: { x: p.x, y: 0.42, z: p.z }, size: [0.42, 0.06, 0.42], hue: 0x9a7a4c }, { at: { x: p.x, y: 0.2, z: p.z }, size: [0.34, 0.4, 0.34], hue: 0x5a452c }];
    const k = this.screen ? Math.min(1, this.screen.t * 5, (N.screenStands - this.screen.t) * 5) : 0;
    return show({ light: 0.8, things: [...this.solids.map((s) => seen(s, s.hy > 1 ? 0x9aa6a2 : 0x6f7d7a)), { at: at(this.d.room[0] - 0.35, 0, 1.6), size: [0.05, 1.2, this.d.room[1] * 1.8], hue: 0xbfe3ea, glow: true }, ...this.d.chairs.flatMap(([x, z]) => chair(at(x, z))), ...(this.chair ? chair(this.chair) : []),
      ...(this.roll !== 0 ? [{ at: { ...this.trolley, y: 0.5 }, size: [0.7, 0.9, 1] as const, hue: 0xc9d2d2 }] : []), ...(this.screen ? [{ at: { ...this.screen.at, y: 1 }, size: [1.9 * k, 1.9, 0.06] as const, hue: 0xd9ddd2, turn: this.screen.turn }] : [])] });
  }
  /** out of the aisle while something rolls down it */
  wise(him: Vec): Wise { return this.roll !== 0 && Math.abs(him.x - this.trolley.x) < 1.1 && this.trolley.z < him.z + 0.5 && !this.struck ? { to: at(this.trolley.x + (him.x >= this.trolley.x ? 1.7 : -1.7), him.z) } : fighting(this.men, him, null); }
}
export default { kind: 'duel', make: (d) => new Duel(d), faults: (d) => (d.aisles?.length ? [] : ['the trolley needs an aisle']) } satisfies GameKind<Data>;

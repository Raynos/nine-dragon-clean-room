// Through a crowd with an arm round somebody, and not one of them hurt. A hand takes hold of him: lift it off. A stick comes down:
// catch it, and give it back. The lights come on: turn his face to them.
import { at, off, show, wall, type GameKind, type Man, type Show, type Wise, type World, Game } from '../game';
import { guess } from '../guesses';
import type { Vec } from '../../core/hook';
import type { Ask } from '../../play/ask';

type What = 'hand' | 'stick' | 'light';
interface Data { who: { id: string; dress: string }; long: number; /** where on the way (m) */ comes: readonly { at: number; is: What }[]; say: Record<What | 'back', string>; dresses: readonly string[]; cue: string }
const WAIT: Readonly<Record<What, number>> = { hand: guess('crowd').hand, stick: guess('crowd').stick, light: guess('crowd').light };
class Crowd extends Game {
  private n = 0; private t = 0; private on: What | 'back' | null = null; private him: Vec; private begun = false; private readonly asks: Record<What | 'back', Ask>; private pushed = 0;
  constructor(private readonly d: Data) {
    super(); this.pace = guess('crowd').pace; this.start = at(0, 0); this.him = this.start; this.solids.push(wall(-3.2, -d.long / 2, 0.3, d.long / 2 + 3, 1.2), wall(3.2, -d.long / 2, 0.3, d.long / 2 + 3, 1.2));
    this.asks = { hand: { button: 'interact', say: d.say.hand }, stick: { button: 'parry', say: d.say.stick }, back: { button: 'interact', say: d.say.back }, light: { button: 'interact', how: 'hold', secs: 1.4, say: d.say.light } };
  }
  tick(w: World): void {
    if (this.over) return;
    if (!this.begun) { this.begun = true; w.cue(this.d.cue); }
    this.him = { ...w.him }; this.pushed = Math.max(0, this.pushed - w.dt);
    if (w.landed()) { this.tries++; w.sound('gasp', w.him); this.back(w); return; }
    const next = this.d.comes[this.n];
    if (!this.on) {
      if (next && -w.him.z >= next.at) { this.on = next.is; this.t = 0; this.pinned = { ...w.him }; w.sound(next.is === 'light' ? 'click' : next.is === 'stick' ? 'swing' : 'rustle', w.him); }
      if (!next && -w.him.z >= this.d.long) this.over = true;
      return;
    }
    this.t += w.dt; this.light(this.asks[this.on]);
    if (this.heard(w) === 'done') {
      this.dark(); w.sound(this.on === 'stick' ? 'slap' : 'pick', w.him);
      // (a stick in his hand is somebody's walking stick)
      if (this.on === 'stick') { this.on = 'back'; this.t = 0; return; }
      this.on = null; this.pinned = null; this.n++; return;
    }
    if (this.on !== 'back' && this.t > WAIT[this.on]) { this.tries++; w.sound('gasp', w.him); if (this.on === 'stick') w.hurt(0.06); this.back(w); }
  }
  /** pulled back a little way: the same thing comes again */
  private back(w: World): void { this.on = null; this.pinned = null; this.dark(); this.pushed = 0.8; w.put(at(0, Math.min(0, w.him.z + 2.2))); }
  show(): Show {
    const { d } = this, z = this.him.z, men: Man[] = [{ id: d.who.id, at: at(this.him.x + 0.55, z + 0.05), facing: Math.PI + (this.on === 'light' ? (this.asking?.share ?? 0) * -1.6 : 0), dress: d.who.dress, ahead: this.pinned ? 0 : 1.2, stance: this.pushed > 0 ? 'hands_up' : 'ready' }];
    for (let i = 0; i < 40; i++) {
      const side = i % 2 ? 1 : -1, pz = -(i / 40) * (d.long + 2) + 1, open = Math.max(0, 1 - Math.abs(pz - z) / 3), x = side * (1.05 + ((i * 37) % 10) / 14 + open * 0.7), p = at(x, pz);
      men.push({ id: `crowd ${i}`, at: p, facing: Math.atan2(this.him.x - x, z - pz), dress: d.dresses[i % d.dresses.length], stance: off(p, this.him) < 3 ? 'ready' : 'hands_up' });
    }
    const one: Vec = at(this.him.x + 1.3, z - 0.3); if (this.on) men.push({ id: 'one', at: one, facing: -Math.PI / 2, dress: d.dresses[0] });
    const u = Math.min(1, this.t / WAIT.stick);
    return show({
      men, lines: this.on === 'hand' ? [{ from: at(one.x - 0.2, one.z, 1.3), to: at(this.him.x + 0.65, z, 1.25), hue: 0xc79a78, thick: 0.09 }] : this.on === 'stick' ? [{ from: at(one.x - 0.3, one.z, 1.4), to: at(one.x - 0.3 - u * 0.9, one.z + 0.1, 2.3 - u * 0.7), hue: 0x7a5230, thick: 0.05 }] : this.on === 'back' ? [{ from: at(this.him.x + 0.3, z - 0.4, 1.2), to: at(one.x - 0.2, one.z, 1.3), hue: 0x7a5230, thick: 0.05 }] : [],
      things: [...this.solids.map((s) => ({ at: { x: s.x, y: s.y, z: s.z }, size: [s.hx * 2, s.hy * 2, s.hz * 2] as const, hue: 0x6d6c67 })), { at: at(-2.9, z - 1.5, 3), size: [0.5, 0.5, 0.5], hue: this.on === 'light' ? 0xffffff : 0x55524a, glow: this.on === 'light' }], light: this.on === 'light' ? 1 : 0.55, mark: this.on ? null : at(0, -d.long),
    });
  }
  wise(): Wise { return this.on ? { press: this.t > 0.3, button: this.on === 'stick' ? 'parry' : 'interact' } : { to: at(0, -this.d.long - 0.5) }; }
}
export default { kind: 'crowd', make: (d) => new Crowd(d), faults: (d) => (d.comes.some((c, i) => c.at <= (d.comes[i - 1]?.at ?? 0) || c.at >= d.long) ? ['what comes, comes in order, and before the end of the crowd'] : []) } satisfies GameKind<Data>;

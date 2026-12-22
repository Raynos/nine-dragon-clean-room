// One thing offered, and a way out. Doing it and leaving it are both an answer, and nobody asks twice.
import { at, off, show, type GameKind, type Show, type Wise, type World, Game } from '../game';
import type { Ask } from '../../play/ask';

interface Data { who: { id: string; dress: string }; say: string; /** how far off is walking away (m) */ away: number; cues?: { did?: string; left?: string } }
class Coin extends Game {
  put = false; private t = 0; private readonly ask: Ask;
  constructor(private readonly d: Data) { super(); this.start = at(0, 1.6); this.ask = { button: 'interact', say: d.say }; this.solids.push({ tone: 'wall', x: 0, y: 0.5, z: 0, hx: 1.6, hy: 0.5, hz: 0.35 }); }
  tick(w: World): void {
    if (this.over) return;
    if (this.put) { if ((this.t += w.dt) > 1) this.over = true; return; }
    if (off(w.him, at(0, 0)) > this.d.away) { this.over = true; if (this.d.cues?.left) w.cue(this.d.cues.left); return; }
    if (off(w.him, at(0, 0.9)) > 1.4) return this.dark();
    this.light(this.ask);
    if (this.heard(w) === 'done') { this.put = true; this.dark(); w.sound('coin'); if (this.d.cues?.did) w.cue(this.d.cues.did); }
  }
  show(): Show { const drop = Math.max(0, 0.5 - this.t); return show({ men: [{ id: this.d.who.id, at: at(0, -1), facing: 0, dress: this.d.who.dress }], things: [{ at: at(0, 0, 0.5), size: [3.2, 1, 0.7], hue: 0x5b3226 }, { at: at(0.4, 0.1, 1.12), size: [0.2, 0.24, 0.2], hue: 0xb0b4b0 }, ...(this.put && drop > 0 ? [{ at: at(0.4, 0.1, 1.2 + drop), size: [0.08, 0.02, 0.08] as const, hue: 0xffd27a, glow: true }] : [])], light: 0.75 }); }
  wise(him: { x: number; y: number; z: number }): Wise { return off(him, at(0, 0.9)) > 0.9 ? { to: at(0, 1.2) } : { press: !this.put }; }
}
export default { kind: 'coin', make: (d) => new Coin(d), faults: (d) => (d.away >= 3 ? [] : ['he would be walking away before he has begun']) } satisfies GameKind<Data>;

// Two short knives and very good feet. A light cut finds nobody there: he has gone round it, and he is behind you. He can do
// that twice. Then he has to breathe. A heavy blow takes up too much room to walk round.
import { flat, way } from '../field';
import type { Foe } from '../foe';
import type { Grip, Mind, OwnKind, Shown } from '../mind';

const SLIPS = 2, ROUND = 0.42, BREATH = 1.7;

class Knives implements Mind {
  readonly look: Shown = { stance: 'loose' };
  private left = SLIPS;
  /** on his way round you: so long yet (s), and which way */
  private going = 0;
  private side = 1;
  private breath = 0;
  private slipped = -9;
  constructor(private f: Foe, private b: Grip) { this.side = f.id % 2 ? 1 : -1; }
  get winded(): boolean { return this.tired; }
  get tired(): boolean { return this.breath > 0; }
  tick(): void {
    if (this.breath > 0 && (this.breath -= 1 / 60) <= 0) this.left = SLIPS;
    // left alone for a while he has his wind back
    if (this.left < SLIPS && this.breath <= 0 && this.f.fight.time - this.slipped > 3.5) this.left = SLIPS;
    if (this.f.st !== 'fight') this.going = 0;
  }
  fight(): boolean {
    const { f, b, look } = this, h = f.fight.hero.pos, w = way(h, f.pos);
    if (this.going > 0) {
      this.going -= 1 / 60;
      look.stance = 'loose';
      // round at arm's length: across, and in or out as the distance wants
      const v = 10, r = (1.6 - w.d) * 3;
      b.face(h, 20);
      b.shove(w.z * this.side * v + w.x * r, -w.x * this.side * v + w.z * r);
      if (this.going <= 0) { b.shove(0, 0); if (this.left <= 0) this.breath = BREATH; else { b.rest('cut', 0); b.ask('cut'); } }
      return true;
    }
    b.face(h, 10);
    if (this.tired) { look.stance = 'winded'; if (w.d < 4) b.step(w.x, w.z, 1.2); return true; }
    look.stance = 'loose';
    if (w.d < 2.3 && b.ask('cut')) return true;
    if (w.d > 1.9) b.go(f.fight.heroGround, w.d > 5 ? f.kind.speed : 3.2); else b.step(w.z * this.side, -w.x * this.side, 1.8);
    return true;
  }
  slips(): boolean {
    const { f } = this;
    if (this.going > 0) return true;
    if (this.tired || this.left <= 0 || f.st !== 'fight' || flat(f.pos, f.fight.hero.pos) > 4) return false;
    this.left--; this.going = ROUND; this.slipped = f.fight.time; this.side = -this.side;
    f.fight.emit({ type: 'slipped', foe: f });
    return true;
  }
}

export const kind: OwnKind = {
  id: 'knives', family: 'hired', name: 'Twin knives', zh: '雙刀', levels: [5, 20], outline: 'Low and narrow, elbows wide, a short blade standing out of the bottom of each fist, one long plait.',
  asks: 'Light cuts miss him, twice, and he is at your back. Use a heavy one, or make him spend both and hit him while he breathes.',
  hp: 0.75, speed: 6.6, keep: 2, poise: 1.8, radius: 0.35, height: 1.68,
  attacks: [{ id: 'cut', name: 'Crossed cut', strike: 'arc', from: [0, 2.6], wind: 0.65, recover: 0.6, cd: 1.1, mul: 0.75, reach: 1.8, arc: 90, lunge: 0.25, knock: 2 }],
  mind: (f, b) => new Knives(f, b),
};

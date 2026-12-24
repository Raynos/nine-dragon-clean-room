// The runner: a boy with fast shoes and no wish to fight. He goes for help the moment it starts, and help comes back with him.
// Head him off and he swerves. Catch him and he sits down with his hands up. When his friends are beaten he is simply gone.
import { fieldOf, flat, isKind, pack, way } from '../field';
import type { Foe } from '../foe';
import { quits, type Act, type Grip, type Mind, type OwnKind, type Shown } from '../mind';
import { send } from './index';

const NEAR = 3.2, SWERVE = 2.4;

class Runner implements Mind {
  readonly look: Shown = { stance: 'run' };
  /** as long as somebody is after the hero with him he does not turn back. Alone he goes home as anybody does, and does not stand there for good */
  get dogged(): boolean { return this.fetched < 1 || pack(this.f).length > 0; }
  /** help he has fetched, and how many times he will */
  fetched = 0;
  private swerved = 0;
  private caught = false;
  constructor(private f: Foe, private b: Grip) {}
  tick(): void { this.swerved -= 1 / 60; }
  private door() { const { f } = this; return f.fight.dens.callAt(f) ?? fieldOf(f.fight).exit(f) ?? f.home; }
  /** is one of his own still unbeaten, awake or not? (Two who had noticed nothing sat at their post, and he gave himself up unhurt) */
  private friends(): boolean { const { f } = this; return f.fight.foes.some((o) => o !== f && o.alive && !o.yielded && !o.gone && (f.den ? o.den === f.den : flat(o.pos, f.pos) < 30)); }
  fight(): boolean {
    const { f, b } = this, h = f.fight.hero.pos, w = way(h, f.pos), to = this.door(), mates = pack(f);
    if (f.hp < f.maxHp * 0.5) { this.caught = true; quits(f); return true; }
    if (this.fetched >= 1 && !mates.length && !this.friends()) { quits(f); return true; }
    if (w.d < NEAR && this.swerved <= 0) {
      // round him, on the side the way out is
      const t = way(f.pos, to), s = w.x * t.z - w.z * t.x > 0 ? 1 : -1;
      this.swerved = SWERVE;
      b.shove((w.x * 0.45 + w.z * s) * 8.5, (w.z * 0.45 - w.x * s) * 8.5);
      return true;
    }
    if (this.fetched < 1) {
      this.look.stance = 'run';
      if (flat(f.pos, to) < 1.4) { b.face(h, 9); b.ask('whistle', { blind: true, far: true }); }
      else { b.face(to, 9); if (!b.go(to, f.kind.speed)) b.ask('whistle', { blind: true, far: true }); }
      return true;
    }
    // help is here: he keeps well out of it and shouts where you are
    this.look.stance = 'point';
    b.face(h, 9);
    if (w.d < 9) { if (!b.step(w.x, w.z, f.kind.speed * 0.8)) b.go(to, f.kind.speed); }
    return true;
  }
  strike(act: Act): boolean {
    const { f } = this;
    if (act.a.id !== 'whistle') return false;
    act.over = true;
    this.fetched++;
    // one more of whatever his friends are, or a cleaver
    const mates = pack(f).filter((o) => !isKind(o, 'runner')), like = mates[0]?.kind.id ?? 'cleaver';
    const at = f.nav.nearest({ x: this.door().x + 1.2, y: this.door().y, z: this.door().z }, 3) ?? f.pos;
    const friend = send(f.fight, like, f.level, at, { den: f.den, nav: f.nav, unpaid: f.unpaid });
    friend.friend = true;
    f.fight.dens.join(friend);
    friend.wake();
    f.fight.emit({ type: 'called', foe: f, friend });
    return true;
  }
  out(): void {
    const { f, b } = this;
    if (this.caught) { this.look.stance = 'sit'; b.face(f.fight.hero.pos, 4); return b.move(); }
    // away, and gone
    const to = this.door();
    this.look.stance = 'run';
    b.face(to, 9);
    if (flat(f.pos, to) < 1.2 || f.stT > 14 || !b.go(to, f.kind.speed)) return f.fight.remove(f);
    b.move();
  }
}

export const kind: OwnKind = {
  id: 'runner', family: 'gang', name: 'Runner', zh: '跑腿仔', levels: [2, 15], outline: 'Thin, short jacket, nothing in his hands, a satchel bouncing behind. Always side on, always moving.',
  asks: 'He is off for help. Catch him first: hook him, or cut across his way out.',
  hp: 0.55, speed: 7, keep: 9, poise: 1, radius: 0.34, height: 1.66,
  attacks: [{ id: 'whistle', name: 'Fetches help', strike: 'call', from: [0, 90], wind: 1.5, recover: 0.4, cd: 30, mul: 0, reach: 0 }],
  mind: (f, b) => new Runner(f, b),
};

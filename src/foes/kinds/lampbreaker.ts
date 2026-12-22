// The lamp breaker is not after you. The company cut off his street's light and he would like you both to know what that is
// like. He goes from lamp to lamp with a long pole. In the light he keeps away from you. In the dark, where a blow is seen
// only when it is nearly there, he comes, and always from behind.
import { angDiff } from '../../core/rng';
import { fieldOf, flat, way, type Lamp } from '../field';
import type { Foe } from '../foe';
import type { Act, Grip, Mind, OwnKind, Shown } from '../mind';

class LampBreaker implements Mind {
  readonly look: Shown = { stance: 'pole' };
  private lamp: Lamp | null = null;
  private side: number;
  constructor(private f: Foe, private b: Grip) { this.side = f.id % 2 ? 1 : -1; }
  fight(): boolean {
    const { f, b } = this, field = fieldOf(f.fight), h = f.fight.hero.pos, w = way(h, f.pos), dark = field.dark(h) || !field.lamps.length;
    // the lamp you stand under first, then the next: of those that burn
    if (!dark) this.lamp = field.lamps.filter((l) => l.lit && Math.abs(l.at.y - f.pos.y) < 8).sort((a, c) => flat(a.at, h) + flat(a.at, f.pos) * 0.4 - flat(c.at, h) - flat(c.at, f.pos) * 0.4)[0] ?? null; else this.lamp = null;
    if (this.lamp) {
      const l = this.lamp;
      this.look.stance = 'pole';
      if (flat(l.at, f.pos) < 1.7) { b.face(l.at, 9); b.ask('smash', { blind: true, far: true }); return true; }
      // round you, not past you
      if (w.d < 3.2) { b.face(h, 8); if (!b.step(w.x * 0.5 + w.z * this.side, w.z * 0.5 - w.x * this.side, f.kind.speed)) this.side = -this.side; return true; }
      b.face(l.at, 8);
      const at = f.nav.nearest({ x: l.at.x, y: f.pos.y, z: l.at.z }, 1.6);
      if (at) b.go(at, f.kind.speed);
      return true;
    }
    // dark: behind you, wherever you look
    this.look.stance = 'stalk';
    b.face(h, 9);
    const back = Math.abs(angDiff(f.fight.look.yaw, Math.atan2(w.x, w.z))); // (0: right behind the way you look)
    if (back < 1.1 || w.d < 1.6) { if (w.d < 2.6 && b.ask('pole')) return true; if (w.d > 1.9) b.go(f.fight.heroGround, f.kind.speed); return true; }
    const r = Math.max(3.6, Math.min(w.d, 5)), a = Math.atan2(w.x, w.z) - Math.sign(angDiff(f.fight.look.yaw, Math.atan2(w.x, w.z)) || 1) * 0.6, to = f.nav.nearest({ x: h.x + Math.sin(a) * r, y: h.y, z: h.z + Math.cos(a) * r }, 1.5);
    if (to) b.go(to, f.kind.speed);
    return true;
  }
  strike(act: Act): boolean {
    if (act.a.id !== 'smash') return false;
    if (this.lamp && flat(this.lamp.at, this.f.pos) < 2.4) { this.lamp.lit = false; this.f.fight.emit({ type: 'clang' }); }
    act.over = true;
    return true;
  }
}

export const kind: OwnKind = {
  id: 'lampbreaker', family: 'cutoff', name: 'Lamp breaker', zh: '打燈人', levels: [8, 14], outline: 'A pole twice his height with a hook on it, straight up beside him, hood, one shoulder lower than the other.',
  asks: 'He wants the lamps. Keep him off them and fight in the light; under a dead lamp, five quiet seconds bring it back.',
  hp: 0.8, speed: 5.4, keep: 3, poise: 2, radius: 0.38, height: 1.74,
  attacks: [
    { id: 'smash', name: 'Puts out a lamp', strike: 'call', from: [0, 90], wind: 1.2, recover: 0.5, cd: 1, mul: 0, reach: 0 },
    { id: 'pole', name: 'From behind', strike: 'arc', from: [0, 2.9], wind: 0.95, recover: 0.95, cd: 1.7, mul: 1.4, reach: 2.4, arc: 60, lunge: 0.8, knock: 6 },
  ],
  mind: (f, b) => new LampBreaker(f, b),
};

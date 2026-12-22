// The grenade man throws over what you hide behind. It lands, it lies there and blinks, faster and faster. Leave it, or cut at
// it: a blade sends it back where it came from, and he and his friends are no fonder of it than you are. Walk up to him and
// he drops one between you and jumps away.
import { clamp } from '../../core/rng';
import { flat, way } from '../field';
import type { Foe } from '../foe';
import type { Vec } from '../../core/hook';
import type { Act, Grip, Mind, OwnKind, Shown } from '../mind';

/** in the air for so long, and it can be struck from then on */
const FLIGHT = 0.7, BACK = 9, REACH = 2;

class Grenade implements Mind {
  readonly look: Shown = { stance: 'throw' };
  /** where it is, while there is one: for the view, and for a blade */
  ball: { from: Vec; to: Vec; t: number; air: number; back: boolean } | null = null;
  constructor(private f: Foe, private b: Grip) {}
  fight(): boolean {
    const { f, b } = this, h = f.fight.hero.pos, w = way(h, f.pos);
    this.ball = null;
    this.look.stance = 'throw';
    b.face(h, 6);
    if (w.d < 3.4 && b.ask('feet')) return true;
    // it goes over walls: he need not see him
    if (w.d >= 4.5 && b.ask('lob', { blind: true })) return true;
    if (w.d < 8) { if (!b.step(w.x, w.z, f.kind.speed * 0.8)) b.step(w.z, -w.x, f.kind.speed * 0.8); }
    else if (w.d > 14) b.go(f.fight.heroGround, f.kind.speed);
    return true;
  }
  aim(act: Act): boolean {
    const { f } = this, h = f.fight.heroGround, v = f.fight.hero.vel, at = { ...f.pos };
    act.tell.at = at;
    if (act.a.id === 'feet') { act.tell.spot = at; return true; }
    // where he will be, a little: standing still is the worst
    act.tell.spot = f.nav.nearest({ x: h.x + v.x * 0.45, y: h.y, z: h.z + v.z * 0.45 }, 3) ?? act.tell.spot ?? { ...h };
    this.b.face(h, 9);
    act.tell.yaw = f.facing;
    return true;
  }
  during(act: Act, left: number): void {
    const { f, b } = this, lock = act.a.lock!, h = f.fight.hero.pos, spot = act.tell.spot;
    if (left > lock || !spot) return;
    this.ball ??= { from: { x: f.pos.x, y: f.pos.y + 1.7, z: f.pos.z }, to: { ...spot }, t: 0, air: act.a.id === 'feet' ? 0.2 : FLIGHT, back: false };
    const g = this.ball;
    g.t += 1 / 60;
    this.look.stance = 'throw_done';
    const w = way(h, f.pos);
    if (act.a.id === 'feet' && g.t < 0.35) { b.step(w.x, w.z, 9); b.shove(w.x * 8, w.z * 8); } else if (w.d < 12) b.step(w.x, w.z, 3.2);
    const a = f.fight.fighter.act;
    if (g.t < g.air || g.back || left < 0.12 || !a || a.t < a.move.wind || a.t > a.move.wind + a.move.active + 0.02 || flat(h, spot) > REACH) return;
    // struck: off it goes the way he cut, on to whoever is nearest that way
    let to: Vec = { x: h.x + Math.sin(a.yaw) * BACK, y: spot.y, z: h.z + Math.cos(a.yaw) * BACK }, best = Infinity;
    for (const o of f.fight.foes) {
      const q = way(h, o.pos), off = Math.acos(clamp(q.x * Math.sin(a.yaw) + q.z * Math.cos(a.yaw), -1, 1));
      if (o.alive && !o.yielded && q.d < 16 && off < 0.9 && q.d + off * 6 < best) { best = q.d + off * 6; to = { ...o.pos }; }
    }
    this.ball = { from: { ...spot, y: spot.y + 0.1 }, to, t: 0, air: Math.max(0.1, Math.min(0.45, left - 0.05)), back: true };
    act.tell.spot = to;
    f.fight.freeze(3); // (the ball, not the thrower: only he is held)
    f.fight.emit({ type: 'sever', foe: f, at: { ...spot } });
  }
  strike(act: Act): boolean {
    const { f, b } = this, { tell, a } = act, at = tell.spot ?? f.pos, back = this.ball?.back;
    f.fight.emit({ type: 'blast', weapon: 'firework', at: { ...at, y: at.y + 0.2 }, radius: a.reach, charged: !!back });
    b.sweep(a, tell, at, a.reach);
    if (back) for (const o of [...f.fight.foes]) {
      const w = way(at, o.pos);
      if (!o.open || w.d > a.reach || Math.abs(o.pos.y - at.y) > 2) continue;
      o.hit({ amount: Math.round(f.maxHp / f.kind.hp * 0.7), poise: 6, knock: 7, heavy: true, dx: w.x, dz: w.z });
    }
    this.ball = null;
    act.over = true;
    return true;
  }
}

export const kind: OwnKind = {
  id: 'grenade', family: 'company', name: 'Grenade man', zh: '擲彈手', levels: [6, 20], outline: 'A drum on his chest and round tins all along his belt, soft cap, one arm far back behind his head.',
  asks: 'Do not hide. Leave the tin that blinks, or cut it back to him.',
  hp: 0.75, speed: 4.6, keep: 10, poise: 2, radius: 0.42, height: 1.76,
  attacks: [
    { id: 'feet', name: 'At his feet', strike: 'ring', ground: true, from: [0, 3.6], wind: 1.6, lock: 1.2, recover: 0.4, cd: 6, mul: 1.3, reach: 2.6, knock: 8, heavy: true },
    { id: 'lob', name: 'Blinking tin', strike: 'ring', ground: true, from: [4.5, 18], wind: 2.6, lock: 1.9, recover: 0.4, cd: 2.4, mul: 1.6, reach: 3, knock: 9, heavy: true },
  ],
  mind: (f, b) => new Grenade(f, b),
};

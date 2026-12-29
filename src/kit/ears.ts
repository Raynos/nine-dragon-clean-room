// Pitch black, by ear (K4b: Madam Rain's last stage in M4, the second fork in M11, any blackout). Plain numbers and no
// renderer: src/kit/ears-view.ts draws it and makes it heard.
//
//   const ears = new Ears(fight);   fight.spawn(…, { own: ears.wants(OWN.lampbreaker) });   ears.tick() once a tick, after the fight
//
// The lamps are the fight's own (src/foes/field.ts): a lamp breaker puts them out, and five quiet seconds under one light it
// again. Where none reaches, nobody is seen. Then:
//   - whoever walks gives himself away: one ring on the floor for each step, from the foot that made it;
//   - he hears only as well as he is quiet. His own steps cover the others, and so does his own blade. After a second on one spot he hears
//     every one of them, and it goes again as soon as he runs;
//   - a blow is told by ear: the steps stop, there is a breath out, a small white cloud where the mouth is, and a mark at that
//     edge of the picture. Nobody sees the blade: the Listen stops it, or a parry timed to the breath;
//   - a cut at somebody he hasn't heard goes past him. Running after them is the way to lose.
// Cost: a sum for each foe in a tick, no rays.
import type { Tell } from '../combat/events';
import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import { clamp } from '../core/rng';
import { fieldOf, type Field } from '../foes/field';
import type { Foe } from '../foes/foe';
import type { Grip, Mind, OwnKind } from '../foes/mind';
import { M } from '../metrics';

export const EARS = {
  /** from one step to the next, his and theirs (m) */
  stride: 0.95, mine: 1.05,
  /** on one spot for so long, and he hears all there is (s); and moving, it is gone in so long (s) */
  still: 1, gone: 0.35,
  /** slower than this he is still (m/s); and slower than this he creeps, and hears half */
  rests: 0.35, creeps: 2.2, half: 0.45,
  /** hearing this much, his cut finds whoever is there; and whom he has stopped he does not lose for so long (s) */
  sure: 0.6, has: 1.8,
  /** who has stood still for so long comes straight (s) */
  waits: 1.2,
  /** he hears a step from so far when all is still (m) */
  far: 13,
  /** a ring lives so long (s) */
  lasts: 1.1,
  /** the lamps go down and come up in so long (s) */
  dims: 0.5,
} as const;

export interface Ring { readonly at: Vec; readonly kind: 'step' | 'mine' | 'breath' | 'lands'; readonly loud: number; readonly foe: Foe | null; t: number }
/** a blow on its way that he can hear */
export interface Mark { readonly tell: Tell; /** from the way he looks, to his left (rad) */ readonly side: number; /** 0 to 1, how near it is to landing */ readonly near: number }
type Unseen = OwnKind['attacks'][number] & { unseen?: boolean };

export class Ears {
  /** 0 light, 1 black */
  k = 0;
  /** 0 to 1: how much he hears */
  hears = 0;
  readonly rings: Ring[] = [];
  readonly field: Field;
  private readonly ears: ((r: Ring) => void)[] = [];
  private readonly walked = new WeakMap<Foe, { x: number; z: number; way: number; left: boolean }>();
  private readonly told = new WeakSet<Tell>();
  private readonly met = new WeakMap<Foe, number>();
  /** cuts that went past somebody he had not heard */
  missed = 0;
  private own = 0;
  readonly end: () => void;
  constructor(readonly fight: Fight, dark?: Field['dark']) {
    this.field = fieldOf(fight);
    // Dust in a collapsing room can make the street's lamps irrelevant. Its
    // rule and the listener must leave with that room on every retry.
    const previous = this.field.dark, own = Object.hasOwn(this.field, 'dark');
    if (dark) this.field.dark = dark;
    const off = fight.on((e) => { if (this.dark && e.type === 'parry') { this.met.set(e.tell.foe, fight.time); this.ring('lands', e.at, 1, e.tell.foe); } });
    this.end = () => {
      off();
      if (dark && this.field.dark === dark) {
        if (own) this.field.dark = previous;
        else Reflect.deleteProperty(this.field, 'dark');
      }
    };
  }
  onRing(f: (r: Ring) => void): () => void {
    this.ears.push(f);
    return () => { const i = this.ears.indexOf(f); if (i >= 0) this.ears.splice(i, 1); };
  }
  get dark(): boolean { return this.field.dark(this.fight.hero.pos); }
  /** the blows on their way: which side to turn to */
  get marks(): Mark[] {
    if (!this.dark) return [];
    const { hero: h, look, time, director } = this.fight;
    return director.tells.filter((t) => !t.struck && !t.cancelled && t.attack.mul > 0 && this.told.has(t)).map((t) => {
      const to = Math.atan2(t.foe.pos.x - h.pos.x, t.foe.pos.z - h.pos.z), d = to - (look.yaw + Math.PI);
      return { tell: t, side: Math.atan2(Math.sin(d), Math.cos(d)), near: clamp(1 - (t.strikeAt - time) / Math.max(0.1, t.strikeAt - t.t0), 0, 1) };
    });
  }

  /** That kind, in the dark: what he does there nobody can see coming */
  wants(kind: OwnKind): OwnKind {
    const here = this;
    const mind = (f: Foe, b: Grip): Mind => {
      const own = kind.mind(f, b), mine = Object.create(own) as Mind, at = { x: f.pos.x, z: f.pos.z, t: 0 };
      mine.fight = () => {
        const p = this.fight.heroGround, d = Math.hypot(p.x - f.pos.x, p.z - f.pos.z);
        if (Math.hypot(f.pos.x - at.x, f.pos.z - at.z) > 0.5 || !this.dark) { at.x = f.pos.x; at.z = f.pos.z; at.t = 0; } else at.t += M.tick;
        // (who stands still in the dark is not there: with no way round him he comes straight)
        if (at.t > EARS.waits && d > 1.4) { b.face(p, 9); b.go(p, f.kind.speed); return true; }
        return own.fight?.() ?? false;
      };
      // a cut at somebody he hasn't heard goes through the dark where that one was
      mine.blow = (hit) => {
        if (!this.dark || this.knows(f) || hit.finish) return own.blow?.(hit) ?? null;
        this.missed++; b.step(-hit.dz, hit.dx, 3);
        return { amount: 0, poise: 0, knock: 0 };
      };
      return mine;
    };
    return { ...kind, mind, attacks: kind.attacks.map((a) => (a.mul > 0 ? Object.defineProperty({ ...a } as Unseen, 'unseen', { get: () => here.dark, enumerable: true }) : a)) };
  }
  /** he has stopped a blow of his just now, or stands so still that he hears him breathe */
  knows(f: Foe): boolean { return this.hears > EARS.sure || this.fight.time - (this.met.get(f) ?? -9) < EARS.has; }
  private ring(kind: Ring['kind'], at: Vec, loud: number, foe: Foe | null): void {
    const r: Ring = { at: { ...at }, kind, loud, foe, t: 0 };
    this.rings.push(r); for (const f of this.ears) f(r);
  }

  tick(): void {
    const DT = M.tick, { fight } = this, { hero: h } = fight, dark = this.dark, pace = Math.hypot(h.vel.x, h.vel.z);
    this.field.tend();
    this.k = clamp(this.k + (dark ? DT : -DT) / EARS.dims, 0, 1);
    for (let i = this.rings.length - 1; i >= 0; i--) if ((this.rings[i].t += DT) > EARS.lasts) this.rings.splice(i, 1);
    const most = fight.fighter.act ? 0 : pace < EARS.rests ? 1 : pace < EARS.creeps ? EARS.half : 0;
    this.hears = this.hears < most ? Math.min(most, this.hears + DT / EARS.still) : Math.max(most, this.hears - DT / EARS.gone);
    if (h.grounded && (this.own += pace * DT) > EARS.mine) { this.own = 0; if (dark && pace > EARS.creeps) this.ring('mine', h.pos, clamp(pace / 8, 0.3, 1), null); }
    for (const f of fight.foes) {
      const w = this.walked.get(f) ?? { x: f.pos.x, z: f.pos.z, way: f.id * 0.31 % EARS.stride, left: false };
      this.walked.set(f, w);
      if (f.alive && f.grounded) w.way += Math.hypot(f.pos.x - w.x, f.pos.z - w.z);
      w.x = f.pos.x; w.z = f.pos.z;
      if (w.way < EARS.stride) continue;
      w.way %= EARS.stride; w.left = !w.left;
      const s = w.left ? 0.12 : -0.12, d = Math.hypot(f.pos.x - h.pos.x, f.pos.z - h.pos.z), loud = this.hears * clamp(1.25 - d / EARS.far, 0, 1);
      if (dark && loud > 0.05) this.ring('step', { x: f.pos.x + Math.cos(f.facing) * s, y: f.pos.y, z: f.pos.z - Math.sin(f.facing) * s }, loud, f);
    }
    // the breath before a blow is near enough to be heard whatever he does, if fainter
    if (dark) for (const t of fight.director.tells) if (!this.told.has(t) && t.attack.mul > 0) {
      this.told.add(t);
      this.ring('breath', { x: t.foe.pos.x, y: t.foe.pos.y + t.foe.kind.height * 0.9, z: t.foe.pos.z }, 0.45 + 0.55 * this.hears, t.foe);
    }
  }
}

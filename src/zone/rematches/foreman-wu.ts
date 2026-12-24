// Foreman Wu without her hall (its rules: src/one/m5-wu.ts, WU): no rows, nothing live. What is left is she and her pole. She keeps him at the end of it, and nothing gets past it while it
// is before her. When her push is spent, one cut reaches her; each takes a foot off the pole, and the sixth is the last.
import { clamp } from '../../core/rng';
import type { Attack } from '../../foes/data';
import type { Blow, Foe } from '../../foes/foe';
import { quits, type Act, type Grip, type Mind, type Shown } from '../../foes/mind';
import { WuBody, wuHead } from '../../one/m5-hall';
import { WU_ROLE } from '../../one/m5-folk';
import { kindOf, WU } from '../../one/m5-wu';
import type { Head } from '../world-boss';
import { Knee } from './knee';
import { M } from '../../metrics';

const mix = ([a, b]: readonly [number, number], k: number): number => a + (b - a) * k;
/** she stands so far inside the reach of her pole; and nearer than so she gives ground (m) */ const INSIDE = 0.5, CLOSE = 1.6;
/** m/s: she keeps her distance; and right after a cut that has reached her */ const STEPS = { keeps: 2.3, away: 5.2 } as const, /** s she goes back after it */ BACK = 0.7;
/** between two pushes on open ground (s): there is no row she has to wake first */ const BREATH = [2.4, 1.7] as const;
export class Pole implements Mind {
  readonly look: Shown = { stance: 'level' }; readonly dogged = true; swivel = 6;
  /** cuts that have reached her */ taken = 0; private openTo = -9; private backTo = -9; private wait = 1.2; private saw: Act | null = null; private hp = 0; private side = 1;
  constructor(readonly f: Foe, private readonly b: Grip, private readonly push: Attack, private readonly mild: boolean) {}
  get worn(): number { return clamp(this.taken / (WU.takes - 1), 0, 1); }
  get pole(): number { return WU.pole - WU.foot * this.taken; }
  get open(): boolean { return this.f.fight.time < this.openTo; }
  tick(): void {
    const { f, b } = this, { act } = f, { hp } = f.fight.fighter; if (f.yielded) return;
    // (nothing breaks her: a push turned aside is a moment, and not a finisher)
    if (f.st === 'broken' || f.st === 'stagger' || f.st === 'down') b.enter('fight');
    if (act && act !== this.saw && act.tell.struck) { this.saw = act; this.openTo = f.fight.time + mix(WU.open, this.worn) * (hp < this.hp && !this.mild ? WU.hit : 1); this.wait = mix(BREATH, this.worn); }
    this.hp = hp;
  }
  parried(): void { this.openTo = this.f.fight.time + WU.turned; this.wait = mix(BREATH, this.worn); }
  fight(): boolean {
    const { f, b, pole } = this, h = f.fight.hero.pos, dx = h.x - f.pos.x, dz = h.z - f.pos.z, d = Math.hypot(dx, dz) || 1, x = dx / d, z = dz / d; b.face(h, 8);
    if (this.open) return true;
    const back = f.fight.time < this.backTo, keeps = pole - INSIDE;
    // (with her back to something she goes round him)
    if (back || d < Math.max(CLOSE, keeps - 0.8)) { const v = back ? STEPS.away : STEPS.keeps; if (!b.step(-x, -z, v) && !b.step(z * this.side, -x * this.side, v)) this.side = -this.side; }
    else if (d > keeps + 0.4) b.go(f.fight.heroGround, STEPS.keeps);
    if ((this.wait -= M.tick) <= 0 && !back && d > 1 && d < pole + 0.2) b.ask(this.push.id, { far: true });
    return true;
  }
  /** one cut while she is spent; at any other time the pole is in the way */
  blow(): Partial<Blow> & { blocked?: boolean } {
    const { f } = this; if (!this.open) { f.fight.emit({ type: 'clang' }); return { amount: 0, poise: 0, knock: 0, blocked: true }; }
    this.taken++; this.openTo = -9; this.backTo = f.fight.time + BACK; this.b.drop(); this.b.enter('fight'); this.wait = mix(BREATH, this.worn); f.hp = Math.max(2, f.maxHp * (1 - this.taken / WU.takes));
    Object.assign(this.push, { reach: this.pole, wind: mix(WU.wind, this.worn), recover: mix(WU.open, this.worn) }); return { amount: 1, poise: 0, knock: 0 };
  }
  struck(): void { if (this.taken >= WU.takes) quits(this.f); }
  slips(): boolean { return false; }
  last(): boolean { quits(this.f); return true; }
  out(): void { this.b.face(this.f.fight.hero.pos, 2); this.b.move(); }
}
export const wuKind = (mild: boolean): ReturnType<typeof kindOf> => {
  const push: Attack = { id: 'thrust', name: 'A push', does: 'parry', strike: 'arc', from: [0, 9], wind: WU.wind[0], lock: 0.16, recover: WU.open[0], cd: 0.1, mul: WU.mul, reach: WU.pole, arc: 20, knock: WU.push };
  return kindOf({ id: 'spear', name: 'Foreman Wu', attacks: [push], mind: (f, b) => new Pole(f, b, push, mild) });
};
export default {
  id: 'again-foreman-wu', name: 'Foreman Wu', body: WU_ROLE, ring: 4, left: { m: 16, s: 4 }, level: (o) => o.haul.level,
  learns: { thrust: 'Turn the pole aside, or step off its line. Then one cut, and wait for the next.' },
  stands({ o: { game, fight }, mark, tries, level, parts, nav, beaten }) {
    const foe = fight.spawn('cleaver_boy', level, { ...mark.at }, { nav, facing: mark.facing, committed: true, own: wuKind(tries >= 2) }), mind = foe.mind as unknown as Pole, body = new WuBody(parts), knee = new Knee(body.body.body, foe); let had = 0, told = false; body.takes({ foe, get pole() { return mind.pole; } }); void wuHead(body.body.body);
    return {
      foe, wears: body, count: () => (told ? null : `${mind.taken} of ${WU.takes}`),
      tick() { if (mind.taken > had) { had = mind.taken; game.sound('hit_metal', foe.pos); } if (foe.yielded && !told) { told = true; beaten(); } }, up() { knee.up(); },
    };
  },
} satisfies Head;

// The market sergeant (M1, step 8): a two-handed baton. The big one comes down from over his head, slowly, and can be blocked: it
// jars him, and he stands spread over his stick, out of breath. Then the hook takes his legs from under him, and he lies there and
// everything counts. Before that a cut from in front mostly meets his stick, and a hook on him only pulls Tao over. The other blow
// is flat, from right to left, and goes through whatever stands there: stalls too.
import type { FightEvent } from '../combat/events';
import { angDiff } from '../core/rng';
import type { Attack } from '../foes/data';
import { way } from '../foes/field';
import type { Blow, Foe } from '../foes/foe';
import type { Act, Grip, Mind, OwnKind, Shown } from '../foes/mind';
import { M } from '../metrics';

export const SERGEANT = {
  /** after his big one met the blade he is open so long, and hooked then he lies so long (s) */ open: 2.8, lies: 2.7,
  /** what a cut from in front does while he has his stick up, and what one does while he lies */ guard: 0.4, lying: 1.5,
} as const;
const OVER: Attack = { id: 'over', name: 'The big one', strike: 'arc', from: [0, 3.2], wind: 1.1, recover: 1, cd: 2.6, mul: 1.75, reach: 2.7, arc: 60, lunge: 0.5, knock: 7 };
const FLAT: Attack = { id: 'flat', name: 'Through all of it', strike: 'arc', from: [0, 3], wind: 0.9, recover: 0.8, cd: 4, mul: 1.05, reach: 2.6, arc: 150, lunge: 0.3, knock: 6 };

export class Sergeant implements Mind {
  readonly look: Shown = { stance: 'ready' };
  /** s for which the hook can take his legs */ open = 0; /** s for which he still lies */ lies = 0;
  /** how often it has */ hooked = 0; blocked = 0;
  private was = ''; private n = 0;
  constructor(readonly f: Foe, private readonly b: Grip) { f.fight.on((e: FightEvent) => { if (e.type === 'yank' && e.foe === f) this.legs(); }, f); }
  get winded(): boolean { return this.open > 0; }
  private legs(): void {
    // he does not fly over like the others: his feet go, and he sits down hard where he stood
    const { f, b } = this, w = way(f.fight.hero.pos, f.pos); this.open = 0; this.lies = SERGEANT.lies; this.hooked++;
    b.enter('down'); f.vel.x = w.x * 1.5; f.vel.z = w.z * 1.5; f.vel.y = 0;
  }
  tick(): void {
    this.open = Math.max(0, this.open - M.tick); this.lies = Math.max(0, this.lies - M.tick);
    if (this.lies > 0 && this.f.st === 'down') this.f.hold(0.05);
    this.look.stance = this.open > 0 ? 'spread' : 'ready';
  }
  fight(): boolean {
    const { f, b } = this, h = f.fight.hero.pos, w = way(h, f.pos);
    if (this.open > 0) return true;
    b.face(h, 5);
    // two big ones, then a flat one: whoever watches knows which is next
    const id = this.n % 3 === 2 ? 'flat' : 'over';
    if (w.d < 2.8 && Math.abs(angDiff(f.facing, Math.atan2(h.x - f.pos.x, h.z - f.pos.z))) < 0.4 && b.ask(id)) return true;
    if (w.d > 2.1) b.go(f.fight.heroGround, w.d > 5 ? f.kind.speed : 2.6);
    return true;
  }
  during(act: Act): void { this.was = act.a.id; }
  strike(act: Act): boolean { if (act.t <= 0) this.n++; this.was = act.a.id; return false; }
  parried(near: boolean): void { if (near && this.was === 'over') { this.open = SERGEANT.open; this.blocked++; } }
  blow(b: Blow) {
    const { f } = this;
    if (this.lies > 0) return { amount: b.amount * SERGEANT.lying };
    if (this.open > 0 || b.bolt || b.drop || Math.abs(angDiff(f.facing, Math.atan2(-b.dx, -b.dz))) > 1.1) return null;
    f.fight.emit({ type: 'clang' });
    return { amount: b.amount * SERGEANT.guard, poise: 0, knock: 0, blocked: true };
  }
}
const minds = new WeakMap<Foe, Sergeant>();
export const sergeantOf = (f: Foe): Sergeant | undefined => minds.get(f);
/** One of him: whether the hook pulls him or Tao is his own affair, so every one has a kind of his own */
export function sergeant(): OwnKind {
  let me: Sergeant | null = null;
  return {
    id: 'sergeant', family: 'company', name: 'Market sergeant', zh: '巡場長', levels: [1, 3], strong: true, outline: 'A head taller than the guards and broad, a peaked cap, a stick as long as his leg in both hands.',
    asks: 'Block the big one. While he hangs on his stick, hook his legs.',
    hp: 2.6, speed: 3.6, keep: 2, poise: 99, radius: 0.46, height: 1.95,
    get heavy() { return !me || me.open <= 0; },
    attacks: [OVER, FLAT],
    mind: (f: Foe, b: Grip) => { me = new Sergeant(f, b); minds.set(f, me); return me; },
  } as OwnKind;
}

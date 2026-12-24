// Whom he carries out of the house, as they are seen: Mrs Peng on his back, Lok and his sister on his arms (steps 11 to 14), and how he goes under them. The
// kit says who it is and how heavy (src/kit/carry.ts); its test rooms' seat() puts one body on another. They are the same people, in the same clothes, as
// those who stood there a moment before (residents.ts).
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { create, type Hero } from '../../hero/hero';
import type { HeroState } from '../../hero/state';
import { lendHat, seat } from '../../kit/people';
import { bodyState } from '../../move/body';
import { nightDye } from '../../crowd/wardrobe';
import { inDye } from '../../town/clothes';
import { roster, seedOf, type Resident } from '../residents';
import { below } from './cast';
import { seat as seated } from './where';

const WHO: Readonly<Record<string, Resident>> = { lok: 'boy', sister: 'sister', peng: 'peng' }, STILL: Vec = { x: 0, y: 0, z: 0 };
const all = new WeakMap<Game, Laden>();
export class Laden implements Extra {
  private readonly bodies = new Map<string, Hero>(); private readonly was = { x: 0, z: 0 }; private low = false;
  private constructor(private readonly game: Game) {}
  /** Made while the place still opens: each is a body of its own, and they are drawn once under the floor */
  static ready(game: Game, who: readonly ('lok' | 'sister' | 'peng')[]): Laden {
    const l = new Laden(game); all.set(game, l); const phone = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    for (const [i, w] of roster(who.map((id) => WHO[id])).entries()) { const b = create(w.params, w.seed, phone ? 'npcPhone' : 'npc', { outfit: inDye(w.outfit, nightDye(seedOf(WHO[who[i]]))), oneBody: true }); l.bodies.set(who[i], b); below(game, b); }
    game.extras.add(l); return l;
  }
  static of(game: Game): Laden | undefined { return all.get(game); }
  /** How he stands under them, for the beat's `body`. Null: his arms are empty */
  body(): HeroState | null {
    const { game: { hero, him }, was } = this, feet = (this.game as Game & { feet?: Vec }).feet ?? hero.pos, dx = feet.x - was.x, dz = feet.z - was.z; was.x = feet.x; was.z = feet.z; this.low = !!hero.low; if (!hero.pose) return null;
    // (the Slide: down on his heels with them held against him; his heels go over the floor with him, they are not planted)
    if (this.low) for (const f of [him.anim.feet.L, him.anim.feet.R]) { f.x += dx; f.z += dz; f.fx += dx; f.fz += dz; }
    return { ...bodyState(hero, feet, { wind: this.wind }), load: hero.pose, contact: undefined, ...(this.low ? { mode: 'cower' as const, vel: STILL } : {}) };
  }
  private get wind(): Vec { const { hero } = this.game; return { x: 0.6, y: hero.grounded ? 0 : -hero.vel.y * 0.4, z: 0.3 }; }
  /** after he has been drawn */
  draw(dt: number): void {
    const { game: { hero, him }, bodies } = this, { scene } = seated(this.game).city, there = him.group.visible, back = hero.people.find((p) => p.how === 'back');
    // (with somebody on his back they wear his hat, or its brim is in their face)
    if (back || this.lent) { lendHat(him, back ? bodies.get(back.id) ?? null : null); this.lent = !!back; }
    for (const [id, b] of bodies) {
      const i = hero.people.findIndex((p) => p.id === id); if (i < 0) { if (this.seen.delete(id)) b.group.visible = false; continue; }
      if (!this.seen.has(id)) { this.seen.add(id); scene.add(b.group); } b.group.visible = there; seat(b, him, hero.people[i].how === 'back' ? 'onBack' : i ? 'onArmR' : 'onArmL', hero.facing, dt, 0, this.wind);
    }
  }
  private lent = false; private readonly seen = new Set<string>();
  stop(): void { if (this.lent) lendHat(this.game.him, null); for (const b of this.bodies.values()) b.group.removeFromParent(); this.game.extras.delete(this); all.delete(this.game); }
}

// The breath before a fight in a mission. A beat that is lost begins again with all his health, so whoever came through the one before may not be worse off for it. (Into the last stage of the last
// duel somebody came with 1 % and fell to one blow, then began it again whole: to lose was the better way in. In Hum Street the same with 12 %, 24 December 2026.)
// So, where a beat of its own begins that holds a fight, he takes a breath, to be heard and seen: his chest fills, and his health rises to `share` of it, if he came with less. Whoever has more keeps it.
// Once a beat, so never between the waves of one fight; and only in a beat of a mission (zone/open.ts), so never in the open city.
import type { Extra, Game, Playing } from '../../pages/one/types';
import type { Fight } from '../combat/fight';

export const BREATH = { /** of his full health */ share: 0.6, /** s that it takes */ secs: 2, /** how far his chest goes back (rad) */ chest: 0.13 } as const;
type Beat = Pick<Playing, 'beat'>;
export class Breath {
  private beat: string | null = null; /** he came into this beat with less, and nobody has stood against him in it yet */ private low = false;
  constructor(private readonly fight: Fight, private readonly game: Pick<Game, 'extras' | 'sound' | 'him'>) {}
  /** once a tick, with what is played just then */
  tick(p: Beat | undefined): void {
    const { fighter, foes } = this.fight, beat = p?.beat; if (!beat) return;
    /* (by its name: whoever drops off the roof in the middle of a fight begins the same beat again, and rose a second time, 13 s after the first) */ if (beat !== this.beat) { this.beat = beat; this.low = fighter.alive && fighter.hp < fighter.maxHp * BREATH.share; }
    /* (the gangs of the streets have a den; whoever has none is the mission's) */ if (this.low && fighter.alive && foes.some((f) => f.alive && f.awake && !f.den)) { this.low = false; this.takes(); }
  }
  private takes(): void {
    const { fight: { fighter }, game } = this, gives = Math.ceil(fighter.maxHp * BREATH.share) - fighter.hp; if (gives <= 0) return; let t = 0, given = 0; game.sound('duel_breath');
    const it: Extra = {
      /* (added bit by bit, and not set: a blow that finds him meanwhile takes what it takes) */
      tick(dt) { t += dt; if (!fighter.alive) { it.stop(); return; } const now = gives * Math.min(1, t / BREATH.secs); fighter.hp = Math.min(fighter.maxHp, fighter.hp + now - given); given = now; if (t >= BREATH.secs) { fighter.hp = Math.round(fighter.hp); it.stop(); } },
      draw() { const { him } = game, chest = him?.bones?.[him.rig.id.chest!]; if (chest) chest.rotation.x -= BREATH.chest * Math.sin(Math.PI * Math.min(1, t / BREATH.secs)); },
      stop() { game.extras.delete(it); },
    };
    game.extras.add(it);
  }
}
